import { describe, expect, it } from "vitest";
import { validMatchupPath } from "@/lib/security/matchup-gate";

describe("validMatchupPath", () => {
  it("accepts two different slugs", () => {
    expect(validMatchupPath("/matchups/goku/saitama")).toBe(true);
    expect(validMatchupPath("/matchups/one-punch-man/son-goku-2")).toBe(true);
  });
  it("refuses the same slug twice, bad characters and over-long slugs", () => {
    expect(validMatchupPath("/matchups/goku/goku")).toBe(false);
    expect(validMatchupPath("/matchups/Goku/saitama")).toBe(false);
    expect(validMatchupPath("/matchups/goku/sai_tama")).toBe(false);
    expect(validMatchupPath(`/matchups/goku/${"a".repeat(81)}`)).toBe(false);
  });
  it("refuses other shapes", () => {
    expect(validMatchupPath("/matchups/goku")).toBe(false);
    expect(validMatchupPath("/matchups/goku/saitama/extra")).toBe(false);
    expect(validMatchupPath("/characters/goku/saitama")).toBe(false);
  });
});
