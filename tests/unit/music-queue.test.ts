import { describe, expect, it } from "vitest";
import { INITIAL, currentItem, reduce, type PlayerState } from "@/lib/music/player-state";
import { REPEAT_CYCLE, clock, orderFor, shuffledOrder, stepPosition } from "@/lib/music/queue";

const seeded = () => {
  let value = 7;
  return () => {
    value = (value * 48271) % 2147483647;
    return value / 2147483647;
  };
};

describe("shuffledOrder", () => {
  it("plays every track once and starts on the chosen one", () => {
    const order = shuffledOrder(8, 3, seeded());
    expect(order[0]).toBe(3);
    expect([...order].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("handles an empty and a single-track queue", () => {
    expect(shuffledOrder(0, 0, Math.random)).toEqual([]);
    expect(shuffledOrder(1, 0, Math.random)).toEqual([0]);
  });

  it("keeps the normal order when shuffle is off", () => {
    expect(orderFor(4, 2, false, Math.random)).toEqual([0, 1, 2, 3]);
  });
});

describe("stepPosition", () => {
  const base = { length: 3, repeat: "off", ended: false } as const;

  it("moves one step either way inside the queue", () => {
    expect(stepPosition({ ...base, pos: 1, dir: 1 })).toBe(2);
    expect(stepPosition({ ...base, pos: 1, dir: -1 })).toBe(0);
  });

  it("stops at the end unless repeating all", () => {
    expect(stepPosition({ ...base, pos: 2, dir: 1 })).toBeNull();
    expect(stepPosition({ ...base, pos: 2, dir: 1, repeat: "all" })).toBe(0);
    expect(stepPosition({ ...base, pos: 0, dir: -1, repeat: "all" })).toBe(2);
  });

  it("stays on the first track when going back from it", () => {
    expect(stepPosition({ ...base, pos: 0, dir: -1 })).toBe(0);
  });

  it("repeats one track only when it finishes, not when skipped", () => {
    expect(stepPosition({ ...base, pos: 1, dir: 1, repeat: "one", ended: true })).toBe(1);
    expect(stepPosition({ ...base, pos: 1, dir: 1, repeat: "one", ended: false })).toBe(2);
  });

  it("goes nowhere in an empty queue", () => {
    expect(stepPosition({ ...base, length: 0, pos: 0, dir: 1 })).toBeNull();
  });
});

describe("clock", () => {
  it("formats minutes and seconds", () => {
    expect(clock(0)).toBe("0:00");
    expect(clock(83.4)).toBe("1:23");
    expect(clock(600)).toBe("10:00");
  });

  it("copes with odd values", () => {
    expect(clock(Number.NaN)).toBe("0:00");
    expect(clock(-5)).toBe("0:00");
    expect(clock(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});

describe("REPEAT_CYCLE", () => {
  it("goes off, all, one, off", () => {
    expect(REPEAT_CYCLE.off).toBe("all");
    expect(REPEAT_CYCLE.all).toBe("one");
    expect(REPEAT_CYCLE.one).toBe("off");
  });
});

describe("player state", () => {
  const queue = ["a", "b", "c"].map((id) => ({ id, title: id, artist: "x", src: `https://m/${id}.mp3` }));
  const started: PlayerState = reduce(INITIAL, {
    type: "start",
    queue,
    order: [0, 1, 2],
    pos: 0,
    source: "noni",
  });

  it("opens and plays on start", () => {
    expect(started.open).toBe(true);
    expect(started.playing).toBe(true);
    expect(currentItem(started)?.id).toBe("a");
  });

  it("pausing keeps the player open", () => {
    const paused = reduce(started, { type: "pause" });
    expect(paused.open).toBe(true);
    expect(paused.playing).toBe(false);
    expect(currentItem(paused)?.id).toBe("a");
  });

  it("closing clears everything", () => {
    expect(reduce(started, { type: "close" })).toEqual(INITIAL);
    expect(currentItem(INITIAL)).toBeNull();
  });

  it("moves on when a track ends and stops after the last one", () => {
    const second = reduce(started, { type: "ended", repeat: "off" });
    expect(currentItem(second)?.id).toBe("b");
    const last = reduce({ ...started, pos: 2 }, { type: "ended", repeat: "off" });
    expect(last.playing).toBe(false);
    expect(currentItem(last)?.id).toBe("c");
    const wrapped = reduce({ ...started, pos: 2 }, { type: "ended", repeat: "all" });
    expect(currentItem(wrapped)?.id).toBe("a");
    expect(wrapped.playing).toBe(true);
  });

  it("ignores resume while closed and a jump outside the queue", () => {
    expect(reduce(INITIAL, { type: "resume" })).toBe(INITIAL);
    expect(reduce(started, { type: "jump", pos: 9 })).toBe(started);
    expect(currentItem(reduce(started, { type: "jump", pos: 2 }))?.id).toBe("c");
  });

  it("reports a failed track and lets playback resume", () => {
    const failed = reduce(started, { type: "failed" });
    expect(failed.playing).toBe(false);
    expect(failed.error).not.toBeNull();
    expect(reduce(failed, { type: "resume" }).error).toBeNull();
  });
});
