import { afterEach, describe, expect, it, vi } from "vitest";
import { sendMail } from "@/lib/mail/send";

const config = { key: "re_AbCdEf123456_xyz", from: "NONI <hello@noniscale.site>" };
const message = { to: "buyer@example.com", subject: "Hi", html: "<p>Hi</p>", text: "Hi", key: "receipt-noni_0123456789abcdef" };

afterEach(() => vi.restoreAllMocks());

describe("sendMail", () => {
  it("posts to Resend with the key, the idempotency key and the message", async () => {
    const send = vi.fn(async () => new Response("{}", { status: 200 }));
    expect(await sendMail(config, message, send as unknown as typeof fetch)).toBe(true);

    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer " + config.key);
    expect(headers["Idempotency-Key"]).toBe(message.key);
    expect(JSON.parse(String(init.body))).toEqual({
      from: config.from,
      to: ["buyer@example.com"],
      subject: "Hi",
      html: "<p>Hi</p>",
      text: "Hi",
    });
  });

  it("returns false, without throwing or logging the key, when Resend refuses", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const send = vi.fn(async () => new Response("no", { status: 403 }));
    expect(await sendMail(config, message, send as unknown as typeof fetch)).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain(config.key);
  });

  it("returns false when the request fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const send = vi.fn(async () => {
      throw new Error("boom re_AbCdEf123456_xyz");
    });
    expect(await sendMail(config, message, send as unknown as typeof fetch)).toBe(false);
    expect(JSON.stringify(log.mock.calls)).not.toContain(config.key);
  });
});
