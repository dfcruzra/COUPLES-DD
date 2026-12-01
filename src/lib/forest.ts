// Bosque gratuito: sin monedas ni precios. Cada árbol es un documento couples/{id}/forest/{x}_{y}.
// La posición vive SOLO en el ID (x 0..3, y 0..5; las reglas validan el patrón), así no se puede plantar dos veces en la misma casilla.
export const COLS = 4;
export const ROWS = 6;

export const TREES = [
  { id: 'brote', name: 'Brote', emoji: '🌱' },
  { id: 'pino', name: 'Pino', emoji: '🌲' },
  { id: 'cerezo', name: 'Cerezo', emoji: '🌸' },
  { id: 'sauce', name: 'Sauce', emoji: '🌿' },
  { id: 'magico', name: 'Árbol mágico', emoji: '✨' },
  { id: 'especial', name: 'Árbol especial', emoji: '💗' },
] as const;

export type Tree = { type: string; by: string; note?: string | null };
export type PlacedTree = Tree & { id: string; x: number; y: number };

export const treeId = (x: number, y: number) => `${x}_${y}`;
export const parseTreeId = (id: string) => {
  const m = /^(\d+)_(\d+)$/.exec(id);
  const x = m ? +m[1] : -1, y = m ? +m[2] : -1;
  return x >= 0 && x < COLS && y >= 0 && y < ROWS ? { x, y } : null;
};
/** Descarta documentos heredados (p. ej. forest/state con monedas) o malformados. */
export const toPlaced = (t: Partial<Tree> & { id: string }): PlacedTree | null => {
  const pos = parseTreeId(t.id);
  return pos && typeof t.type === 'string' ? ({ ...(t as Tree), id: t.id, ...pos }) : null;
};
