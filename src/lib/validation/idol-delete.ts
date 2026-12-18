import { z } from "zod";
import "@/lib/validation/jitless";
import { SLUG_RE } from "@/lib/firebase/paths";

export const idolDeleteSchema = z
  .object({ slug: z.string().max(80).regex(SLUG_RE) })
  .strict();
