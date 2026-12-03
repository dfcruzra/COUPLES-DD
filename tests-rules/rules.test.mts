// Pruebas de reglas de seguridad. Requieren el Emulador de Firebase (Java 21+):  npm run test:rules
// Usan el proyecto ficticio "demo-nido": jamás tocan tu proyecto real.
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { Timestamp, arrayUnion, deleteDoc, doc, getDoc, getDocs, collection, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';
import { equal as assertEqual } from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, test } from 'node:test';

let env: RulesTestEnvironment;
const C = 'ABCDEFGHJK';      // pareja a+b (válida según el formato del código)
const P = `couples/${C}`;
const FUTURE = () => Timestamp.fromMillis(Date.now() + 7 * 86400000);
const PAST = () => Timestamp.fromMillis(Date.now() - 86400000);

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-nido', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
after(async () => { await env.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, P), { members: ['a', 'b'] });
    await setDoc(doc(db, 'couples/MNPQRSTUVW'), { members: ['o', 'x'] });   // otra pareja
    await setDoc(doc(db, 'couples/WAITING234'), { members: ['w'] });          // esperando pareja
    for (const [u, cid] of [['a', C], ['b', C], ['o', 'MNPQRSTUVW'], ['n', null], ['w', 'WAITING234']] as const) await setDoc(doc(db, `users/${u}`), { displayName: u, coupleId: cid, calmMode: false });
  });
});

const as = (uid: string, verified = true) => env.authenticatedContext(uid, { email_verified: verified }).firestore();
const A = () => as('a'), B = () => as('b'), O = () => as('o'), N = () => as('n');
const msg = (o: object = {}) => ({ fromUid: 'a', toUid: 'b', text: 'hola', kind: 'text', createdAt: serverTimestamp(), ...o });

describe('aislamiento entre parejas y verificación', () => {
  test('un extraño no lee ni escribe en otra pareja', async () => {
    await assertFails(getDoc(doc(O(), `${P}`)));
    await assertFails(getDocs(collection(O(), `${P}/messages`)));
    await assertFails(setDoc(doc(O(), `${P}/messages/m1`), msg({ fromUid: 'o' })));
  });
  test('correo sin verificar: sin acceso', async () => {
    await assertFails(getDoc(doc(as('a', false), P)));
    await assertFails(setDoc(doc(as('a', false), `${P}/messages/m1`), msg()));
  });
  test('sin sesión: sin acceso', async () => { await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), P))); });
  test('chat: remitente real, destinatario miembro, texto válido', async () => {
    await assertSucceeds(setDoc(doc(A(), `${P}/messages/m1`), msg()));
    await assertFails(setDoc(doc(A(), `${P}/messages/m2`), msg({ fromUid: 'b' })));
    await assertFails(setDoc(doc(A(), `${P}/messages/m3`), msg({ toUid: 'o' })));
    await assertFails(setDoc(doc(A(), `${P}/messages/m4`), msg({ text: '' })));
    await assertFails(updateDoc(doc(A(), `${P}/messages/m1`), { text: 'editado' }));
  });
});

