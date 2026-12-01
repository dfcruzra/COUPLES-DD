import { CollectionReference, DocumentReference, collection, doc, onSnapshot } from 'firebase/firestore';
import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Profile, useAuth } from './auth';
import { db } from './firebase';
import { pushTo } from './notify';
import { Week, normalizeWeek } from './schedule';

type Ctx = {
  id: string; uid: string; members: string[]; partnerUid: string; inviteCode: string; ready: boolean;
  me?: Profile; partner?: Profile; offset: number; schedules: Record<string, Week | undefined>;
  closed: boolean; closedBy: string; gone: boolean; notifyPartner: (title: string, body: string, route: string) => void;
  col: (name: string) => CollectionReference; ref: (...path: string[]) => DocumentReference; nameOf: (uid: string) => string;
};
const EMPTY_TOKENS: string[] = [];
const C = createContext<Ctx>(null!);
export const useCouple = () => useContext(C);

export function CoupleProvider({ id, children }: { id: string; children: ReactNode }) {
  const { user, profile } = useAuth();
  const uid = user!.uid;
  const [members, setMembers] = useState<string[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [ready, setReady] = useState(false);
  const [people, setPeople] = useState<Record<string, Profile | undefined>>({});
  const [offset, setOffset] = useState(0);
  const [schedules, setSchedules] = useState<Record<string, Week | undefined>>({});
  const [info, setInfo] = useState({ closed: false, closedBy: '', gone: false });
  const [tokenState, setTokenState] = useState<{ uid: string; tokens: string[] }>({ uid: '', tokens: [] });

  useEffect(() => onSnapshot(doc(db, 'couples', id),
    (s) => {
      const d = s.data();
      setMembers(d?.members ?? []); setInviteCode(id); setReady(true);
      setInfo({ closed: !!d?.closed, closedBy: d?.closedBy ?? '', gone: !s.exists() && !s.metadata.fromCache });
    },
    // permission-denied = el documento ya no existe (las reglas no pueden evaluar `members`) o perdí acceso.
    (e) => { console.warn(e); setInfo((i) => ({ ...i, gone: true })); setReady(true); }), [id]);

  const memberKey = members.join(',');
  useEffect(() => {
    const off = memberKey.split(',').filter(Boolean).map((m) => onSnapshot(doc(db, 'users', m),
      (s) => setPeople((p) => ({ ...p, [m]: s.data() as Profile | undefined })), console.warn));
    return () => off.forEach((f) => f());
  }, [memberKey]);

  useEffect(() => onSnapshot(doc(db, 'couples', id, 'settings', 'uniform'), (s) => setOffset(s.data()?.offset ?? 0), console.warn), [id]);

  useEffect(() => onSnapshot(collection(db, 'couples', id, 'schedules'), (s) => {
    const r: Record<string, Week> = {};
    s.docs.forEach((d) => { r[d.id] = normalizeWeek(d.data().week); });
    setSchedules(r);
  }, console.warn), [id]);

  const partnerUid = members.find((m) => m !== uid) ?? '';
  useEffect(() => {
    if (!partnerUid) return;
    return onSnapshot(doc(db, 'couples', id, 'devices', partnerUid),
      (s) => setTokenState({ uid: partnerUid, tokens: (s.data()?.tokens as string[] | undefined) ?? [] }),
      () => setTokenState({ uid: partnerUid, tokens: [] }));
  }, [id, partnerUid]);
  const tokens = tokenState.uid === partnerUid ? tokenState.tokens : EMPTY_TOKENS;
  const me = people[uid] ?? profile ?? undefined;
  const nameOf = useCallback((u: string) => (u === uid ? 'Tú' : people[u]?.displayName ?? 'Tu pareja'), [uid, people]);
  const col = useCallback((n: string) => collection(db, 'couples', id, n), [id]);
  const ref = useCallback((...p: string[]) => doc(db, 'couples', id, ...p), [id]);
  const notifyPartner = useCallback((t: string, b: string, r: string) => { pushTo(tokens, t, b, r); }, [tokens]);
  const partner = people[partnerUid];
  const value = useMemo<Ctx>(() => ({
    id, uid, members, partnerUid, inviteCode, ready, ...info, notifyPartner, me, partner, offset, schedules, col, ref, nameOf,
  }), [id, uid, members, partnerUid, inviteCode, ready, info, notifyPartner, me, partner, offset, schedules, col, ref, nameOf]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
