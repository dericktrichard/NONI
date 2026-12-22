import { describe, expect, it } from "vitest";
import { cleanPins, isPinnable, orderRails, togglePins } from "@/lib/home/pins";
import { pinsSchema } from "@/lib/validation/pins";

const rails = ["top", "media-anime", "media-manga", "media-comic"].map((id) => ({ id }));
const ids = (list: { id: string }[]) => list.map((r) => r.id);

describe("isPinnable", () => {
  it("allows medium rails only", () => {
    expect(isPinnable("media-anime")).toBe(true);
    expect(isPinnable("top")).toBe(false);
    expect(isPinnable("media-nope")).toBe(false);
    expect(isPinnable("anime")).toBe(false);
  });
});

describe("cleanPins", () => {
  it("keeps valid, unique ids up to the limit and drops the rest", () => {
    expect(cleanPins(["media-anime", "media-anime", "top", 4, "media-manga", "media-comic"])).toEqual([
      "media-anime",
      "media-manga",
    ]);
    expect(cleanPins("media-anime")).toEqual([]);
    expect(cleanPins(undefined)).toEqual([]);
  });
});

describe("togglePins", () => {
  it("adds, removes and stops at the limit", () => {
    expect(togglePins([], "media-anime")).toEqual(["media-anime"]);
    expect(togglePins(["media-anime"], "media-anime")).toEqual([]);
    expect(togglePins(["media-anime", "media-manga"], "media-comic")).toBeNull();
    expect(togglePins(["media-anime", "media-manga"], "media-manga")).toEqual(["media-anime"]);
  });

  it("never pins the overall ranking", () => {
    expect(togglePins([], "top")).toBeNull();
  });
});

describe("orderRails", () => {
  it("puts the overall ranking first when nothing is pinned", () => {
    expect(ids(orderRails(rails, []))).toEqual(["top", "media-anime", "media-manga", "media-comic"]);
  });

  it("puts pins first and the overall ranking right after them", () => {
    expect(ids(orderRails(rails, ["media-comic"]))).toEqual(["media-comic", "top", "media-anime", "media-manga"]);
    expect(ids(orderRails(rails, ["media-manga", "media-comic"]))).toEqual([
      "media-manga",
      "media-comic",
      "top",
      "media-anime",
    ]);
  });

  it("ignores pins for rails that are not shown", () => {
    expect(ids(orderRails(rails, ["media-novel"]))).toEqual(["top", "media-anime", "media-manga", "media-comic"]);
  });
});

describe("pinsSchema", () => {
  it("accepts up to two different medium rails", () => {
    expect(pinsSchema.safeParse({ rails: [] }).success).toBe(true);
    expect(pinsSchema.safeParse({ rails: ["media-anime", "media-manga"] }).success).toBe(true);
  });

  it("accepts up to the Plus maximum, and refuses five, repeats, other ids and extra fields", () => {
    // The free limit of 2 is checked when pins are saved, where Plus is known
    expect(
      pinsSchema.safeParse({ rails: ["media-anime", "media-manga", "media-comic", "media-novel"] }).success,
    ).toBe(true);
    expect(
      pinsSchema.safeParse({
        rails: ["media-anime", "media-manga", "media-comic", "media-novel", "media-manhwa"],
      }).success,
    ).toBe(false);
    expect(pinsSchema.safeParse({ rails: ["media-anime", "media-anime"] }).success).toBe(false);
    expect(pinsSchema.safeParse({ rails: ["top"] }).success).toBe(false);
    expect(pinsSchema.safeParse({ rails: [], extra: 1 }).success).toBe(false);
  });
});
