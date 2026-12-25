import { describe, expect, it } from "vitest";
import { pickTab } from "@/lib/profile/tabs";

describe("pickTab", () => {
  const ids = ["favourites", "lists", "badges"];

  it("keeps a remembered tab that exists", () => {
    expect(pickTab("lists", ids, "favourites")).toBe("lists");
  });

  it("falls back when nothing is remembered", () => {
    expect(pickTab(null, ids, "favourites")).toBe("favourites");
  });

  it("falls back when the tab is not offered to this viewer", () => {
    expect(pickTab("feats", ids, "favourites")).toBe("favourites");
    expect(pickTab("", ids, "favourites")).toBe("favourites");
  });
});
