import { dayNumber } from './time';

export const UNIFORMS = [
  { name: 'Rojo', hex: '#E57373', emoji: '🟥' },
  { name: 'Verde', hex: '#81C784', emoji: '🟩' },
  { name: 'Amarillo', hex: '#FFD54F', emoji: '🟨' },
] as const;

const mod3 = (n: number) => ((n % 3) + 3) % 3;
/** Ciclo continuo Rojo→Verde→Amarillo: ignora descansos y festivos. offset calibra el día de inicio. */
export const uniformIndex = (key: string, offset = 0) => mod3(dayNumber(key) + offset);
export const uniformFor = (key: string, offset = 0) => UNIFORMS[uniformIndex(key, offset)];
/** offset que hace que `key` corresponda al color `idx`. */
export const offsetFor = (key: string, idx: number) => mod3(idx - dayNumber(key));
