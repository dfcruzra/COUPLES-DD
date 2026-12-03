import { equal, rejects } from 'node:assert/strict';
import { test } from 'node:test';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  applyActionCode, confirmPasswordReset, connectAuthEmulator, createUserWithEmailAndPassword,
  getAuth, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updateProfile,
} from 'firebase/auth';
import { getAuthRoute } from '../src/lib/authRoute';

test('Auth local: registro, verificación, salida y recuperación de contraseña', async () => {
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (!host || !/^127\.0\.0\.1:\d+$/.test(host)) throw new Error('Se requiere Auth Emulator local');
  const projectId = 'demo-nido';
  const app = initializeApp({ projectId, apiKey: 'demo-only' }, 'auth-regression');
  try {
    const auth = getAuth(app);
    connectAuthEmulator(auth, `http://${host}`, { disableWarnings: true });
    const email = 'couples-test@example.test';
    const { user } = await createUserWithEmailAndPassword(auth, email, 'couples-test-1');
    await updateProfile(user, { displayName: 'Cuenta de prueba' });
    equal(getAuthRoute(false, true, user.emailVerified), 'verify');
    async function codeFor(requestType: string) {
      const response = await fetch(`http://${host}/emulator/v1/projects/${projectId}/oobCodes`);
      equal(response.ok, true);
      const { oobCodes } = await response.json() as { oobCodes: { email: string; requestType: string; oobCode: string }[] };
      const code = oobCodes.find((entry) => entry.email === email && entry.requestType === requestType)?.oobCode;
      if (!code) throw new Error('El emulador no generó el código de prueba');
      return code;
    }
    await sendEmailVerification(user);
    await applyActionCode(auth, await codeFor('VERIFY_EMAIL'));
    await user.reload();
    equal((await user.getIdTokenResult(true)).claims.email_verified, true);
    equal(getAuthRoute(false, true, user.emailVerified), 'app');
    await signOut(auth);
    equal(auth.currentUser, null);
    equal(getAuthRoute(false, false, true), 'guest');
    await sendPasswordResetEmail(auth, email);
    await confirmPasswordReset(auth, await codeFor('PASSWORD_RESET'), 'couples-test-2');
    await rejects(signInWithEmailAndPassword(auth, email, 'couples-test-1'));
    const restored = await signInWithEmailAndPassword(auth, email, 'couples-test-2');
    equal(restored.user.emailVerified, true);
    equal(restored.user.displayName, 'Cuenta de prueba');
    await signOut(auth);
  } finally { await deleteApp(app); }
});
