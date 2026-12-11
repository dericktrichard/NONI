import { describe, expect, it } from "vitest";
import { bankSlugFromReason, chunk } from "@/lib/account/cleanup";

describe("bankSlugFromReason", () => {
  it("reads the character from a bank line", () => {
    expect(bankSlugFromReason("bank goku")).toBe("goku");
    expect(bankSlugFromReason("bank gojo-satoru")).toBe("gojo-satoru");
  });

  it("ignores every other kind of line", () => {
    expect(bankSlugFromReason("bank-x")).toBeNull();
    expect(bankSlugFromReason("bank ")).toBeNull();
    expect(bankSlugFromReason("bank Goku")).toBeNull();
    expect(bankSlugFromReason("stake win")).toBeNull();
    expect(bankSlugFromReason(undefined)).toBeNull();
  });
});

describe("chunk", () => {
  it("splits in order and keeps the remainder", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it("returns nothing for nothing", () => {
    expect(chunk([], 3)).toEqual([]);
  });
});
