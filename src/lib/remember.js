// Remembers whether someone was signed in last time, so visitors see the
// homepage straight away while returning people don't see it flash past.
const KEY = 'eid_was_signed_in';

export const wasSignedIn = () => {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
};
export const rememberSignedIn = (signedIn) => {
  try {
    if (signedIn) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch { /* storage unavailable */ }
};
