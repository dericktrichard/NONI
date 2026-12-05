import { describe, expect, it } from "vitest";
import {
  CHARACTER_HEADERS,
  buildCharacterWorkbook,
  decodeAbilities,
  decodeList,
  encodeAbilities,
  encodeList,
  type SheetCharacter,
} from "@/lib/xlsx/character-sheet";
import { readWorkbook } from "@/lib/xlsx/workbook";

const base: SheetCharacter = {
  code: "CA0001",
  slug: "ada",
  name: "Ada",
  verse: "Testverse",
  media: "anime",
  entity: "",
  continuity: "",
  attackPotency: "High 6-A",
  durability: "9-C",
  speed: "FTL",
  dimension: 3,
  aliases: ["A; B", "C"],
  tags: ["t1"],
  hax: [{ kind: "sealing", power: "High 6-A" }],
  resistances: [],
  status: "published",
  rank: 1,
  imageCredit: "",
  hasImage: false,
};

describe("lists and abilities in a cell", () => {
  it("encodes with semicolons and turns a semicolon inside an item into a comma", () => {
    expect(encodeList(["a", "b;c"])).toBe("a; b,c");
    expect(encodeList([])).toBe("");
  });
  it("decodes, trimming and dropping empty items", () => {
    expect(decodeList(" a ;b;; c ")).toEqual(["a", "b", "c"]);
    expect(decodeList("")).toEqual([]);
  });
  it("round trips abilities", () => {
    const list = [{ kind: "sealing", power: "High 6-A" }, { kind: "time-manipulation", power: "0" }];
    expect(decodeAbilities(encodeAbilities(list))).toEqual(list);
    expect(decodeAbilities("")).toEqual([]);
  });
  it("refuses malformed abilities", () => {
    for (const bad of ["sealing", ":power", "kind:", "a:b; nonsense"])
      expect(decodeAbilities(bad)).toBeNull();
  });
});

describe("buildCharacterWorkbook", () => {
  it("writes a Characters sheet and a Lists sheet", () => {
    const sheets = readWorkbook(
      buildCharacterWorkbook([base, { ...base, code: "CA0002", slug: "bob", name: "Bob", status: "draft", rank: null, dimension: null, hasImage: true }]),
    );
    expect(sheets.map((s) => s.name)).toEqual(["Characters", "Lists"]);
    expect(sheets[0]!.rows[0]).toEqual([...CHARACTER_HEADERS]);
    expect(sheets[0]!.rows[1]).toEqual([
      "CA0001", "ada", "Ada", "Testverse", "anime", "", "", "High 6-A", "9-C", "FTL", "3",
      "A, B; C", "t1", "sealing:High 6-A", "", "published", "1", "", "no",
    ]);
    expect(sheets[0]!.rows[2]![15]).toBe("draft");
    expect(sheets[0]!.rows[2]![18]).toBe("yes");
    expect(sheets[1]!.rows[0]).toEqual(["Medium", "Tier", "Speed", "Hax kind"]);
    expect(sheets[1]!.rows[1]![0]).toBe("anime");
  });

  it("works with no characters", () => {
    const [characters] = readWorkbook(buildCharacterWorkbook([]));
    expect(characters!.rows).toHaveLength(1);
  });
});
