import type { Persistence } from 'firebase/auth';

declare module 'firebase/auth' {
  // The public type map resolves the browser entry; Metro resolves Firebase Auth's native entry.
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<unknown>;
    removeItem(key: string): Promise<unknown>;
  }): Persistence;
}
