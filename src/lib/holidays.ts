import { getHolidaysByYear } from 'colombian-holidays/getHolidaysByYear';

const cache = new Map<number, Record<string, string>>();

/** Festivos de Colombia (Ley Emiliani aplicada) como { 'YYYY-MM-DD': nombre }. */
export function holidaysOf(year: number): Record<string, string> {
  let r = cache.get(year);
  if (!r) {
    r = {};
    for (const h of getHolidaysByYear(year)) {
      const n: unknown = h.name; // v7 devuelve string; versiones previas { es, en }
      r[h.celebrationDate] = typeof n === 'string' ? n : (n as { es: string }).es;
    }
    cache.set(year, r);
  }
  return r;
}
export const holidayName = (key: string): string | undefined => holidaysOf(+key.slice(0, 4))[key];
