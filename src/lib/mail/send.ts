import type { MailConfig } from "@/lib/mail/config";

const ENDPOINT = "https://api.resend.com/emails";
const TIMEOUT_MS = 8000;

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Resend ignores a second send with the same key, so a retry never mails twice */
  key: string;
}

/** True when Resend accepted the message. Never throws, and never logs the key or the address. */
export async function sendMail(
  config: MailConfig,
  message: MailMessage,
  send: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await send(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + config.key,
        "Content-Type": "application/json",
        "Idempotency-Key": message.key,
      },
      body: JSON.stringify({
        from: config.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!response.ok) {
      console.error("mail refused", response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("mail failed", error instanceof Error ? error.name : "unknown");
    return false;
  }
}
