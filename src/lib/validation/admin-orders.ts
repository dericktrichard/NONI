import { z } from "zod";
import "@/lib/validation/jitless";
import { ORDER_REF } from "@/lib/pay/events";

const reference = z.string().regex(ORDER_REF);

export const adminOrderSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("reverse"), reference, kind: z.enum(["refund", "dispute"]) }).strict(),
  z.object({ op: z.literal("unflag"), reference }).strict(),
]);

export type AdminOrderInput = z.infer<typeof adminOrderSchema>;
