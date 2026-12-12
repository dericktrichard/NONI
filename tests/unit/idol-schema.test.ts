import { describe, expect, it } from "vitest";
import { parseIdolImport } from "@/lib/belief/import";

const entry = {
  name: "Test Star",
  category: "Solo singers",
  born: "1990-05-20",
  reach: [{ platform: "youtube", count: 10, asOf: "2026-11-30", source: "https://example.com/a" }],
};
const file = (row: object) => JSON.stringify({ idols: [row] });

describe("parseIdolImport", () => {
  it("accepts a well formed file", () => {
    expect(parseIdolImport(file(entry)).ok).toBe(true);
  });

  it("names the row and field of the first problem", () => {
    const result = parseIdolImport(file({ ...entry, reach: [] }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/^Row 1, reach/);
  });

  it("refuses unknown platforms, plain http sources and unknown fields", () => {
    const bad = (patch: object) => parseIdolImport(file({ ...entry, ...patch })).ok;
    expect(bad({ reach: [{ ...entry.reach[0], platform: "myspace" }] })).toBe(false);
    expect(bad({ reach: [{ ...entry.reach[0], source: "http://example.com" }] })).toBe(false);
    expect(bad({ followers: 5 })).toBe(false);
  });

  it("refuses text that is not JSON", () => {
    expect(parseIdolImport("nope")).toEqual({ ok: false, error: "That is not valid JSON." });
  });
});
