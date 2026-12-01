// Colombia no tiene DST: America/Bogota = UTC-5 fijo. Sin dependencias.
export const DAY = 86400000;
export const TZ_OFFSET = -5 * 3600000;
const p2 = (n: number) => String(n).padStart(2, '0');

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type DayId = (typeof DAYS)[number];
export const DAY_LABEL: Record<DayId, string> = { mon: 'Lun', tue: 'Mar', wed: 'Mié', thu: 'Jue', fri: 'Vie', sat: 'Sáb', sun: 'Dom' };
export const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WD = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const BY_JS_DAY: DayId[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** Clave 'YYYY-MM-DD' desde un Date cuyos campos UTC representan hora de pared. */
export const keyOf = (d: Date) => `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
export const parseKey = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
export const todayKey = (now: Date = new Date()) => keyOf(new Date(now.getTime() + TZ_OFFSET));
export const addDays = (k: string, n: number) => keyOf(new Date(parseKey(k).getTime() + n * DAY));
export const dayNumber = (k: string) => Math.round(parseKey(k).getTime() / DAY);
export const diffDays = (a: string, b: string) => dayNumber(b) - dayNumber(a);
export const dayId = (k: string): DayId => BY_JS_DAY[parseKey(k).getUTCDay()];
/** Instante real (UTC) de las 00:00 en Bogotá de la clave. */
export const startOfDay = (k: string) => new Date(parseKey(k).getTime() - TZ_OFFSET);
export const nowHM = (now: Date = new Date()) => { const d = new Date(now.getTime() + TZ_OFFSET); return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; };
export const fmtLong = (k: string) => { const d = parseKey(k); return `${WD[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3).toLowerCase()} ${d.getUTCFullYear()}`; };
export const mondayOf = (k: string) => addDays(k, -((parseKey(k).getUTCDay() + 6) % 7));
export const monthNav = (y: number, m: number, delta: number) => { const t = y * 12 + m + delta; return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 }; };

/** Semanas (lunes a domingo) del mes m (0-11); null = relleno. */
export function monthGrid(y: number, m: number): (string | null)[][] {
  const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  const n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: n }, (_, i) => `${y}-${p2(m + 1)}-${p2(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** Próxima ocurrencia (>= hoy) de un evento anual. */
export function nextAnnual(k: string, today: string) {
  const [, m, d] = k.split('-').map(Number);
  let y = +today.slice(0, 4);
  let cand = keyOf(new Date(Date.UTC(y, m - 1, d)));
  if (cand < today) { y++; cand = keyOf(new Date(Date.UTC(y, m - 1, d))); }
  return cand;
}

/** Datos de un hito: próxima fecha, días que faltan, días transcurridos y años cumplidos (si es anual). */
export function annualInfo(date: string, today: string) {
  const next = nextAnnual(date, today);
  const left = diffDays(today, next);
  const since = diffDays(date, today);
  const years = since < 0 ? 0 : +next.slice(0, 4) - +date.slice(0, 4) - (left === 0 ? 0 : 1);
  return { next, left, since, years };
}
