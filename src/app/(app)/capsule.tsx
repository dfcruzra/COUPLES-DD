import { Timestamp, doc, getDoc, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { DateField } from '../../components/Dates';
import { Btn, Card, Empty, Err, H2, Input, Loading, Muted, P, Row, Screen, c, useAsync } from '../../components/ui';
import { useWorkspace } from '../../lib/couple';
import { useCapsules } from '../../lib/data';
import { useQuery } from '../../lib/db';
import { db } from '../../lib/firebase';
import { addDays, diffDays, fmtLong, startOfDay, todayKey } from '../../lib/time';

/**
 * Seguridad: el texto está en capsuleBodies/{id}. Las reglas de Firestore solo dejan LEERLO al autor, o a la pareja
 * cuando la hora del SERVIDOR (request.time) supera unlockDate. Cambiar la fecha del teléfono no abre nada.
 */
export default function Capsule() {
  const { personal, uid, col, ref, nameOf } = useWorkspace();
  const metas = useCapsules();
  const own = useQuery<{ authorUid: string; text: string }>(useMemo(() => query(col('capsuleBodies'), where('authorUid', '==', uid)), [col, uid]));
  const [opened, setOpened] = useState<Record<string, string>>({});
  const [now, setNow] = useState(() => Date.now());
  const [text, setText] = useState('');
  const [when, setWhen] = useState<string | null>(null);
  const { busy, err, run } = useAsync();
  const tomorrow = addDays(todayKey(), 1);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t); }, []);
  useEffect(() => {
    let alive = true;
    metas.data.filter((m) => m.authorUid !== uid && m.unlockDate.toMillis() <= now && !(m.id in opened)).forEach(async (m) => {
      try { const s = await getDoc(ref('capsuleBodies', m.id)); if (alive && s.exists()) setOpened((o) => ({ ...o, [m.id]: String(s.get('text')) })); }
      catch { /* el servidor aún la considera sellada: se reintenta en el siguiente minuto */ }
    });
    return () => { alive = false; };
  }, [metas.data, now, opened, ref, uid]);

  const mineText = Object.fromEntries(own.data.map((b) => [b.id, b.text]));
  const seal = () => run(async () => {
    const id = doc(col('capsules')).id;
    const unlockDate = Timestamp.fromDate(startOfDay(when!));
    const b = writeBatch(db);
    b.set(ref('capsules', id), { authorUid: uid, unlockDate, createdAt: serverTimestamp() });
    b.set(ref('capsuleBodies', id), { authorUid: uid, text: text.trim(), unlockDate, createdAt: serverTimestamp() });
    await b.commit();
    setText(''); setWhen(null);
  });
  const del = (id: string) => Alert.alert('Eliminar carta', '¿Seguro?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => { const b = writeBatch(db); b.delete(ref('capsules', id)); b.delete(ref('capsuleBodies', id)); b.commit().catch(console.warn); } },
  ]);

  return (
    <Screen scroll noTop>
      <Card>
        <H2>Nueva carta 💌</H2>
        <Input placeholder="Escribe algo para el futuro…" autoCapitalize="sentences" multiline maxLength={5000} style={{ minHeight: 120 }} value={text} onChangeText={setText} />
        <DateField label="Se abrirá el…" value={when} onChange={setWhen} minKey={tomorrow} />
        <Err>{err}</Err>
        <Btn label="Sellar cápsula 🔒" busy={busy} disabled={!text.trim() || !when} onPress={seal} />
        <Muted>{personal ? 'Esta carta es privada y no se puede editar después de sellarla.' : 'Tu pareja no podrá leerla hasta la fecha programada. La fecha se verifica en el servidor.'}</Muted>
      </Card>
      {metas.loading ? <Loading /> : metas.data.length === 0 ? <Empty>No hay cartas todavía</Empty> : null}
      {metas.data.map((m) => {
        const mine = m.authorUid === uid;
        const ms = m.unlockDate.toMillis();
        const key = todayKey(new Date(ms));
        const left = diffDays(todayKey(), key);
        const body = mine ? mineText[m.id] : opened[m.id];
        const due = ms <= now;
        return (
          <Card key={m.id} tint={body && due ? c.peach : undefined}>
            <P>{due ? (body ? '💌 Abierta' : '🔓 Es la hora, abriendo…') : `🔒 Sellada · se abre ${fmtLong(key)} (${left > 0 ? `faltan ${left} d` : 'hoy'})`} · de {nameOf(m.authorUid)}</P>
            {body && (due || !personal) ? <P>{body}</P> : null}
            {mine ? <Row><Btn kind="ghost" label="Eliminar" onPress={() => del(m.id)} /></Row> : null}
          </Card>
        );
      })}
    </Screen>
  );
}
