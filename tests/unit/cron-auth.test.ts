import { describe, expect, it } from "vitest";
import { isCronRequest } from "@/lib/security/cron";

const SECRET = "a-long-random-secret-value";
const call = (authorization?: string) =>
  new Request("https://noni.example/api/cron/idols", {
    headers: authorization === undefined ? {} : { authorization },
  });

describe("isCronRequest", () => {
  it("accepts only the exact bearer secret", () => {
    expect(isCronRequest(call(`Bearer ${SECRET}`), SECRET)).toBe(true);
    expect(isCronRequest(call(`Bearer ${SECRET}x`), SECRET)).toBe(false);
    expect(isCronRequest(call(SECRET), SECRET)).toBe(false);
    expect(isCronRequest(call(), SECRET)).toBe(false);
  });
  it("stays closed when no secret or a short one is set", () => {
    expect(isCronRequest(call("Bearer "), undefined)).toBe(false);
    expect(isCronRequest(call("Bearer "), "")).toBe(false);
    expect(isCronRequest(call("Bearer short"), "short")).toBe(false);
  });
});
