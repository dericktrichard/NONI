import { describe, expect, it } from "vitest";
import { ownArgumentIssue } from "@/lib/matchup/own-argument";
import { argumentEditSchema, argumentRemoveSchema } from "@/lib/validation/argument";

const text = "A clear case that is long enough to pass.";

describe("ownArgumentIssue", () => {
  it("lets an author change a visible argument", () => {
    expect(ownArgumentIssue("visible")).toBeNull();
    expect(ownArgumentIssue(undefined)).toBeNull();
  });

  it("keeps hidden arguments with the moderators", () => {
    expect(ownArgumentIssue("hidden")).toMatch(/moderator/);
  });
});

describe("argumentEditSchema", () => {
  it("accepts a pair and a body", () => {
    expect(argumentEditSchema.safeParse({ a: "goku", b: "naruto", body: text }).success).toBe(true);
  });

  it("refuses a short body, extra fields and a self matchup", () => {
    expect(argumentEditSchema.safeParse({ a: "goku", b: "naruto", body: "short" }).success).toBe(false);
    expect(argumentEditSchema.safeParse({ a: "goku", b: "naruto", body: text, side: "a" }).success).toBe(false);
    expect(argumentEditSchema.safeParse({ a: "goku", b: "goku", body: text }).success).toBe(false);
  });
});

describe("argumentRemoveSchema", () => {
  it("needs two different characters and nothing else", () => {
    expect(argumentRemoveSchema.safeParse({ a: "goku", b: "naruto" }).success).toBe(true);
    expect(argumentRemoveSchema.safeParse({ a: "goku", b: "goku" }).success).toBe(false);
    expect(argumentRemoveSchema.safeParse({ a: "goku", b: "naruto", id: "x" }).success).toBe(false);
  });
});
