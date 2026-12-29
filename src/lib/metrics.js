// Pure dashboard calculations. Inputs are plain records with Date
// objects already resolved from Firestore timestamps.

const DAY = 24 * 60 * 60 * 1000;

export function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

// Registrations per day for the last `days` days, oldest first,
// including zero days so the chart has no gaps.
export function registrationsByDay(waitlist, days = 30, now = new Date()) {
  const counts = new Map();
  for (let i = days - 1; i >= 0; i -= 1) {
    counts.set(dayKey(new Date(now.getTime() - i * DAY)), 0);
  }
  for (const entry of waitlist) {
    if (!entry.createdAt) continue;
    const key = dayKey(entry.createdAt);
    if (counts.has(key)) counts.set(key, counts.get(key) + 1);
  }
  return Array.from(counts, ([day, count]) => ({ day, count }));
}

export function countBy(items, keyOf) {
  const counts = {};
  for (const item of items) {
    const key = keyOf(item) || 'Unknown';
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

export function utmBreakdown(waitlist) {
  return countBy(waitlist, (entry) => entry.utmSource || 'direct / unknown');
}

function userKey(event) {
  return event.userId || event.sessionId || '';
}

// Distinct signed-in users active in the last 7 days.
export function weeklyActiveUsers(events, now = new Date()) {
  const since = now.getTime() - 7 * DAY;
  const users = new Set();
  for (const event of events) {
    if (event.userId && event.createdAt && event.createdAt.getTime() >= since) {
      users.add(event.userId);
    }
  }
  return users.size;
}

export function featureAdoption(events) {
  return countBy(events, (event) => event.event);
}

// Activation: share of created accounts that reached a first
// meaningful action. Returns null until there is an account to measure.
export function activationRate(events) {
  const created = new Set();
  const activated = new Set();
  for (const event of events) {
    if (!event.userId) continue;
    if (event.event === 'account_created') created.add(event.userId);
    if (event.event === 'first_meaningful_action') activated.add(event.userId);
  }
  if (created.size === 0) return null;
  const both = [...created].filter((uid) => activated.has(uid)).length;
  return { rate: both / created.size, activated: both, created: created.size };
}

// Retention at day N: of accounts created at least N days ago, the
// share with any signed-in event in the week starting N days after
// creation. Returns null until a cohort is old enough to judge.
export function retentionAt(events, days, now = new Date()) {
  const createdAt = new Map();
  const activity = new Map();
  for (const event of events) {
    if (!event.userId || !event.createdAt) continue;
    if (event.event === 'account_created') {
      const prev = createdAt.get(event.userId);
      if (!prev || event.createdAt < prev) createdAt.set(event.userId, event.createdAt);
    }
    if (!activity.has(event.userId)) activity.set(event.userId, []);
    activity.get(event.userId).push(event.createdAt.getTime());
  }
  let cohort = 0;
  let retained = 0;
  for (const [uid, created] of createdAt) {
    if (now.getTime() - created.getTime() < days * DAY) continue;
    cohort += 1;
    const windowStart = created.getTime() + days * DAY;
    const windowEnd = windowStart + 7 * DAY;
    if ((activity.get(uid) || []).some((t) => t >= windowStart && t < windowEnd)) {
      retained += 1;
    }
  }
  if (cohort === 0) return null;
  return { rate: retained / cohort, retained, cohort };
}

export function waitlistCsv(waitlist) {
  // A leading = + - or @ would run as a formula in a spreadsheet.
  const escape = (value) => `"${String(value ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const header = [
    'email', 'status', 'beta_interest', 'marketing_consent',
    'utm_source', 'utm_medium', 'utm_campaign', 'referrer', 'registered_at',
  ];
  const rows = waitlist.map((entry) => [
    entry.email || '',
    entry.status || 'Waitlisted',
    entry.betaInterest ? 'yes' : 'no',
    entry.marketingConsent ? 'yes' : 'no',
    entry.utmSource || '',
    entry.utmMedium || '',
    entry.utmCampaign || '',
    entry.referrer || '',
    entry.createdAt ? entry.createdAt.toISOString() : '',
  ].map(escape).join(','));
  return [header.join(','), ...rows].join('\n');
}
