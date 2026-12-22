import { describe, expect, it } from "vitest";
import { SOCIALS } from "@/config/social";
import { SOCIAL_PATHS } from "@/components/layout/social-icons";

describe("social links", () => {
  it("has one icon for every link and no repeated ids", () => {
    const ids = SOCIALS.map((social) => social.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(SOCIAL_PATHS[id].length).toBeGreaterThan(20);
  });
  it("only links to https addresses, or leaves the address out", () => {
    for (const { href } of SOCIALS) {
      if (href !== null) expect(href.startsWith("https://")).toBe(true);
    }
  });
});
