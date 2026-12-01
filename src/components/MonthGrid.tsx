import { Pressable, Text, View } from 'react-native';
import { holidaysOf } from '../lib/holidays';
import { DAYS, DAY_LABEL, fmtLong, monthGrid, todayKey } from '../lib/time';
import { uniformFor } from '../lib/uniform';
import { Row, c } from './ui';

type Props = { y: number; m: number; selected?: string; onSelect: (k: string) => void; offset?: number; minKey?: string };

/** Mes en cuadrícula: festivos en durazno, color de uniforme como punto, hoy con borde. */
export function MonthGrid({ y, m, selected, onSelect, offset, minKey }: Props) {
  const hol = holidaysOf(y);
  const today = todayKey();
  return (
    <View style={{ gap: 2 }}>
      <Row gap={2}>{DAYS.map((d) => <Text key={d} style={{ flex: 1, textAlign: 'center', color: c.muted, fontSize: 12 }}>{DAY_LABEL[d]}</Text>)}</Row>
      {monthGrid(y, m).map((w, i) => (
        <Row key={i} gap={2}>
          {w.map((k, j) => {
            if (!k) return <View key={j} style={{ flex: 1 }} />;
            const u = offset === undefined ? null : uniformFor(k, offset);
            const off = !!minKey && k < minKey;
            return (
              <Pressable
                key={k} disabled={off} onPress={() => onSelect(k)} accessibilityRole="button"
                accessibilityLabel={`${fmtLong(k)}${hol[k] ? `, festivo: ${hol[k]}` : ''}${u ? `, uniforme ${u.name}` : ''}`}
                style={{ flex: 1, minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: off ? 0.35 : 1,
                  backgroundColor: selected === k ? c.rose : hol[k] ? c.peach : 'transparent', borderWidth: k === today ? 1.5 : 0, borderColor: c.text }}>
                <Text style={{ color: c.text, fontWeight: '600', fontSize: 15 }}>{+k.slice(8)}</Text>
                {u ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: u.hex }} /> : null}
              </Pressable>
            );
          })}
        </Row>
      ))}
    </View>
  );
}
