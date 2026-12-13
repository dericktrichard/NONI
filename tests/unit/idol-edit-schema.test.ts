import { describe, expect, it } from "vitest";
import { idolEditSchema } from "@/lib/validation/idol-edit";

const valid = {
  slug: "taylor-swift",
  name: "Taylor Swift",
  category: "Singers",
  aliases: ["T-Swift"],
  summary: "American singer-songwriter.",
};

describe("idolEditSchema", () => {
  it("accepts a normal edit, with or without photo removal", () => {
    expect(idolEditSchema.safeParse(valid).success).toBe(true);
    expect(idolEditSchema.safeParse({ ...valid, removeImage: true }).success).toBe(true);
    expect(idolEditSchema.safeParse({ ...valid, summary: "", aliases: [] }).success).toBe(true);
  });

  it("refuses unknown fields, so numbers and ranks cannot be set here", () => {
    expect(idolEditSchema.safeParse({ ...valid, score: 9000 }).success).toBe(false);
    expect(idolEditSchema.safeParse({ ...valid, reach: [] }).success).toBe(false);
  });

  it("refuses a bad slug, an empty name or too many aliases", () => {
    expect(idolEditSchema.safeParse({ ...valid, slug: "Not A Slug" }).success).toBe(false);
    expect(idolEditSchema.safeParse({ ...valid, name: "  " }).success).toBe(false);
    expect(
      idolEditSchema.safeParse({ ...valid, aliases: Array.from({ length: 9 }, (_, i) => `a${i}`) }).success,
    ).toBe(false);
  });
});
