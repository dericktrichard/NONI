import { describe, expect, it } from "vitest";
import { buildCsp } from "@/lib/security/csp";

const base = { imageOrigin: null, dev: false, preview: false } as const;

describe("buildCsp media-src", () => {
  it("adds nothing when no media setting is given", () => {
    expect(buildCsp(base)).not.toContain("media-src");
  });

  it("allows our own files and device files when there is no media host", () => {
    expect(buildCsp({ ...base, mediaOrigin: null })).toContain("media-src 'self' blob:");
  });

  it("allows the media host", () => {
    const csp = buildCsp({ ...base, mediaOrigin: "https://media.example.com" });
    expect(csp).toContain("media-src 'self' blob: https://media.example.com");
  });
});
