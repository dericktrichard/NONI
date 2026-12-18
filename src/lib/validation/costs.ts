import { z } from "zod";
import "@/lib/validation/jitless";

const money = z.number().min(0).max(100_000);
const percent = z.number().min(0).max(30);

export const costsSchema = z
  .object({
    vercelMonthlyUsd: money,
    domainYearlyUsd: money,
    otherMonthlyUsd: money,
    feeMpesaPct: percent,
    feeLocalCardPct: percent,
    feeIntlCardPct: percent,
  })
  .strict();
