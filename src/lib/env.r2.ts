import "server-only";
import { z } from "zod";
import "@/lib/validation/jitless";

const schema = z.object({
  accountId: z.string().min(1),
  accessKeyId: z.string().min(1),
  secretAccessKey: z.string().min(1),
  bucket: z.string().min(1),
  publicUrl: z.string().url().startsWith("https://"),
  legacyUrl: z.string().url().startsWith("https://").optional(),
});

const trim = (value: string) => value.replace(/\/+$/, "");

export function getR2Env() {
  const env = schema.parse({
    accountId: process.env.R2_ACCOUNT_ID,
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    bucket: process.env.R2_BUCKET,
    publicUrl: process.env.R2_PUBLIC_URL,
    legacyUrl: process.env.R2_LEGACY_URL || undefined,
  });
  const publicUrl = trim(env.publicUrl);
  const legacyUrl = env.legacyUrl ? trim(env.legacyUrl) : null;
  return { ...env, publicUrl, legacyUrl, bases: legacyUrl ? [publicUrl, legacyUrl] : [publicUrl] };
}
