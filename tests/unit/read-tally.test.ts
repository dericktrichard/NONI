import { describe, expect, it } from "vitest";
import { collectionShape, createTally, formatTally } from "@/lib/firebase/read-tally";

describe("createTally", () => {
  it("adds up reads by source, biggest first, and keeps a running total", () => {
    const tally = createTally(2);
    tally.add("a.ts:1 users", 3);
    tally.add("b.ts:2 characters", 50);
    tally.add("a.ts:1 users", 2);
    tally.add("c.ts:3 notices", 1);
    expect(tally.take()).toEqual({
      since: 56,
      total: 56,
      top: [
        ["b.ts:2 characters", 50],
        ["a.ts:1 users", 5],
      ],
    });
    expect(tally.take()).toBeNull();
    tally.add("a.ts:1 users", 4);
    expect(tally.take()).toMatchObject({ since: 4, total: 60 });
  });
  it("ignores empty counts", () => {
    const tally = createTally();
    tally.add("x", 0);
    expect(tally.take()).toBeNull();
  });
});

describe("formatTally", () => {
  it("prints a header and one line per source", () => {
    const text = formatTally({ since: 7, total: 9, top: [["a.ts:1 users", 7]] });
    expect(text.split("\n")).toEqual(["[reads] +7 (9 since start)", "      7  a.ts:1 users"]);
  });
});

describe("collectionShape", () => {
  it("keeps the collection names and drops the ids", () => {
    expect(collectionShape("users/abc", true)).toBe("users");
    expect(collectionShape("users/abc/notices/n1", true)).toBe("users/notices");
    expect(collectionShape("users/abc/notices", false)).toBe("users/notices");
    expect(collectionShape("characters", false)).toBe("characters");
    expect(collectionShape("", false)).toBe("unknown");
  });
});
