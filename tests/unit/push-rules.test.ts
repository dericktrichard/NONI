import { describe, expect, it } from "vitest";
import { urlBase64ToUint8Array } from "@/lib/push/client";
import { isPushEndpoint, pushPayload } from "@/lib/push/rules";
import { pushSchema } from "@/lib/validation/push";

const FCM = "https://fcm.googleapis.com/fcm/send/abc";
const KEYS = { p256dh: "B".repeat(30), auth: "a".repeat(12) };

describe("push endpoints", () => {
  it("accepts the browser push services", () => {
    for (const url of [
      FCM,
      "https://updates.push.services.mozilla.com/wpush/v2/abc",
      "https://web.push.apple.com/abc",
      "https://wns2-par02p.notify.windows.com/w/?token=abc",
    ])
      expect(isPushEndpoint(url)).toBe(true);
  });

  it("refuses anything else", () => {
    for (const url of [
      "http://fcm.googleapis.com/x",
      "https://fcm.googleapis.com:8443/x",
      "https://user:pass@fcm.googleapis.com/x",
      "https://evil.com/fcm.googleapis.com",
      "https://fcm.googleapis.com.evil.com/x",
      "https://169.254.169.254/latest",
      "https://localhost/x",
      "not a url",
    ])
      expect(isPushEndpoint(url)).toBe(false);
  });
});

describe("push payload", () => {
  it("keeps only internal links and short text", () => {
    const parsed = (href: string) =>
      JSON.parse(pushPayload({ text: "x".repeat(300), href, tag: "t" })) as {
        body: string;
        href: string;
      };
    expect(parsed("/leaderboard").href).toBe("/leaderboard");
    expect(parsed("//evil.com").href).toBe("/");
    expect(parsed("https://evil.com").href).toBe("/");
    expect(parsed("/\\evil.com").href).toBe("/");
    expect(parsed("/a").body).toHaveLength(200);
  });
});

describe("push key", () => {
  it("decodes a url-safe base64 key", () => {
    expect(Array.from(urlBase64ToUint8Array("AQID"))).toEqual([1, 2, 3]);
    expect(Array.from(urlBase64ToUint8Array("-_8"))).toEqual([251, 255]);
  });
});

describe("push request", () => {
  it("accepts a subscription and an unsubscribe", () => {
    expect(pushSchema.safeParse({ op: "subscribe", endpoint: FCM, keys: KEYS }).success).toBe(true);
    expect(pushSchema.safeParse({ op: "unsubscribe", endpoint: FCM }).success).toBe(true);
  });

  it("refuses a bad endpoint, missing keys or extra fields", () => {
    expect(
      pushSchema.safeParse({ op: "subscribe", endpoint: "https://evil.com/x", keys: KEYS }).success,
    ).toBe(false);
    expect(pushSchema.safeParse({ op: "subscribe", endpoint: FCM }).success).toBe(false);
    expect(
      pushSchema.safeParse({ op: "subscribe", endpoint: FCM, keys: KEYS, extra: 1 }).success,
    ).toBe(false);
  });
});
