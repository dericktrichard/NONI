import { z } from "zod";
import "@/lib/validation/jitless";

export const teamSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), handle: z.string().trim().min(1).max(40) }).strict(),
  z.object({ action: z.literal("remove"), uid: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/) }).strict(),
]);

export type TeamInput = z.infer<typeof teamSchema>;
