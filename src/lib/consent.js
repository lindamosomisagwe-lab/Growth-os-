import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import { within } from './save';

// Wellness consent covers mood, sleep, energy, hydration, the reflection
// saved with them, and Wheel of Life scores. It is optional and can change any time.
export async function getWellnessConsent(uid) {
  const snap = await within(getDoc(doc(db, 'users', uid)));
  return snap.exists() && snap.data().wellnessConsent === true;
}

export async function setWellnessConsent(uid, allowed) {
  await within(setDoc(doc(db, 'users', uid), { wellnessConsent: allowed }, { merge: true }));
  // Consent history is append-only, so each change is its own record.
  await within(setDoc(doc(db, 'consent_records', `consent_${uid}_${Date.now()}`), {
    userId: uid,
    consentVersion: '1.3-wellness-and-wheel',
    healthDataConsent: allowed,
    consentTimestamp: serverTimestamp(),
  }));
}
