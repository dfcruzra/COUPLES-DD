import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { MONTHS, fmtLong, monthNav, todayKey } from '../lib/time';
import { MonthGrid } from './MonthGrid';
import { Btn, Card, Row, c } from './ui';

type PanelProps = { value?: string | null; minKey?: string; onPick: (k: string) => void; onClose: () => void };

// Se monta solo mientras el Modal está visible, así el mes inicial se calcula en cada apertura sin efectos.
function DatePanel({ value, minKey, onPick, onClose }: PanelProps) {
  const init = value ?? minKey ?? todayKey();
  const [ym, setYm] = useState({ y: +init.slice(0, 4), m: +init.slice(5, 7) - 1 });
  return (
    <Pressable style={{ flex: 1, backgroundColor: '#0006', justifyContent: 'center', padding: 20 }} onPress={onClose}>
      <View onStartShouldSetResponder={() => true}>
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Btn kind="ghost" label="‹" onPress={() => setYm(monthNav(ym.y, ym.m, -1))} />
            <Text accessibilityRole="header" style={{ fontSize: 17, fontWeight: '700', color: c.text }}>{MONTHS[ym.m]} {ym.y}</Text>
            <Btn kind="ghost" label="›" onPress={() => setYm(monthNav(ym.y, ym.m, 1))} />
          </Row>
          <MonthGrid y={ym.y} m={ym.m} selected={value ?? undefined} minKey={minKey} onSelect={(k) => { onPick(k); onClose(); }} />
          <Btn kind="ghost" label="Cerrar" onPress={onClose} />
        </Card>
      </View>
    </Pressable>
  );
}

export function DateModal({ visible, onClose, ...panel }: PanelProps & { visible: boolean }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {visible ? <DatePanel {...panel} onClose={onClose} /> : null}
    </Modal>
  );
}

export function DateField({ label, value, onChange, minKey }: { label: string; value: string | null; onChange: (k: string) => void; minKey?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setOpen(true)}
        style={{ minHeight: 52, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: c.card }}>
        <Text style={{ fontSize: 16, color: value ? c.text : c.muted }}>{value ? `📅 ${fmtLong(value)}` : `📅 ${label}`}</Text>
      </Pressable>
      <DateModal visible={open} value={value} minKey={minKey} onPick={onChange} onClose={() => setOpen(false)} />
    </>
  );
}
