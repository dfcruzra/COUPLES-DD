import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { arrayRemove, doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { auth, db } from './firebase';
import { flags } from './flags';
import { PREFIX, Reminder } from './reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export type PushResult = 'locals-only' | 'ok' | 'denied' | 'unsupported' | 'no-project' | 'error';
const EXPO_PUSH = 'https://exp.host/--/api/v2/push/send';
const expoToken = (v: unknown): v is string => typeof v === 'string' && /^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/.test(v);
export const remotePushEnabled = () => Constants.expoConfig?.extra?.remotePushEnabled === true;
const projectId = () => Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
let lastToken: string | null = null;

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'COUPLES', importance: AndroidImportance.HIGH, vibrationPattern: [0, 200, 100, 200], lightColor: '#E8B4B8',
  });
}

/** Pide permiso (una vez; si fue denegado no insiste) y registra el token Expo de este dispositivo en la pareja. */
export async function requestLocalNotifications() {
  await ensureChannel();
  const permission = await Notifications.getPermissionsAsync();
  return permission.granted || (permission.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
}

export async function registerPush(cid: string, uid: string, requestPermission = false): Promise<PushResult> {
  try {
    if (requestPermission && !(await requestLocalNotifications())) return 'denied';
    if (!remotePushEnabled()) return 'locals-only';
    if (!(await Notifications.getPermissionsAsync()).granted) return 'denied';
    if (!Device.isDevice) return 'unsupported'; // locales sí funcionan en emulador; el token remoto no
    const pid = projectId();
    if (!pid) return 'no-project';
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: pid });
    const ref = doc(db, 'couples', cid, 'devices', uid);
    const stored: unknown = (await getDoc(ref).catch(() => null))?.get('tokens');
    const prev = Array.isArray(stored) ? stored.filter(expoToken) : [];
    if (flags.signingOut || auth.currentUser?.uid !== uid) return 'error';
    lastToken = data;
    await setDoc(ref, { tokens: [...prev.filter((t) => t !== data), data].slice(-3), updatedAt: serverTimestamp() });
    return 'ok';
  } catch (e) { console.warn('registerPush', e); return 'error'; }
}

/** Quita el token de este dispositivo (evita que otra cuenta en el mismo teléfono reciba avisos ajenos). */
export async function unregisterPush(cid: string, uid: string) {
  let token = lastToken;
  if (!token && remotePushEnabled() && Device.isDevice && projectId()) token = (await Notifications.getExpoPushTokenAsync({ projectId: projectId() }).catch(() => null))?.data ?? null;
  if (!token) return;
  if (auth.currentUser?.uid !== uid) return;
  await setDoc(doc(db, 'couples', cid, 'devices', uid), { tokens: arrayRemove(token), updatedAt: serverTimestamp() }, { merge: true });
  if (lastToken === token && (!auth.currentUser || auth.currentUser.uid === uid)) lastToken = null;
}

/**
 * Envío directo cliente→Expo Push (sin servidor, sin Cloud Functions). Es "mejor esfuerzo": si falla, no se reintenta.
 * El API de Expo no exige credenciales mientras la "seguridad mejorada" del proyecto esté desactivada (por defecto).
 */
export async function pushTo(tokens: string[], route: string) {
  if (!remotePushEnabled()) return;
  const valid = tokens.filter(expoToken);
  if (!valid.length) return;
  try {
    const res = await fetch(EXPO_PUSH, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(valid.map((to) => ({ to, title: 'COUPLES', body: 'Tienes actividad nueva. Abre la app para verla.', data: { route }, sound: 'default', channelId: 'default' }))),
    });
    if (!res.ok) console.warn('Expo push', res.status);
  } catch (e) { console.warn('pushTo', e); }
}

const isOurs = (id: string) => id.startsWith(PREFIX) || id.startsWith('daily-'); // 'daily-' = versión anterior
let queue: Promise<unknown> = Promise.resolve();

/** Reemplaza TODAS las notificaciones locales de COUPLES por el plan dado. Serializado para no pisarse. */
export function applyReminders(plan: Reminder[]): Promise<number> {
  const job = queue.then(async () => {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(all.filter((n) => isOurs(n.identifier)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
    if (!plan.length || !(await Notifications.getPermissionsAsync()).granted) return 0;
    await ensureChannel();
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
export function usePush(cid: string | null, uid: string) {
  useEffect(() => { if (cid) void registerPush(cid, uid); }, [cid, uid]);
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const r = last?.notification.request.content.data?.route;
    if (!last || flags.signingOut || auth.currentUser?.uid !== uid) return;
    if (typeof r === 'string' && (r === '/' || /^\/(calendar|schedule|tasks|milestones|capsule)$/.test(r) || (cid !== null && r === '/chat'))) {
      router.navigate(r as never);
    }
    void clearNotificationResponse().catch(console.warn);
  }, [last, uid, cid]);
}

export const clearNotificationResponse = () => Notifications.clearLastNotificationResponseAsync();
