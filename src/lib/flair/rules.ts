import { hasHiddenChars } from "@/lib/validation/text";
import { isBlocked } from "@/lib/flair/blocklist";

export const FRAME_IDS = ["line", "double", "heavy", "mark"] as const;
export type FrameId = (typeof FRAME_IDS)[number];

export const TITLE_IDS = [
  "powerscaler",
  "lore-keeper",
  "feat-hunter",
  "underdog",
  "no-limits",
  "last-word",
] as const;
export type TitleId = (typeof TITLE_IDS)[number];

export type FlairKind = "frame" | "title";

export interface FlairItem<T extends string> {
  id: T;
  label: string;
  /** Glaze, bought once and not refundable */
  price: number;
}

export const FRAMES: ReadonlyArray<FlairItem<FrameId>> = [
  { id: "line", label: "Line", price: 200 },
  { id: "double", label: "Double", price: 300 },
  { id: "heavy", label: "Heavy", price: 400 },
  { id: "mark", label: "Mark", price: 500 },
];

export const TITLES: ReadonlyArray<FlairItem<TitleId>> = [
  { id: "powerscaler", label: "Powerscaler", price: 300 },
  { id: "lore-keeper", label: "Lore keeper", price: 300 },
  { id: "feat-hunter", label: "Feat hunter", price: 300 },
  { id: "underdog", label: "Underdog", price: 300 },
  { id: "no-limits", label: "No limits", price: 300 },
  { id: "last-word", label: "Last word", price: 300 },
];

export const isFrame = (value: unknown): value is FrameId =>
  typeof value === "string" && (FRAME_IDS as readonly string[]).includes(value);

export const isTitle = (value: unknown): value is TitleId =>
  typeof value === "string" && (TITLE_IDS as readonly string[]).includes(value);

/** What an item is and costs, or null when the id is not in the catalogue */
export function findFlair(id: string): { kind: FlairKind; price: number } | null {
  const frame = FRAMES.find((item) => item.id === id);
  if (frame) return { kind: "frame", price: frame.price };
  const title = TITLES.find((item) => item.id === id);
  if (title) return { kind: "title", price: title.price };
  return null;
}

export const titleLabel = (id: string | null | undefined): string | null =>
  TITLES.find((item) => item.id === id)?.label ?? null;

/** The player's own title. One purchase, then the text can be changed now and then. */
export const CUSTOM_ID = "custom";
export const CUSTOM_TITLE = { price: 500, min: 2, max: 24, cooldownDays: 7 } as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const ALLOWED = /^[\p{L}\p{N} '.!&-]+$/u;

export type TitleCheck = { ok: true; text: string } | { ok: false; error: string };

/** Tidies a custom title and says why it cannot be used, if it cannot */
export function checkTitleText(raw: string): TitleCheck {
  const bad = (error: string): TitleCheck => ({ ok: false, error });
  const text = raw.normalize("NFKC").replace(/\s+/g, " ").trim();
  const length = [...text].length;
  const { min, max } = CUSTOM_TITLE;

  if (hasHiddenChars(text)) return bad("That title has characters we cannot show.");
  if (length < min || length > max) return bad(`Use ${min} to ${max} characters.`);
  if (/https?|www/i.test(text) || /[\p{L}\p{N}]\.[\p{L}\p{N}]/u.test(text))
    return bad("Links are not allowed in a title.");
  if (!ALLOWED.test(text)) return bad("Use letters, numbers, spaces and . ' ! & - only.");
  if ((text.match(/\p{L}/gu) ?? []).length < 2) return bad("Use at least two letters.");
  if (isBlocked(text)) return bad("That title is not allowed.");
  return { ok: true, text };
}

/** Whole days until the text may be changed again, or 0 when it can be changed now */
export function titleWaitDays(changedAt: unknown, now: number): number {
  if (typeof changedAt !== "number") return 0;
  const left = changedAt + CUSTOM_TITLE.cooldownDays * DAY_MS - now;
  return left > 0 ? Math.ceil(left / DAY_MS) : 0;
}
