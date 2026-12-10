import { describe, expect, it } from "vitest";
import { canRedirect } from "@/lib/auth/redirect";

describe("canRedirect", () => {
  it("redirects when the sign-in handler is on this site", () => {
    expect(canRedirect("www.noniscale.site", "www.noniscale.site")).toBe(true);
  });

  it("uses the popup on localhost and on preview addresses", () => {
    expect(canRedirect("noni-52f04.firebaseapp.com", "localhost:3000")).toBe(false);
    expect(canRedirect("www.noniscale.site", "noni-git-dev.vercel.app")).toBe(false);
  });

  it("uses the popup when the auth domain is unknown", () => {
    expect(canRedirect(undefined, "localhost:3000")).toBe(false);
    expect(canRedirect("", "")).toBe(false);
  });
});
