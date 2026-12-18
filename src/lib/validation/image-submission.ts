import { z } from "zod";
import "@/lib/validation/jitless";
import { SLUG_RE } from "@/lib/firebase/paths";
import { hasHiddenChars } from "@/lib/validation/text";

export const SUBMISSION_ACTIONS = ["approve", "reject", "block"] as const;

export const moderateSubmissionSchema = z
  .object({
    slug: z.string().max(80).regex(SLUG_RE),
    uid: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
    action: z.enum(SUBMISSION_ACTIONS),
    note: z
      .string()
      .trim()
      .max(200)
      .refine((value) => !hasHiddenChars(value), "Invalid characters."),
  })
  .strict()
  .refine((value) => value.action === "approve" || value.note.length >= 3, {
    message: "Add a note explaining why.",
    path: ["note"],
  });

export type ModerateSubmissionInput = z.infer<typeof moderateSubmissionSchema>;
