import { signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { clearLocalReminders, unregisterPush } from './notify';
import { clearWidget } from './widgetSync';

export async function logout() {
  const u = auth.currentUser;
  try {
    if (u) {
      const cid = (await getDoc(doc(db, 'users', u.uid))).get('coupleId') as string | null | undefined;
      if (cid) await unregisterPush(cid, u.uid);
    }
    await clearLocalReminders();
  } catch (e) { console.warn(e); }
  clearWidget();
  await signOut(auth);
}
