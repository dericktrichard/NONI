import { z } from "zod";
import "@/lib/validation/jitless";
import { AURA } from "@/lib/aura/rules";

export const auraSchema = z
  .object({
    characterId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
    value: z.number().int().min(0).max(AURA.max),
  })
  .strict();
