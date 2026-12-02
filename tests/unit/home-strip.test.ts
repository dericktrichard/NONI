import { describe, expect, it } from "vitest";
import { isEmptyStrip, parseStrip } from "../../src/lib/home/strip";

const empty = { glaze: [], champions: [], fan: null, banks: [] };

describe("parseStrip", () => {
  it("accepts a well formed reply", () => {
    expect(parseStrip(empty)).toEqual(empty);
  });

  it("treats a missing fan as none", () => {
    expect(parseStrip({ glaze: [], champions: [], banks: [] })?.fan).toBeNull();
  });

  it("rejects anything that is not the right shape", () => {
    expect(parseStrip(null)).toBeNull();
    expect(parseStrip("text")).toBeNull();
    expect(parseStrip({ glaze: [], champions: [] })).toBeNull();
    expect(parseStrip({ ...empty, fan: "no" })).toBeNull();
  });
});

describe("isEmptyStrip", () => {
  it("is true only when every column is empty", () => {
    expect(isEmptyStrip(empty)).toBe(true);
    expect(isEmptyStrip({ ...empty, banks: [{} as never] })).toBe(false);
  });
});
