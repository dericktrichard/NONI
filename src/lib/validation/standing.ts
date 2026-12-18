import { z } from "zod";
import "@/lib/validation/jitless";

export const boardsSchema = z.object({ on: z.boolean() }).strict();
