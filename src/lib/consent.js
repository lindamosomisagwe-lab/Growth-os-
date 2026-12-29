import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase-config';

// Wellness consent covers mood, sleep, energy, hydration and the
// reflection saved with them. It is optional and can change any time.
export async function getWellnessConsent(uid) {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() && snap.data().wellnessConsent === true;
}

export async function setWellnessConsent(uid, allowed) {
  await setDoc(doc(db, 'users', uid), { wellnessConsent: allowed }, { merge: true });
  // Consent history is append-only, so each change is its own record.
  await setDoc(doc(db, 'consent_records', `consent_${uid}_${Date.now()}`), {
    userId: uid,
    consentVersion: '1.2-wellness-setting',
    healthDataConsent: allowed,
    consentTimestamp: serverTimestamp(),
  });
}
