import { addDoc, deleteDoc, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { DateModal } from '../../components/Dates';
import { Btn, Card, Chip, Empty, Err, Input, Loading, Muted, Row, Screen, c, useAsync } from '../../components/ui';
import { useWorkspace } from '../../lib/couple';
import { useQuery } from '../../lib/db';
import { fmtLong, todayKey } from '../../lib/time';

type Plan = { text: string; kind: string; authorUid: string; done: boolean; scheduledFor?: string | null };
const KINDS = ['Cita', 'Antojo', 'Plan futuro'];

export default function Plans() {
  const { uid, col, ref, nameOf } = useWorkspace();
  const { data, loading } = useQuery<Plan>(useMemo(() => query(col('plans'), orderBy('createdAt', 'desc')), [col]));
  const [text, setText] = useState('');
  const [kind, setKind] = useState(KINDS[0]);
  const [sched, setSched] = useState<(Plan & { id: string }) | null>(null);
  const { busy, err, run } = useAsync();
  const agendar = (p: Plan & { id: string }, k: string) => run(async () => {
    await addDoc(col('tasks'), { authorUid: uid, description: `${p.kind}: ${p.text}`, dueDate: k, isShared: true, done: false, createdAt: serverTimestamp() });
    await updateDoc(ref('plans', p.id), { scheduledFor: k });
  });
  return (
    <Screen scroll noTop>
      <Card>
        <Row style={{ flexWrap: 'wrap' }}>{KINDS.map((k) => <Chip key={k} label={k} active={kind === k} color={c.sage} onPress={() => setKind(k)} />)}</Row>
        <Input placeholder="Una idea, antojo o plan…" autoCapitalize="sentences" value={text} onChangeText={setText} />
        <Err>{err}</Err>
        <Btn label="Guardar en el buzón" busy={busy} disabled={!text.trim()}
          onPress={() => run(async () => { await addDoc(col('plans'), { text: text.trim(), kind, authorUid: uid, done: false, scheduledFor: null, createdAt: serverTimestamp() }); setText(''); })} />
      </Card>
      {loading ? <Loading /> : data.length === 0 ? <Empty>El buzón está vacío 💡</Empty> : null}
      {data.map((p) => (
        <Card key={p.id}>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: p.done }} onPress={() => updateDoc(ref('plans', p.id), { done: !p.done }).catch(console.warn)}>
            <Text style={{ color: c.text, fontSize: 16, textDecorationLine: p.done ? 'line-through' : 'none' }}>{p.done ? '✅' : '💡'} {p.text}</Text>
          </Pressable>
          <Muted>{p.kind} · {nameOf(p.authorUid)}{p.scheduledFor ? ` · agendado ${fmtLong(p.scheduledFor)}` : ''}</Muted>
          <Row>
            {!p.scheduledFor ? <Btn kind="mist" label="Agendar" onPress={() => setSched(p)} /> : null}
            {p.authorUid === uid ? <Btn kind="ghost" label="Eliminar" onPress={() => deleteDoc(ref('plans', p.id)).catch(console.warn)} /> : null}
          </Row>
        </Card>
      ))}
      <DateModal visible={!!sched} minKey={todayKey()} onClose={() => setSched(null)} onPick={(k) => sched && agendar(sched, k)} />
    </Screen>
  );
}
