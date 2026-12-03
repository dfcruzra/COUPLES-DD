import { limit, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Pressable } from 'react-native';
import { DateField } from '../../components/Dates';
import { Btn, Card, Empty, Err, H2, Input, Loading, Muted, P, Screen, c, useAsync } from '../../components/ui';
import { useWorkspace } from '../../lib/couple';
import { useDocData, useQuery } from '../../lib/db';
import { fmtLong, todayKey } from '../../lib/time';

type Entry = { date: string; entries?: Record<string, { text: string }> };

export default function Diary() {
  const { personal, col, ref, uid, partnerUid, partner } = useWorkspace();
  const [date, setDate] = useState(todayKey());
  const recentQ = useMemo(() => query(col('diary'), orderBy('date', 'desc'), limit(30)), [col]);
  const { data: entry } = useDocData<Entry>(ref('diary', date));
  const recent = useQuery<Entry>(recentQ);
  const saved = entry?.entries?.[uid]?.text ?? '';
  // Borrador local ligado al día y al texto guardado: si cambia cualquiera de los dos, vuelve a mostrarse lo guardado.
  const draftKey = `${date}|${saved}`;
  const [draft, setDraft] = useState<{ key: string; text: string } | null>(null);
  const text = draft?.key === draftKey ? draft.text : saved;
  const { busy, err, run } = useAsync();
  const theirs = entry?.entries?.[partnerUid]?.text;
  return (
    <Screen scroll noTop>
      <DateField label="Fecha" value={date} onChange={setDate} />
      <Card>
        <H2>Tu entrada</H2>
        <Input placeholder="¿Cómo fue tu día?" maxLength={5000} autoCapitalize="sentences" multiline style={{ minHeight: 140 }} value={text} onChangeText={(t) => setDraft({ key: draftKey, text: t })} />
        <Err>{err}</Err>
        <Btn label="Guardar" busy={busy} disabled={text === saved || !text.trim()}
          onPress={() => run(() => setDoc(ref('diary', date), { date, entries: { [uid]: { text: text.trim(), updatedAt: serverTimestamp() } } }, { merge: true }))} />
      </Card>
      {!personal && <Card tint="#FBF1F2">
        <H2>{partner?.displayName ?? 'Pareja'}</H2>
        {theirs ? <P>{theirs}</P> : <Muted>Aún no escribe en este día.</Muted>}
      </Card>}
      <H2>Días recientes</H2>
      {recent.loading ? <Loading /> : recent.data.length === 0 ? <Empty>Todavía no hay entradas</Empty> : null}
      {recent.data.map((d) => (
        <Pressable key={d.id} accessibilityRole="button" onPress={() => setDate(d.id)}>
          <Card tint={d.id === date ? c.rose : undefined}>
            <P>{fmtLong(d.id)}</P>
            {!personal && <Muted>{Object.keys(d.entries ?? {}).length === 2 ? 'Escribieron ambos 🤍' : 'Escribió uno'}</Muted>}
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
