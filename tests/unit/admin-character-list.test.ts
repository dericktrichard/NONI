import { describe, expect, it } from "vitest";
import { cursorOf, searchKeyOf, tabOf } from "@/lib/admin/character-list";

describe("admin character list", () => {
  it("searches by the start of the first word", () => {
    expect(searchKeyOf("Gojo Satoru")).toBe("gojo");
    expect(searchKeyOf("  gojo ")).toBe("gojo");
    expect(searchKeyOf("abcdefghijklmnop")).toBe("abcdefghijkl");
  });

  it("has nothing to search for under two letters", () => {
    expect(searchKeyOf("")).toBeNull();
    expect(searchKeyOf("g")).toBeNull();
  });

  it("lets a typed term win over the Drafts tab", () => {
    expect(tabOf("drafts", null)).toBe("drafts");
    expect(tabOf("drafts", "gojo")).toBe("rank");
    expect(tabOf(undefined, null)).toBe("rank");
    expect(tabOf("other", null)).toBe("rank");
  });

  it("accepts only a rank or a slug as a cursor", () => {
    expect(cursorOf("rank", "120")).toBe(120);
    expect(cursorOf("rank", "12a")).toBeNull();
    expect(cursorOf("rank", "1234567890")).toBeNull();
    expect(cursorOf("rank", null)).toBeNull();
    expect(cursorOf("drafts", "gojo-satoru")).toBe("gojo-satoru");
    expect(cursorOf("drafts", "../x")).toBeNull();
    expect(cursorOf("drafts", "")).toBeNull();
  });
});
