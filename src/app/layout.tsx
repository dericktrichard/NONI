import type { Metadata, Viewport } from "next";
import { EB_Garamond, Geist_Mono, Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { NavTracker } from "@/components/layout/nav-tracker";
import { TabBar } from "@/components/layout/tab-bar";
import { MusicProvider } from "@/components/music/music-provider";
import { jsonLd, websiteData } from "@/lib/seo/json-ld";
import { siteUrl } from "@/lib/seo/site-url";

const display = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
  style: ["italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "NONI: powerscaling rankings and who-would-win battles", template: "%s | NONI" },
  description:
    "Powerscaling rankings and vs battles for anime, manga, comics, games and more. Settle who would win with cited feats, and see how idols and celebrities rank.",
  applicationName: "NONI",
  keywords: [
    "powerscaling",
    "vs battles",
    "who would win",
    "character tier list",
    "anime power levels",
    "celebrity rankings",
  ],
  /** The meta-tag way to prove the site to Google Search Console. Empty means none is added. */
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  alternates: { canonical: "./" },
  openGraph: { siteName: "NONI", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${sans.variable} ${mono.variable} ${garamond.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(websiteData(siteUrl())) }}
        />
        <ThemeProvider>
          <MusicProvider>
            <a
              href="#main"
              className="bg-foreground text-background sr-only text-sm font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-100 focus:px-3 focus:py-2"
            >
              Skip to content
            </a>
            <NavTracker />
            <Header />
            <div className="flex min-h-svh flex-col">
              <main id="main" className="flex-1 pt-(--nav-space)">
                {children}
              </main>
              <div
                data-chrome
                className="pb-[calc(5rem+env(safe-area-inset-bottom))] sm:pb-0"
              >
                <Footer />
              </div>
            </div>
            <div data-chrome>
              <TabBar />
            </div>
          </MusicProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
