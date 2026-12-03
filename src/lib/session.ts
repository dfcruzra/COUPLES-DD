import { signOut } from 'firebase/auth';
import { createSessionEnder } from './endSession';
import { flags } from './flags';
import { auth } from './firebase';
import { clearLocalReminders, clearNotificationResponse, unregisterPush } from './notify';
import { clearWidget } from './widgetSync';

const session = createSessionEnder({
  revoke: async (cid) => {
    const user = auth.currentUser;
    if (user) await unregisterPush(cid, user.uid);
  },
  signOut: () => signOut(auth),
  cleanup: [clearLocalReminders, clearNotificationResponse, clearWidget],
  report: (error) => console.warn('logout cleanup', error),
});

export async function logout(cid?: string | null) {
  const alreadyEnding = session.isEnding();
  flags.signingOut = true;
  try { await session.end(cid); }
  finally { if (!alreadyEnding) flags.signingOut = false; }
}
