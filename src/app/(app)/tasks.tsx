import { addDoc, deleteDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { DateField } from '../../components/Dates';
import { Btn, Card, Empty, Err, H2, Input, Loading, Muted, Row, Screen, Toggle, c, useAsync } from '../../components/ui';
import { useWorkspace } from '../../lib/couple';
import { useTasks } from '../../lib/data';
import { fmtLong } from '../../lib/time';

export default function Tasks() {
  const { personal, col, uid, ref, nameOf } = useWorkspace();
  const { data, loading } = useTasks();
  const [desc, setDesc] = useState('');
  const [due, setDue] = useState<string | null>(null);
  const [shared, setShared] = useState(true);
  const { busy, err, run } = useAsync();
  const add = () => run(async () => {
    await addDoc(col('tasks'), { authorUid: uid, description: desc.trim(), dueDate: due, isShared: !personal && shared, done: false, createdAt: serverTimestamp() });
    setDesc(''); setDue(null);
  });
  const list = (done: boolean) => data.filter((t) => t.done === done);
  return (
    <Screen scroll noTop>
      <Card>
        <Input placeholder="Nueva tarea" maxLength={300} autoCapitalize="sentences" value={desc} onChangeText={setDesc} />
        <DateField label="Fecha límite (opcional)" value={due} onChange={setDue} />
        {!personal && <Toggle label={shared ? 'Compartida con mi pareja' : 'Privada (solo yo)'} value={shared} onChange={setShared} />}
        <Err>{err}</Err>
        <Btn label="Agregar" busy={busy} disabled={!desc.trim()} onPress={add} />
      </Card>
      {[false, true].map((done) => (
        <Card key={String(done)}>
          <H2>{done ? 'Hechas' : 'Pendientes'}</H2>
          {loading ? <Loading /> : list(done).length === 0 ? <Empty>{done ? 'Nada completado aún' : 'Todo al día 🎉'}</Empty> : null}
          {list(done).map((t) => (
            <Row key={t.id} style={{ minHeight: 48 }}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: t.done }} accessibilityLabel={t.description}
                onPress={() => updateDoc(ref('tasks', t.id), { done: !t.done }).catch(console.warn)} style={{ flex: 1 }}>
                <Text style={{ color: c.text, fontSize: 16, textDecorationLine: t.done ? 'line-through' : 'none' }}>{t.done ? '✅' : '☐'} {t.description}</Text>
                <Muted>{t.isShared ? `Compartida · ${nameOf(t.authorUid)}` : 'Privada'}{t.dueDate ? ` · ${fmtLong(t.dueDate)}` : ''}</Muted>
              </Pressable>
              {t.authorUid === uid ? <Btn kind="ghost" label="🗑" onPress={() => deleteDoc(ref('tasks', t.id)).catch(console.warn)} /> : null}
            </Row>
          ))}
        </Card>
      ))}
    </Screen>
  );
}
