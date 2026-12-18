import { describe, expect, it } from "vitest";
import { SWEEP, sweepAction } from "@/lib/pay/sweep";

describe("sweepAction", () => {
  it("leaves a fresh order to its buyer", () => {
    expect(sweepAction(SWEEP.minAgeMs - 1, true)).toBe("skip");
  });

  it("settles an order Paystack says was paid", () => {
    expect(sweepAction(SWEEP.minAgeMs, true)).toBe("settle");
    expect(sweepAction(SWEEP.expireMs * 3, true)).toBe("settle");
  });

  it("waits for an unpaid order, then closes it after a week", () => {
    expect(sweepAction(SWEEP.minAgeMs, false)).toBe("wait");
    expect(sweepAction(SWEEP.expireMs, false)).toBe("wait");
    expect(sweepAction(SWEEP.expireMs + 1, false)).toBe("expire");
  });
});
