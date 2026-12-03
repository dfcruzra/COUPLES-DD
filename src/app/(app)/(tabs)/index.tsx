import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { addDoc, doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Btn, Card, Err, H, H2, Muted, P, Row, Screen, Toggle, c, useAsync } from '../../../components/ui';
import { PULSES, pick } from '../../../lib/content';
import { usePair, useWorkspace } from '../../../lib/couple';
import { useMilestones, useTasks } from '../../../lib/data';
import { db } from '../../../lib/firebase';
import { holidayName } from '../../../lib/holidays';
import { summary } from '../../../lib/schedule';
import { addDays, dayId, diffDays, fmtLong, nextAnnual, todayKey } from '../../../lib/time';
import { useWorkspaceMode } from '../../../lib/workspaceMode';
import { uniformFor } from '../../../lib/uniform';

export default function Home() {
  const { personal, me, partner, partnerUid, uid, schedules, offset, col, notifyPartner } = useWorkspace();
  const pair = usePair();
  const introKey = 'couples:onboarding:' + uid;
  const [intro, setIntro] = useState<boolean | null>(null);
  useEffect(() => {
    if (!personal || pair) return;
    let active = true;
    AsyncStorage.getItem(introKey).then((value) => { if (active) setIntro(value !== 'done'); })
      .catch(() => { if (active) setIntro(true); });
    return () => { active = false; };
  }, [introKey, personal, pair]);
  const startPersonal = () => {
    setIntro(false);
    void AsyncStorage.setItem(introKey, 'done').catch(console.warn);
  };
  const { canUsePair, setPrivateMode } = useWorkspaceMode();
  const today = todayKey();
  const tomorrow = addDays(today, 1);
  const u0 = uniformFor(today, offset);
  const u1 = uniformFor(tomorrow, offset);
  const tasks = useTasks();
  const pending = tasks.data.filter((t) => !t.done).slice(0, 3);
  const ms = useMilestones().data;
  const next = ms.map((m) => ({ m, k: m.recurring ? nextAnnual(m.date, today) : m.date })).filter((x) => x.k >= today).sort((a, b) => a.k.localeCompare(b.k))[0];
  const { busy, err, run } = useAsync();
  const [sent, setSent] = useState(false);
  const pulse = () => run(async () => {
    const text = pick(PULSES);
    await addDoc(col('messages'), { fromUid: uid, toUid: partnerUid, text, kind: 'pulse', createdAt: serverTimestamp() });
    notifyPartner(`${me?.displayName ?? 'Tu pareja'} te mandó un pulso 🤍`, text, '/chat');
    setSent(true); setTimeout(() => setSent(false), 2500);
  });
  return (
    <Screen scroll>
      <H>Hola, {me?.displayName ?? ''} 🤍</H>
      {personal ? <Card>
        <H2>Mi espacio</H2>
        <Muted>Tu diario, horario, tareas y recuerdos de este espacio no se comparten.</Muted>
        {!pair && intro ? <>
          <Btn label="Empezar sin pareja" onPress={startPersonal} />
          <Btn kind="mist" label="Crear espacio de pareja" onPress={() => { startPersonal(); router.navigate({ pathname: '/pair', params: { action: 'create' } }); }} />
          <Btn kind="ghost" label="Vincularme mediante un código" onPress={() => { startPersonal(); router.navigate({ pathname: '/pair', params: { action: 'join' } }); }} />
        </> : <Btn kind="mist" label={canUsePair ? 'Ir al espacio compartido' : pair ? 'Ver estado de mi vínculo' : 'Crear pareja o ingresar código'} onPress={() => canUsePair ? setPrivateMode(false) : router.navigate('/pair')} />}
      </Card> : <Btn kind="ghost" label="Ir a mi espacio personal" onPress={() => setPrivateMode(true)} />}
      {partner?.calmMode ? (
        <Card tint={c.sage}><P>🌿 {partner.displayName} está en modo calma</P><Muted>Necesita espacio. Dale un abrazo con cariño cuando esté listo/a.</Muted></Card>
      ) : null}
      <Card>
        <H2>Uniforme</H2>
        <Row gap={14}>
          <Text style={{ fontSize: 44 }} accessibilityLabel={`Hoy uniforme ${u0.name}`}>{u0.emoji}</Text>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>Hoy: {u0.name}</Text>
        </Row>
        <P>Mañana: {u1.emoji} {u1.name}</P>
        {holidayName(today) ? <Muted>🎉 Hoy es festivo: {holidayName(today)}</Muted> : null}
        {holidayName(tomorrow) ? <Muted>🎉 Mañana es festivo: {holidayName(tomorrow)}</Muted> : null}
      </Card>
      <Card>
        <H2>Hoy, {fmtLong(today)}</H2>
        <P>Tú: {summary(schedules[uid], dayId(today))}</P>
        {!personal && <P>{partner?.displayName ?? 'Pareja'}: {summary(schedules[partnerUid], dayId(today))}</P>}
      </Card>
      {!personal && <><Btn kind="peach" label={sent ? 'Pulso enviado 🤍' : 'Enviar pulso de amor 🤍'} busy={busy} onPress={pulse} />
      <Err>{err}</Err>
      <Card>
        <Toggle label="Modo calma (necesito espacio)" value={!!me?.calmMode} onChange={(v) => updateDoc(doc(db, 'users', uid), { calmMode: v }).then(() => notifyPartner(
          v ? `${me?.displayName ?? 'Tu pareja'} necesita espacio 🌿` : `${me?.displayName ?? 'Tu pareja'} salió del modo calma 🤍`,
          v ? 'Está en modo calma. Cuídalo/a con cariño.' : 'Ya puedes escribirle.', v ? '/' : '/chat')).catch(console.warn)} />
      </Card></>}
      <Card>
        <H2>Pendientes</H2>
        {pending.length ? pending.map((t) => <P key={t.id}>• {t.description}{t.dueDate ? ` (${fmtLong(t.dueDate)})` : ''}</P>) : <Muted>Sin tareas pendientes</Muted>}
      </Card>
      {next ? (
        <Card tint={c.peach}>
          <H2>{next.m.title}</H2>
          <P>{diffDays(today, next.k) === 0 ? '🎉 ¡Es hoy!' : `Faltan ${diffDays(today, next.k)} días`}</P>
        </Card>
      ) : null}
    </Screen>
  );
}
