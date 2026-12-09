import { createHmac, timingSafeEqual } from "node:crypto";

/** Paystack signs the raw request body with the secret key (HMAC SHA512, hex) */
export function verifySignature(
  raw: string,
  signature: string | null,
  secret: string,
): boolean {
  if (!signature) return false;
  const expected = createHmac("sha512", secret).update(raw).digest();
  const given = Buffer.from(signature, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
