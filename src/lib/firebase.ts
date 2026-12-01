import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
// @ts-ignore: getReactNativePersistence existe en el bundle React Native; los tipos web no lo declaran
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

const app = getApps().length
  ? getApp()
  : initializeApp({
      apiKey: process.env.EXPO_PUBLIC_FB_API_KEY,
      authDomain: process.env.EXPO_PUBLIC_FB_AUTH_DOMAIN,
      projectId: process.env.EXPO_PUBLIC_FB_PROJECT_ID,
      messagingSenderId: process.env.EXPO_PUBLIC_FB_SENDER_ID,
      appId: process.env.EXPO_PUBLIC_FB_APP_ID,
    });

// try/catch: Fast Refresh re-evalúa el módulo y estas inits solo pueden correr una vez.
export const auth = (() => {
  try { return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }); }
  catch { return getAuth(app); }
})();
export const db = (() => {
  try { return initializeFirestore(app, { experimentalAutoDetectLongPolling: true }); }
  catch { return getFirestore(app); }
})();
