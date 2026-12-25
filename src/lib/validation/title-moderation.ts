import { z } from "zod";
import "@/lib/validation/jitless";
import { TITLE_MOD_ACTIONS, TITLE_REPORT_REASONS } from "@/lib/profile/title-moderation";
import { hasHiddenChars } from "@/lib/validation/text";

const UID_RE = /^[A-Za-z0-9_-]{1,128}$/;

const note = z
  .string()
  .trim()
  .max(200)
  .refine((value) => !hasHiddenChars(value), "Invalid characters.");

export const reportTitleSchema = z
  .object({
    uid: z.string().regex(UID_RE),
    reason: z.enum(TITLE_REPORT_REASONS),
    note,
  })
  .strict();

export const moderateTitleSchema = z
  .object({
    uid: z.string().regex(UID_RE),
    action: z.enum(TITLE_MOD_ACTIONS),
    note,
  })
  .strict()
  .refine((value) => value.action === "dismiss" || value.note.length >= 3, {
    message: "Add a note explaining why.",
    path: ["note"],
  });

export type ReportTitleInput = z.infer<typeof reportTitleSchema>;
export type ModerateTitleInput = z.infer<typeof moderateTitleSchema>;
