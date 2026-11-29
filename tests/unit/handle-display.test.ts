import { describe, expect, it } from "vitest";
import { shownName } from "../../src/lib/format/handle";

describe("shownName", () => {
  it("capitalises the first letter", () => {
    expect(shownName("aprel_t")).toBe("Aprel_t");
  });

  it("keeps the rest as it is", () => {
    expect(shownName("dericK99")).toBe("DericK99");
  });

  it("handles an empty handle", () => {
    expect(shownName("")).toBe("");
  });
});