describe('vinculación sin Cloud Functions', () => {
  const create = (db: ReturnType<typeof A>, uid: string, id: string) => {
    const b = writeBatch(db);
    b.set(doc(db, 'couples', id), { members: [uid], createdAt: serverTimestamp() });
    b.update(doc(db, 'users', uid), { coupleId: id });
    return b.commit();
  };
  const join = (db: ReturnType<typeof A>, uid: string, id: string, members: string[]) => {
    const b = writeBatch(db);
    b.update(doc(db, 'couples', id), { members });
    b.update(doc(db, 'users', uid), { coupleId: id });
    return b.commit();
  };
  test('crear: el perfil y el espacio se guardan juntos o no se guarda ninguno', async () => {
    const db = N();
    const id = 'QRSTUVWXY2';
    await assertFails(setDoc(doc(db, 'couples', id), { members: ['n'], createdAt: serverTimestamp() }));
    await assertFails(create(db, 'n', 'abc'));
    await assertFails(create(db, 'n', C));
    const results = await Promise.allSettled([create(db, 'n', id), create(db, 'n', 'QRSTUVWXY3')]);
    assertEqual(results.filter((r) => r.status === 'fulfilled').length, 1);
    const current = (await getDoc(doc(db, 'users', 'n'))).get('coupleId');
    assertEqual((await getDoc(doc(db, 'couples', current))).get('members')[0], 'n');
  });
  test('unirse: requiere actualizar el perfil y solo acepta a una segunda persona', async () => {
    await assertFails(updateDoc(doc(N(), 'couples/WAITING234'), { members: ['w', 'n'] }));
    await assertFails(join(O(), 'o', 'WAITING234', ['w', 'o']));
    await assertSucceeds(join(N(), 'n', 'WAITING234', ['w', 'n']));
    await assertFails(join(N(), 'n', C, ['a', 'b', 'n']));
    await assertFails(join(N(), 'n', 'WAITING234', ['w', 'n', 'o']));
    assertEqual((await getDoc(doc(N(), 'users', 'n'))).get('coupleId'), 'WAITING234');
  });
  test('no se puede entrar a una pareja completa ni agregar a otra persona', async () => {
    await assertFails(updateDoc(doc(N(), `${P}`), { members: ['a', 'b', 'n'] }));
    await assertFails(updateDoc(doc(N(), 'couples/WAITING234'), { members: ['w', 'o'] }));       // agrega a un tercero
  });
  test('perfil: coupleId solo hacia una pareja de la que soy miembro', async () => {
    await assertFails(updateDoc(doc(N(), 'users/n'), { coupleId: 'MNPQRSTUVW' }));
    await assertFails(updateDoc(doc(N(), 'users/n'), { coupleId: C }));
    await assertFails(updateDoc(doc(A(), 'users/a'), { coupleId: null }));
  });
  test('perfil ajeno: la pareja lo lee, un extraño no', async () => {
    await assertSucceeds(getDoc(doc(A(), 'users/b')));
    await assertFails(getDoc(doc(O(), 'users/a')));
    await assertFails(updateDoc(doc(A(), 'users/b'), { displayName: 'x' }));
  });
});

describe('desvincular y borrar', () => {
  test('sin cerrar, nadie borra datos ajenos ni la pareja', async () => {
    await assertSucceeds(setDoc(doc(A(), `${P}/messages/m1`), msg()));
    await assertFails(deleteDoc(doc(B(), `${P}/messages/m1`)));
    await assertFails(deleteDoc(doc(A(), P)));
  });
  test('cerrar: un integrante; luego ambos pueden borrar y el último borra la pareja', async () => {
    await assertFails(updateDoc(doc(O(), P), { closed: true, closedBy: 'o' }));
    await assertSucceeds(updateDoc(doc(A(), P), { closed: true, closedBy: 'a' }));
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), `${P}/messages/m1`), msg()));
    await assertSucceeds(deleteDoc(doc(B(), `${P}/messages/m1`)));
    await assertFails(deleteDoc(doc(O(), `${P}/messages/m1`)));
    await assertFails(deleteDoc(doc(B(), P)));
    await assertFails(updateDoc(doc(B(), P), { cleanupDone: ['a', 'b'] }));
    await assertSucceeds(updateDoc(doc(B(), P), { cleanupDone: arrayUnion('b') }));
    await assertFails(deleteDoc(doc(B(), P)));
    await assertSucceeds(updateDoc(doc(A(), P), { cleanupDone: arrayUnion('a') }));
    await assertSucceeds(deleteDoc(doc(A(), P)));
  });
  test('perfil: solo se borra sin pareja enlazada', async () => {
    await assertFails(deleteDoc(doc(A(), 'users/a')));
    await assertSucceeds(deleteDoc(doc(N(), 'users/n')));
  });
});

