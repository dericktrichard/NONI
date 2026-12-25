import { describe, expect, it } from "vitest";
import { moderateTitleSchema, reportTitleSchema } from "@/lib/validation/title-moderation";

describe("reportTitleSchema", () => {
  it("accepts a report with a reason and an optional note", () => {
    const parsed = reportTitleSchema.safeParse({ uid: "abc123", reason: "hateful", note: "" });
    expect(parsed.success).toBe(true);
  });

  it("refuses unknown reasons, odd ids and extra fields", () => {
    expect(reportTitleSchema.safeParse({ uid: "abc", reason: "spam", note: "" }).success).toBe(false);
    expect(reportTitleSchema.safeParse({ uid: "a/b", reason: "other", note: "" }).success).toBe(false);
    expect(
      reportTitleSchema.safeParse({ uid: "abc", reason: "other", note: "", extra: 1 }).success,
    ).toBe(false);
  });

  it("refuses hidden characters in the note", () => {
    expect(
      reportTitleSchema.safeParse({ uid: "abc", reason: "other", note: "a\u200bb" }).success,
    ).toBe(false);
  });
});

describe("moderateTitleSchema", () => {
  it("needs a note to remove or block, but not to dismiss", () => {
    expect(moderateTitleSchema.safeParse({ uid: "abc", action: "remove", note: "" }).success).toBe(false);
    expect(moderateTitleSchema.safeParse({ uid: "abc", action: "block", note: "ab" }).success).toBe(false);
    expect(moderateTitleSchema.safeParse({ uid: "abc", action: "remove", note: "slur" }).success).toBe(true);
    expect(moderateTitleSchema.safeParse({ uid: "abc", action: "dismiss", note: "" }).success).toBe(true);
  });

  it("refuses unknown actions", () => {
    expect(moderateTitleSchema.safeParse({ uid: "abc", action: "ban", note: "xxx" }).success).toBe(false);
  });
});
