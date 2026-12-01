import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { arrayRemove, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { db } from './firebase';
import { PREFIX, Reminder } from './reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export type PushResult = 'ok' | 'denied' | 'unsupported' | 'no-project' | 'error';
const EXPO_PUSH = 'https://exp.host/--/api/v2/push/send';
const projectId = () => Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
let lastToken: string | null = null;

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Nido', importance: AndroidImportance.HIGH, vibrationPattern: [0, 200, 100, 200], lightColor: '#E8B4B8',
  });
}

/** Pide permiso (una vez; si fue denegado no insiste) y registra el token Expo de este dispositivo en la pareja. */
export async function registerPush(cid: string, uid: string): Promise<PushResult> {
  try {
    await ensureChannel();
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return 'denied';
    if (!Device.isDevice) return 'unsupported'; // locales sí funcionan en emulador; el token remoto no
    const pid = projectId();
    if (!pid) return 'no-project';
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: pid });
    lastToken = data;
    const ref = doc(db, 'couples', cid, 'devices', uid);
    const prev = ((await getDoc(ref).catch(() => null))?.get('tokens') as string[] | undefined) ?? [];
    await setDoc(ref, { tokens: [...prev.filter((t) => t !== data), data].slice(-3), updatedAt: serverTimestamp() });
    return 'ok';
  } catch (e) { console.warn('registerPush', e); return 'error'; }
}

/** Quita el token de este dispositivo (evita que otra cuenta en el mismo teléfono reciba avisos ajenos). */
export async function unregisterPush(cid: string, uid: string) {
  let token = lastToken;
  if (!token && Device.isDevice && projectId()) token = (await Notifications.getExpoPushTokenAsync({ projectId: projectId() }).catch(() => null))?.data ?? null;
  if (!token) return;
  await setDoc(doc(db, 'couples', cid, 'devices', uid), { tokens: arrayRemove(token), updatedAt: serverTimestamp() }, { merge: true });
  lastToken = null;
}

/**
 * Envío directo cliente→Expo Push (sin servidor, sin Cloud Functions). Es "mejor esfuerzo": si falla, no se reintenta.
 * El API de Expo no exige credenciales mientras la "seguridad mejorada" del proyecto esté desactivada (por defecto).
 */
export async function pushTo(tokens: string[], title: string, body: string, route: string) {
  if (!tokens.length) return;
  try {
    const res = await fetch(EXPO_PUSH, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(tokens.map((to) => ({ to, title, body: body.slice(0, 180), data: { route }, sound: 'default', channelId: 'default' }))),
    });
    if (!res.ok) console.warn('Expo push', res.status);
  } catch (e) { console.warn('pushTo', e); }
}

const isOurs = (id: string) => id.startsWith(PREFIX) || id.startsWith('daily-'); // 'daily-' = versión anterior
let queue: Promise<unknown> = Promise.resolve();

/** Reemplaza TODAS las notificaciones locales de Nido por el plan dado. Serializado para no pisarse. */
export function applyReminders(plan: Reminder[]): Promise<number> {
  const job = queue.then(async () => {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return 0;
    await ensureChannel();
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(all.filter((n) => isOurs(n.identifier)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
    let n = 0;
    for (const r of plan) {
      try {
        await Notifications.scheduleNotificationAsync({
          identifier: r.id, content: { title: r.title, body: r.body, data: { route: r.route } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(r.at), channelId: 'default' },
        });
        n++;
      } catch (e) { console.warn('schedule', r.id, e); }
    }
    return n;
  });
  queue = job.catch(() => 0);
  return job;
}

export const clearLocalReminders = () => applyReminders([]).catch(console.warn).then(() => undefined);

/** Registra token al entrar y enruta al tocar una notificación. */
export function usePush(cid: string, uid: string) {
  useEffect(() => { registerPush(cid, uid); }, [cid, uid]);
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const r = last?.notification.request.content.data?.route;
    if (typeof r === 'string') router.push(r as never);
  }, [last]);
}
