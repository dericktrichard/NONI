import { describe, expect, it } from "vitest";
import { breadcrumbData, jsonLd } from "@/lib/seo/json-ld";

describe("json-ld", () => {
  it("escapes < so a name can never close the script tag", () => {
    const out = jsonLd({ name: "</script><b>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual({ name: "</script><b>" });
  });

  it("numbers breadcrumb items from 1 with full addresses", () => {
    const data = breadcrumbData("https://x.test", [
      { name: "Explore", path: "/" },
      { name: "Goku", path: "/characters/goku" },
    ]);
    expect(data.itemListElement.map((item) => item.position)).toEqual([1, 2]);
    expect(data.itemListElement[1]?.item).toBe("https://x.test/characters/goku");
  });
});
