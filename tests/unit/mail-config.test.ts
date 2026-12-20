import { describe, expect, it } from "vitest";
import { mailConfig } from "@/lib/mail/config";

const KEY = "re_AbCdEf123456_xyz";

describe("mailConfig", () => {
  it("needs both a key and a sender", () => {
    expect(mailConfig({})).toBeNull();
    expect(mailConfig({ RESEND_API_KEY: KEY })).toBeNull();
    expect(mailConfig({ MAIL_FROM: "NONI <hello@noniscale.site>" })).toBeNull();
  });

  it("accepts a named or a plain sender", () => {
    expect(mailConfig({ RESEND_API_KEY: KEY, MAIL_FROM: "NONI <hello@noniscale.site>" })).toEqual({
      key: KEY,
      from: "NONI <hello@noniscale.site>",
    });
    expect(mailConfig({ RESEND_API_KEY: KEY, MAIL_FROM: " hello@noniscale.site " })?.from).toBe(
      "hello@noniscale.site",
    );
  });

  it("refuses a key that is not a Resend key", () => {
    for (const bad of ["", "sk_test_123456789", "re_", "re_short", "re_" + "a".repeat(300)])
      expect(mailConfig({ RESEND_API_KEY: bad, MAIL_FROM: "hello@noniscale.site" })).toBeNull();
  });

  it("refuses a sender that could add headers or is not an address", () => {
    for (const bad of [
      "NONI <hello@noniscale.site>\r\nBcc: x@y.com",
      "NONI <hello@noniscale.site\n>",
      "hello",
      "<hello@noniscale.site>",
      'NO"NI <hello@noniscale.site>',
      "a@b",
    ])
      expect(mailConfig({ RESEND_API_KEY: KEY, MAIL_FROM: bad })).toBeNull();
  });
});
