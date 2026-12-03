import { deepEqual, equal, rejects } from 'node:assert/strict';
import { test } from 'node:test';
import { createSessionEnder } from '../src/lib/endSession';

test('sin pareja no consulta ni espera la revocación remota', async () => {
  const events: string[] = [];
  const { end } = createSessionEnder({
    revoke: async () => { events.push('revoke'); },
    signOut: async () => { events.push('logout'); },
    cleanup: [() => { events.push('reminders'); }, () => { events.push('widget'); }],
    report: () => {},
  });
  await end();
  deepEqual(events, ['logout', 'reminders', 'widget']);
});

test('una revocación suspendida no bloquea la salida y el doble toque no duplica el cierre', async () => {
  let revocations = 0, logouts = 0;
  const { end, isEnding } = createSessionEnder({
    revoke: () => { revocations++; return new Promise<void>(() => {}); },
    signOut: async () => { logouts++; },
    cleanup: [],
    report: () => {},
    timeoutMs: 5,
  });
  const first = end('id');
  equal(end('id'), first);
  equal(isEnding(), true);
  await first;
  equal(revocations, 1);
  equal(logouts, 1);
  equal(isEnding(), false);
});

test('los errores secundarios no bloquean el cierre; un error de Auth se propaga y permite reintentar', async () => {
  const errors: unknown[] = [];
  let attempts = 0;
  const { end } = createSessionEnder({
    revoke: async () => { throw new Error('offline'); },
    signOut: async () => { if (++attempts === 1) throw new Error('Auth'); },
    cleanup: [() => { throw new Error('widget'); }],
    report: (error) => { errors.push((error as Error).message); },
  });
  await rejects(end('id'), /Auth/);
  await end('id');
  deepEqual(errors, ['offline', 'offline', 'widget']);
});

test('la restauración, verificación y salida habilitan solo el grupo actual', async () => {
  const { getAuthRoute } = await import('../src/lib/authRoute');
  equal(getAuthRoute(true, false, false), 'loading');
  equal(getAuthRoute(false, true, false), 'verify');
  equal(getAuthRoute(false, true, true), 'app');
  equal(getAuthRoute(false, false, true), 'guest');
});
