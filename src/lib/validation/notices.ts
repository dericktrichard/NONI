import { z } from "zod";
import "@/lib/validation/jitless";

export const noticesSchema = z.object({ markRead: z.boolean().default(false) }).strict();
