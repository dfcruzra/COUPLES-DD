import { useCallback, useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { widgetDefaults, type WidgetData } from '../widgets/types';
import { auth } from './firebase';
import { flags } from './flags';
import { useWorkspace } from './couple';
import { useLastMessage } from './data';
import { summary } from './schedule';
import { addDays, dayId, startOfDay, todayKey } from './time';
import { uniformFor } from './uniform';

type WidgetModule = { updateSnapshot(p: WidgetData): void; updateTimeline(e: { date: Date; props: WidgetData }[]): void; reload(): void };
let cached: Promise<WidgetModule | null> | null = null;
/** Import diferido: en Expo Go el módulo nativo no existe y no debe tumbar la app. */
const load = () => (cached ??= import('../widgets/NidoWidget').then((m) => m.default as unknown as WidgetModule).catch(() => null));

/** Borra los datos del widget (al cerrar sesión o eliminar la cuenta). */
export async function clearWidget() {
  const w = await load();
  if (!w) return;
  try {
    if (Platform.OS === 'ios') w.updateTimeline([{ date: new Date(), props: widgetDefaults }]);
    else w.updateSnapshot(widgetDefaults);
  } catch (e) { console.warn('widget', e); }
}

/** Mantiene el widget sincronizado con horario, uniforme, último mensaje y modo calma. */
export function useWidgetSync() {
  const { uid, partnerUid, schedules, offset, partner, nameOf } = useWorkspace();
  const last = useLastMessage();
  const partnerCalm = partner?.calmMode;
  const partnerName = partner?.displayName;
  const lastFrom = last?.fromUid, lastKind = last?.kind;

  const push = useCallback(async () => {
    const w = await load();
    if (!w || flags.signingOut || auth.currentUser?.uid !== uid) return;
    const props = (key: string): WidgetData => {
      const u = uniformFor(key, offset), t = uniformFor(addDays(key, 1), offset);
      return {
        ...widgetDefaults, today: u.name, todayEmoji: u.emoji, tomorrow: t.name, tomorrowEmoji: t.emoji,
        mine: summary(schedules[uid], dayId(key)), partnerName: nameOf(partnerUid), partner: summary(schedules[partnerUid], dayId(key)),
        // Privacidad: el widget es visible en la pantalla de inicio, así que NO muestra el contenido del mensaje.
        msg: lastFrom && lastFrom !== uid ? (lastKind === 'pulse' ? `Pulso de ${nameOf(lastFrom)}` : `Mensaje de ${nameOf(lastFrom)}`) : '',
        calm: partnerCalm ? `${partnerName} necesita espacio` : '',
      };
    };
    try {
      const today = todayKey();
      if (Platform.OS === 'ios') {
        // iOS: línea de tiempo de 7 días, el widget cambia de día a medianoche sin abrir la app.
        const entries = [{ date: new Date(), props: props(today) }];
        for (let i = 1; i < 7; i++) entries.push({ date: new Date(startOfDay(addDays(today, i)).getTime() + 1000), props: props(addDays(today, i)) });
        w.updateTimeline(entries);
      } else w.updateSnapshot(props(today));
    } catch (e) { console.warn('widget', e); }
  }, [uid, partnerUid, schedules, offset, nameOf, partnerCalm, partnerName, lastFrom, lastKind]);

  useEffect(() => { push(); }, [push]);
  useEffect(() => { const s = AppState.addEventListener('change', (st) => { if (st === 'active') push(); }); return () => s.remove(); }, [push]);
}
