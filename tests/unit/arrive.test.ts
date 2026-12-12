import { afterEach, describe, expect, it } from "vitest";
import { markOverviewScroll, takeOverviewScroll } from "@/lib/explore/arrive";

function stub(blocked = false) {
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => {
        if (blocked) throw new Error("blocked");
        return data.get(key) ?? null;
      },
      setItem: (key: string, value: string) => {
        if (blocked) throw new Error("blocked");
        data.set(key, value);
      },
      removeItem: (key: string) => void data.delete(key),
    },
  });
}

afterEach(() => {
  Reflect.deleteProperty(globalThis, "sessionStorage");
});

describe("overview scroll note", () => {
  it("is read once", () => {
    stub();
    expect(takeOverviewScroll()).toBe(false);
    markOverviewScroll();
    expect(takeOverviewScroll()).toBe(true);
    expect(takeOverviewScroll()).toBe(false);
  });
  it("never throws when storage is blocked", () => {
    stub(true);
    expect(() => markOverviewScroll()).not.toThrow();
    expect(takeOverviewScroll()).toBe(false);
  });
});
