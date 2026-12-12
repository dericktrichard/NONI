import { describe, expect, it } from "vitest";
import { exploreHref, parentOf, parseExplore, stateHref } from "@/lib/explore/params";
import { groupSubcategories } from "@/lib/explore/subcategories";

const read = (query: string) => parseExplore(new URLSearchParams(query));

describe("groupSubcategories", () => {
  it("counts by verse, biggest first, then by name", () => {
    const rows = [
      { verseId: "boxing", verseName: "Boxing" },
      { verseId: "football", verseName: "Football" },
      { verseId: "football", verseName: "Football" },
      { verseId: "mma", verseName: "MMA" },
    ];
    expect(groupSubcategories(rows).map((item) => [item.id, item.count])).toEqual([
      ["football", 2],
      ["boxing", 1],
      ["mma", 1],
    ]);
  });

  it("skips rows without an id or a name", () => {
    expect(groupSubcategories([{ verseId: "x" }, { verseName: "Y" }, {}])).toEqual([]);
  });
});

describe("explore with a subcategory", () => {
  it("reads a verse under a medium that has subcategories", () => {
    const state = read("media=real-world&verse=football");
    expect(state.facet).toEqual({ kind: "verse", verseId: "football" });
    expect(parentOf(state)).toBe("real-world");
  });

  it("ignores the verse for other media and for bad values", () => {
    expect(read("media=anime&verse=football").facet).toEqual({ kind: "media", media: "anime" });
    expect(read("media=real-world&verse=Not%20A%20Slug").facet).toEqual({
      kind: "media",
      media: "real-world",
    });
  });

  it("builds and rebuilds the same address", () => {
    expect(exploreHref({ media: "real-world", verse: "football" })).toBe(
      "/?media=real-world&verse=football",
    );
    expect(stateHref(read("media=real-world&verse=football"), "grid")).toBe(
      "/?media=real-world&verse=football&view=grid",
    );
    expect(parentOf(read("media=anime"))).toBe("anime");
    expect(parentOf(read("all=1"))).toBeNull();
  });
});