describe('cápsula del tiempo', () => {
  const seal = (db: ReturnType<typeof A>, id: string, at: Timestamp, text = 'te quiero') => {
    const b = writeBatch(db);
    b.set(doc(db, `${P}/capsules/${id}`), { authorUid: 'a', unlockDate: at, createdAt: serverTimestamp() });
    b.set(doc(db, `${P}/capsuleBodies/${id}`), { authorUid: 'a', text, unlockDate: at, createdAt: serverTimestamp() });
    return b.commit();
  };
  test('sellar: fecha futura, par metadata+cuerpo coherente', async () => {
    await assertSucceeds(seal(A(), 'c1', FUTURE()));
    await assertFails(seal(A(), 'c2', PAST()));
    const db = A();
    const b = writeBatch(db);   // fechas distintas entre metadata y cuerpo
    b.set(doc(db, `${P}/capsules/c3`), { authorUid: 'a', unlockDate: FUTURE(), createdAt: serverTimestamp() });
    b.set(doc(db, `${P}/capsuleBodies/c3`), { authorUid: 'a', text: 'x', unlockDate: PAST(), createdAt: serverTimestamp() });
    await assertFails(b.commit());
    await assertFails(setDoc(doc(A(), `${P}/capsules/solo`), { authorUid: 'a', unlockDate: FUTURE(), createdAt: serverTimestamp() })); // sin cuerpo
  });
  test('la pareja NO puede leer el cuerpo antes de tiempo, ni listarlo; sí ve la metadata', async () => {
    await seal(A(), 'c1', FUTURE());
    await assertSucceeds(getDoc(doc(A(), `${P}/capsuleBodies/c1`)));
    await assertFails(getDoc(doc(B(), `${P}/capsuleBodies/c1`)));
    await assertFails(getDocs(collection(B(), `${P}/capsuleBodies`)));
    await assertFails(getDocs(query(collection(B(), `${P}/capsuleBodies`), where('authorUid', '==', 'a'))));
    await assertSucceeds(getDoc(doc(B(), `${P}/capsules/c1`)));
  });
  test('tras la fecha (hora del servidor) la pareja lee el cuerpo', async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), `${P}/capsuleBodies/old`), { authorUid: 'a', text: 'hola', unlockDate: PAST(), createdAt: PAST() });
    });
    await assertSucceeds(getDoc(doc(B(), `${P}/capsuleBodies/old`)));
    await assertFails(getDoc(doc(O(), `${P}/capsuleBodies/old`)));
  });
  test('inmutables y solo el autor las borra', async () => {
    await seal(A(), 'c1', FUTURE());
    await assertFails(updateDoc(doc(A(), `${P}/capsuleBodies/c1`), { unlockDate: PAST() }));
    await assertFails(updateDoc(doc(A(), `${P}/capsules/c1`), { unlockDate: PAST() }));
    await assertFails(deleteDoc(doc(B(), `${P}/capsuleBodies/c1`)));
    await assertSucceeds(deleteDoc(doc(A(), `${P}/capsuleBodies/c1`)));
  });
});

