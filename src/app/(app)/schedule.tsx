import { serverTimestamp, setDoc } from 'firebase/firestore';
import { useMemo, useState } from 'react';
import { Btn, Card, Chip, Err, H2, Input, Muted, Row, Screen, Toggle, c, useAsync } from '../../components/ui';
import { useWorkspace } from '../../lib/couple';
import { TIME_RE, Week, fmtTime, normalizeWeek } from '../../lib/schedule';
import { DAYS, DAY_LABEL, DayId, dayId, todayKey } from '../../lib/time';

export default function ScheduleScreen() {
  const { personal, uid, partnerUid, partner, schedules, ref, me, notifyPartner } = useWorkspace();
  const [target, setTarget] = useState(uid);
  const [day, setDay] = useState<DayId>(dayId(todayKey()));
  // `draft` = cambios sin guardar del horario en pantalla; sin borrador se muestra lo sincronizado desde Firestore.
  const [draft, setDraft] = useState<Week | null>(null);
  const { busy, err, run } = useAsync();
  const [ok, setOk] = useState(false);

  const synced = useMemo(() => normalizeWeek(schedules[target]), [schedules, target]);
  const week = draft ?? synced;
  const dirty = draft !== null;
  const setWeek = (fn: (w: Week) => Week) => { setDraft(fn(week)); setOk(false); };
  const edit = (fn: (d: Week[DayId]) => Week[DayId]) => setWeek((w) => ({ ...w, [day]: fn(w[day]) }));
  const pickTarget = (u: string) => { setDraft(null); setTarget(u); };
  const d = week[day];

  const save = () => run(async () => {
    for (const k of DAYS) for (const b of week[k].blocks) {
      if (!TIME_RE.test(b.start) || !TIME_RE.test(b.end)) throw new Error(`${DAY_LABEL[k]}: usa horas válidas (HH:MM)`);
      if (b.start >= b.end) throw new Error(`${DAY_LABEL[k]}: la hora de inicio debe ser menor que la de fin`);
    }
    await setDoc(ref('schedules', target), { week, updatedBy: uid, updatedAt: serverTimestamp() });
    notifyPartner('Horario actualizado 🗓️', `${me?.displayName ?? 'Tu pareja'} actualizó ${target === uid ? 'su horario' : `el horario de ${partner?.displayName ?? 'ti'}`}`, '/schedule');
    setDraft(null); setOk(true);
  });

  return (
    <Screen scroll noTop>
      {!personal && <><Row>
        <Chip label="Mi horario" active={target === uid} color={c.mist} onPress={() => pickTarget(uid)} />
        <Chip label={`Horario de ${partner?.displayName ?? 'pareja'}`} active={target === partnerUid} color={c.mist} onPress={() => pickTarget(partnerUid)} />
      </Row>
      <Muted>Al guardar, la otra persona podría recibir una notificación.</Muted></>}
      <Row style={{ flexWrap: 'wrap' }}>{DAYS.map((k) => <Chip key={k} label={DAY_LABEL[k]} active={day === k} onPress={() => setDay(k)} />)}</Row>
      <Card>
        <Toggle label="Día de descanso 🌿" value={d.rest} onChange={(v) => edit((x) => ({ ...x, rest: v }))} />
      </Card>
      {!d.rest && (
        <>
          {d.blocks.map((b, i) => (
            <Card key={i}>
              <Input placeholder="Turno (Trabajo, Estudio…)" autoCapitalize="sentences" value={b.label} onChangeText={(t) => edit((x) => ({ ...x, blocks: x.blocks.map((y, j) => (j === i ? { ...y, label: t } : y)) }))} />
              <Row>
                <Input style={{ flex: 1 }} placeholder="Inicio 08:00" keyboardType="number-pad" maxLength={5} value={b.start} onChangeText={(t) => edit((x) => ({ ...x, blocks: x.blocks.map((y, j) => (j === i ? { ...y, start: fmtTime(t) } : y)) }))} />
                <Input style={{ flex: 1 }} placeholder="Fin 12:00" keyboardType="number-pad" maxLength={5} value={b.end} onChangeText={(t) => edit((x) => ({ ...x, blocks: x.blocks.map((y, j) => (j === i ? { ...y, end: fmtTime(t) } : y)) }))} />
              </Row>
              <Btn kind="ghost" label="Quitar turno" onPress={() => edit((x) => ({ ...x, blocks: x.blocks.filter((_, j) => j !== i) }))} />
            </Card>
          ))}
          <Btn kind="sage" label="+ Agregar turno" onPress={() => edit((x) => ({ ...x, blocks: [...x.blocks, { label: '', start: '', end: '' }] }))} />
        </>
      )}
      <Btn kind="ghost" label="Copiar este día a Lun–Vie" onPress={() => setWeek((w) => { const n = { ...w }; for (const k of DAYS.slice(0, 5)) n[k] = { rest: w[day].rest, blocks: w[day].blocks.map((b) => ({ ...b })) }; return n; })} />
      <Err>{err}</Err>
      {ok ? <H2>Guardado ✓</H2> : null}
      <Btn label="Guardar horario" busy={busy} disabled={!dirty} onPress={save} />
    </Screen>
  );
}
