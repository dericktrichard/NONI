import { describe, expect, it } from "vitest";
import { MEDIA_LABELS, MEDIA_TYPES, isMediaType } from "@/config/media";
import { parseExplore } from "@/lib/explore/params";
import { isPinnable } from "@/lib/home/pins";

describe("the real world medium", () => {
  it("is a normal medium with a label", () => {
    expect(isMediaType("real-world")).toBe(true);
    expect(MEDIA_TYPES).toContain("real-world");
    expect(MEDIA_LABELS["real-world"]).toBe("Real world");
  });

  it("works in the explore link and as a pinned rail", () => {
    const params = new URLSearchParams({ media: "real-world" });
    expect(parseExplore(params).facet).toEqual({ kind: "media", media: "real-world" });
    expect(isPinnable("media-real-world")).toBe(true);
  });
});
