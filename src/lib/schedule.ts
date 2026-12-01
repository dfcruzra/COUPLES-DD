import { DAYS, DayId } from './time';

export type Block = { start: string; end: string; label: string };
export type DaySched = { rest: boolean; blocks: Block[] };
export type Week = Record<DayId, DaySched>;

export const emptyWeek = (): Week => Object.fromEntries(DAYS.map((d) => [d, { rest: false, blocks: [] }])) as unknown as Week;
export const normalizeWeek = (w?: Partial<Week> | null): Week => {
  const e = emptyWeek();
  for (const d of DAYS) { const s = w?.[d]; if (s) e[d] = { rest: !!s.rest, blocks: s.blocks ?? [] }; }
  return e;
};
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const fmtTime = (t: string) => { const d = t.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d; };
export const summary = (w: Week | undefined, d: DayId) => {
  const s = w?.[d];
  if (!s) return 'Sin horario';
  if (s.rest) return 'Descanso 🌿';
  return s.blocks.length ? s.blocks.map((b) => `${b.label ? b.label + ' ' : ''}${b.start}–${b.end}`).join(', ') : 'Sin horario';
};
