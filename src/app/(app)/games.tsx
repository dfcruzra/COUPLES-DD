import { addDoc, query, serverTimestamp, where } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Btn, Card, H2, Muted, P, Row, Screen, c } from '../../components/ui';
import { PREGUNTAS, RETOS, pick } from '../../lib/content';
import { useWorkspace } from '../../lib/couple';
import { useQuery } from '../../lib/db';
import { todayKey } from '../../lib/time';

export default function Games() {
  const { col, uid } = useWorkspace();
  const [reto, setReto] = useState(() => pick(RETOS));
  const [preg, setPreg] = useState(() => pick(PREGUNTAS));
  const done = useQuery<{ text: string }>(useMemo(() => query(col('games'), where('type', '==', 'reto')), [col]));
  const [ok, setOk] = useState(false);
  return (
    <Screen scroll noTop>
      <Card tint={c.peach}>
        <H2>Reto de hoy 🎯</H2>
        <P>{reto}</P>
        <Row>
          <Btn kind="ghost" label="Otro reto" onPress={() => { setReto(pick(RETOS)); setOk(false); }} />
          <Btn kind="sage" label={ok ? '¡Cumplido! ✓' : 'Lo cumplimos'} disabled={ok}
            onPress={async () => { await addDoc(col('games'), { type: 'reto', text: reto, by: uid, date: todayKey(), createdAt: serverTimestamp() }); setOk(true); }} />
        </Row>
        <Muted>Retos cumplidos juntos: {done.data.length}</Muted>
      </Card>
      <Card tint={c.mist}>
        <H2>Pregunta para conocerse 💭</H2>
        <P>{preg}</P>
        <Btn kind="ghost" label="Otra pregunta" onPress={() => setPreg(pick(PREGUNTAS))} />
      </Card>
    </Screen>
  );
}
