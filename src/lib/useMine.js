import { useCallback, useEffect, useState } from 'react';
import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import { db } from '../firebase-config';
import { within } from './save';

// Asks the server itself. A normal read succeeds with nothing in it when
// there is no connection, which would look as if everything was deleted.
async function fetchMine(name, uid) {
  const snap = await within(getDocsFromServer(query(collection(db, name), where('userId', '==', uid))));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Loads this person's records from one or more collections.
// `names` must be a constant defined outside the component.
export default function useMine(uid, names) {
  const [state, setState] = useState({ status: 'loading', data: {} });
  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, status: 'loading' }));
    try {
      const lists = await Promise.all(names.map((name) => fetchMine(name, uid)));
      setState({ status: 'ready', data: Object.fromEntries(names.map((name, i) => [name, lists[i]])) });
    } catch (err) {
      console.error('Could not load:', names.join(', '), err);
      setState({ status: 'error', data: {} });
    }
  }, [uid, names]);
  useEffect(() => { load(); }, [load]);
  const change = useCallback((name, update) => setState((prev) => ({
    ...prev, data: { ...prev.data, [name]: update(prev.data[name] || []) },
  })), []);
  return { ...state, reload: load, change };
}
