import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { ReactNode, createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from './firebase';
import { flags } from './flags';

export type Profile = { displayName: string; coupleId: string | null; calmMode: boolean };
type Ctx = { user: User | null; verified: boolean; profile: Profile | null; profileError: string; retryProfile: () => void; loading: boolean; refresh: () => Promise<boolean> };

const C = createContext<Ctx>(null!);
export const useAuth = () => useContext(C);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [verified, setVerified] = useState(false);
  const [ps, setPs] = useState<{ uid: string; attempt: number; profile: Profile | null; error?: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u); setVerified(!!u?.emailVerified); setLoading(false);
  }), []);

  const uid = verified ? user?.uid : undefined;
  useEffect(() => {
    if (!uid) return;
    let active = true;
    const fail = (error: unknown) => {
      if (!active) return;
      console.warn('profile', error);
      setPs({ uid, attempt, profile: null, error: 'No pudimos cargar tu perfil. Revisa tu conexión y vuelve a intentarlo.' });
    };
    const timer = setTimeout(() => fail('profile timeout'), 12000);
    const off = onSnapshot(doc(db, 'users', uid), { includeMetadataChanges: true }, (s) => {
      if (s.metadata.hasPendingWrites) return;
      if (s.exists()) {
        clearTimeout(timer);
        setPs({ uid, attempt, profile: s.data() as Profile });
        return;
      }
      const u = auth.currentUser;
      if (!s.metadata.fromCache && !flags.deleting && !flags.registering && u?.uid === uid) {
        setDoc(doc(db, 'users', uid), {
          displayName: (u.displayName || u.email?.split('@')[0] || 'Yo').slice(0, 40),
          coupleId: null, calmMode: false, createdAt: serverTimestamp(),
        }).catch(fail);
      }
    }, fail);
    return () => { active = false; clearTimeout(timer); off(); };
  }, [uid, attempt]);
  const current = ps?.uid === uid && ps?.attempt === attempt ? ps : null;
  const profile = current?.profile ?? null;

  // reload + token nuevo: las reglas de Firestore leen el claim email_verified del ID token
  const refresh = async () => {
    const u = auth.currentUser;
    if (!u) return false;
    await u.reload();
    await u.getIdToken(true);
    if (auth.currentUser?.uid !== u.uid) return false;
    setVerified(u.emailVerified);
    return u.emailVerified;
  };

  return <C.Provider value={{ user, verified, profile, profileError: current?.error ?? '', retryProfile: () => setAttempt((v) => v + 1), loading, refresh }}>{children}</C.Provider>;
}
