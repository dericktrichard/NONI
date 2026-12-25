import { describe, expect, it } from "vitest";
import { FAVOURITE_PAGE, parseAfter } from "@/lib/favourites/page";

describe("parseAfter", () => {
  it("treats a missing cursor as the first page", () => {
    expect(parseAfter(null)).toBeNull();
    expect(parseAfter("")).toBeNull();
  });

  it("accepts a character id", () => {
    expect(parseAfter("senjumaru-shutara")).toBe("senjumaru-shutara");
    expect(parseAfter("a_b-9")).toBe("a_b-9");
  });

  it("refuses anything that is not a plain id", () => {
    expect(parseAfter("../users")).toBeUndefined();
    expect(parseAfter("a/b")).toBeUndefined();
    expect(parseAfter("a b")).toBeUndefined();
    expect(parseAfter("x".repeat(129))).toBeUndefined();
  });

  it("keeps a sensible page size", () => {
    expect(FAVOURITE_PAGE).toBeGreaterThan(0);
    expect(FAVOURITE_PAGE).toBeLessThanOrEqual(50);
  });
});
