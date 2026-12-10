import { describe, expect, it } from "vitest";
import { buildCsp } from "@/lib/security/csp";

const prod = { imageOrigin: "https://img.example.dev", dev: false, preview: false };

describe("buildCsp", () => {
  it("locks down the dangerous defaults", () => {
    const csp = buildCsp(prod);
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("report-uri /api/csp-report");
  });

  it("allows only our own image bucket for pictures", () => {
    const img = buildCsp(prod)
      .split("; ")
      .find((part) => part.startsWith("img-src"));
    expect(img).toContain("https://img.example.dev");
    expect(img).not.toContain("*");
  });

  it("works without an image bucket", () => {
    expect(buildCsp({ ...prod, imageOrigin: null })).not.toContain("null");
  });

  it("allows eval and websockets only in development", () => {
    expect(buildCsp(prod)).not.toContain("unsafe-eval");
    expect(buildCsp(prod)).not.toContain("ws:");
    expect(buildCsp({ ...prod, dev: true })).toContain("'unsafe-eval'");
  });

  it("allows the Vercel toolbar only on previews", () => {
    expect(buildCsp(prod)).not.toContain("vercel.live");
    expect(buildCsp({ ...prod, preview: true })).toContain("https://vercel.live");
  });

  it("keeps the sign-in sites", () => {
    const csp = buildCsp(prod);
    expect(csp).toContain("https://identitytoolkit.googleapis.com");
    expect(csp).toContain("https://accounts.google.com");
    expect(csp).toContain("https://apis.google.com");
  });
});
