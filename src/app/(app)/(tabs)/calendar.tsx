import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { MonthGrid } from '../../../components/MonthGrid';
import { Btn, Card, Chip, H, H2, Muted, P, Row, Screen, c } from '../../../components/ui';
import { useWorkspace } from '../../../lib/couple';
import { Task, useTasks } from '../../../lib/data';
import { Doc } from '../../../lib/db';
import { holidayName } from '../../../lib/holidays';
import { summary } from '../../../lib/schedule';
import { MONTHS, addDays, dayId, fmtLong, mondayOf, monthNav, todayKey } from '../../../lib/time';
import { uniformFor } from '../../../lib/uniform';

function DayCard({ k, tasks }: { k: string; tasks: Doc<Task>[] }) {
  const { personal, uid, partnerUid, partner, schedules, offset } = useWorkspace();
  const u = uniformFor(k, offset);
  const hol = holidayName(k);
  const due = tasks.filter((t) => t.dueDate === k);
  return (
    <Card tint={hol ? c.peach : undefined}>
      <H2>{fmtLong(k)}</H2>
      {hol ? <P>🎉 Festivo: {hol}</P> : null}
      <P>{u.emoji} Uniforme {u.name}</P>
      <P>Tú: {summary(schedules[uid], dayId(k))}</P>
      {!personal && <P>{partner?.displayName ?? 'Pareja'}: {summary(schedules[partnerUid], dayId(k))}</P>}
      {due.map((t) => <Muted key={t.id}>{t.done ? '✅' : '☐'} {t.description}</Muted>)}
    </Card>
  );
}

export default function CalendarTab() {
  const { offset } = useWorkspace();
  const tasks = useTasks().data;
  const today = todayKey();
  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [sel, setSel] = useState(today);
  const [ym, setYm] = useState({ y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 });
  const mon = mondayOf(sel);
  return (
    <Screen scroll>
      <H>Calendario</H>
      <Row>
        <Chip label="Mes" active={mode === 'month'} color={c.mist} onPress={() => setMode('month')} />
        <Chip label="Semana" active={mode === 'week'} color={c.mist} onPress={() => setMode('week')} />
        <Chip label="Hoy" onPress={() => { setSel(today); setYm({ y: +today.slice(0, 4), m: +today.slice(5, 7) - 1 }); }} />
      </Row>
      {mode === 'month' ? (
        <>
          <Row style={{ justifyContent: 'space-between' }}>
            <Btn kind="ghost" label="‹" onPress={() => setYm(monthNav(ym.y, ym.m, -1))} />
            <Text accessibilityRole="header" style={{ fontSize: 18, fontWeight: '700', color: c.text }}>{MONTHS[ym.m]} {ym.y}</Text>
            <Btn kind="ghost" label="›" onPress={() => setYm(monthNav(ym.y, ym.m, 1))} />
          </Row>
          <Card><MonthGrid y={ym.y} m={ym.m} selected={sel} offset={offset} onSelect={setSel} /></Card>
          <Muted>🟥🟩🟨 color de uniforme · fondo durazno = festivo</Muted>
          <DayCard k={sel} tasks={tasks} />
        </>
      ) : (
        <>
          <Row style={{ justifyContent: 'space-between' }}>
            <Btn kind="ghost" label="‹ Anterior" onPress={() => setSel(addDays(sel, -7))} />
            <Btn kind="ghost" label="Siguiente ›" onPress={() => setSel(addDays(sel, 7))} />
          </Row>
          {Array.from({ length: 7 }, (_, i) => addDays(mon, i)).map((k) => <DayCard key={k} k={k} tasks={tasks} />)}
        </>
      )}
      <Btn kind="mist" label="Editar horarios" onPress={() => router.push('/schedule')} />
    </Screen>
  );
}
