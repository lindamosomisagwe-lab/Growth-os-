import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRatings, wheelAverage, ratedCount, lowestRatedDimension, emptyRatings } from '../src/lib/wheel.js';
import { localDateKey, streakFromDateKeys, coverUrlWithFallback } from '../src/lib/progress.js';

test('unassessed wheel has no invented score', () => {
  assert.equal(wheelAverage(emptyRatings()), null);
  assert.equal(ratedCount(emptyRatings()), 0);
  assert.equal(lowestRatedDimension(emptyRatings()), null);
});
test('partial wheel averages only rated dimensions', () => {
  const r = normalizeRatings({ mental_health: 8, creativity: 6, bogus: 10, relationships: 99 });
  assert.equal(wheelAverage(r), 7);
  assert.equal(ratedCount(r), 2);
  assert.equal(lowestRatedDimension(r).key, 'creativity');
});
test('streak uses local calendar days and survives until end of next day', () => {
  const today = new Date(2026, 11, 27, 23, 30);
  assert.equal(localDateKey(today), '2026-12-27');
  assert.equal(streakFromDateKeys(['2026-12-27','2026-12-26','2026-12-24'], today), 2);
  assert.equal(streakFromDateKeys(['2026-12-26','2026-12-25'], today), 2);
  assert.equal(streakFromDateKeys(['2026-12-25'], today), 0);
});
test('open library covers request a real 404 for missing covers', () => {
  assert.equal(coverUrlWithFallback('https://covers.openlibrary.org/b/isbn/1-L.jpg'), 'https://covers.openlibrary.org/b/isbn/1-L.jpg?default=false');
});
