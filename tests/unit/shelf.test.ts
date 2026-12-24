import { describe, expect, it } from "vitest";
import { SHELF, shelf } from "@/lib/profile/shelf";

describe("shelf", () => {
  const ten = Array.from({ length: 10 }, (_, i) => i);

  it("cuts a long list to the first few and counts the rest", () => {
    expect(shelf(ten, 4, false)).toEqual({ shown: [0, 1, 2, 3], hidden: 6 });
  });

  it("shows everything once opened", () => {
    expect(shelf(ten, 4, true)).toEqual({ shown: ten, hidden: 0 });
  });

  it("leaves a short list alone", () => {
    expect(shelf([1, 2], 4, false)).toEqual({ shown: [1, 2], hidden: 0 });
    expect(shelf([], 4, false)).toEqual({ shown: [], hidden: 0 });
  });

  it("does not change the list it was given", () => {
    const input = [1, 2, 3];
    shelf(input, 2, false).shown.push(9);
    expect(input).toEqual([1, 2, 3]);
  });

  it("keeps sensible section sizes", () => {
    for (const size of Object.values(SHELF)) expect(size).toBeGreaterThan(0);
  });
});
