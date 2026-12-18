import { z } from "zod";
import "@/lib/validation/jitless";
import { LIMITS } from "@/config/limits";
import { PLATFORMS } from "@/lib/belief/rules";
import { SLUG_RE } from "@/lib/firebase/paths";
import { hasHiddenChars } from "@/lib/validation/text";

export const text = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !hasHiddenChars(value), "Invalid characters.");

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const reachSchema = z
  .object({
    platform: z.enum(PLATFORMS),
    count: z.number().int().min(0).max(3_000_000_000),
    asOf: day,
    source: z
      .string()
      .max(300)
      .regex(/^https:\/\//),
  })
  .strict();

/** `born` is checked for age on import and only the year is stored */
export const idolRowSchema = z
  .object({
    slug: z.string().max(80).regex(SLUG_RE).optional(),
    name: text(1, 80),
    category: text(1, 40),
    aliases: z.array(text(1, 80)).max(LIMITS.aliases).optional(),
    born: day,
    summary: text(1, 240).optional(),
    reach: z.array(reachSchema).min(1).max(PLATFORMS.length),
  })
  .strict();

export type IdolRow = z.infer<typeof idolRowSchema>;

export const IDOL_IMPORT = { maxRows: 200, maxBytes: 400_000 } as const;

export const idolFileSchema = z
  .object({ idols: z.array(idolRowSchema).min(1).max(IDOL_IMPORT.maxRows) })
  .strict();

export const idolImportRequestSchema = z
  .object({ op: z.enum(["preview", "commit"]), text: z.string().max(IDOL_IMPORT.maxBytes) })
  .strict();
