import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type Prefs = { daily: boolean; morning: boolean; night: boolean; blocks: boolean; tasks: boolean; milestones: boolean; capsules: boolean };
export const defaultPrefs: Prefs = { daily: true, morning: true, night: true, blocks: true, tasks: true, milestones: true, capsules: true };
export const PREF_LABELS: Record<keyof Prefs, string> = {
  daily: 'Mensaje del día (12:00)', morning: 'Resumen de la mañana (6:30)', night: 'Aviso nocturno de mañana (20:00)',
  blocks: 'Recordar mis turnos (10 min antes)', tasks: 'Tareas con fecha (8:00)', milestones: 'Hitos y aniversarios (9:00)', capsules: 'Cápsulas que se abren',
};

const KEY = 'nido:prefs:v1';
let state = { prefs: defaultPrefs, loaded: false };
let started = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function start() {
  if (started) return;
  started = true;
  AsyncStorage.getItem(KEY)
    .then((raw) => { if (raw) state = { prefs: { ...defaultPrefs, ...JSON.parse(raw) }, loaded: true }; else state = { ...state, loaded: true }; })
    .catch(() => { state = { ...state, loaded: true }; })
    .finally(emit);
}

export const usePrefs = () => {
  start();
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state);
};

export async function setPref<K extends keyof Prefs>(k: K, v: boolean) {
  state = { prefs: { ...state.prefs, [k]: v }, loaded: true };
  emit();
  await AsyncStorage.setItem(KEY, JSON.stringify(state.prefs)).catch(console.warn);
}
