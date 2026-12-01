import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CODE_RE, makeInviteCode } from '../src/lib/invite';
import { defaultPrefs } from '../src/lib/prefs';
import { HORIZON_DAYS, MAX_SCHEDULED, planReminders, type PlanInput } from '../src/lib/reminders';
import { emptyWeek } from '../src/lib/schedule';
import { COLS, ROWS, TREES, parseTreeId, toPlaced, treeId } from '../src/lib/forest';
import { getHolidaysByYear } from 'colombian-holidays/getHolidaysByYear';
import { addDays, dayId, dayNumber, monthGrid, nextAnnual, startOfDay, todayKey } from '../src/lib/time';
import { UNIFORMS, offsetFor, uniformFor, uniformIndex } from '../src/lib/uniform';

test('hora de Bogotá (UTC-5) define el día', () => {
  assert.equal(todayKey(new Date('2026-11-24T04:59:00Z')), '2026-11-23');
  assert.equal(todayKey(new Date('2026-11-24T05:00:00Z')), '2026-11-24');
  assert.equal(startOfDay('2026-11-24').toISOString(), '2026-11-24T05:00:00.000Z');
});

test('calendario: día de la semana, meses y aniversarios', () => {
  assert.equal(dayId('2026-11-23'), 'mon');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  const g = monthGrid(2026, 10);
  assert.equal(g.length, 6);
  assert.equal(g[0].indexOf('2026-11-01'), 6);
  assert.equal(nextAnnual('2024-03-10', '2026-03-10'), '2026-03-10');
  assert.equal(nextAnnual('2024-03-10', '2026-03-11'), '2027-03-10');
});

test('ciclo de uniformes: Rojo→Verde→Amarillo continuo, sin pausas', () => {
  const names = UNIFORMS.map((u) => u.name);
  assert.deepEqual(names, ['Rojo', 'Verde', 'Amarillo']);
  let k = '2026-01-01';
  for (let i = 0; i < 1100; i++) {
    const next = addDays(k, 1);
    assert.equal(uniformIndex(next), (uniformIndex(k) + 1) % 3, `rompe en ${next}`);
    k = next;
  }
  assert.equal(uniformFor('1970-01-01').name, 'Rojo'); // día 0 → índice 0 (daysSinceEpoch % 3)
});

test('el ciclo ignora festivos y descansos', () => {
  const hol = getHolidaysByYear(2026).map((h) => h.celebrationDate);
  for (const h of hol) assert.equal(uniformIndex(addDays(h, 1)), (uniformIndex(h) + 1) % 3);
});

test('calibración: offsetFor hace que hoy sea el color elegido', () => {
  for (const key of ['2026-11-23', '2027-02-28', '2030-07-01']) for (let i = 0; i < 3; i++) {
    assert.equal(uniformIndex(key, offsetFor(key, i)), i);
  }
});

test('festivos de Colombia (Ley Emiliani)', () => {
  const h = Object.fromEntries(getHolidaysByYear(2026).map((x) => [x.celebrationDate, x.name]));
  assert.equal(h['2026-01-12'], 'Reyes Magos'); // 6-ene movido al lunes
  assert.ok(h['2026-12-25']);
  assert.equal(h['2026-01-06'], undefined);
  assert.equal(Object.keys(h).length, 19);
});

test('bosque gratuito: sin precios, un ID por casilla', () => {
  assert.equal(TREES.length, 6);
  for (const t of TREES) assert.equal('price' in t, false);
  assert.equal(treeId(3, 5), '3_5');
  assert.deepEqual(toPlaced({ id: '1_2', type: 'pino', by: 'u' }), { id: '1_2', type: 'pino', by: 'u', x: 1, y: 2 });
  assert.equal(toPlaced({ id: 'state', coins: 5 } as never), null);   // documento heredado forest/state
  assert.equal(toPlaced({ id: '4_0', type: 'pino', by: 'u' }), null);  // fuera del terreno
  assert.equal(parseTreeId(`${COLS - 1}_${ROWS - 1}`) !== null, true);
  assert.equal(parseTreeId(`${COLS}_0`), null);
  assert.equal(COLS * ROWS, 24);
});

// ---------- Fase de endurecimiento ----------
import { annualInfo } from '../src/lib/time';
import { c } from '../src/lib/theme';

import { randomBytes } from 'node:crypto';

test('código de pareja: 10 caracteres sin ambiguos, únicos y sin sesgo evidente', () => {
  const seen = new Set<string>();
  const counts: Record<string, number> = {};
  for (let i = 0; i < 3000; i++) {
    const code = makeInviteCode((n) => new Uint8Array(randomBytes(n)));
    assert.match(code, CODE_RE);
    seen.add(code);
    for (const ch of code) counts[ch] = (counts[ch] ?? 0) + 1;
  }
  assert.equal(seen.size, 3000);
  assert.equal(Object.keys(counts).length, 31);
  const vals = Object.values(counts);
  assert.ok(Math.max(...vals) / Math.min(...vals) < 1.25, 'distribución uniforme');
  // determinista: los bytes >= 248 se descartan (sin sesgo de módulo)
  let flip = 0;
  assert.equal(makeInviteCode((n) => new Uint8Array(n).map(() => (flip++ % 2 ? 255 : 0))), 'AAAAAAAAAA');
});

