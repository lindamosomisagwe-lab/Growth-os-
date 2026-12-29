import { useCallback, useState } from 'react';

// Keeps unsaved words while this tab is open, so changing page or
// refreshing doesn't lose them. Cleared once saved and on sign-out.
const PREFIX = 'eid_draft_';

function read(key) {
  try { return JSON.parse(sessionStorage.getItem(PREFIX + key)); } catch { return null; }
}

export function clearDrafts() {
  try {
    Object.keys(sessionStorage).filter((key) => key.startsWith(PREFIX)).forEach((key) => sessionStorage.removeItem(key));
  } catch { /* storage unavailable */ }
}

export default function useDraft(key, initial) {
  const [value, setValue] = useState(() => read(key) ?? initial);
  const update = useCallback((next) => {
    setValue(next);
    try { sessionStorage.setItem(PREFIX + key, JSON.stringify(next)); } catch { /* storage unavailable */ }
  }, [key]);
  const clear = useCallback((next) => {
    setValue(next);
    try { sessionStorage.removeItem(PREFIX + key); } catch { /* storage unavailable */ }
  }, [key]);
  return [value, update, clear];
}
