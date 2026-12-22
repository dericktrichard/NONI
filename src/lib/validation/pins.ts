import { z } from "zod";
import "@/lib/validation/jitless";
import { isPinnable } from "@/lib/home/pins";
import { PLUS_PERKS } from "@/lib/plus/rules";

export const pinsSchema = z
  .object({
    rails: z
      .array(z.string().max(40).refine(isPinnable))
      .max(PLUS_PERKS.pins)
      .refine((list) => new Set(list).size === list.length),
  })
  .strict();

export type PinsInput = z.infer<typeof pinsSchema>;
