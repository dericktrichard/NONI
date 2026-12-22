import { describe, expect, it } from "vitest";
import { isReference, shortReference } from "@/lib/pay/reference";

describe("shortReference", () => {
  it("is the last eight characters of the full reference", () => {
    const reference = "noni_0123456789abcdef";
    expect(isReference(reference)).toBe(true);
    expect(shortReference(reference)).toBe("89abcdef");
    expect(reference.endsWith(shortReference(reference))).toBe(true);
  });
  it("works for the older, longer references too", () => {
    const reference = "noni_" + "ab".repeat(16);
    expect(isReference(reference)).toBe(true);
    expect(shortReference(reference)).toHaveLength(8);
  });
});
