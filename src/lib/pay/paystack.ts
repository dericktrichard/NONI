import "server-only";
import { HttpError } from "@/lib/data/feats";

const API = "https://api.paystack.co";

async function call(
  secret: string,
  path: string,
  body?: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const response = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${secret}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  const json = (await response.json().catch(() => null)) as {
    status?: boolean;
    data?: Record<string, unknown>;
  } | null;
  if (!response.ok || json?.status !== true || !json.data)
    throw new HttpError(502, "The payment provider did not answer. Try again.");
  return json.data;
}

/** Starts a hosted checkout and returns the address to send the buyer to */
export async function initialize(
  secret: string,
  input: {
    email: string;
    amount: number;
    currency: string;
    reference: string;
    callback: string;
    product: string;
    uid: string;
  },
): Promise<string> {
  const data = await call(secret, "/transaction/initialize", {
    email: input.email,
    amount: input.amount,
    currency: input.currency,
    reference: input.reference,
    callback_url: input.callback,
    metadata: { uid: input.uid, product: input.product },
  });
  const url = typeof data.authorization_url === "string" ? data.authorization_url : "";
  let host = "";
  try {
    const parsed = new URL(url);
    host = parsed.protocol === "https:" ? parsed.hostname : "";
  } catch {}
  if (host !== "paystack.com" && !host.endsWith(".paystack.com"))
    throw new HttpError(502, "The payment provider did not answer. Try again.");
  return url;
}

/** Asks Paystack what really happened to a payment, instead of trusting the message that announced it */
export async function verify(
  secret: string,
  reference: string,
): Promise<{ paid: boolean; amount: number; currency: string }> {
  const data = await call(secret, `/transaction/verify/${encodeURIComponent(reference)}`);
  return {
    paid: data.status === "success",
    amount: typeof data.amount === "number" ? data.amount : -1,
    currency: typeof data.currency === "string" ? data.currency : "",
  };
}
