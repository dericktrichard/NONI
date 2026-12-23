import { describe, expect, it } from "vitest";
import { toSummary } from "@/lib/data/summary";

const base = {
  name: "Gojo Satoru",
  verseName: "Jujutsu Kaisen",
  tier: "High 6-A",
  speed: "Relativistic",
  score: 100,
  rank: 1,
  media: "anime",
};

describe("toSummary and search fields", () => {
  it("carries aliases and tags when the document has them", () => {
    expect(toSummary("gojo", { ...base, aliases: ["The Strongest", 4], tags: ["Six Eyes"] })).toMatchObject({
      aliases: ["The Strongest"],
      tags: ["Six Eyes"],
    });
  });
  it("leaves them out when there are none", () => {
    const summary = toSummary("gojo", { ...base, aliases: [], tags: "nope" });
    expect(summary).not.toHaveProperty("aliases");
    expect(summary).not.toHaveProperty("tags");
  });
});
