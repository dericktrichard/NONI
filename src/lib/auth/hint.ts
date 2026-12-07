export const HINT_KEY = "noni:session-hint";

export interface SessionHint {
  uid: string;
  verified: boolean;
  role: "user";
  handle: string;
  avatarUrl: string | null;
  avatarName: string | null;
  pins: string[];
  plus: boolean;
}

const text = (value: unknown): string | null => (typeof value === "string" ? value : null);

/** Reads a saved hint back and trusts nothing in it. Staff powers are never restored from it. */
export function parseHint(raw: string | null): SessionHint | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Record<string, unknown>;
    const uid = text(value.uid);
    const handle = text(value.handle);
    if (!uid || !handle) return null;
    const avatarUrl = text(value.avatarUrl);
    return {
      uid,
      verified: value.verified === true,
      role: "user",
      handle,
      avatarUrl: avatarUrl?.startsWith("https://") ? avatarUrl : null,
      avatarName: text(value.avatarName),
      pins: Array.isArray(value.pins)
        ? value.pins.filter((pin): pin is string => typeof pin === "string").slice(0, 2)
        : [],
      plus: value.plus === true,
    };
  } catch {
    return null;
  }
}

/** What is saved for the next visit. Nothing for a signed-out person or one who has no handle yet. */
export function serializeHint(
  user: {
    uid: string;
    verified: boolean;
    handle: string | null;
    avatarUrl: string | null;
    avatarName: string | null;
    pins?: string[];
    plus?: boolean;
  } | null,
): string | null {
  if (!user?.handle) return null;
  const { uid, verified, handle, avatarUrl, avatarName, pins, plus } = user;
  return JSON.stringify({ uid, verified, handle, avatarUrl, avatarName, pins, plus });
}
