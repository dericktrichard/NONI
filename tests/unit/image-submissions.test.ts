import { describe, expect, it } from "vitest";
import { PENDING_PER_USER, submitBlock, type SubmitState } from "@/lib/characters/image-submissions";
import { moderateSubmissionSchema } from "@/lib/validation/image-submission";

const ok: SubmitState = {
  characterExists: true,
  hasImage: false,
  profileExists: true,
  blocked: false,
  pendingHere: false,
  pendingTotal: 0,
};

describe("submitBlock", () => {
  it("allows a normal suggestion", () => {
    expect(submitBlock(ok)).toBeNull();
    expect(submitBlock({ ...ok, pendingTotal: PENDING_PER_USER - 1 })).toBeNull();
  });

  it("refuses each way a suggestion cannot be taken", () => {
    expect(submitBlock({ ...ok, characterExists: false })?.status).toBe(404);
    expect(submitBlock({ ...ok, hasImage: true })?.status).toBe(409);
    expect(submitBlock({ ...ok, profileExists: false })?.status).toBe(409);
    expect(submitBlock({ ...ok, blocked: true })?.status).toBe(403);
    expect(submitBlock({ ...ok, pendingHere: true })?.status).toBe(409);
    expect(submitBlock({ ...ok, pendingTotal: PENDING_PER_USER })?.status).toBe(429);
  });
});

describe("moderateSubmissionSchema", () => {
  const base = { slug: "ada", uid: "user_1", action: "approve", note: "" };

  it("needs no note to approve, but one to reject or block", () => {
    expect(moderateSubmissionSchema.safeParse(base).success).toBe(true);
    expect(moderateSubmissionSchema.safeParse({ ...base, action: "reject" }).success).toBe(false);
    expect(moderateSubmissionSchema.safeParse({ ...base, action: "block", note: "copied art" }).success).toBe(true);
  });

  it("refuses bad ids, other actions and extra fields", () => {
    expect(moderateSubmissionSchema.safeParse({ ...base, uid: "a/b" }).success).toBe(false);
    expect(moderateSubmissionSchema.safeParse({ ...base, slug: "Not A Slug" }).success).toBe(false);
    expect(moderateSubmissionSchema.safeParse({ ...base, action: "delete" }).success).toBe(false);
    expect(moderateSubmissionSchema.safeParse({ ...base, extra: 1 }).success).toBe(false);
  });
});