// ---------- Recordatorios locales ----------
const NOW = new Date('2026-11-24T13:00:00Z').getTime(); // 08:00 Bogotá, martes
const week = emptyWeek();
week.tue = { rest: false, blocks: [{ label: 'Trabajo', start: '14:00', end: '18:00' }] };
week.wed = { rest: true, blocks: [] };
const base = (o: Partial<PlanInput> = {}): PlanInput => ({
  now: NOW, uid: 'a', partnerUid: 'b', partnerName: 'Ana', offset: 0, schedules: { a: week },
  tasks: [{ id: 't1', description: 'Comprar flores', dueDate: '2026-11-25', done: false }, { id: 't2', description: 'Hecha', dueDate: '2026-11-25', done: true }],
  milestones: [{ id: 'm1', title: 'Aniversario', date: '2024-11-26', recurring: true }],
  capsules: [{ id: 'c1', authorUid: 'b', unlockMs: NOW + 3 * 86400000 }, { id: 'c2', authorUid: 'a', unlockMs: NOW + 86400000 }],
  prefs: defaultPrefs, ...o,
});

test('recordatorios: solo futuros, IDs únicos y ordenados', () => {
  const plan = planReminders(base());
  assert.ok(plan.length > 0 && plan.length <= MAX_SCHEDULED);
  assert.equal(new Set(plan.map((r) => r.id)).size, plan.length);
  for (const r of plan) assert.ok(r.at > NOW, r.id);
  for (let i = 1; i < plan.length; i++) assert.ok(plan[i].at >= plan[i - 1].at);
  assert.ok(!plan.some((r) => r.id === 'nido-am-2026-11-24')); // 06:30 de hoy ya pasó
  assert.ok(plan.some((r) => r.id === 'nido-am-2026-11-25'));
  assert.ok(plan.some((r) => r.id === 'nido-pm-2026-11-25')); // aviso de las 20:00 de hoy, sobre mañana
});

test('recordatorios: turnos, tareas, hitos y cápsulas', () => {
  const plan = planReminders(base());
  const blk = plan.find((r) => r.id === 'nido-blk-2026-11-24-0')!;
  assert.equal(new Date(blk.at).toISOString(), '2026-11-24T18:50:00.000Z'); // 13:50 Bogotá = 10 min antes de las 14:00
  assert.ok(plan.some((r) => r.id === 'nido-task-t1'));
  assert.ok(!plan.some((r) => r.id === 'nido-task-t2')); // tarea hecha
  assert.ok(plan.some((r) => r.id === 'nido-ms-m1-2026-11-26'));
  assert.ok(plan.some((r) => r.id === 'nido-cap-c1'));
  assert.ok(!plan.some((r) => r.id === 'nido-cap-c2')); // la cápsula propia no avisa a su autor
  assert.ok(!plan.some((r) => r.id.startsWith('nido-blk-2026-11-25'))); // día de descanso
});

test('recordatorios: las preferencias desactivan categorías y el horizonte es de 7 días', () => {
  const off = { daily: false, morning: false, night: false, blocks: false, tasks: false, milestones: false, capsules: false };
  assert.equal(planReminders(base({ prefs: off })).length, 0);
  const only = planReminders(base({ prefs: { ...off, daily: true } }));
  assert.ok(only.length <= HORIZON_DAYS && only.every((r) => r.id.startsWith('nido-daily-')));
  const many = planReminders(base({ capsules: Array.from({ length: 100 }, (_, i) => ({ id: `x${i}`, authorUid: 'b', unlockMs: NOW + (i + 1) * 3600000 })) }));
  assert.equal(many.length, MAX_SCHEDULED);
  assert.deepEqual(planReminders(base()), planReminders(base())); // determinista → reprogramar no duplica
});

test('hitos: contadores anuales', () => {
  assert.deepEqual(annualInfo('2024-03-10', '2026-03-10'), { next: '2026-03-10', left: 0, since: 730, years: 2 });
  const r = annualInfo('2024-03-10', '2026-03-09');
  assert.equal(r.left, 1); assert.equal(r.years, 1);
  assert.equal(annualInfo('2030-01-01', '2026-11-25').years, 0); // fecha futura
});

// ---------- Accesibilidad: contraste WCAG AA (4.5:1 texto normal) ----------
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test('contraste de la paleta cumple WCAG AA', () => {
  const surfaces = { bg: c.bg, card: c.card, rose: c.rose, sage: c.sage, mist: c.mist, peach: c.peach };
  for (const [name, s] of Object.entries(surfaces)) {
    assert.ok(ratio(c.text, s) >= 4.5, `texto sobre ${name}: ${ratio(c.text, s).toFixed(2)}`);
  }
  for (const name of ['bg', 'card', 'peach'] as const) {
    assert.ok(ratio(c.muted, surfaces[name]) >= 4.5, `secundario sobre ${name}: ${ratio(c.muted, surfaces[name]).toFixed(2)}`);
  }
  for (const name of ['bg', 'card'] as const) assert.ok(ratio(c.error, surfaces[name]) >= 4.5, `error sobre ${name}`);
});
