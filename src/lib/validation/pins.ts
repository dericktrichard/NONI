import { z } from "zod";
import "@/lib/validation/jitless";
import { PIN_LIMIT, isPinnable } from "@/lib/home/pins";

export const pinsSchema = z
  .object({
    rails: z
      .array(z.string().max(40).refine(isPinnable))
      .max(PIN_LIMIT)
      .refine((list) => new Set(list).size === list.length),
  })
  .strict();

export type PinsInput = z.infer<typeof pinsSchema>;
