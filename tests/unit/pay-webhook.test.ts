import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { payConfig } from "@/lib/pay/config";
import { parseEvent } from "@/lib/pay/events";
import { verifySignature } from "@/lib/pay/signature";

const REF = "noni_" + "a".repeat(32);
const sign = (body: string, secret: string) =>
  createHmac("sha512", secret).update(body).digest("hex");

describe("verifySignature", () => {
  const body = JSON.stringify({ event: "charge.success" });

  it("accepts the right signature", () => {
    expect(verifySignature(body, sign(body, "sk_test_abc"), "sk_test_abc")).toBe(true);
  });

  it("refuses a wrong, missing, short or tampered signature", () => {
    expect(verifySignature(body, sign(body, "other"), "sk_test_abc")).toBe(false);
    expect(verifySignature(body, null, "sk_test_abc")).toBe(false);
    expect(verifySignature(body, "abcd", "sk_test_abc")).toBe(false);
    expect(verifySignature(body + " ", sign(body, "sk_test_abc"), "sk_test_abc")).toBe(false);
  });
});

describe("parseEvent", () => {
  it("reads a payment", () => {
    const raw = JSON.stringify({ event: "charge.success", data: { reference: REF } });
    expect(parseEvent(raw)).toEqual({ kind: "paid", references: [REF] });
  });

  it("reads a refund and a chargeback, wherever the reference sits", () => {
    const refund = JSON.stringify({
      event: "refund.processed",
      data: { transaction_reference: REF, reference: "refund_1" },
    });
    expect(parseEvent(refund)).toEqual({ kind: "refund", references: [REF] });
    const dispute = JSON.stringify({
      event: "charge.dispute.create",
      data: { transaction: { reference: REF } },
    });
    expect(parseEvent(dispute)).toEqual({ kind: "dispute", references: [REF] });
  });

  it("ignores other events, junk and references that are not ours", () => {
    expect(parseEvent("not json")).toBeNull();
    expect(parseEvent(JSON.stringify({ event: "transfer.success", data: {} }))).toBeNull();
    expect(parseEvent(JSON.stringify({ event: "charge.success", data: { reference: "x/../y" } }))).toBeNull();
    expect(parseEvent(JSON.stringify({ event: "charge.success", data: [] }))).toBeNull();
  });
});

describe("payConfig", () => {
  const key = "sk_test_abc123";

  it("is off unless switched on with a real-looking key", () => {
    expect(payConfig({})).toBeNull();
    expect(payConfig({ PAYSTACK_SECRET_KEY: key })).toBeNull();
    expect(payConfig({ PAYMENTS_ENABLED: "1" })).toBeNull();
    expect(payConfig({ PAYMENTS_ENABLED: "1", PAYSTACK_SECRET_KEY: "nope" })).toBeNull();
  });

  it("accepts a test key anywhere", () => {
    expect(payConfig({ PAYMENTS_ENABLED: "1", PAYSTACK_SECRET_KEY: key })).toEqual({
      secret: key,
      live: false,
    });
  });

  it("refuses a live key outside production", () => {
    const env = { PAYMENTS_ENABLED: "1", PAYSTACK_SECRET_KEY: "sk_live_abc123" };
    expect(payConfig({ ...env, VERCEL_ENV: "preview" })).toBeNull();
    expect(payConfig(env)).toBeNull();
    expect(payConfig({ ...env, VERCEL_ENV: "production" })?.live).toBe(true);
  });
});
