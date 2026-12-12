import { describe, expect, it } from "vitest";
import { ageOn, planIdolImport } from "@/lib/belief/plan";
import type { IdolRow } from "@/lib/validation/idol";

const today = new Date("2026-12-12T00:00:00Z");
const row = (patch: Partial<IdolRow> = {}): IdolRow => ({
  name: "Test Star",
  category: "Solo singers",
  born: "1990-05-20",
  reach: [
    { platform: "youtube", count: 1_000_000, asOf: "2026-11-30", source: "https://example.com/a" },
  ],
  ...patch,
});
const plan = (rows: IdolRow[], existing: string[] = []) =>
  planIdolImport(rows, new Set(existing), today).items.map((item) => [item.status, item.reason]);

describe("ageOn", () => {
  it("counts whole years and rejects dates that do not exist", () => {
    expect(ageOn("2008-12-12", today)).toBe(18);
    expect(ageOn("2008-12-13", today)).toBe(17);
    expect(ageOn("2026-02-30", today)).toBeNaN();
  });
});

describe("planIdolImport", () => {
  it("accepts a valid adult with fresh numbers", () => {
    expect(plan([row()])).toEqual([["new", null]]);
  });

  it("refuses people under 18", () => {
    expect(plan([row({ born: "2010-01-01" })])).toEqual([["invalid", "Only adults can be added."]]);
  });

  it("refuses future and stale reach dates and a repeated platform", () => {
    const reach = (asOf: string) => [
      { platform: "youtube" as const, count: 5, asOf, source: "https://example.com/a" },
    ];
    expect(plan([row({ reach: reach("2027-01-01") })])[0]?.[1]).toMatch(/future/);
    expect(plan([row({ reach: reach("2025-01-01") })])[0]?.[1]).toMatch(/older/);
    const twice = [...reach("2026-11-01"), ...reach("2026-11-02")];
    expect(plan([row({ reach: twice })])[0]?.[1]).toMatch(/twice/);
  });

  it("skips stored idols and repeats in the file", () => {
    expect(plan([row(), row()], [])).toEqual([
      ["new", null],
      ["invalid", "Repeated in this file."],
    ]);
    expect(plan([row()], ["test-star"])[0]?.[0]).toBe("exists");
  });
});
