import { describe, expect, it } from "vitest";
import { parseBoardKey } from "@/lib/standing/board-key";
import { parsePage, parseRows } from "@/lib/standing/lazy";

const params = (query: string) => new URLSearchParams(query);

describe("parseBoardKey", () => {
  it("accepts the three boards", () => {
    expect(parseBoardKey(params("key=glaze"))).toBe("glaze");
    expect(parseBoardKey(params("key=week"))).toBe("week");
    expect(parseBoardKey(params("key=champions"))).toBe("champions");
  });
  it("refuses unknown boards, missing keys and extra query values", () => {
    expect(parseBoardKey(params("key=fans"))).toBeNull();
    expect(parseBoardKey(params(""))).toBeNull();
    expect(parseBoardKey(params("key=week&x=1"))).toBeNull();
    expect(parseBoardKey(params("key=week&key=glaze"))).toBeNull();
    expect(parseBoardKey(params("other=week"))).toBeNull();
  });
});

describe("parseRows", () => {
  it("accepts well formed rows and an empty board", () => {
    expect(parseRows([])).toEqual([]);
    const rows = [{ rank: 1, handle: "ada", value: 5 }];
    expect(parseRows(rows)).toEqual(rows);
  });
  it("rejects anything else", () => {
    expect(parseRows(null)).toBeNull();
    expect(parseRows({ error: "x" })).toBeNull();
    expect(parseRows([{ rank: 1, handle: "ada" }])).toBeNull();
    expect(parseRows([null])).toBeNull();
  });
});

describe("parsePage", () => {
  it("accepts pages with the expected next kind or null", () => {
    expect(parsePage({ items: [], next: null }, "number")).toEqual({ items: [], next: null });
    expect(parsePage({ items: [1], next: 6 }, "number")).not.toBeNull();
    expect(parsePage({ items: [1], next: "abc" }, "string")).not.toBeNull();
  });
  it("rejects wrong shapes", () => {
    expect(parsePage({ items: [], next: "6" }, "number")).toBeNull();
    expect(parsePage({ items: [1], next: 6 }, "string")).toBeNull();
    expect(parsePage({ next: null }, "number")).toBeNull();
    expect(parsePage("x", "number")).toBeNull();
    expect(parsePage(undefined, "number")).toBeNull();
  });
});
