import { z } from "zod";
import "@/lib/validation/jitless";
import { LIMITS } from "@/config/limits";
import { SLUG_RE } from "@/lib/firebase/paths";
import { text } from "@/lib/validation/idol";
import { hasHiddenChars } from "@/lib/validation/text";

/** Name, aliases, summary and category can change. The slug (the address) never does. */
export const idolEditSchema = z
  .object({
    slug: z.string().max(80).regex(SLUG_RE),
    name: text(1, 80),
    category: text(1, 40),
    aliases: z.array(text(1, 80)).max(LIMITS.aliases),
    summary: z
      .string()
      .trim()
      .max(240)
      .refine((value) => !hasHiddenChars(value), "Invalid characters."),
    removeImage: z.boolean().optional(),
  })
  .strict();

export type IdolEditInput = z.infer<typeof idolEditSchema>;
