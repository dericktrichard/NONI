import type { NextConfig } from "next";
import { authProxyRewrites } from "./src/lib/firebase/auth-proxy";
import { buildCsp } from "./src/lib/security/csp";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Keeps window.opener for popups we open, such as the sign-in fallback
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

const imageHost = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null;

/** Where music files are served from: the media address if set, otherwise the image bucket */
const mediaUrl = process.env.NEXT_PUBLIC_MEDIA_URL || process.env.R2_PUBLIC_URL || "";
const mediaOrigin = (() => {
  try {
    return mediaUrl ? new URL(mediaUrl).origin : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_MEDIA_URL: mediaUrl },
  compress: process.env.NODE_ENV === "production",
  images: {
    remotePatterns: imageHost
      ? [
          { protocol: "https", hostname: imageHost.hostname, pathname: "/characters/**" },
          { protocol: "https", hostname: imageHost.hostname, pathname: "/site/**" },
          { protocol: "https", hostname: imageHost.hostname, pathname: "/users/**" },
          { protocol: "https", hostname: imageHost.hostname, pathname: "/idols/**" },
        ]
      : [],
  },
  async redirects() {
    return [
      { source: "/ranking", destination: "/?all=1", permanent: true },
    ];
  },
  /** The sign-in handler runs on our own domain, so Google shows NONI instead of the Firebase address */
  async rewrites() {
    return authProxyRewrites(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  },
  async headers() {
    const fresh = [{ key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" }];
    /** Watches only, until CSP_ENFORCE=1 is set */
    const csp = {
      key:
        process.env.CSP_ENFORCE === "1"
          ? "Content-Security-Policy"
          : "Content-Security-Policy-Report-Only",
      value: buildCsp({
        imageOrigin: imageHost?.origin ?? null,
        mediaOrigin,
        dev: process.env.NODE_ENV !== "production",
        preview: process.env.VERCEL_ENV === "preview",
      }),
    };
    return [
      { source: "/:path*", headers: [...securityHeaders, csp] },
      // Firebase loads its sign-in frame from our own domain, so it may be framed by our own pages
      { source: "/__/auth/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
      { source: "/sw.js", headers: fresh },
      { source: "/offline.html", headers: fresh },
    ];
  },
};

export default nextConfig;
