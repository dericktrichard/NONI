import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, parsePrefs, serializePrefs } from "@/lib/music/prefs";

describe("parsePrefs", () => {
  it("falls back to the defaults for nothing or nonsense", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("not json")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("null")).toEqual(DEFAULT_PREFS);
  });

  it("round trips saved preferences", () => {
    const saved = { volume: 0.3, muted: true, shuffle: true, repeat: "all" } as const;
    expect(parsePrefs(serializePrefs(saved))).toEqual(saved);
  });

  it("keeps the volume between 0 and 1 and ignores odd values", () => {
    expect(parsePrefs('{"volume":5}').volume).toBe(1);
    expect(parsePrefs('{"volume":-2}').volume).toBe(0);
    expect(parsePrefs('{"volume":"loud","repeat":"sometimes","muted":"yes"}')).toEqual(DEFAULT_PREFS);
  });
});
