import * as Crypto from 'expo-crypto';
import { EmailAuthProvider, User, deleteUser, reauthenticateWithCredential } from 'firebase/auth';
import { Query, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, updateDoc, where, writeBatch } from 'firebase/firestore';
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
    const s = await getDocs(query(q, limit(100)));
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
    const s = await getDocs(query(c('capsules'), limit(100)));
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
export async function unlinkCouple(cid: string, uid: string) {
  setUnlinkError('');
  setUnlinking(true);
  try {
    const cref = doc(db, 'couples', cid);
    let d: { closed?: boolean } | null = null;
    try { const s = await getDoc(cref); d = s.exists() ? s.data() : null; }
    catch (e) { if (code(e) !== 'permission-denied') throw e; }
    if (d) {
      if (!d.closed) await updateDoc(cref, { closed: true, closedBy: uid });
      await wipe(cid, uid);
      // Cada integrante confirma su propia limpieza. No borres el padre mientras su
      // contraparte todavía necesita acceso para eliminar sus tareas privadas.
      try {
        await updateDoc(cref, { cleanupDone: arrayUnion(uid) });
        const fresh = await getDoc(cref);
        const members = fresh.get('members') as string[] | undefined;
        const cleaned = fresh.get('cleanupDone') as string[] | undefined;
        if (members?.every((m) => cleaned?.includes(m))) await deleteDoc(cref);
      } catch (error) {
        if (code(error) !== 'permission-denied' && code(error) !== 'not-found') throw error;
      }
    }
    await updateDoc(userRef(uid), { coupleId: null });
  } catch (e) {
    setUnlinkError(code(e) === 'permission-denied' ? 'No se pudo borrar (permiso denegado). Verifica tu conexión e inténtalo de nuevo.' : ((e as Error)?.message ?? 'No se pudo desvincular. Inténtalo de nuevo.'));
    throw e;
  } finally { setUnlinking(false); }
}

/** Solo suelta el vínculo del perfil (la pareja ya no existe). No borra nada. */
export async function abandonLink(cid: string, uid: string) {
  const alive = await getDoc(doc(db, 'couples', cid)).then((s) => s.exists()).catch((e) => (code(e) === 'permission-denied' ? false : true));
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
    await deleteDoc(userRef(user.uid));
    await clearLocalReminders();
    clearWidget();
    await deleteUser(user);
  } finally { flags.deleting = false; }
}
