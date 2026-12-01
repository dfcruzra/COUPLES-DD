import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { ReactNode, createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from './firebase';
import { flags } from './flags';

export type Profile = { displayName: string; coupleId: string | null; calmMode: boolean };
type Ctx = { user: User | null; verified: boolean; profile: Profile | null; loading: boolean; refresh: () => Promise<boolean> };

const C = createContext<Ctx>(null!);
export const useAuth = () => useContext(C);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [verified, setVerified] = useState(false);
  const [ps, setPs] = useState<{ uid: string; profile: Profile | null } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u); setVerified(!!u?.emailVerified); setLoading(false);
  }), []);

  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(db, 'users', uid),
      (s) => {
        setPs({ uid, profile: s.exists() ? (s.data() as Profile) : null });
        // Si el registro se cortó entre crear la cuenta y guardar el perfil, lo recreamos (si no, la app quedaría cargando).
        const u = auth.currentUser;
        if (!s.exists() && !s.metadata.fromCache && !flags.deleting && !flags.registering && u?.uid === uid) {
          setDoc(doc(db, 'users', uid), {
            displayName: u.displayName || u.email?.split('@')[0] || 'Yo', coupleId: null, calmMode: false, createdAt: serverTimestamp(),
          }).catch(console.warn);
        }
      },
      (e) => console.warn(e));
  }, [uid]);
  const profile = ps && ps.uid === uid ? ps.profile : null;

  // reload + token nuevo: las reglas de Firestore leen el claim email_verified del ID token
  const refresh = async () => {
    const u = auth.currentUser;
    if (!u) return false;
    await u.reload();
    await u.getIdToken(true);
    setVerified(u.emailVerified);
    return u.emailVerified;
  };

  return <C.Provider value={{ user, verified, profile, loading, refresh }}>{children}</C.Provider>;
}
