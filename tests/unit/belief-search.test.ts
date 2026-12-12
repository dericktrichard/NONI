import { describe, expect, it } from "vitest";
import { idolTerm, matchIdols, type SearchableIdol } from "@/lib/belief/search";

const idol = (id: string, name: string, rank: number, aliases: string[] = []): SearchableIdol => ({
  id,
  name,
  aliases,
  rank,
  categoryName: "Singers",
  tier: "Star",
  tierIndex: 3,
  imageUrl: null,
});

const field = [
  idol("rihanna", "Rihanna", 3, ["RiRi"]),
  idol("beyonce", "Beyoncé", 1, ["Queen Bey"]),
  idol("bey-two", "Bey Blade Band", 5),
  idol("burna", "Burna Boy", 2, ["African Giant"]),
];

describe("idolTerm", () => {
  it("cleans the text and refuses what is too short or too long", () => {
    expect(idolTerm("  BeyoncÉ! ")).toBe("beyonce");
    expect(idolTerm("a")).toBeNull();
    expect(idolTerm("***")).toBeNull();
    expect(idolTerm("x".repeat(41))).toBeNull();
  });
});

describe("matchIdols", () => {
  it("finds by name without accents, and by alias", () => {
    expect(matchIdols(field, "beyonce").map((h) => h.id)).toEqual(["beyonce"]);
    expect(matchIdols(field, "riri").map((h) => h.id)).toEqual(["rihanna"]);
    expect(matchIdols(field, "african giant").map((h) => h.id)).toEqual(["burna"]);
  });
  it("needs every word, and puts names that start with the text first", () => {
    expect(matchIdols(field, "boy burna")).toHaveLength(1);
    expect(matchIdols(field, "boy zzz")).toHaveLength(0);
    expect(matchIdols(field, "bey").map((h) => h.id)).toEqual(["beyonce", "bey-two"]);
  });
  it("is limited, and leaves out the ranking fields", () => {
    expect(matchIdols(field, "ri", 1)).toHaveLength(1);
    expect(matchIdols(field, "burna")[0]).not.toHaveProperty("aliases");
  });
});