describe('bosque, recuerdos, tokens y otros', () => {
  test('bosque: gratis, ID = casilla, sin sobrescribir, solo el autor quita', async () => {
    const t = { type: 'pino', by: 'a', note: 'nuestro pino', createdAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(A(), `${P}/forest/1_2`), t));
    await assertFails(setDoc(doc(B(), `${P}/forest/1_2`), { ...t, by: 'b' }));            // casilla ocupada (sería update)
    await assertFails(setDoc(doc(A(), `${P}/forest/9_9`), t));                            // fuera del terreno
    await assertFails(setDoc(doc(A(), `${P}/forest/state`), t));                          // ID que no es casilla
    await assertFails(setDoc(doc(A(), `${P}/forest/2_2`), { ...t, coins: 100 }));         // campos extra
    await assertFails(setDoc(doc(A(), `${P}/forest/3_3`), { ...t, by: 'b' }));            // autoría falsa
    await assertFails(setDoc(doc(A(), `${P}/forest/0_0`), { ...t, type: 'oro' }));        // tipo inválido
    await assertFails(deleteDoc(doc(B(), `${P}/forest/1_2`)));
    await assertSucceeds(deleteDoc(doc(A(), `${P}/forest/1_2`)));
  });
  test('recuerdos: solo texto (sin url/ruta de imagen)', async () => {
    const m = { date: '2026-11-24', title: 'Primera cita', description: 'Fue lindo', authorUid: 'a', createdAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(A(), `${P}/memories/m1`), m));
    await assertFails(setDoc(doc(A(), `${P}/memories/m2`), { ...m, url: 'https://x/y.jpg' }));
    await assertFails(setDoc(doc(A(), `${P}/memories/m3`), { ...m, title: '' }));
    await assertFails(deleteDoc(doc(B(), `${P}/memories/m1`)));
  });
  test('tokens de notificación: cada uno escribe el suyo, la pareja lo lee', async () => {
    const d = { tokens: ['ExponentPushToken[abc]'], updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(A(), `${P}/devices/a`), d));
    await assertFails(setDoc(doc(B(), `${P}/devices/a`), d));
    await assertFails(setDoc(doc(A(), `${P}/devices/a`), { ...d, tokens: [42] }));
    await assertFails(setDoc(doc(A(), `${P}/devices/a`), { ...d, tokens: ['not-a-token'] }));
    await assertSucceeds(getDoc(doc(B(), `${P}/devices/a`)));
    await assertFails(getDoc(doc(O(), `${P}/devices/a`)));
  });
  test('tareas: la pareja solo marca "hecha" en las compartidas; no edita lo demás', async () => {
    const t = { authorUid: 'a', description: 'pan', dueDate: null, isShared: true, done: false, createdAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(A(), `${P}/tasks/s1`), t));
    await assertSucceeds(updateDoc(doc(B(), `${P}/tasks/s1`), { done: true }));
    await assertFails(updateDoc(doc(B(), `${P}/tasks/s1`), { description: 'otra' }));
    await assertFails(updateDoc(doc(B(), `${P}/tasks/s1`), { isShared: false }));
    await assertFails(updateDoc(doc(A(), `${P}/tasks/s1`), { dueDate: 'mañana' }));
    await assertFails(updateDoc(doc(A(), `${P}/tasks/s1`), { authorUid: 'b' }));
    await assertFails(setDoc(doc(B(), `${P}/tasks/s2`), { ...t, authorUid: 'a' }));  // autoría falsa
  });
  test('horarios y ajustes: solo miembros, campos válidos', async () => {
    const wk = { week: { mon: { rest: false, blocks: [] } }, updatedBy: 'a', updatedAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(A(), `${P}/schedules/b`), wk));                       // se puede editar el horario de la pareja
    await assertFails(setDoc(doc(A(), `${P}/schedules/o`), wk));                          // pero no el de un extraño
    await assertFails(setDoc(doc(A(), `${P}/schedules/a`), { ...wk, updatedBy: 'b' }));
    await assertFails(setDoc(doc(A(), `${P}/schedules/a`), { ...wk, week: { xyz: {} } }));
    await assertSucceeds(setDoc(doc(A(), `${P}/settings/uniform`), { offset: 2 }));
    await assertFails(setDoc(doc(A(), `${P}/settings/uniform`), { offset: 7 }));
    await assertFails(setDoc(doc(A(), `${P}/settings/otro`), { offset: 1 }));
    await assertFails(setDoc(doc(O(), `${P}/settings/uniform`), { offset: 1 }));
  });
  test('hitos y planes', async () => {
    await assertSucceeds(setDoc(doc(A(), `${P}/milestones/h1`), { title: 'Aniversario', date: '2024-02-14', recurring: true, authorUid: 'a', createdAt: serverTimestamp() }));
    await assertFails(setDoc(doc(A(), `${P}/milestones/h2`), { title: 'x', date: '14/02/2024', recurring: true, authorUid: 'a', createdAt: serverTimestamp() }));
    await assertFails(deleteDoc(doc(B(), `${P}/milestones/h1`)));
    await assertFails(setDoc(doc(O(), `${P}/plans/p1`), { text: 'x', kind: 'Cita', authorUid: 'o', done: false, scheduledFor: null, createdAt: serverTimestamp() }));
  });
  test('diario: cada quien escribe solo su clave', async () => {
    const e = (u: string) => ({ date: '2026-11-24', entries: { [u]: { text: 'hola', updatedAt: serverTimestamp() } } });
    await assertSucceeds(setDoc(doc(A(), `${P}/diary/2026-11-24`), e('a')));
    await assertFails(setDoc(doc(B(), `${P}/diary/2026-11-25`), { ...e('a'), date: '2026-11-25' }));          // escribir la clave del otro
    await assertSucceeds(setDoc(doc(B(), `${P}/diary/2026-11-24`), e('b'), { merge: true }));                 // la propia, en el mismo día
    await assertFails(setDoc(doc(B(), `${P}/diary/2026-11-24`), { entries: { a: { text: 'falso', updatedAt: serverTimestamp() } } }, { merge: true }));
    await assertFails(setDoc(doc(O(), `${P}/diary/2026-11-26`), { ...e('o'), date: '2026-11-26' }));
  });
  test('tareas privadas: la pareja no las ve', async () => {
    await assertSucceeds(setDoc(doc(A(), `${P}/tasks/t1`), { authorUid: 'a', description: 'secreto', dueDate: null, isShared: false, done: false, createdAt: serverTimestamp() }));
    await assertFails(getDoc(doc(B(), `${P}/tasks/t1`)));
    await assertSucceeds(getDoc(doc(A(), `${P}/tasks/t1`)));
  });
  test('colecciones heredadas o desconocidas: denegadas', async () => {
    await assertFails(setDoc(doc(A(), `${P}/system/reminders`), { x: 1 }));
    await assertFails(getDoc(doc(A(), 'rateLimits/join_a')));
    await assertFails(setDoc(doc(A(), `${P}/capsule/x`), { authorUid: 'a' }));
  });
});

