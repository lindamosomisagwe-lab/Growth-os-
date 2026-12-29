// Firestore keeps a save waiting forever while there is no connection.
// This gives up after a few seconds so the page can say so.
export class NotSaved extends Error {}

export function within(work, ms = 12000) {
  let timer;
  const limit = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new NotSaved('timed out')), ms);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

// Making the id first means trying again writes over the same record
// instead of adding a second one.
export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
