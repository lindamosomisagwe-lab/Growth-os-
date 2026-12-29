import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import { localDateKey, streakFromDateKeys } from './progress';
import { entryDay } from './dates';
import { within } from './save';
import { track } from './analytics';

// Saves one day's check-in. The record is named after the person and the
// day, so two devices or two tries still make a single entry.
export async function saveDay(uid, entries, changes, day) {
  const existing = entries.find((entry) => entryDay(entry) === day);
  if (existing) {
    await within(updateDoc(doc(db, 'daily_logs', existing.id), { ...changes, updatedAt: serverTimestamp() }));
    return { ...existing, ...changes };
  }
  const id = `${uid}_${day}`;
  const entry = { userId: uid, ...changes, localDateKey: day };
  await within(setDoc(doc(db, 'daily_logs', id), { ...entry, createdAt: serverTimestamp() }, { merge: true }));
  track('daily_checkin_completed', { via: 'daily_log' });
  countCheckIn(uid, [...entries.map(entryDay), day]).catch((err) => console.error('Check-in saved, progress update failed:', err));
  return { id, ...entry, createdAt: new Date() };
}

async function countCheckIn(uid, days) {
  const ref = doc(db, 'user_progress', uid);
  const snap = await getDoc(ref);
  const keys = [...new Set(days)];
  await setDoc(ref, {
    streakDays: streakFromDateKeys(keys),
    lastActiveDate: localDateKey(),
    totalCheckIns: Math.max((snap.exists() && snap.data().totalCheckIns) || 0, keys.length),
  }, { merge: true });
}
