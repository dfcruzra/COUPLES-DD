import { addDoc, deleteDoc, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { DateField } from '../../components/Dates';
import { Btn, Card, Chip, Empty, Err, H2, Input, Loading, Muted, P, Row, Screen, c, useAsync } from '../../components/ui';
import { useWorkspace } from '../../lib/couple';
import { useQuery } from '../../lib/db';
import { fmtLong, todayKey } from '../../lib/time';

type Memory = { date: string; title?: string; description?: string; authorUid: string };

export default function Memories() {
  const { uid, col, ref, nameOf } = useWorkspace();
  const [asc, setAsc] = useState(false);
  const { data, loading } = useQuery<Memory>(useMemo(() => query(col('memories'), orderBy('date', asc ? 'asc' : 'desc')), [col, asc]));
  const [date, setDate] = useState<string | null>(todayKey());
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const { busy, err, run } = useAsync();
  const add = () => run(async () => {
    await addDoc(col('memories'), { date: date ?? todayKey(), title: title.trim(), description: desc.trim(), authorUid: uid, createdAt: serverTimestamp() });
    setTitle(''); setDesc('');
  });
  const del = (id: string) => Alert.alert('Eliminar recuerdo', '¿Seguro?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => deleteDoc(ref('memories', id)).catch(console.warn) },
  ]);
  return (
    <Screen scroll noTop>
      <Card>
        <DateField label="Fecha del recuerdo" value={date} onChange={setDate} />
        <Input placeholder="Título (nuestra primera cita…)" autoCapitalize="sentences" maxLength={80} value={title} onChangeText={setTitle} />
        <Input placeholder="Cuéntalo con tus palabras" autoCapitalize="sentences" multiline maxLength={2000} style={{ minHeight: 110 }} value={desc} onChangeText={setDesc} />
        <Err>{err}</Err>
        <Btn label="Guardar recuerdo 📖" busy={busy} disabled={!date || !title.trim()} onPress={add} />
      </Card>
      <Row>
        <Chip label="Recientes primero" active={!asc} color={c.mist} onPress={() => setAsc(false)} />
        <Chip label="Más antiguos primero" active={asc} color={c.mist} onPress={() => setAsc(true)} />
      </Row>
      {loading ? <Loading /> : data.length === 0 ? <Empty>Aún no hay recuerdos. Escribe el primero ✨</Empty> : null}
      {data.map((m) => (
        <Card key={m.id}>
          <H2>{m.title || 'Recuerdo'}</H2>
          <Muted>{fmtLong(m.date)} · {nameOf(m.authorUid)}</Muted>
          {m.description ? <P>{m.description}</P> : null}
          {m.authorUid === uid ? <Btn kind="ghost" label="Eliminar" onPress={() => del(m.id)} /> : null}
        </Card>
      ))}
    </Screen>
  );
}
