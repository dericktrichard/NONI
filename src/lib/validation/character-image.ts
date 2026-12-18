import { z } from "zod";
import "@/lib/validation/jitless";
import { IMAGE_REPORT_REASONS } from "@/lib/characters/image-reports";
import { SLUG_RE } from "@/lib/firebase/paths";
import { hasHiddenChars } from "@/lib/validation/text";

const slug = z.string().max(80).regex(SLUG_RE);
const note = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((value) => !hasHiddenChars(value), "Invalid characters.");

export const reportCharacterImageSchema = z
  .object({ slug, reason: z.enum(IMAGE_REPORT_REASONS), note: note(300) })
  .strict();

export const moderateCharacterImageSchema = z
  .object({ slug, action: z.enum(["remove", "dismiss"]), note: note(200) })
  .strict()
  .refine((value) => value.action === "dismiss" || value.note.length >= 3, {
    message: "Add a note explaining why.",
    path: ["note"],
  });

export type ReportCharacterImageInput = z.infer<typeof reportCharacterImageSchema>;
export type ModerateCharacterImageInput = z.infer<typeof moderateCharacterImageSchema>;
