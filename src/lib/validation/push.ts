import { z } from "zod";
import "@/lib/validation/jitless";
import { isPushEndpoint } from "@/lib/push/rules";

const endpoint = z.string().max(600).refine(isPushEndpoint, { message: "Unsupported push service." });

export const pushSchema = z.discriminatedUnion("op", [
  z
    .object({
      op: z.literal("subscribe"),
      endpoint,
      keys: z
        .object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(60) })
        .strict(),
    })
    .strict(),
  z.object({ op: z.literal("unsubscribe"), endpoint }).strict(),
]);
