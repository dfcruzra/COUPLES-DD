import { doc, getDocFromServer, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { unlinkCouple } from './pairing';

export async function reportSafety(cid: string, uid: string, other: string, message?: { id: string; text: string }) {
  const id = cid + '-' + (message?.id ?? 'vinculo');
  const ref = doc(db, 'safetyReports', uid, 'items', id);
  if ((await getDocFromServer(ref)).exists()) return;
  await setDoc(ref, {
    coupleId: cid, reportedUid: other, createdAt: serverTimestamp(),
    messageId: message?.id ?? null, messageText: message?.text ?? null,
  });
}

export async function blockPartner(cid: string, uid: string, other: string) {
  const partner = doc(db, 'couples', cid);
  const block = doc(db, 'users', uid, 'blocked', other);
  const [pair, previous] = await Promise.all([getDocFromServer(partner), getDocFromServer(block)]);
  if (!previous.exists()) {
    const batch = writeBatch(db);
    if (!pair.get('closed')) batch.update(partner, { closed: true, closedBy: uid });
    batch.set(block, { coupleId: cid, createdAt: serverTimestamp() });
    await batch.commit();
  }
  await unlinkCouple(cid, uid);
}
