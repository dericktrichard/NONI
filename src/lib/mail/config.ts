export interface MailConfig {
  key: string;
  /** "Name <address>" or a plain address, on a domain verified in Resend */
  from: string;
}

const KEY = /^re_[A-Za-z0-9_]{8,200}$/;
const ADDRESS = "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}";
const FROM = new RegExp("^(?:[^<>\\r\\n\"]{1,60}<" + ADDRESS + ">|" + ADDRESS + ")$");

/**
 * Receipt emails are sent only when a Resend key and a sender address are both set and well formed.
 * A sender with a line break or an odd character is refused, so a bad setting can never add mail headers.
 */
export function mailConfig(env: Record<string, string | undefined> = process.env): MailConfig | null {
  const key = (env.RESEND_API_KEY ?? "").trim();
  const from = (env.MAIL_FROM ?? "").trim();
  if (!KEY.test(key) || !FROM.test(from)) return null;
  return { key, from };
}
