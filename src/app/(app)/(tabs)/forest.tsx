import { deleteDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Pressable, Text, useWindowDimensions } from 'react-native';
import { Btn, Card, Chip, Err, H, Input, Muted, P, Row, Screen, c, useAsync } from '../../../components/ui';
import { useWorkspace } from '../../../lib/couple';
import { useForest } from '../../../lib/data';
import { COLS, PlacedTree, ROWS, TREES, treeId } from '../../../lib/forest';

export default function Forest() {
  const { trees } = useForest();
  const { ref, uid, nameOf } = useWorkspace();
  const [sel, setSel] = useState<string>(TREES[0].id);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState<PlacedTree | null>(null);
  const { busy, err, run } = useAsync();
  const { width } = useWindowDimensions();
  const cell = Math.floor((width - 40 - 32 - (COLS - 1) * 6) / COLS);
  const def = (t?: string) => TREES.find((d) => d.id === t);
  const plant = (x: number, y: number) => run(async () => {
    await setDoc(ref('forest', treeId(x, y)), { type: sel, by: uid, note: note.trim(), createdAt: serverTimestamp() });
    setNote(''); setOpen(null);
  });
  return (
    <Screen scroll>
      <H>Bosque Encantado 🌳</H>
      <Muted>🌱 {trees.length} de {COLS * ROWS} espacios plantados. Plantar es gratis: deja un árbol con una nota para recordar un momento.</Muted>
      <Row style={{ flexWrap: 'wrap' }}>
        {TREES.map((t) => <Chip key={t.id} label={`${t.emoji} ${t.name}`} active={sel === t.id} color={c.sage} onPress={() => setSel(t.id)} />)}
      </Row>
      <Input placeholder="Nota para el próximo árbol (opcional)" autoCapitalize="sentences" maxLength={140} value={note} onChangeText={setNote} />
      <Card>
        {Array.from({ length: ROWS }, (_, y) => (
          <Row key={y} gap={6}>
            {Array.from({ length: COLS }, (_, x) => {
              const t = trees.find((tr) => tr.x === x && tr.y === y);
              const d = def(t?.type);
              return (
                <Pressable key={x} disabled={busy} accessibilityRole="button"
                  accessibilityLabel={d ? `${d.name} en fila ${y + 1}, columna ${x + 1}` : `Espacio libre fila ${y + 1}, columna ${x + 1}`}
                  onPress={() => (t ? setOpen(t) : plant(x, y))}
                  style={{ width: cell, height: cell, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: d ? '#EEF3EC' : c.bg, borderWidth: 1, borderColor: c.line }}>
                  <Text style={{ fontSize: cell * 0.5 }}>{d?.emoji ?? ''}</Text>
                </Pressable>
              );
            })}
          </Row>
        ))}
      </Card>
      {open ? (
        <Card tint={c.peach}>
          <P>{def(open.type)?.emoji} {def(open.type)?.name} · plantado por {nameOf(open.by)}</P>
          {open.note ? <P>“{open.note}”</P> : <Muted>Sin nota.</Muted>}
          {open.by === uid ? <Btn kind="ghost" label="Quitar este árbol" onPress={() => run(async () => { await deleteDoc(ref('forest', open.id)); setOpen(null); })} /> : null}
        </Card>
      ) : <Muted>Elige un árbol y toca un espacio libre para plantarlo. Toca uno plantado para ver su nota.</Muted>}
      <Err>{err}</Err>
    </Screen>
  );
}
