/**
 * A small note in this browser that a sign-up is waiting for its email link. When the visitor comes
 * back, even in a new tab or after the link opened the site, the session hook uses it to finish
 * the sign-in without asking for the password again.
 */
const KEY = "noni:verify-pending";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function markPending(): void {
  try {
    window.localStorage.setItem(KEY, String(Date.now()));
  } catch {}
}

export function clearPending(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {}
}

export function isPending(now = Date.now()): boolean {
  try {
    const stamp = Number(window.localStorage.getItem(KEY));
    if (Number.isFinite(stamp) && stamp > 0 && now - stamp < MAX_AGE_MS) return true;
    if (stamp > 0) window.localStorage.removeItem(KEY);
  } catch {}
  return false;
}
