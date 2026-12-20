import { describe, expect, it } from "vitest";
import { ORDER_REF } from "@/lib/pay/events";
import { isReference } from "@/lib/pay/reference";

describe("order references", () => {
  it("accepts the short form and the older long form", () => {
    for (const ok of ["noni_0123456789abcdef", "noni_be66c0c3c21b44fd8786582737b813c3"]) {
      expect(ORDER_REF.test(ok)).toBe(true);
      expect(isReference(ok)).toBe(true);
    }
  });

  it("refuses anything else", () => {
    for (const bad of ["", "noni_", "noni_0123456789abcde", "noni_0123456789abcdeg", "NONI_0123456789abcdef", "noni_0123456789abcdef0", "x_0123456789abcdef", "noni_0123456789abcdef/../"])
      expect(ORDER_REF.test(bad)).toBe(false);
  });
});
