import { z } from "zod";
import "@/lib/validation/jitless";
import { PRODUCT_IDS } from "@/lib/pay/catalog";

/** `adult` is the box the buyer ticks: 18 or older, and they accept the terms of sale */
export const checkoutSchema = z
  .object({ product: z.enum(PRODUCT_IDS), adult: z.literal(true) })
  .strict();
