/** One line of the moderation log, shaped for reading. The stored entries differ by kind, so this reads what they share. */
export interface LogEntry {
  id: string;
  /** Milliseconds, 0 when the entry has no time */
  at: number;
  type: string;
  action: string;
  target: string | null;
  actor: string | null;
  details: [string, string][];
}

const TARGET_KEYS = ["targetId", "characterId", "reference", "slug", "listId"] as const;
const ACTOR_KEYS = ["actorUid", "moderatorUid", "initiator"] as const;
const SKIP = new Set<string>(["targetType", "action", "at", ...TARGET_KEYS, ...ACTOR_KEYS]);
const MAX_DETAILS = 8;
const MAX_TEXT = 120;

const text = (value: unknown): string | null =>
  typeof value === "string"
    ? value.slice(0, MAX_TEXT)
    : typeof value === "number" || typeof value === "boolean"
      ? String(value)
      : null;

function first(data: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = text(data[key]);
    if (value) return value;
  }
  return null;
}

export function toLogEntry(id: string, data: Record<string, unknown>, at: number): LogEntry {
  const details = Object.entries(data)
    .filter(([key]) => !SKIP.has(key))
    .flatMap(([key, value]) => {
      const shown = text(value);
      return shown === null ? [] : [[key, shown] as [string, string]];
    })
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(0, MAX_DETAILS);

  return {
    id,
    at,
    type: text(data.targetType) ?? "unknown",
    action: text(data.action) ?? "unknown",
    target: first(data, TARGET_KEYS),
    actor: first(data, ACTOR_KEYS),
    details,
  };
}

/** Long ids are shortened, so a row stays readable on a phone */
export const shortId = (value: string): string =>
  value.length > 12 ? `${value.slice(0, 8)}...` : value;
