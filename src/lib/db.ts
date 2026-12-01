import { DocumentReference, Query, onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';

export type Doc<T> = T & { id: string };

// Los resultados se etiquetan con la consulta que los produjo (`src`): al cambiar de consulta se muestra "cargando"
// sin hacer setState sincrónico dentro del efecto, y nunca se mezclan datos de una consulta con otra.
const LOADING = { data: [], loading: true } as const;
const EMPTY = { data: [], loading: false } as const;

/** `q` debe ser estable (useMemo) o null. Con null devuelve una lista vacía sin suscribirse. */
export function useQuery<T>(q: Query | null): { data: Doc<T>[]; loading: boolean } {
  const [s, set] = useState<{ src: Query | null; data: Doc<T>[] }>({ src: null, data: [] });
  useEffect(() => {
    if (!q) return;
    return onSnapshot(q,
      (snap) => set({ src: q, data: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Doc<T>) }),
      (e) => { console.warn(e); set((x) => ({ src: q, data: x.src === q ? x.data : [] })); });
  }, [q]);
  if (!q) return EMPTY as unknown as { data: Doc<T>[]; loading: boolean };
  return s.src === q ? { data: s.data, loading: false } : (LOADING as unknown as { data: Doc<T>[]; loading: boolean });
}

export function useDocData<T>(r: DocumentReference | null): { data: T | null; loading: boolean } {
  const [s, set] = useState<{ src: string | null; data: T | null }>({ src: null, data: null });
  const path = r?.path ?? null;
  useEffect(() => {
    if (!r) return;
    return onSnapshot(r,
      (snap) => set({ src: r.path, data: snap.exists() ? (snap.data() as T) : null }),
      (e) => { console.warn(e); set((x) => ({ src: r.path, data: x.src === r.path ? x.data : null })); });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `r` se recrea en cada render; la identidad del documento es su ruta
  }, [path]);
  if (!r) return { data: null, loading: false };
  return s.src === path ? { data: s.data, loading: false } : { data: null, loading: true };
}
