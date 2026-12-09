export interface PayConfig {
  secret: string;
  live: boolean;
}

/**
 * Payments run only when switched on and a Paystack secret key is present. A live key is refused
 * everywhere except the production deployment, so a preview or a laptop can never take real money.
 */
export function payConfig(
  env: Record<string, string | undefined> = process.env,
): PayConfig | null {
  if (env.PAYMENTS_ENABLED !== "1") return null;
  const secret = (env.PAYSTACK_SECRET_KEY ?? "").trim();
  if (!/^sk_(test|live)_[A-Za-z0-9]+$/.test(secret)) return null;
  const live = secret.startsWith("sk_live_");
  if (live && env.VERCEL_ENV !== "production") return null;
  return { secret, live };
}
