import { describe, expect, it } from "vitest";
import { isReference } from "@/lib/pay/reference";

describe("isReference", () => {
  it("accepts an order number NONI made", () => {
    expect(isReference("noni_be66c0c3c21b44fd8786582737b813c3")).toBe(true);
  });

  it("refuses anything else", () => {
    expect(isReference("")).toBe(false);
    expect(isReference(42)).toBe(false);
    expect(isReference("noni_xyz")).toBe(false);
    expect(isReference("order_be66c0c3c21b44fd8786582737b813c3")).toBe(false);
    expect(isReference("noni_be66c0c3c21b44fd8786582737b813c3/../x")).toBe(false);
  });
});
