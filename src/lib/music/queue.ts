export type Repeat = "off" | "all" | "one";

export const REPEAT_CYCLE: Record<Repeat, Repeat> = { off: "all", all: "one", one: "off" };

/** Every position once, in random order, with `first` at the front */
export function shuffledOrder(length: number, first: number, random: () => number): number[] {
  if (length <= 0) return [];
  const rest = Array.from({ length }, (_, index) => index).filter((index) => index !== first);
  for (let i = rest.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j]!, rest[i]!];
  }
  return [first, ...rest];
}

export const orderFor = (
  length: number,
  first: number,
  shuffle: boolean,
  random: () => number,
): number[] =>
  shuffle ? shuffledOrder(length, first, random) : Array.from({ length }, (_, index) => index);

/**
 * Where to go from `pos`, or null to stay put. A finished track in repeat-one plays again,
 * the end of the queue wraps only in repeat-all, and going back from the first track stays on it.
 */
export function stepPosition(input: {
  pos: number;
  length: number;
  dir: 1 | -1;
  repeat: Repeat;
  ended: boolean;
}): number | null {
  const { pos, length, dir, repeat, ended } = input;
  if (length === 0) return null;
  if (ended && repeat === "one") return pos;
  const next = pos + dir;
  if (next >= 0 && next < length) return next;
  if (repeat === "all") return dir === 1 ? 0 : length - 1;
  return dir === -1 ? 0 : null;
}

/** 83.4 becomes 1:23 */
export function clock(seconds: number): string {
  const whole = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}
