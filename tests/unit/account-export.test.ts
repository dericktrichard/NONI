import { describe, expect, it } from "vitest";
import { EXPORT_CAP, plain } from "@/lib/account/export";

const stamp = (iso: string) => ({ toDate: () => new Date(iso) });

describe("plain", () => {
  it("turns timestamps into ISO strings, however deep", () => {
    expect(plain({ at: stamp("2026-12-06T10:00:00Z"), nested: { at: stamp("2026-01-01T00:00:00Z") } })).toEqual({
      at: "2026-12-06T10:00:00.000Z",
      nested: { at: "2026-01-01T00:00:00.000Z" },
    });
    expect(plain([stamp("2026-12-06T10:00:00Z")])).toEqual(["2026-12-06T10:00:00.000Z"]);
  });

  it("leaves other values as they are", () => {
    expect(plain({ a: 1, b: "x", c: null, d: [true] })).toEqual({
      a: 1,
      b: "x",
      c: null,
      d: [true],
    });
  });

  it("keeps a sensible cap", () => {
    expect(EXPORT_CAP).toBeGreaterThan(0);
  });
});
