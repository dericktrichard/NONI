import { z } from "zod";
import "@/lib/validation/jitless";
import { hasHiddenChars } from "@/lib/validation/text";

const clean = (value: string) => !hasHiddenChars(value);

/** Who made the image, such as "Artist name" or "Wikimedia Commons, CC BY-SA 4.0" */
export const creditField = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine(clean, "Invalid characters.");

/** Where the image came from. https only, so a stored link can never run script. */
export const sourceField = z
  .string()
  .trim()
  .max(300)
  .url()
  .refine((value) => value.startsWith("https://"), "Use an https link.")
  .refine(clean, "Invalid characters.");
