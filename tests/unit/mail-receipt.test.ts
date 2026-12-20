import { describe, expect, it } from "vitest";
import { receiptMail } from "@/lib/mail/receipt";

const base = {
  handle: "ada",
  product: "glaze-4000" as const,
  paid: "$0.23",
  reference: "noni_0123456789abcdef",
  site: "https://www.noniscale.site",
  contact: "hello@noniscale.site",
};

describe("receiptMail", () => {
  it("thanks the buyer and lists the order in both versions", () => {
    const mail = receiptMail(base);
    expect(mail.subject).toBe("Thank you for your NONI purchase");
    for (const part of [mail.html, mail.text]) {
      expect(part).toContain("@ada");
      expect(part).toContain("4,000 Glaze, spend only");
      expect(part).toContain("$0.23");
      expect(part).toContain("noni_0123456789abcdef");
      expect(part).toContain("hello@noniscale.site");
    }
    expect(mail.html).toContain("https://www.noniscale.site/terms#sale");
  });

  it("describes a Plus pass in days", () => {
    const mail = receiptMail({ ...base, product: "plus-60" });
    expect(mail.text).toContain("60 days of NONI Plus");
    expect(mail.text).toContain("banner");
  });

  it("escapes anything that came from outside", () => {
    const mail = receiptMail({ ...base, handle: '<img src=x onerror="a()">', reference: "<b>x</b>" });
    expect(mail.html).not.toContain("<img");
    expect(mail.html).not.toContain("<b>x</b>");
    expect(mail.html).toContain("&lt;img");
  });

  it("greets someone without a handle", () => {
    expect(receiptMail({ ...base, handle: null }).text.startsWith("Hi there,")).toBe(true);
  });
});
