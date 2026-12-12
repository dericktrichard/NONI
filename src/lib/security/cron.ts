import { createHash, timingSafeEqual } from "node:crypto";

/** A short secret is easy to guess, so the job route stays closed until a long one is set */
const MIN_SECRET = 16;

const digest = (value: string) => createHash("sha256").update(value).digest();

/** True only for the scheduler: it sends `Authorization: Bearer <CRON_SECRET>`. Compared in constant time. */
export function isCronRequest(
  request: Request,
  secret: string | undefined = process.env.CRON_SECRET,
): boolean {
  if (!secret || secret.length < MIN_SECRET) return false;
  const header = request.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(header), digest(`Bearer ${secret}`));
}
