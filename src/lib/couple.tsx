import { CollectionReference, DocumentReference, collection, doc, onSnapshot } from 'firebase/firestore';
import { ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Profile, useAuth } from './auth';
import { db } from './firebase';
import { pushTo } from './notify';
import { Week, normalizeWeek } from './schedule';

type Ctx = {
  personal: boolean; id: string; uid: string; members: string[]; partnerUid: string; inviteCode: string; ready: boolean;
  me?: Profile; partner?: Profile; offset: number; schedules: Record<string, Week | undefined>;
  closed: boolean; closedBy: string; gone: boolean; failed: boolean; retry: () => void; notifyPartner: (title: string, body: string, route: string) => void;
  col: (name: string) => CollectionReference; ref: (...path: string[]) => DocumentReference; nameOf: (uid: string) => string;
};
const EMPTY_TOKENS: string[] = [];
const Workspace = createContext<Ctx>(null!);
const Pair = createContext<Ctx | null>(null);
export const useWorkspace = () => useContext(Workspace);
export const usePair = () => useContext(Pair);

export function PersonalProvider({ uid, profile, children }: { uid: string; profile: Profile; children: ReactNode }) {
  const [offset, setOffset] = useState(0);
  const [schedules, setSchedules] = useState<Record<string, Week | undefined>>({});
  const col = useCallback((n: string) => collection(db, 'personal', uid, n), [uid]);
  const ref = useCallback((...p: string[]) => doc(db, 'personal', uid, ...p), [uid]);
  useEffect(() => onSnapshot(ref('settings', 'uniform'), (s) => setOffset(s.data()?.offset ?? 0), console.warn), [ref]);
  useEffect(() => onSnapshot(ref('schedules', uid), (s) => {
    setSchedules({ [uid]: normalizeWeek(s.data()?.week) });
  }, console.warn), [ref, uid]);
  const value = useMemo<Ctx>(() => ({
    personal: true, id: uid, uid, members: [uid], partnerUid: '', inviteCode: '', ready: true,
    closed: false, closedBy: '', gone: false, failed: false, retry: () => {}, notifyPartner: () => {},
    me: profile, offset, schedules, col, ref, nameOf: () => 'Tú',
  }), [uid, profile, offset, schedules, col, ref]);
  return <Workspace.Provider value={value}>{children}</Workspace.Provider>;
}

export function CoupleProvider({ id, children }: { id: string; children: ReactNode }) {
  const { user, profile } = useAuth();
  const uid = user!.uid;
  const [members, setMembers] = useState<string[]>([]);
  const [inviteCode, setInviteCode] = useState('');
  const [ready, setReady] = useState(false);
  const [people, setPeople] = useState<Record<string, Profile | undefined>>({});
  const [offset, setOffset] = useState(0);
  const [schedules, setSchedules] = useState<Record<string, Week | undefined>>({});
  const [info, setInfo] = useState({ closed: false, closedBy: '', gone: false, failed: false });
  const [generation, setGeneration] = useState(0);
  const retry = useCallback(() => { setReady(false); setGeneration((n) => n + 1); }, []);
  const [tokenState, setTokenState] = useState<{ uid: string; tokens: string[] }>({ uid: '', tokens: [] });

  useEffect(() => onSnapshot(doc(db, 'couples', id), { includeMetadataChanges: true },
    (s) => {
      if (s.metadata.hasPendingWrites || (!s.exists() && s.metadata.fromCache)) return;
      const d = s.data();
      setMembers(d?.members ?? []); setInviteCode(id); setReady(true);
      setInfo({ closed: !!d?.closed, closedBy: d?.closedBy ?? '', gone: !s.exists() && !s.metadata.fromCache, failed: false });
    },
    // permission-denied = el documento ya no existe (las reglas no pueden evaluar `members`) o perdí acceso.
    (e) => {
      setInfo((i) => ({ ...i, gone: e.code === 'permission-denied', failed: e.code !== 'permission-denied' }));
      setReady(true);
    }), [id, generation]);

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
  const notifyPartner = useCallback((_title: string, _body: string, route: string) => { void pushTo(tokens, route); }, [tokens]);
  const partner = people[partnerUid];
  const value = useMemo<Ctx>(() => ({
    personal: false, id, uid, members, partnerUid, inviteCode, ready, retry, ...info, notifyPartner, me, partner, offset, schedules, col, ref, nameOf,
  }), [id, uid, members, partnerUid, inviteCode, ready, retry, info, notifyPartner, me, partner, offset, schedules, col, ref, nameOf]);
  return <Pair.Provider value={value}><Workspace.Provider value={value}>{children}</Workspace.Provider></Pair.Provider>;
}
