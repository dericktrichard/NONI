import { describe, expect, it } from "vitest";
import { idolData, itemListData } from "@/lib/seo/json-ld";

describe("idolData", () => {
  it("names the person and leaves out what is missing", () => {
    const data = idolData("https://x.test", {
      id: "aria",
      name: "Aria",
      aliases: [],
      summary: "",
      imageUrl: null,
    });
    expect(data["@type"]).toBe("Person");
    expect(data.url).toBe("https://x.test/idols/aria");
    expect("alternateName" in data).toBe(false);
    expect("description" in data).toBe(false);
    expect("image" in data).toBe(false);
  });
  it("carries aliases, summary and image when there are any", () => {
    const data = idolData("https://x.test", {
      id: "aria",
      name: "Aria",
      aliases: ["A"],
      summary: "Singer.",
      imageUrl: "https://img.test/a.webp",
    });
    expect(data.alternateName).toEqual(["A"]);
    expect(data.description).toBe("Singer.");
    expect(data.image).toBe("https://img.test/a.webp");
  });
});

describe("itemListData", () => {
  it("numbers the items from one with full addresses", () => {
    const data = itemListData("https://x.test", [
      { name: "A", path: "/idols/a" },
      { name: "B", path: "/idols/b" },
    ]);
    expect(data.itemListElement.map((item) => item.position)).toEqual([1, 2]);
    expect(data.itemListElement[1]?.url).toBe("https://x.test/idols/b");
  });
});
