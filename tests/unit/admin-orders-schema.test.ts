import { describe, expect, it } from "vitest";
import { adminOrderSchema } from "@/lib/validation/admin-orders";

const ref = "noni_" + "a1".repeat(16);

describe("adminOrderSchema", () => {
  it("accepts a reversal and an unflag", () => {
    expect(adminOrderSchema.safeParse({ op: "reverse", reference: ref, kind: "refund" }).success).toBe(true);
    expect(adminOrderSchema.safeParse({ op: "unflag", reference: ref }).success).toBe(true);
  });

  it("refuses a reference that is not one of ours", () => {
    expect(adminOrderSchema.safeParse({ op: "unflag", reference: "../users/x" }).success).toBe(false);
    expect(adminOrderSchema.safeParse({ op: "unflag", reference: "noni_short" }).success).toBe(false);
  });

  it("refuses unknown operations, kinds and extra fields", () => {
    expect(adminOrderSchema.safeParse({ op: "delete", reference: ref }).success).toBe(false);
    expect(adminOrderSchema.safeParse({ op: "reverse", reference: ref, kind: "gift" }).success).toBe(false);
    expect(adminOrderSchema.safeParse({ op: "unflag", reference: ref, uid: "x" }).success).toBe(false);
  });
});
