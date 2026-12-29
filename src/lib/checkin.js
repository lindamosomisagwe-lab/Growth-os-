import {
  addDoc, collection, doc, getDoc, serverTimestamp, setDoc, updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase-config';
import { localDateKey, streakFromDateKeys } from './progress';
import { entryDay } from './dates';
import { track } from './analytics';

// Saves to today's check-in, making it if today has none yet, so a day
// is always one entry. Returns the saved entry.
export async function saveToday(uid, entries, changes) {
  const today = localDateKey();
  const existing = entries.find((entry) => entryDay(entry) === today);
  if (existing) {
    await updateDoc(doc(db, 'daily_logs', existing.id), { ...changes, updatedAt: serverTimestamp() });
    return { ...existing, ...changes };
  }
  const entry = {
    userId: uid, mood: null, win: '', intention: '', hydration: 0, sleep: null, energy: null, note: '',
    ...changes, localDateKey: today,
  };
  const ref = await addDoc(collection(db, 'daily_logs'), { ...entry, createdAt: serverTimestamp() });
  track('daily_checkin_completed', { via: 'daily_log' });
  // The entry is safe by now, so a failure here is not the person's problem.
  try {
    const progressRef = doc(db, 'user_progress', uid);
    const snap = await getDoc(progressRef);
    const keys = [...new Set([...entries.map(entryDay), today])];
    await setDoc(progressRef, {
      streakDays: streakFromDateKeys(keys),
      lastActiveDate: today,
      totalCheckIns: Math.max((snap.exists() && snap.data().totalCheckIns) || 0, keys.length),
    }, { merge: true });
  } catch (err) {
    console.error('Check-in saved, progress update failed:', err);
  }
  return { id: ref.id, ...entry, createdAt: new Date() };
}
