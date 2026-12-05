import { describe, expect, it } from "vitest";
import { authProxyRewrites } from "@/lib/firebase/auth-proxy";

describe("authProxyRewrites", () => {
  it("forwards only the sign-in handler path, to the project's own address", () => {
    expect(authProxyRewrites("noni-52f04")).toEqual([
      { source: "/__/auth/:path*", destination: "https://noni-52f04.firebaseapp.com/__/auth/:path*" },
    ]);
  });

  it("does nothing without a valid project id", () => {
    for (const bad of [undefined, "", "x", "Noni-52f04", "evil.com/", "a b", "noni-52f04.evil.com", "-abc", "abc-"])
      expect(authProxyRewrites(bad)).toEqual([]);
  });
});
