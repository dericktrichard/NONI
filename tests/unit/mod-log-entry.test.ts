import { describe, expect, it } from "vitest";
import { shortId, toLogEntry } from "@/lib/log/entry";

describe("toLogEntry", () => {
  it("reads the kind, action, target and actor", () => {
    const entry = toLogEntry(
      "e1",
      { targetType: "character", action: "image", targetId: "goku", actorUid: "u123", code: "CA0001" },
      5,
    );
    expect(entry).toMatchObject({
      type: "character",
      action: "image",
      target: "goku",
      actor: "u123",
      at: 5,
    });
    expect(entry.details).toEqual([["code", "CA0001"]]);
  });

  it("finds the target and actor under the other names entries use", () => {
    const order = toLogEntry("e2", { targetType: "order", action: "refund", reference: "noni_x", moderatorUid: "a1" }, 0);
    expect(order.target).toBe("noni_x");
    expect(order.actor).toBe("a1");
    const self = toLogEntry("e3", { targetType: "account", action: "delete", initiator: "self" }, 0);
    expect(self.actor).toBe("self");
    expect(self.target).toBeNull();
  });

  it("shows only plain values and caps the extras", () => {
    const data: Record<string, unknown> = { targetType: "x", action: "y", nested: { a: 1 }, list: [1], nothing: null };
    for (let i = 0; i < 12; i += 1) data[`k${String(i).padStart(2, "0")}`] = i;
    const entry = toLogEntry("e4", data, 0);
    expect(entry.details).toHaveLength(8);
    expect(entry.details.map(([key]) => key)).not.toContain("nested");
  });

  it("cuts long text and tolerates missing fields", () => {
    const entry = toLogEntry("e5", { note: "z".repeat(500) }, 0);
    expect(entry.type).toBe("unknown");
    expect(entry.details[0]![1]).toHaveLength(120);
  });
});

describe("shortId", () => {
  it("shortens long ids only", () => {
    expect(shortId("abcdefghijklmnop")).toBe("abcdefgh...");
    expect(shortId("self")).toBe("self");
  });
});
