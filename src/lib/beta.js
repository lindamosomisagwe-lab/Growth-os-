// Ever in Draft private beta configuration.
// Founder access is enforced in firestore.rules by this same allowlist;
// keep the two in sync. Client checks here only decide what to render.
export const FOUNDER_EMAILS = ['lindasagwe@gmail.com', 'everindraft@gmail.com'];

// Private feedback form (Tally). Replace with the real Tally link when it
// exists; the founder dashboard links here for beta feedback.
export const FEEDBACK_URL = 'https://tally.so/r/everindraft-feedback';

export const BETA_COHORT_SIZE = 15;
export const BETA_WEEKS = 4;

export const PARTICIPANT_STATUSES = [
  'Waitlisted',
  'Applied',
  'Accepted',
  'Invited',
  'Active',
  'Completed',
  'Withdrawn',
];

export function isFounderEmail(email) {
  return typeof email === 'string' && FOUNDER_EMAILS.includes(email.trim().toLowerCase());
}

export function normaliseEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normaliseEmail(email));
}

// Invite codes look like EID-7K2M-9QX4. The alphabet excludes characters
// that are easy to misread when a code is copied from an email.
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateInviteCode(random = Math.random) {
  const block = () => Array.from({ length: 4 }, () =>
    CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)]).join('');
  return `EID-${block()}-${block()}`;
}

export function normaliseInviteCode(code) {
  return String(code || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function isInviteCodeShape(code) {
  return /^EID-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(normaliseInviteCode(code));
}

// Deterministic waitlist document id: SHA-256 of the normalised email.
// A repeat submission lands on the same document, so duplicates update
// consent fields instead of creating a second registration, and the raw
// email never appears in a document id or URL.
export async function waitlistDocId(email) {
  const bytes = new TextEncoder().encode(normaliseEmail(email));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
