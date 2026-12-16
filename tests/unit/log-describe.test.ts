import { describe, expect, it } from "vitest";
import { describeEntry, humanize } from "@/lib/log/describe";
import type { LogEntry } from "@/lib/log/entry";

const entry = (patch: Partial<LogEntry>): LogEntry => ({
  id: "a",
  at: 0,
  type: "character",
  action: "import",
  target: null,
  actor: null,
  details: [],
  ...patch,
});

describe("humanize", () => {
  it("turns stored words into plain ones", () => {
    expect(humanize("publish-baseline")).toBe("Publish baseline");
    expect(humanize("modLog_entry")).toBe("ModLog entry");
  });
});

describe("describeEntry", () => {
  it("reads known entries as sentences", () => {
    expect(describeEntry(entry({ details: [["count", "56"]] }))).toBe(
      "Imported 56 characters as drafts",
    );
    expect(describeEntry(entry({ details: [["count", "1"]] }))).toBe(
      "Imported 1 character as drafts",
    );
    expect(
      describeEntry(
        entry({ action: "publish", target: "usain-bolt", details: [["forced", "true"]] }),
      ),
    ).toBe("Published usain-bolt (forced)");
  });

  it("falls back to action and kind for the rest", () => {
    expect(describeEntry(entry({ type: "order", action: "refund", target: "ref-1" }))).toBe(
      "Refund · Order · ref-1",
    );
  });
});
