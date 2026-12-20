import { z } from "zod";
import "@/lib/validation/jitless";

export const plusSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("state") }).strict(),
  z
    .object({ op: z.literal("banner"), on: z.boolean() })
    .strict(),
]);
