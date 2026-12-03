import { useSyncExternalStore } from 'react';

// Estado de proceso (no persistente) para evitar condiciones de carrera en registro, desvinculación y borrado de cuenta.
export const flags = { deleting: false, registering: false, signingOut: false };

let unlinking = false;
let unlinkError = '';
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export const setUnlinking = (v: boolean) => { unlinking = v; emit(); };
/** Mientras desvincula, la app muestra un indicador; si falla, el error se guarda aquí porque las pantallas se remontan. */
export const setUnlinkError = (m: string) => { unlinkError = m; emit(); };
export const useUnlinking = () => useSyncExternalStore(subscribe, () => unlinking);
export const useUnlinkError = () => useSyncExternalStore(subscribe, () => unlinkError);
