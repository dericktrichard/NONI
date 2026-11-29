import { describe, expect, it } from "vitest";
import { selectNotices } from "../../src/lib/notices/select";

const make = (id: number, read: boolean) => ({ id, read, at: id });

describe("selectNotices", () => {
  it("fills up to the history size with read notices", () => {
    const items = Array.from({ length: 20 }, (_, i) => make(i + 1, true));
    expect(selectNotices(items, 10)).toHaveLength(10);
  });

  it("keeps every unread notice even beyond the history size", () => {
    const items = Array.from({ length: 15 }, (_, i) => make(i + 1, false));
    expect(selectNotices(items, 10)).toHaveLength(15);
  });

  it("mixes unread and read newest first, read ones filling the rest", () => {
    const items = [make(1, false), make(2, true), make(3, true), make(4, false), make(5, true)];
    const picked = selectNotices(items, 4);
    expect(picked.map((item) => item.id)).toEqual([5, 4, 3, 1]);
  });

  it("returns nothing for an empty inbox", () => {
    expect(selectNotices([], 10)).toEqual([]);
  });
});
