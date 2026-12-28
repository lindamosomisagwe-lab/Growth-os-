import { addDoc, collection, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import { normaliseEmail, waitlistDocId } from './beta';
import { parseAttribution } from './tracking';
import { track } from './analytics';

// First Draft waitlist submission.
//
// Storage is Firestore `waitlist`, one document per email address: the
// document id is a hash of the normalised email, so joining twice
// updates consent and attribution on the same record instead of creating
// a duplicate. Buttondown remains the email list and sends its own
// confirmation email; joining the waitlist is the consent for waitlist
// emails, and the separate marketing checkbox covers occasional news.
//
// Until the updated Firestore rules are published, the new record shape
// is rejected by the old create-only rule, so submission falls back to
// the original record shape. Either way a successful submission is
// stored; confirmation is shown only after storage succeeds somewhere.
export async function submitWaitlist({ email, betaInterest, marketingConsent }) {
  const cleanEmail = normaliseEmail(email);
  const attribution = parseAttribution(window.location.search, document.referrer);
  const mutable = {
    betaInterest: Boolean(betaInterest),
    marketingConsent: Boolean(marketingConsent),
    ...attribution,
    updatedAt: serverTimestamp(),
  };

  const saveFirestore = async () => {
    const ref = doc(db, 'waitlist', await waitlistDocId(cleanEmail));
    try {
      // Repeat join: update consent and attribution on the same record.
      await updateDoc(ref, mutable);
      return 'updated';
    } catch (err) {
      if (err?.code === 'not-found') {
        await setDoc(ref, {
          email: cleanEmail,
          source: 'landing',
          status: 'Waitlisted',
          createdAt: serverTimestamp(),
          ...mutable,
        });
        return 'created';
      }
      // A record saved under the original shape before the updated
      // rules were published is missing the new fields; completing it
      // in place keeps one record per email.
      await setDoc(ref, {
        email: cleanEmail,
        source: 'landing',
        status: 'Waitlisted',
        ...mutable,
      }, { merge: true });
      return 'updated';
    }
  };

  const saveLegacyShape = () => addDoc(collection(db, 'waitlist'), {
    email: cleanEmail,
    betaInterest: Boolean(betaInterest),
    marketingConsent: Boolean(marketingConsent),
    source: 'landing',
    createdAt: serverTimestamp(),
  });

  const subscribeButtondown = async () => {
    const body = new URLSearchParams();
    body.append('email', cleanEmail);
    body.append('tag', 'first-draft-waitlist');
    if (betaInterest) body.append('tag', 'beta-interest');
    if (marketingConsent) body.append('tag', 'occasional-news');
    if (attribution.utmSource) body.append('tag', `source-${attribution.utmSource}`);
    await fetch('https://buttondown.com/api/emails/embed-subscribe/everindraft', {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  };

  let firestoreOutcome = null;
  try {
    firestoreOutcome = await saveFirestore();
  } catch (err) {
    // Most likely the updated rules are not published yet. Store the
    // original shape so the registration is never lost.
    try {
      await saveLegacyShape();
      firestoreOutcome = 'legacy';
    } catch (legacyErr) {
      console.error('Waitlist Firestore save failed:', err, legacyErr);
    }
  }

  let buttondownOk = false;
  try {
    await subscribeButtondown();
    buttondownOk = true;
  } catch (err) {
    console.error('Waitlist Buttondown subscribe failed:', err);
  }

  if (!firestoreOutcome && !buttondownOk) {
    throw new Error('waitlist_storage_failed');
  }
  if (!firestoreOutcome) {
    console.error('Waitlist stored in Buttondown only; Firestore save failed.');
  }
  track('waitlist_registered', {
    betaInterest: Boolean(betaInterest),
    utmSource: attribution.utmSource || 'direct',
  });
  return { firestoreOutcome, buttondownOk };
}
