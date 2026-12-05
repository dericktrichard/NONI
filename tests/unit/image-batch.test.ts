import { describe, expect, it } from "vitest";
import { fitInside, planFiles } from "@/lib/images/batch";
import { creditField, sourceField } from "@/lib/validation/image-meta";

describe("planFiles", () => {
  it("matches files to codes by name, in any letter case", () => {
    expect(planFiles(["CA0001.jpg", "ca0002v01.PNG"]).map((p) => p.code)).toEqual([
      "CA0001",
      "CA0002V01",
    ]);
  });

  it("flags names that are not codes or not images", () => {
    const [a, b, c] = planFiles(["goku.png", "CA0001.gif", "CA0000.jpg"]);
    expect([a!.code, b!.code, c!.code]).toEqual([null, null, null]);
    expect(a!.problem).toBeTruthy();
  });

  it("only counts the first file for a repeated code", () => {
    const [first, second] = planFiles(["CA0001.jpg", "CA0001.png"]);
    expect(first!.problem).toBeNull();
    expect(second!.problem).toMatch(/same code/);
  });
});

describe("fitInside", () => {
  it("shrinks to fit and keeps the proportions", () => {
    expect(fitInside(1280, 1920, 640, 960)).toEqual({ width: 640, height: 960 });
    expect(fitInside(4000, 1000, 640, 960)).toEqual({ width: 640, height: 160 });
  });

  it("never enlarges", () => {
    expect(fitInside(300, 400, 640, 960)).toEqual({ width: 300, height: 400 });
  });
});

describe("image credit and source", () => {
  it("accepts an https link and trims it", () => {
    expect(sourceField.parse("  https://commons.wikimedia.org/wiki/File:A.jpg ")).toBe(
      "https://commons.wikimedia.org/wiki/File:A.jpg",
    );
  });

  it("refuses links that are not https, or are too long", () => {
    for (const bad of ["http://a.com", "javascript:alert(1)", "https://", "a.com", ""]) {
      expect(sourceField.safeParse(bad).success).toBe(false);
    }
    expect(sourceField.safeParse("https://a.com/" + "x".repeat(300)).success).toBe(false);
  });

  it("needs a credit", () => {
    expect(creditField.safeParse("   ").success).toBe(false);
    expect(creditField.parse(" Jane Doe ")).toBe("Jane Doe");
  });
});
