import { z } from "zod";
import "@/lib/validation/jitless";

export const topSchema = z.object({ preview: z.boolean().default(false) }).strict();
