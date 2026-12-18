import { groupRows, type Counts } from "@/lib/glaze/counts";

/** What the business costs and what Paystack takes. Edited by an admin, so nothing here is fixed in code. */
export interface Costs {
  /** 0 on the free plan, 20 once the site moves to Vercel Pro */
  vercelMonthlyUsd: number;
  domainYearlyUsd: number;
  otherMonthlyUsd: number;
  /** Paystack rates in percent */
  feeMpesaPct: number;
  feeLocalCardPct: number;
  feeIntlCardPct: number;
}

export const DEFAULT_COSTS: Costs = {
  vercelMonthlyUsd: 0,
  domainYearlyUsd: 30,
  otherMonthlyUsd: 0,
  feeMpesaPct: 1.5,
  feeLocalCardPct: 2.9,
  feeIntlCardPct: 3.8,
};

export const fixedMonthlyUsd = (costs: Costs): number =>
  costs.vercelMonthlyUsd + costs.domainYearlyUsd / 12 + costs.otherMonthlyUsd;

/** Mobile money is the cheapest, a card in the local currency is next, and a dollar card costs the most */
export function feeRate(costs: Costs, channel: string, currency: string): number {
  if (channel === "mobile_money") return costs.feeMpesaPct / 100;
  return (currency === "USD" ? costs.feeIntlCardPct : costs.feeLocalCardPct) / 100;
}

export interface BreakEven {
  grossUsd: number;
  refundsUsd: number;
  feesUsd: number;
  netUsd: number;
  fixedUsd: number;
  /** Net money less the fixed costs of a month */
  resultUsd: number;
  projectedNetUsd: number;
  projectedResultUsd: number;
}

/** The month so far against its costs. Amounts are in the smallest unit of their currency. */
export function breakEven(
  month: Counts,
  costs: Costs,
  kesPerUsd: number,
  dayOfMonth: number,
  daysInMonth: number,
): BreakEven {
  const toUsd = (currency: string, minor: number): number =>
    currency === "USD" ? minor / 100 : currency === "KES" ? minor / kesPerUsd / 100 : 0;
  const sum = (rows: Array<[string, number]>) => rows.reduce((total, [c, m]) => total + toUsd(c, m), 0);

  let feesUsd = 0;
  const channels = month.revenueChannel;
  if (typeof channels === "object") {
    for (const [channel, byCurrency] of Object.entries(channels)) {
      if (typeof byCurrency !== "object") continue;
      for (const [currency, minor] of Object.entries(byCurrency)) {
        if (typeof minor === "number") feesUsd += toUsd(currency, minor) * feeRate(costs, channel, currency);
      }
    }
  }

  const grossUsd = sum(groupRows(month, "revenue"));
  const refundsUsd = sum(groupRows(month, "refundMoney"));
  const netUsd = grossUsd - refundsUsd - feesUsd;
  const fixedUsd = fixedMonthlyUsd(costs);
  const pace = dayOfMonth > 0 ? daysInMonth / dayOfMonth : 1;
  const projectedNetUsd = netUsd * pace;
  return {
    grossUsd,
    refundsUsd,
    feesUsd,
    netUsd,
    fixedUsd,
    resultUsd: netUsd - fixedUsd,
    projectedNetUsd,
    projectedResultUsd: projectedNetUsd - fixedUsd,
  };
}
