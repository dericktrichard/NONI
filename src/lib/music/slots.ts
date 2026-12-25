export const MUSIC_SLOTS = { free: 4, max: 20, price: 10 } as const;

const MAX_EXTRA = MUSIC_SLOTS.max - MUSIC_SLOTS.free;

export function cleanExtra(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value)
    ? Math.min(MAX_EXTRA, Math.max(0, value))
    : 0;
}

export const slotTotal = (extra: unknown): number => MUSIC_SLOTS.free + cleanExtra(extra);

export function nextSlot(extra: unknown): number | null {
  const total = slotTotal(extra);
  return total < MUSIC_SLOTS.max ? total + 1 : null;
}
