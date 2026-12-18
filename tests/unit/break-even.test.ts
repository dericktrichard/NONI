import { describe, expect, it } from "vitest";
import { DEFAULT_COSTS, breakEven, feeRate, fixedMonthlyUsd } from "@/lib/glaze/breakeven";

describe("fixedMonthlyUsd", () => {
  it("shares the domain over twelve months", () => {
    expect(fixedMonthlyUsd(DEFAULT_COSTS)).toBeCloseTo(2.5);
    expect(fixedMonthlyUsd({ ...DEFAULT_COSTS, vercelMonthlyUsd: 20 })).toBeCloseTo(22.5);
  });
});

describe("feeRate", () => {
  it("charges mobile money least and dollar cards most", () => {
    expect(feeRate(DEFAULT_COSTS, "mobile_money", "KES")).toBeCloseTo(0.015);
    expect(feeRate(DEFAULT_COSTS, "card", "KES")).toBeCloseTo(0.029);
    expect(feeRate(DEFAULT_COSTS, "card", "USD")).toBeCloseTo(0.038);
  });
});

describe("breakEven", () => {
  const month = {
    revenue: { KES: 3000, USD: 31 },
    revenueChannel: { mobile_money: { KES: 3000 }, card: { USD: 31 } },
    refundMoney: { USD: 10 },
  };

  it("takes refunds and fees off the money in, then the fixed costs", () => {
    const result = breakEven(month, DEFAULT_COSTS, 129, 10, 30);
    expect(result.grossUsd).toBeCloseTo(3000 / 129 / 100 + 0.31);
    expect(result.refundsUsd).toBeCloseTo(0.1);
    expect(result.feesUsd).toBeCloseTo((3000 / 129 / 100) * 0.015 + 0.31 * 0.038);
    expect(result.netUsd).toBeCloseTo(result.grossUsd - 0.1 - result.feesUsd);
    expect(result.resultUsd).toBeCloseTo(result.netUsd - 2.5);
  });

  it("projects the month at the pace so far", () => {
    const result = breakEven(month, DEFAULT_COSTS, 129, 10, 30);
    expect(result.projectedNetUsd).toBeCloseTo(result.netUsd * 3);
  });

  it("is all zero before anything is sold, apart from the fixed costs", () => {
    const result = breakEven({}, DEFAULT_COSTS, 129, 1, 31);
    expect(result.grossUsd).toBe(0);
    expect(result.resultUsd).toBeCloseTo(-2.5);
  });
});
