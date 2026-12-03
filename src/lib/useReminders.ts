import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useWorkspace } from './couple';
import { useCapsules, useMilestones, useTasks } from './data';
import { auth } from './firebase';
import { flags } from './flags';
import { holidayName } from './holidays';
import { applyReminders } from './notify';
import { usePrefs } from './prefs';
import { planReminders } from './reminders';
import { todayKey } from './time';

/** Mantiene sincronizados los recordatorios locales con horarios, tareas, hitos y cápsulas (con debounce). */
export function useReminders() {
  const { uid, partnerUid, schedules, offset, nameOf } = useWorkspace();
  const tasks = useTasks().data;
  const milestones = useMilestones().data;
  const capsules = useCapsules().data;
  const { prefs, loaded } = usePrefs();
  const [day, setDay] = useState(todayKey);
  useEffect(() => { const s = AppState.addEventListener('change', (st) => st === 'active' && setDay(todayKey())); return () => s.remove(); }, []);
  const partnerName = partnerUid ? nameOf(partnerUid) : '';

  const input = useMemo(() => ({
    uid, partnerUid, partnerName, offset, schedules, prefs,
    tasks: tasks.map((t) => ({ id: t.id, description: t.description, dueDate: t.dueDate, done: t.done })),
    milestones: milestones.map((m) => ({ id: m.id, title: m.title, date: m.date, recurring: m.recurring })),
    capsules: capsules.map((c) => ({ id: c.id, authorUid: c.authorUid, unlockMs: c.unlockDate.toMillis() })),
  }), [uid, partnerUid, partnerName, offset, schedules, prefs, tasks, milestones, capsules]);
  // `day` fuerza recalcular la ventana de 7 días cuando la app vuelve a primer plano en otro día.
  const stamp = `${day}|${loaded}`;

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      if (!flags.signingOut && auth.currentUser?.uid === input.uid) {
        applyReminders(planReminders({ ...input, now: Date.now(), holiday: holidayName })).catch(console.warn);
      }
    }, 1500);
    return () => clearTimeout(t);
  }, [input, stamp, loaded]);
}
