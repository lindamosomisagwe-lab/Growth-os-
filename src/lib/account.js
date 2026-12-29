import {
  collection, doc, getDoc, getDocsFromServer, query, where, writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase-config';

// Everything a person has written, stored with their account id.
export const PERSONAL_COLLECTIONS = [
  'goals', 'subgoals', 'tasks', 'mood_logs', 'daily_logs',
  'wheel_scores', 'vault_letters', 'xp_events', 'consent_records',
];
const USER_SUBCOLLECTIONS = ['preferences', 'onboarding'];
const BATCH_SIZE = 400;

const ownedBy = (name, uid) => getDocsFromServer(query(collection(db, name), where('userId', '==', uid)));

// Usage events hold no personal writing. Reading them needs the newest
// database rules, so a refusal here must never block an export or a
// deletion of the things people actually wrote.
async function readUsageEvents(uid) {
  try {
    return (await ownedBy('analytics_events', uid)).docs;
  } catch (err) {
    console.warn('Usage events could not be read:', err?.code || err);
    return [];
  }
}

// Reads the whole account before anything is changed. If any part
// cannot be read this throws, and nothing has been touched.
async function readAccount(uid) {
  const owned = {};
  for (const name of PERSONAL_COLLECTIONS) {
    owned[name] = (await ownedBy(name, uid)).docs;
  }
  const sub = {};
  for (const name of USER_SUBCOLLECTIONS) {
    sub[name] = (await getDocsFromServer(collection(db, 'users', uid, name))).docs;
  }
  const progress = await getDoc(doc(db, 'user_progress', uid));
  const profile = await getDoc(doc(db, 'users', uid));
  const events = await readUsageEvents(uid);
  return { owned, sub, progress, profile, events };
}

const plain = (docs) => docs.map((d) => ({ id: d.id, ...d.data() }));

export async function collectAccountData(uid) {
  const { owned, sub, progress, profile, events } = await readAccount(uid);
  const data = {};
  for (const [name, docs] of Object.entries(owned)) data[name] = plain(docs);
  for (const [name, docs] of Object.entries(sub)) data[`users_${name}`] = plain(docs);
  data.user_progress = progress.exists() ? [{ id: uid, ...progress.data() }] : [];
  data.users = profile.exists() ? [{ id: uid, ...profile.data() }] : [];
  data.analytics_events = plain(events);
  return data;
}

async function deleteRefs(refs) {
  for (let i = 0; i < refs.length; i += BATCH_SIZE) {
    const batch = writeBatch(db);
    refs.slice(i, i + BATCH_SIZE).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

export async function deleteAccountData(uid) {
  const { owned, sub, events } = await readAccount(uid);
  if (events.length) {
    try {
      await deleteRefs(events.map((d) => d.ref));
    } catch (err) {
      console.warn('Usage events could not be deleted:', err?.code || err);
    }
  }
  await deleteRefs([
    ...Object.values(owned).flat().map((d) => d.ref),
    ...Object.values(sub).flat().map((d) => d.ref),
    doc(db, 'user_progress', uid),
  ]);
  // The account record goes last: the database rules look at it.
  await deleteRefs([doc(db, 'users', uid)]);
}
