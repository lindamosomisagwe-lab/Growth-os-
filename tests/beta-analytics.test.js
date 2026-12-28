import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateInviteCode, isFounderEmail, isInviteCodeShape, normaliseInviteCode,
} from '../src/lib/beta.js';
import { parseAttribution, sanitiseProps } from '../src/lib/tracking.js';
import {
  activationRate, registrationsByDay, retentionAt, utmBreakdown,
  waitlistCsv, weeklyActiveUsers,
} from '../src/lib/metrics.js';

test('invite codes have the expected shape and normalise', () => {
  let seed = 0.123456;
  const random = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const code = generateInviteCode(random);
  assert.equal(isInviteCodeShape(code), true);
  assert.equal(normaliseInviteCode(' eid-abcd-2345 '), 'EID-ABCD-2345');
  assert.equal(isInviteCodeShape('hello'), false);
});

test('founder allowlist is exact', () => {
  assert.equal(isFounderEmail('everindraft@gmail.com'), true);
  assert.equal(isFounderEmail(' Lindasagwe@gmail.com '), true);
  assert.equal(isFounderEmail('someone@example.com'), false);
  assert.equal(isFounderEmail(''), false);
});

test('analytics props drop sensitive content', () => {
  const clean = sanitiseProps({
    via: 'today',
    mood: 'happy',
    journalText: 'dear diary',
    email: 'a@example.com',
    count: 3,
    ok: true,
    long: 'x'.repeat(100),
  });
  assert.deepEqual(clean, { via: 'today', count: 3, ok: true });
});

test('attribution parses UTM and reduces referrer to origin', () => {
  const result = parseAttribution(
    '?utm_source=Instagram&utm_medium=social&utm_campaign=first-draft',
    'https://www.instagram.com/everindraft/?private=1',
  );
  assert.deepEqual(result, {
    utmSource: 'instagram',
    utmMedium: 'social',
    utmCampaign: 'first-draft',
    referrer: 'https://www.instagram.com',
  });
  assert.deepEqual(parseAttribution('', ''), {
    utmSource: '', utmMedium: '', utmCampaign: '', referrer: '',
  });
});

test('dashboard metrics compute from plain records', () => {
  const now = new Date('2027-01-15T12:00:00Z');
  const waitlist = [
    { email: 'a@example.com', status: 'Waitlisted', betaInterest: true, utmSource: 'instagram', createdAt: new Date('2027-01-15T08:00:00Z') },
    { email: 'b@example.com', status: 'Invited', utmSource: '', createdAt: new Date('2027-01-14T08:00:00Z') },
  ];
  const byDay = registrationsByDay(waitlist, 3, now);
  assert.deepEqual(byDay.map((d) => d.count), [0, 1, 1]);
  assert.deepEqual(utmBreakdown(waitlist), { instagram: 1, 'direct / unknown': 1 });
  assert.match(waitlistCsv(waitlist), /a@example\.com/);

  const events = [
    { event: 'account_created', userId: 'u1', createdAt: new Date('2026-12-01T00:00:00Z') },
    { event: 'first_meaningful_action', userId: 'u1', createdAt: new Date('2026-12-01T01:00:00Z') },
    { event: 'account_created', userId: 'u2', createdAt: new Date('2026-12-01T00:00:00Z') },
    { event: 'daily_checkin_completed', userId: 'u1', createdAt: new Date('2026-12-09T00:00:00Z') },
    { event: 'daily_checkin_completed', userId: 'u1', createdAt: new Date('2027-01-14T00:00:00Z') },
  ];
  assert.deepEqual(activationRate(events), { rate: 0.5, activated: 1, created: 2 });
  assert.equal(weeklyActiveUsers(events, now), 1);
  assert.deepEqual(retentionAt(events, 7, now), { rate: 0.5, retained: 1, cohort: 2 });
  assert.equal(retentionAt([], 28, now), null);
});
