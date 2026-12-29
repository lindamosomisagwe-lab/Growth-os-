// Signing up creates the account first and redeems the invite just after.
// The app waits here in between, so nobody sees the invite page flash by.
let pending = null;

export function beginAccess() {
  let finish;
  pending = new Promise((resolve) => { finish = resolve; });
  return finish;
}

export async function waitForAccess() {
  if (!pending) return '';
  const message = await pending;
  pending = null;
  return message || '';
}
