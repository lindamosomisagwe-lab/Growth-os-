// Pure helpers for privacy-safe analytics and marketing attribution.
// No Firebase imports here so these stay unit-testable in Node.

export const ANALYTICS_EVENTS = [
  'landing_view',
  'waitlist_registered',
  'account_created',
  'onboarding_completed',
  'first_meaningful_action',
  'daily_checkin_completed',
  'wheel_completed',
  'goal_created',
  'goal_progress_updated',
  'vault_used',
  'resource_clicked',
  'returning_user',
];

// Events that count as a first meaningful action for activation.
export const MEANINGFUL_EVENTS = [
  'daily_checkin_completed',
  'wheel_completed',
  'goal_created',
  'vault_used',
];

const SENSITIVE_KEY = /(journal|letter|mood|note|text|body|title|name|email|password|rating|score|content)/i;

// Only short, non-sensitive primitive properties may leave the device.
// Anything that looks like personal content is dropped, not trimmed.
export function sanitiseProps(props = {}) {
  const clean = {};
  for (const [key, value] of Object.entries(props || {})) {
    if (Object.keys(clean).length >= 8) break;
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,31}$/.test(key)) continue;
    if (SENSITIVE_KEY.test(key)) continue;
    if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) {
      clean[key] = value;
    } else if (typeof value === 'string' && value.length <= 64 && !value.includes('@')) {
      clean[key] = value;
    }
  }
  return clean;
}

function cleanUtm(value) {
  const text = String(value || '').trim().toLowerCase().slice(0, 64);
  return /^[a-z0-9._\- ]*$/.test(text) ? text : '';
}

// UTM attribution from a query string, plus a referrer reduced to its
// origin so full URLs (which can carry personal paths) are never stored.
export function parseAttribution(search = '', referrer = '') {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  let referrerOrigin = '';
  try {
    if (referrer) referrerOrigin = new URL(referrer).origin.slice(0, 128);
  } catch {
    referrerOrigin = '';
  }
  return {
    utmSource: cleanUtm(params.get('utm_source')),
    utmMedium: cleanUtm(params.get('utm_medium')),
    utmCampaign: cleanUtm(params.get('utm_campaign')),
    referrer: referrerOrigin,
  };
}

const ARRIVAL_KEY = 'eid_arrival';

// Remembers how someone first arrived, so reading another page before
// joining doesn't lose which post they came from.
export function rememberArrival() {
  try {
    if (!sessionStorage.getItem(ARRIVAL_KEY)) {
      sessionStorage.setItem(ARRIVAL_KEY, JSON.stringify(parseAttribution(window.location.search, document.referrer)));
    }
  } catch { /* storage unavailable */ }
}
export function arrival() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(ARRIVAL_KEY));
    if (saved) return saved;
  } catch { /* storage unavailable */ }
  return parseAttribution(window.location.search, document.referrer);
}

// Page addresses can say which part of life someone was looking at.
// Only campaign tags are kept in what goes to page analytics.
export function cleanUrl(address) {
  const url = new URL(address);
  const keep = new URLSearchParams([...url.searchParams].filter(([key]) => key.startsWith('utm_')));
  url.search = keep.toString();
  url.hash = '';
  return url.toString();
}
