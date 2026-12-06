import type { NextConfig } from "next";
import { authProxyRewrites } from "./src/lib/firebase/auth-proxy";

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

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: process.env.NODE_ENV === "production",
  images: {
    remotePatterns: imageHost
      ? [
          { protocol: "https", hostname: imageHost.hostname, pathname: "/characters/**" },
          { protocol: "https", hostname: imageHost.hostname, pathname: "/site/**" },
          { protocol: "https", hostname: imageHost.hostname, pathname: "/users/**" },
        ]
      : [],
  },
  async redirects() {
    return [
      { source: "/ranking", destination: "/?all=1", permanent: true },
      { source: "/ranking/:media", destination: "/?media=:media", permanent: true },
    ];
  },
  /** The sign-in handler runs on our own domain, so Google shows NONI instead of the Firebase address */
  async rewrites() {
    return authProxyRewrites(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  },
  async headers() {
    const fresh = [{ key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      // Firebase loads its sign-in frame from our own domain, so it may be framed by our own pages
      { source: "/__/auth/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
      { source: "/sw.js", headers: fresh },
      { source: "/offline.html", headers: fresh },
    ];
  },
};

export default nextConfig;
