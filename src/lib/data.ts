import { Timestamp, limit, orderBy, query, where } from 'firebase/firestore';
import { useMemo } from 'react';
import { useWorkspace } from './couple';
import { Doc, useQuery } from './db';
import { PlacedTree, Tree, toPlaced } from './forest';

export type Task = { authorUid: string; description: string; dueDate: string | null; isShared: boolean; done: boolean };
export type Milestone = { title: string; date: string; recurring: boolean };
export type Message = { fromUid: string; toUid: string; text: string; kind: 'text' | 'pulse'; createdAt?: { toMillis(): number } | null };

/** Compartidas (ambos) + privadas propias; dos queries porque las rules lo exigen. */
export function useTasks() {
  const { col, uid } = useWorkspace();
  const a = useQuery<Task>(useMemo(() => query(col('tasks'), where('isShared', '==', true)), [col]));
  const b = useQuery<Task>(useMemo(() => query(col('tasks'), where('authorUid', '==', uid)), [col, uid]));
  const data = useMemo(() => {
    const m = new Map<string, Doc<Task>>();
    [...a.data, ...b.data].forEach((t) => m.set(t.id, t));
    return [...m.values()].sort((x, y) => (x.dueDate ?? '9999').localeCompare(y.dueDate ?? '9999'));
  }, [a.data, b.data]);
  const valid = useMemo(() => data.filter((t) => typeof t.description === 'string' && typeof t.done === 'boolean'), [data]);
  return { data: valid, loading: a.loading || b.loading };
}

export const useMilestones = () => {
  const { col } = useWorkspace();
  const q = useQuery<Milestone>(useMemo(() => query(col('milestones'), orderBy('date', 'asc')), [col]));
  const data = useMemo(() => q.data.filter((m) => typeof m.title === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.date)), [q.data]);
  return { data, loading: q.loading };
};

export function useForest() {
  const { col } = useWorkspace();
  const { data, loading } = useQuery<Tree>(useMemo(() => col('forest'), [col]));
  const trees = useMemo(() => data.map(toPlaced).filter((t): t is PlacedTree => t !== null), [data]);
  return { trees, loading };
}

export type CapsuleMeta = { authorUid: string; unlockDate: Timestamp };
/** Metadatos de cápsulas (sin contenido): los ven ambos; el texto vive en capsuleBodies, protegido por las reglas. */
export const useCapsules = () => {
  const { col } = useWorkspace();
  const q = useQuery<CapsuleMeta>(useMemo(() => query(col('capsules'), orderBy('unlockDate', 'desc')), [col]));
  const data = useMemo(() => q.data.filter((c) => typeof c.authorUid === 'string' && typeof c.unlockDate?.toMillis === 'function'), [q.data]);
  return { data, loading: q.loading };
};

export const useLastMessage = () => {
  const { col } = useWorkspace();
  const { data } = useQuery<Message>(useMemo(() => query(col('messages'), orderBy('createdAt', 'desc'), limit(1)), [col]));
  return data[0];
};
