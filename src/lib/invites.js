import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase-config';
import { within } from './save';
import { isFounderEmail, normaliseInviteCode } from './beta';

// Beta invite codes live in Firestore `beta_invites`, one document per
// code with the code as its id. Rules allow anyone to fetch a single
// code they already hold (codes are high entropy), only the founder to
// list, create or revoke, and a signed-in invitee to mark their own
// code accepted exactly once.

export async function checkInvite(code, uid) {
  const clean = normaliseInviteCode(code);
  if (!clean) return { ok: false, reason: 'missing' };
  let snap;
  try {
    snap = await within(getDoc(doc(db, 'beta_invites', clean)));
  } catch (err) {
    if (err?.code === 'permission-denied') return { ok: false, reason: 'not_switched_on' };
    return { ok: false, reason: 'unavailable' };
  }
  if (!snap.exists()) return { ok: false, reason: 'invalid' };
  const data = snap.data();
  if (data.revoked || data.status === 'revoked') return { ok: false, reason: 'revoked' };
  // Used by this same person: an earlier try stopped halfway, so finish it.
  if (data.status === 'accepted' && uid && data.acceptedBy === uid) return { ok: true, code: clean, mine: true };
  if (data.status === 'accepted') return { ok: false, reason: 'used' };
  if (data.status !== 'pending') return { ok: false, reason: 'invalid' };
  return { ok: true, code: clean, email: data.email || '' };
}

export const INVITE_MESSAGES = {
  missing: 'Ever in Draft is in private beta. Please enter your invite code, or join the First Draft waitlist.',
  invalid: 'That invite code does not look right. Please check it and try again.',
  used: 'That invite code has already been used. Please sign in with the account it created.',
  revoked: 'That invite code is no longer active. Please join the First Draft waitlist.',
  not_switched_on: 'Beta invitations are not switched on yet. Please join the First Draft waitlist and we will write when your place opens.',
  unavailable: 'We could not check that invite code. Please try again in a moment.',
};

// After account creation: mark the code accepted and flag the account
// as a beta participant. Founder accounts never need a code.
export async function redeemInvite(code, user, { mine = false } = {}) {
  const clean = normaliseInviteCode(code);
  if (!mine) await within(updateDoc(doc(db, 'beta_invites', clean), {
    status: 'accepted',
    acceptedBy: user.uid,
    acceptedAt: serverTimestamp(),
  }));
  await within(setDoc(doc(db, 'users', user.uid), {
    email: user.email || '',
    betaAccess: true,
    inviteCode: clean,
    ageAndTermsConfirmedAt: serverTimestamp(),
  }, { merge: true }));
}

export function bypassesInvite(user) {
  return Boolean(user) && isFounderEmail(user.email);
}
