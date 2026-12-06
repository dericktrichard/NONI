import { describe, expect, it } from "vitest";
import {
  moderateCharacterImageSchema,
  reportCharacterImageSchema,
} from "@/lib/validation/character-image";

describe("reportCharacterImageSchema", () => {
  it("accepts a report and trims the note", () => {
    const parsed = reportCharacterImageSchema.parse({
      slug: "ada",
      reason: "copyright",
      note: "  mine  ",
    });
    expect(parsed.note).toBe("mine");
  });

  it("refuses unknown reasons, bad slugs, long notes and extra fields", () => {
    const base = { slug: "ada", reason: "other", note: "" };
    expect(reportCharacterImageSchema.safeParse(base).success).toBe(true);
    expect(reportCharacterImageSchema.safeParse({ ...base, reason: "spam" }).success).toBe(false);
    expect(reportCharacterImageSchema.safeParse({ ...base, slug: "Ada Lovelace" }).success).toBe(false);
    expect(reportCharacterImageSchema.safeParse({ ...base, note: "x".repeat(301) }).success).toBe(false);
    expect(reportCharacterImageSchema.safeParse({ ...base, extra: 1 }).success).toBe(false);
  });
});

describe("moderateCharacterImageSchema", () => {
  it("needs a note to remove, but not to dismiss", () => {
    expect(moderateCharacterImageSchema.safeParse({ slug: "ada", action: "remove", note: "" }).success).toBe(false);
    expect(moderateCharacterImageSchema.safeParse({ slug: "ada", action: "remove", note: "DMCA claim" }).success).toBe(true);
    expect(moderateCharacterImageSchema.safeParse({ slug: "ada", action: "dismiss", note: "" }).success).toBe(true);
  });

  it("refuses other actions", () => {
    expect(moderateCharacterImageSchema.safeParse({ slug: "ada", action: "block", note: "abc" }).success).toBe(false);
  });
});
