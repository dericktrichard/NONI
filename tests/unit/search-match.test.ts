import { describe, expect, it } from "vitest";
import { matchIdols, type SearchableIdol } from "@/lib/belief/search";
import { firstMatching, matchVia, rankByMatch } from "@/lib/search/match";
import { characterKeys } from "@/lib/search-keys";

const gojo = {
  name: "Gojo Satoru",
  verse: "Jujutsu Kaisen",
  aliases: ["The Strongest"],
  tags: ["Six Eyes", "Sorcerer"],
};

describe("matchVia", () => {
  it("tells a name from an alias from a tag", () => {
    expect(matchVia(gojo, "gojo")).toBe("name");
    expect(matchVia(gojo, "jujutsu")).toBe("name");
    expect(matchVia(gojo, "strongest")).toBe("alias");
    expect(matchVia(gojo, "six eyes")).toBe("tag");
    expect(matchVia(gojo, "zzz")).toBeNull();
  });
  it("needs every word, found in one group or the ones before it", () => {
    expect(matchVia(gojo, "gojo strongest")).toBe("alias");
    expect(matchVia(gojo, "gojo sorcerer")).toBe("tag");
    expect(matchVia(gojo, "gojo zzz")).toBeNull();
    expect(matchVia(gojo, "   ")).toBeNull();
  });
  it("ignores case and accents", () => {
    expect(matchVia({ name: "Beyonc\u00e9" }, "BEYONCE")).toBe("name");
  });
});

describe("rankByMatch", () => {
  it("puts names first, then aliases, then tags, and keeps the order inside each", () => {
    const items = [
      { name: "A tagged", tags: ["storm"] },
      { name: "B named storm" },
      { name: "C aliased", aliases: ["storm"] },
      { name: "D named storm" },
      { name: "E nothing" },
    ];
    expect(rankByMatch(items, "storm").map((entry) => entry.item.name)).toEqual([
      "B named storm",
      "D named storm",
      "C aliased",
      "A tagged",
    ]);
  });
});

describe("firstMatching", () => {
  it("returns the value that explains the match", () => {
    expect(firstMatching(["Sorcerer", "Six Eyes"], "eyes")).toBe("Six Eyes");
    expect(firstMatching(["Sorcerer"], "zzz")).toBeNull();
    expect(firstMatching(undefined, "zzz")).toBeNull();
  });
});

describe("characterKeys", () => {
  it("makes the name, aliases, verse and tags searchable", () => {
    const keys = characterKeys(gojo);
    for (const key of ["gojo", "stron", "jujutsu", "eyes", "sorc"]) expect(keys).toContain(key);
  });
});

describe("idol alias matches", () => {
  const idol = (id: string, name: string, aliases: string[]): SearchableIdol => ({
    id,
    name,
    aliases,
    rank: 1,
    categoryName: "Singers",
    tier: "Star",
    tierIndex: 3,
    imageUrl: null,
  });
  it("shows the alias only when the match came through it, and lists names first", () => {
    const field = [idol("a", "Rihanna", ["RiRi"]), idol("b", "Riri Williams Fan", [])];
    const hits = matchIdols(field, "riri");
    expect(hits.map((hit) => hit.id)).toEqual(["b", "a"]);
    expect(hits[0]).not.toHaveProperty("alias");
    expect(hits[1]?.alias).toBe("RiRi");
  });
});
