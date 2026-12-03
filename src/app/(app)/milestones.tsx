import { addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { useState } from 'react';
import { DateField } from '../../components/Dates';
import { Btn, Card, Empty, Err, H2, Input, Loading, Muted, P, Screen, Toggle, useAsync } from '../../components/ui';
import { useWorkspace } from '../../lib/couple';
import { Milestone, useMilestones } from '../../lib/data';
import { annualInfo, diffDays, fmtLong, todayKey } from '../../lib/time';

function Counter({ m }: { m: Milestone }) {
  const today = todayKey();
  if (m.recurring) {
    const { left, since, years } = annualInfo(m.date, today);
    return <><P>{left === 0 ? '🎉 ¡Es hoy!' : `Faltan ${left} días`}</P><Muted>{since >= 0 ? `${since.toLocaleString('es-CO')} días desde el inicio · ${years} año(s) cumplido(s)` : 'Aún no ocurre'}</Muted></>;
  }
  const left = diffDays(today, m.date);
  return <P>{left > 0 ? `Faltan ${left} días` : left === 0 ? '🎉 ¡Es hoy!' : `Hace ${-left} días`}</P>;
}

export default function Milestones() {
  const { col, ref, uid } = useWorkspace();
  const { data, loading } = useMilestones();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<string | null>(null);
  const [rec, setRec] = useState(true);
  const { busy, err, run } = useAsync();
  return (
    <Screen scroll noTop>
      <Card>
        <Input placeholder="Título (Aniversario, primer viaje…)" autoCapitalize="sentences" value={title} onChangeText={setTitle} />
        <DateField label="Fecha" value={date} onChange={setDate} />
        <Toggle label="Se repite cada año" value={rec} onChange={setRec} />
        <Err>{err}</Err>
        <Btn label="Agregar hito" busy={busy} disabled={!title.trim() || !date}
          onPress={() => run(async () => { await addDoc(col('milestones'), { title: title.trim(), date, recurring: rec, authorUid: uid, createdAt: serverTimestamp() }); setTitle(''); setDate(null); })} />
      </Card>
      {loading ? <Loading /> : data.length === 0 ? <Empty>Agrega su primera fecha especial 🎉</Empty> : null}
      {data.map((m) => (
        <Card key={m.id}>
          <H2>{m.title}</H2>
          <Muted>{fmtLong(m.date)}{m.recurring ? ' · anual' : ''}</Muted>
          <Counter m={m} />
          <Btn kind="ghost" label="Eliminar" onPress={() => deleteDoc(ref('milestones', m.id)).catch(console.warn)} />
        </Card>
      ))}
    </Screen>
  );
}
