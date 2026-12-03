import { addDoc, limit, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Btn, Err, H, Input, Muted, Row, Screen, c, useAsync } from '../../../components/ui';
import { PULSES, pick } from '../../../lib/content';
import { useWorkspace } from '../../../lib/couple';
import { Message } from '../../../lib/data';
import { useQuery } from '../../../lib/db';
import { nowHM } from '../../../lib/time';

export default function Chat() {
  const { col, uid, partnerUid, partner, me, notifyPartner } = useWorkspace();
  const { data } = useQuery<Message>(useMemo(() => query(col('messages'), orderBy('createdAt', 'desc'), limit(100)), [col]));
  const [text, setText] = useState('');
  const { busy, err, run } = useAsync();
  const send = (kind: 'text' | 'pulse', t: string) =>
    run(async () => {
      await addDoc(col('messages'), { fromUid: uid, toUid: partnerUid, text: t, kind, createdAt: serverTimestamp() });
      const who = me?.displayName ?? 'Tu pareja';
      notifyPartner(kind === 'pulse' ? `${who} te mandó un pulso 🤍` : who, t, '/chat');
    });
  return (
    <Screen>
      <H>Chat</H>
      {partner?.calmMode ? <Muted>🌿 {partner.displayName} está en modo calma. Escríbele con suavidad.</Muted> : null}
      <FlatList
        style={{ flex: 1 }} inverted data={data} keyExtractor={(m) => m.id} contentContainerStyle={{ gap: 8 }}
        ListEmptyComponent={<Text style={{ color: c.muted, textAlign: 'center', transform: [{ scaleY: -1 }] }}>Escribe el primer mensaje 💌</Text>}
        renderItem={({ item: m }) => {
          const mine = m.fromUid === uid;
          const ms = m.createdAt?.toMillis?.();
          return (
            <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', borderRadius: 16, padding: 10, backgroundColor: m.kind === 'pulse' ? c.peach : mine ? c.rose : c.mist }}>
              <Text style={{ color: c.text, fontSize: 16 }}>{m.text}</Text>
              {ms ? <Text style={{ color: c.muted, fontSize: 11, alignSelf: 'flex-end' }}>{nowHM(new Date(ms))}</Text> : null}
            </View>
          );
        }}
      />
      <Err>{err}</Err>
      <Row>
        <View style={{ flex: 1 }}><Input placeholder="Escribe un mensaje" autoCapitalize="sentences" multiline value={text} onChangeText={setText} maxLength={500} /></View>
        <Btn label="Enviar" busy={busy} disabled={!text.trim()} onPress={() => { const t = text.trim(); setText(''); send('text', t); }} />
      </Row>
      <Btn kind="peach" label="Pulso de amor 🤍" disabled={busy} onPress={() => send('pulse', pick(PULSES))} />
    </Screen>
  );
}