describe('espacio personal', () => {
  test('solo su titular verificado puede crear, leer y borrar tareas privadas, incluso estando vinculado', async () => {
    const path = 'personal/a/tasks/t1';
    const task = { authorUid: 'a', description: 'Privada', dueDate: null, isShared: false, done: false, createdAt: serverTimestamp() };
    await assertSucceeds(setDoc(doc(A(), path), task));
    await assertSucceeds(getDocs(collection(A(), 'personal/a/tasks')));
    await assertFails(getDoc(doc(B(), path)));
    await assertFails(getDocs(collection(B(), 'personal/a/tasks')));
    await assertFails(getDoc(doc(as('a', false), path)));
    await assertFails(setDoc(doc(B(), path), task));
    await assertFails(setDoc(doc(A(), 'personal/a/tasks/t2'), { ...task, isShared: true }));
    await assertFails(setDoc(doc(A(), 'personal/a/messages/m1'), msg()));
    await assertFails(setDoc(doc(A(), 'unknown/a/tasks/t1'), task));
    await assertSucceeds(deleteDoc(doc(A(), path)));
  });
  test('una cápsula en el espacio privado sigue aislada y no impide limpiar la cuenta', async () => {
    const db = A(), b = writeBatch(db), at = FUTURE();
    b.set(doc(db, 'personal/a/capsules/c1'), { authorUid: 'a', unlockDate: at, createdAt: serverTimestamp() });
    b.set(doc(db, 'personal/a/capsuleBodies/c1'), { authorUid: 'a', unlockDate: at, text: 'Privada', createdAt: serverTimestamp() });
    await assertSucceeds(b.commit());
    await assertFails(getDoc(doc(B(), 'personal/a/capsules/c1')));
    await assertFails(getDoc(doc(B(), 'personal/a/capsuleBodies/c1')));
    await assertSucceeds(getDocs(collection(db, 'personal/a/capsuleBodies')));
  });
  test('tras cerrar no hay nuevas escrituras compartidas; al salir se termina el acceso sin borrar datos privados', async () => {
    const db = A(), task = doc(db, 'personal/a/tasks/t1');
    await assertSucceeds(setDoc(task, { authorUid: 'a', description: 'Privada', dueDate: null, isShared: false, done: false, createdAt: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(db, `${P}/messages/m1`), msg()));
    await assertSucceeds(updateDoc(doc(db, P), { closed: true, closedBy: 'a' }));
    await assertFails(setDoc(doc(db, `${P}/messages/m2`), msg()));
    await assertSucceeds(updateDoc(doc(db, 'users/a'), { coupleId: null }));
    await assertFails(getDoc(doc(db, `${P}/messages/m1`)));
    await assertFails(getDoc(doc(db, P)));
    await assertSucceeds(getDoc(task));
  });
});

test('cancelar una invitación sola invalida el código y permite crear otra sin borrar el espacio personal', async () => {
  const db = as('w');
  const id = 'WAITING234';
  const pair = doc(db, 'couples', id);
  const profile = doc(db, 'users', 'w');
  const task = doc(db, 'personal/w/tasks/keep');
  await assertSucceeds(setDoc(task, {
    authorUid: 'w', description: 'Conservar', dueDate: null, isShared: false, done: false, createdAt: serverTimestamp(),
  }));
  await assertSucceeds(updateDoc(pair, { closed: true, closedBy: 'w' }));
  const n = N();
  const join = writeBatch(n);
  join.update(doc(n, 'couples', id), { members: ['w', 'n'] });
  join.update(doc(n, 'users', 'n'), { coupleId: id });
  await assertFails(join.commit());
  await assertSucceeds(updateDoc(pair, { cleanupDone: arrayUnion('w') }));
  await assertSucceeds(deleteDoc(pair));
  await assertSucceeds(updateDoc(profile, { coupleId: null }));
  await assertSucceeds(getDoc(task));
  const next = writeBatch(db);
  next.set(doc(db, 'couples', 'QRSTUVWXY2'), { members: ['w'], createdAt: serverTimestamp() });
  next.update(profile, { coupleId: 'QRSTUVWXY2' });
  await assertSucceeds(next.commit());
});

test('bloquear requiere cerrar un vínculo real y bloquea nuevas invitaciones en ambos sentidos', async () => {
  const a = A(), b = B();
  const block = doc(a, 'users/a/blocked/b');
  const details = { coupleId: C, createdAt: serverTimestamp() };
  await assertFails(setDoc(block, details));
  const batch = writeBatch(a);
  batch.update(doc(a, P), { closed: true, closedBy: 'a' });
  batch.set(block, details);
  await assertSucceeds(batch.commit());
  await assertFails(getDoc(doc(b, 'users/a/blocked/b')));
  await assertSucceeds(updateDoc(doc(a, 'users/a'), { coupleId: null }));
  await assertSucceeds(updateDoc(doc(b, 'users/b'), { coupleId: null }));
  for (const [owner, ouid, guest, guid, cid] of [[a, 'a', b, 'b', 'QRSTUVWXY2'], [b, 'b', a, 'a', 'QRSTUVWXY3']] as const) {
    const create = writeBatch(owner);
    create.set(doc(owner, 'couples', cid), { members: [ouid], createdAt: serverTimestamp() });
    create.update(doc(owner, 'users', ouid), { coupleId: cid });
    await assertSucceeds(create.commit());
    const join = writeBatch(guest);
    join.update(doc(guest, 'couples', cid), { members: [ouid, guid] });
    join.update(doc(guest, 'users', guid), { coupleId: cid });
    await assertFails(join.commit());
    await assertSucceeds(updateDoc(doc(owner, 'couples', cid), { closed: true, closedBy: ouid }));
    await assertSucceeds(updateDoc(doc(owner, 'users', ouid), { coupleId: null }));
  }
  await assertSucceeds(deleteDoc(block));
});

test('reportes: solo la cuenta vinculada registra un mensaje recibido y no puede falsificar el texto', async () => {
  const a = A(), b = B(), o = O();
  await assertSucceeds(setDoc(doc(a, `${P}/messages/m1`), msg()));
  const details = { coupleId: C, reportedUid: 'a', messageId: 'm1', messageText: 'hola', createdAt: serverTimestamp() };
  await assertFails(setDoc(doc(b, `safetyReports/b/items/${C}-m1`), { ...details, messageText: 'texto inventado' }));
  await assertFails(setDoc(doc(o, `safetyReports/o/items/${C}-m1`), details));
  const good = doc(b, `safetyReports/b/items/${C}-m1`);
  await assertSucceeds(setDoc(good, details));
  await assertFails(getDoc(doc(a, `safetyReports/b/items/${C}-m1`)));
  await assertSucceeds(deleteDoc(good));
});
