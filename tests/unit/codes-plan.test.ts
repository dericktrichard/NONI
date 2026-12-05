import { describe, expect, it } from "vitest";
import { MAX_SEQUENCE } from "@/lib/codes/format";
import { planCodes, type CodeRecord } from "@/lib/codes/plan";

const record = (code: string, slug: string, group: string, variant = 0): CodeRecord => ({
  code,
  slug,
  group,
  variant,
});

describe("planCodes", () => {
  it("gives each new character its own plain code, in order", () => {
    const plan = planCodes([], [{ slug: "a", group: "a" }, { slug: "b", group: "b" }], 1);
    expect(plan.assignments.map((r) => r.code)).toEqual(["CA0001", "CA0002"]);
    expect(plan.next).toBe(3);
  });

  it("gives versions of one character V01, V02 after the plain code", () => {
    const rows = ["x", "x-dc", "x-film"].map((slug) => ({ slug, group: "x" }));
    const plan = planCodes([], rows, 1);
    expect(plan.assignments.map((r) => r.code)).toEqual(["CA0001", "CA0001V01", "CA0001V02"]);
    expect(plan.next).toBe(2);
  });

  it("continues an existing group without using a new base", () => {
    const plan = planCodes(
      [record("CA0005", "x", "x"), record("CA0005V01", "x-dc", "x", 1)],
      [{ slug: "x-film", group: "x" }],
      6,
    );
    expect(plan.assignments.map((r) => r.code)).toEqual(["CA0005V02"]);
    expect(plan.next).toBe(6);
  });

  it("leaves characters that already have a code alone, and repeats in the input", () => {
    const plan = planCodes(
      [record("CA0001", "a", "a")],
      [{ slug: "a", group: "a" }, { slug: "b", group: "b" }, { slug: "b", group: "b" }],
      2,
    );
    expect(plan.assignments.map((r) => r.slug)).toEqual(["b"]);
  });

  it("skips a version when its character already has 99", () => {
    const plan = planCodes(
      [record("CA0001", "x", "x"), record("CA0001V99", "x-99", "x", 99)],
      [{ slug: "x-more", group: "x" }],
      2,
    );
    expect(plan.assignments).toEqual([]);
    expect(plan.skipped).toEqual(["x-more"]);
  });

  it("moves to the next letter after 9999", () => {
    const plan = planCodes([], [{ slug: "a", group: "a" }, { slug: "b", group: "b" }], 9999);
    expect(plan.assignments.map((r) => r.code)).toEqual(["CA9999", "CB0001"]);
    expect(plan.next).toBe(10001);
  });

  it("throws when the codes are used up", () => {
    expect(() => planCodes([], [{ slug: "a", group: "a" }], MAX_SEQUENCE + 1)).toThrow();
  });
});
