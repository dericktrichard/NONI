import { z } from "zod";
import "@/lib/validation/jitless";
import { MUSIC_SLOTS } from "@/lib/music/slots";

export const musicSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("state") }).strict(),
  z
    .object({
      op: z.literal("buy"),
      slot: z.number().int().min(MUSIC_SLOTS.free + 1).max(MUSIC_SLOTS.max),
    })
    .strict(),
]);
