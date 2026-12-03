import * as Crypto from 'expo-crypto';
import { EmailAuthProvider, User, deleteUser, reauthenticateWithCredential } from 'firebase/auth';
import { Query, arrayUnion, collection, deleteDoc, doc, getDoc, getDocFromServer, getDocsFromServer, limit, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
import { flags, setUnlinkError, setUnlinking } from './flags';
import { CODE_RE, makeInviteCode } from './invite';
import { db } from './firebase';
import { clearLocalReminders } from './notify';
import { clearWidget } from './widgetSync';

const userRef = (uid: string) => doc(db, 'users', uid);
const code = (e: unknown) => (e as { code?: string })?.code;

/** Crea el espacio de pareja. El ID del documento es el código de invitación (las reglas validan formato y unicidad). */
export async function createCouple(uid: string) {
  for (let i = 0; i < 3; i++) {
    const id = makeInviteCode(Crypto.getRandomBytes);
    const batch = writeBatch(db);
    batch.set(doc(db, 'couples', id), { members: [uid], createdAt: serverTimestamp() });
    batch.update(userRef(uid), { coupleId: id });
    try {
      await batch.commit();
      return id;
    } catch (e) {
      if (code(e) !== 'permission-denied') throw e;
    }
  }
  throw new Error('No pudimos crear la invitación. Vuelve a abrir la app y comprueba que no tengas una pareja activa.');
}

/** Une al usuario por código sin exponer el documento antes de validar la membresía. */
export async function joinCouple(uid: string, raw: string) {
  const id = raw.trim().toUpperCase();
  if (!CODE_RE.test(id)) throw new Error('Código inválido');
  const cref = doc(db, 'couples', id);
  const batch = writeBatch(db);
  batch.update(cref, { members: arrayUnion(uid) });
  batch.update(userRef(uid), { coupleId: id });
  try { await batch.commit(); }
  catch (e) {
    if (code(e) !== 'permission-denied' && code(e) !== 'not-found') throw e;
    // Recupera membresías creadas por la versión anterior antes de que se interrumpiera su segunda escritura.
    const ok = await getDoc(cref).then((s) => (s.get('members') as string[] | undefined)?.includes(uid) && !s.get('closed')).catch(() => false);
    if (!ok) throw new Error('Código inválido o invitación no disponible.');
    await updateDoc(userRef(uid), { coupleId: id });
  }
}

const WIPE = ['messages', 'schedules', 'diary', 'memories', 'plans', 'milestones', 'settings', 'games', 'forest', 'devices'];

async function drain(q: Query) {
  for (;;) {
    const s = await getDocsFromServer(query(q, limit(100)));
    if (s.empty) return;
    const b = writeBatch(db);
    s.docs.forEach((d) => b.delete(d.ref));
    await b.commit();
  }
}

/** Borra lo que ESTE usuario puede ver/borrar de la pareja cerrada (cada integrante limpia su parte). */
async function wipe(cid: string, uid: string) {
  const c = (n: string) => collection(db, 'couples', cid, n);
  await drain(query(c('tasks'), where('isShared', '==', true)));
  await drain(query(c('tasks'), where('authorUid', '==', uid)));
  // Cápsulas: la metadata la ven ambos; el cuerpo se borra por ID (las reglas no exigen leerlo).
  for (;;) {
    const s = await getDocsFromServer(query(c('capsules'), limit(100)));
    if (s.empty) break;
    const b = writeBatch(db);
    s.docs.forEach((d) => { b.delete(doc(db, 'couples', cid, 'capsuleBodies', d.id)); b.delete(d.ref); });
    await b.commit();
  }
  await drain(query(c('capsuleBodies'), where('authorUid', '==', uid)));
  for (const n of WIPE) await drain(c(n));
}

/**
 * Desvincula: cierra la pareja (para que la otra persona lo sepa), borra los datos compartidos, y
 * el ÚLTIMO integrante en salir elimina el documento de la pareja. Idempotente: se puede reintentar.
 */
let runningUnlink: { key: string; work: Promise<void> } | undefined;

export function unlinkCouple(cid: string, uid: string): Promise<void> {
  const key = uid + ':' + cid;
  if (runningUnlink?.key === key) return runningUnlink.work;
  if (runningUnlink) return Promise.reject(new Error('Hay otra desvinculación en curso.'));
  const work = performUnlink(cid, uid).finally(() => { runningUnlink = undefined; });
  runningUnlink = { key, work };
  return work;
}

async function performUnlink(cid: string, uid: string) {
  setUnlinkError('');
  setUnlinking(true);
  const cref = doc(db, 'couples', cid);
  const read = async () => {
    try {
      const snap = await getDocFromServer(cref);
      return snap.exists() ? snap.data() : null;
    } catch (error) {
      if (code(error) !== 'permission-denied') throw error;
      return null;
    }
  };

  try {
    let pair = await read();
    if (pair && !pair.closed) {
      try { await updateDoc(cref, { closed: true, closedBy: uid }); }
      catch (error) {
        if (code(error) !== 'permission-denied') throw error;
        // Si ambos confirman simultáneamente, la segunda escritura no puede cambiar al iniciador.
        pair = await read();
        if (pair && !pair.closed) throw error;
      }
    }
    if (pair) {
      try {
        await wipe(cid, uid);
        await updateDoc(cref, { cleanupDone: arrayUnion(uid) });
        const fresh = await read();
        const members = fresh?.members as string[] | undefined;
        const cleaned = fresh?.cleanupDone as string[] | undefined;
        if (members?.every((member) => cleaned?.includes(member))) await deleteDoc(cref);
      } catch (error) {
        // Solo tratamos un permiso como finalización si el vínculo ya no se puede leer.
        if (!['permission-denied', 'not-found'].includes(code(error) ?? '') || await read()) throw error;
      }
    }
    await updateDoc(userRef(uid), { coupleId: null });
    await clearLocalReminders();
  } catch (error) {
    setUnlinkError(code(error) === 'unavailable' ? 'No hay conexión. Reintenta para continuar la desvinculación.'
      : 'No se terminó la desvinculación. Reintenta desde Vinculación.');
    throw error;
  } finally { setUnlinking(false); }
}

/** Solo suelta el vínculo del perfil (la pareja ya no existe). No borra nada. */
export async function abandonLink(cid: string, uid: string) {
  const alive = await getDocFromServer(doc(db, 'couples', cid)).then((s) => s.exists()).catch((e) => {
    if (code(e) === 'permission-denied') return false;
    throw e;
  });
  if (alive) throw new Error('La pareja sigue activa. Revisa tu conexión y reintenta.');
  await updateDoc(userRef(uid), { coupleId: null });
}

/** Elimina la cuenta: reautentica, desvincula/borra datos de pareja, borra perfil y usuario de Auth. */
export async function deleteAccount(user: User, password: string) {
  if (!user.email) throw new Error('Cuenta sin correo');
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  flags.deleting = true; // evita que auth.tsx recree el perfil al borrarlo
  try {
    const cid = (await getDoc(userRef(user.uid))).get('coupleId') as string | null | undefined;
    if (cid) await unlinkCouple(cid, user.uid);
    for (const name of ['tasks', 'schedules', 'diary', 'memories', 'plans', 'milestones', 'settings', 'capsules', 'capsuleBodies']) {
      await drain(collection(db, 'personal', user.uid, name));
    }
    await drain(collection(db, 'users', user.uid, 'blocked'));
    await drain(collection(db, 'safetyReports', user.uid, 'items'));
    await deleteDoc(userRef(user.uid));
    await clearLocalReminders();
    clearWidget();
    await deleteUser(user);
  } finally { flags.deleting = false; }
}
