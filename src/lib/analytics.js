import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase-config';
import { ANALYTICS_EVENTS, MEANINGFUL_EVENTS, sanitiseProps } from './tracking';

// Lightweight, privacy-safe product analytics in Firestore.
// Events carry an anonymous session id and, when signed in, the account
// uid so activation and retention can be measured. They never carry
// journal text, letter contents, mood ratings or other personal content;
// sanitiseProps drops anything that looks like it. Read access is
// founder-only in firestore.rules. Failures are silent by design:
// analytics must never break the product, including before the updated
// rules are published.
function sessionId() {
  try {
    let id = sessionStorage.getItem('eid_session_id');
    if (!id) {
      id = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
      sessionStorage.setItem('eid_session_id', id);
    }
    return id;
  } catch {
    return 's_unknown';
  }
}

export function track(event, props = {}) {
  if (!ANALYTICS_EVENTS.includes(event)) return;
  const payload = {
    event,
    sessionId: sessionId(),
    userId: auth.currentUser?.uid || '',
    props: sanitiseProps(props),
    createdAt: serverTimestamp(),
  };
  addDoc(collection(db, 'analytics_events'), payload).catch(() => {});

  if (MEANINGFUL_EVENTS.includes(event) && auth.currentUser) {
    try {
      const flag = `eid_first_action_${auth.currentUser.uid}`;
      if (!localStorage.getItem(flag)) {
        localStorage.setItem(flag, '1');
        track('first_meaningful_action', { via: event });
      }
    } catch {
      // Storage unavailable; activation still shows in event counts.
    }
  }
}

// One returning_user event per account per calendar day.
export function trackReturningUser(uid) {
  if (!uid) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const key = `eid_last_seen_${uid}`;
    const last = localStorage.getItem(key);
    if (last && last !== today) track('returning_user');
    localStorage.setItem(key, today);
  } catch {
    // Ignore; returning users also show in weekly active counts.
  }
}
