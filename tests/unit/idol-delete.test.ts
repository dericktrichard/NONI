import { describe, expect, it } from "vitest";
import { idolDeleteSchema } from "@/lib/validation/idol-delete";

describe("idolDeleteSchema", () => {
  it("takes one slug and nothing else", () => {
    expect(idolDeleteSchema.safeParse({ slug: "aria-moon" }).success).toBe(true);
    expect(idolDeleteSchema.safeParse({ slug: "Aria Moon" }).success).toBe(false);
    expect(idolDeleteSchema.safeParse({ slug: "a".repeat(81) }).success).toBe(false);
    expect(idolDeleteSchema.safeParse({ slug: "aria", extra: 1 }).success).toBe(false);
    expect(idolDeleteSchema.safeParse({}).success).toBe(false);
  });
});
