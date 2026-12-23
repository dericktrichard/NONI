import { z } from "zod";
import "@/lib/validation/jitless";
import { ACCENT_IDS } from "@/lib/plus/accent";

export const plusStyleSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("state") }).strict(),
  z.object({ op: z.literal("accent"), id: z.enum(ACCENT_IDS).nullable() }).strict(),
  z.object({ op: z.literal("mark"), on: z.boolean() }).strict(),
]);
