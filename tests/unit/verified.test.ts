import { describe, expect, it } from "vitest";
import { blocksUnverified } from "@/lib/security/verified";

describe("blocksUnverified", () => {
  it("lets verified emails through", () => {
    expect(blocksUnverified(true)).toBe(false);
  });

  it("blocks anything else by default", () => {
    expect(blocksUnverified(false)).toBe(true);
    expect(blocksUnverified(undefined)).toBe(true);
    expect(blocksUnverified("true")).toBe(true);
  });

  it("lets a rule opt in for the person's own data", () => {
    expect(blocksUnverified(false, true)).toBe(false);
    expect(blocksUnverified(false, false)).toBe(true);
  });
});
