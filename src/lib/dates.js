import { localDateKey } from './progress.js';

// Dates arrive as Firestore Timestamps, plain {seconds} objects, or text.
export function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate();
  if (typeof value.seconds === 'number') return new Date(value.seconds * 1000);
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const timeOf = (value) => toDate(value)?.getTime() ?? 0;

export function keyToDate(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, m - 1, d);
}

const dayNumber = (key) => {
  const [y, m, d] = String(key).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
};

export const daysBetween = (fromKey, toKey) => dayNumber(toKey) - dayNumber(fromKey);

// The calendar day a check-in belongs to, for old and new entries.
export function entryDay(entry) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(entry.localDateKey || '')) return entry.localDateKey;
  if (/^\d{4}-\d{2}-\d{2}$/.test(entry.dateKey || '')) return entry.dateKey;
  return localDateKey(toDate(entry.createdAt) || new Date());
}

export const longDay = (date) => date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
export const fullDate = (date) => date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
export const monthName = (date, now = new Date()) => date.toLocaleDateString('en-US', date.getFullYear() === now.getFullYear()
  ? { month: 'long' } : { month: 'long', year: 'numeric' });

export function relativeDay(key, today = localDateKey()) {
  const gap = daysBetween(key, today);
  if (gap === 0) return 'Today';
  if (gap === 1) return 'Yesterday';
  if (gap < 7) return `On ${keyToDate(key).toLocaleDateString('en-US', { weekday: 'long' })}`;
  return `On ${keyToDate(key).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`;
}

const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export function quietDays(newerKey, olderKey) {
  const quiet = daysBetween(olderKey, newerKey) - 1;
  if (quiet < 1) return null;
  return `${WORDS[quiet] || quiet} quiet ${quiet === 1 ? 'day' : 'days'} in between. that’s allowed`;
}

// Newest first, one entry per day. Older versions could save several.
export function sortEntries(entries) {
  return [...entries].sort((a, b) => entryDay(b).localeCompare(entryDay(a)) || timeOf(b.createdAt) - timeOf(a.createdAt));
}
