import { daysBetween, keyToDate, toDate } from './dates.js';
import { localDateKey } from './progress.js';

// A letter opens on the day that was chosen, wherever the person is now.
export function letterState(letter, today = localDateKey()) {
  const key = /^\d{4}-\d{2}-\d{2}$/.test(letter.revealDateKey || '') ? letter.revealDateKey : localDateKey(toDate(letter.revealDate) || new Date());
  const wait = daysBetween(today, key);
  return { opens: keyToDate(key), wait, state: letter.status === 'opened' ? 'opened' : wait <= 0 ? 'ready' : 'sealed' };
}
