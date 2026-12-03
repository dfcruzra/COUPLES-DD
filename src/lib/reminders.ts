import { DAILY } from './content';
import { Prefs } from './prefs';
import { TIME_RE, Week, summary } from './schedule';
import { addDays, annualInfo, dayId, dayNumber, startOfDay, todayKey } from './time';
import { uniformFor } from './uniform';

export type Reminder = { id: string; at: number; title: string; body: string; route: string };
export type PlanInput = {
  now: number; uid: string; partnerUid: string; partnerName: string; offset: number;
  schedules: Record<string, Week | undefined>;
  tasks: { id: string; description: string; dueDate: string | null; done: boolean }[];
  milestones: { id: string; title: string; date: string; recurring: boolean }[];
  capsules: { id: string; authorUid: string; unlockMs: number }[];
  prefs: Prefs;
  /** Nombre del festivo de una fecha (inyectado: así el plan es puro y testeable sin dependencias de Metro). */
  holiday?: (key: string) => string | undefined;
};

export const PREFIX = 'nido-';
export const HORIZON_DAYS = 7;
/** iOS conserva como máximo 64 notificaciones locales pendientes; dejamos margen. */
export const MAX_SCHEDULED = 60;
const MIN = 60000, H = 3600000;
const at = (key: string, hh: number, mm = 0) => startOfDay(key).getTime() + hh * H + mm * MIN;

/** Plan determinista de recordatorios locales (IDs estables → reprogramar nunca duplica). Función pura. */
export function planReminders(i: PlanInput): Reminder[] {
  const out: Reminder[] = [];
  const today = todayKey(new Date(i.now));
  const push = (r: Reminder) => { if (r.at > i.now) out.push(r); };

  for (let n = 0; n < HORIZON_DAYS; n++) {
    const key = addDays(today, n);
    const u = uniformFor(key, i.offset);
    const mine = summary(i.schedules[i.uid], dayId(key));
    const theirs = summary(i.schedules[i.partnerUid], dayId(key));
    const detail = i.partnerUid ? `Tú: ${mine} · ${i.partnerName}: ${theirs}` : `Tu horario: ${mine}`;
    const hol = i.holiday?.(key);

    if (i.prefs.daily) push({ id: `${PREFIX}daily-${key}`, at: at(key, 12), title: 'Mensaje del día 🤍', body: DAILY[dayNumber(key) % DAILY.length], route: '/' });
    if (i.prefs.morning) push({ id: `${PREFIX}am-${key}`, at: at(key, 6, 30), title: `Hoy es ${u.name} ${u.emoji}`, body: hol ? `🎉 Festivo: ${hol}\n${detail}` : detail, route: '/' });
    if (i.prefs.night) {
      const next = addDays(key, 1), un = uniformFor(next, i.offset);
      const yours = summary(i.schedules[i.uid], dayId(next));
      push({ id: `${PREFIX}pm-${next}`, at: at(key, 20), title: `Mañana: uniforme ${un.name} ${un.emoji}`, body: i.partnerUid ? `Tú: ${yours} · ${i.partnerName}: ${summary(i.schedules[i.partnerUid], dayId(next))}` : `Tu horario: ${yours}`, route: '/calendar' });
    }
    const day = i.schedules[i.uid]?.[dayId(key)];
    if (i.prefs.blocks && day && !day.rest) {
      day.blocks.slice(0, 4).forEach((b, idx) => {
        if (!TIME_RE.test(b.start)) return;
        const [hh, mm] = b.start.split(':').map(Number);
        push({ id: `${PREFIX}blk-${key}-${idx}`, at: at(key, hh, mm) - 10 * MIN, title: `${b.label || 'Turno'} a las ${b.start}`, body: `Termina a las ${b.end}`, route: '/schedule' });
      });
    }
    if (i.prefs.tasks) i.tasks.filter((t) => !t.done && t.dueDate === key).forEach((t) => push({ id: `${PREFIX}task-${t.id}`, at: at(key, 8), title: 'Tarea para hoy ✅', body: t.description.slice(0, 120), route: '/tasks' }));
    if (i.prefs.milestones) i.milestones.forEach((m) => {
      const hit = m.recurring ? annualInfo(m.date, key).left === 0 && annualInfo(m.date, key).since >= 0 : m.date === key;
      if (hit) push({ id: `${PREFIX}ms-${m.id}-${key}`, at: at(key, 9), title: `${m.title} 🎉`, body: i.partnerUid ? '¡Hoy es una fecha especial para ustedes!' : 'Hoy es una fecha especial para ti.', route: '/milestones' });
    });
  }
  // Cápsulas de la pareja que se abren (cualquier fecha futura: el plan se recorta por tiempo más abajo).
  if (i.prefs.capsules) i.capsules.filter((c) => !i.partnerUid || c.authorUid !== i.uid).forEach((c) => push({ id: `${PREFIX}cap-${c.id}`, at: c.unlockMs + MIN, title: 'Se abrió una cápsula del tiempo 💌', body: i.partnerUid ? `${i.partnerName} dejó una carta para ti` : 'Tu carta privada ya está disponible.', route: '/capsule' }));

  return out.sort((a, b) => a.at - b.at).slice(0, MAX_SCHEDULED);
}
