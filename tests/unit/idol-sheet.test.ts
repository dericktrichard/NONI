import { describe, expect, it } from "vitest";
import { buildCharacterWorkbook } from "@/lib/xlsx/character-sheet";
import { IDOL_HEADERS, encodeReach, type SheetIdol } from "@/lib/xlsx/idol-sheet";
import { readWorkbook } from "@/lib/xlsx/workbook";

const idol: SheetIdol = {
  slug: "ada-example",
  name: "Ada Example",
  category: "Athletes",
  bornYear: 1990,
  aliases: ["A; B", "Ada"],
  summary: "A test idol.",
  reach: [
    { platform: "instagram", count: 1200, asOf: "2026-11-14" },
    { platform: "youtube", count: 300, asOf: "2026-12-07" },
  ],
  audience: 1500,
  score: 42.5,
  tier: "Rising",
  favourites: 3,
  status: "published",
  imageCredit: "",
  hasImage: false,
};

describe("idol sheet", () => {
  it("writes reach as platform:count@day", () => {
    expect(encodeReach(idol.reach)).toBe("instagram:1200@2026-11-14; youtube:300@2026-12-07");
    expect(encodeReach([])).toBe("");
  });

  it("adds an Idols sheet after Lists when idols are given", () => {
    const sheets = readWorkbook(buildCharacterWorkbook([], [idol, { ...idol, slug: "bob", name: "Bob", status: "draft", bornYear: null, score: null, hasImage: true }]));
    expect(sheets.map((s) => s.name)).toEqual(["Characters", "Lists", "Idols"]);
    const idols = sheets[2]!.rows;
    expect(idols[0]).toEqual([...IDOL_HEADERS]);
    expect(idols[1]).toEqual([
      "ada-example", "Ada Example", "Athletes", "1990", "A, B; Ada", "A test idol.",
      "instagram:1200@2026-11-14; youtube:300@2026-12-07", "1500", "42.5", "Rising", "3", "published", "", "no",
    ]);
    expect(idols[2]![11]).toBe("draft");
    expect(idols[2]![13]).toBe("yes");
  });

  it("leaves the workbook as it was when no idols are given", () => {
    expect(readWorkbook(buildCharacterWorkbook([])).map((s) => s.name)).toEqual(["Characters", "Lists"]);
  });

  it("writes only the header for an empty idol list", () => {
    const sheets = readWorkbook(buildCharacterWorkbook([], []));
    expect(sheets[2]!.rows).toEqual([[...IDOL_HEADERS]]);
  });
});
