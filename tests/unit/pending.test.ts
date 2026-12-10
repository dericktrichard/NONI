import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearPending, isPending, markPending } from "@/lib/auth/pending";

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

beforeEach(() => {
  vi.stubGlobal("window", { localStorage: fakeStorage() });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("pending sign-up note", () => {
  it("is empty until a sign-up marks it", () => {
    expect(isPending()).toBe(false);
    markPending();
    expect(isPending()).toBe(true);
  });

  it("clears", () => {
    markPending();
    clearPending();
    expect(isPending()).toBe(false);
  });

  it("expires after a day and removes itself", () => {
    markPending();
    expect(isPending(Date.now() + 25 * 60 * 60 * 1000)).toBe(false);
    expect(isPending()).toBe(false);
  });

  it("does not throw when storage is blocked", () => {
    vi.stubGlobal("window", {
      get localStorage(): never {
        throw new Error("blocked");
      },
    });
    expect(() => markPending()).not.toThrow();
    expect(isPending()).toBe(false);
  });
});
