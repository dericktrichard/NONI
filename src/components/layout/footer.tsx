import Link from "next/link";
import { LEGAL } from "@/config/legal";
import { MEDIA_LABELS, MEDIA_TYPES } from "@/config/media";
import { rankingPath } from "@/lib/seo/ranking";
import { LogoMark } from "@/components/layout/logo-mark";
import { InstallButton, PwaRegister } from "@/components/pwa/pwa";

const GROUPS = [
  {
    title: "Explore",
    links: [
      { href: "/", label: "Rankings" },
      { href: "/matchups", label: "Matchups" },
      { href: "/leaderboard", label: "Leaderboard" },
    ],
  },
  {
    title: "Play",
    links: [
      { href: "/play", label: "Higher or lower" },
      { href: "/battle", label: "Battle" },
      { href: "/powerscaling", label: "What is powerscaling?" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about", label: "How it works" },
      { href: "/guide", label: "Guide" },
      { href: "/faq", label: "FAQ" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
      { href: "/content-policy", label: "Content policy" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t">
      <PwaRegister />
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:pb-10">
        <div className="bg-border grid grid-cols-2 gap-px border lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
          <div className="bg-background col-span-2 p-5 lg:col-span-1">
            <div className="flex items-center gap-2">
              <LogoMark className="size-6" />
              <span className="font-display text-lg font-semibold tracking-tight">
                NONI
              </span>
            </div>
            <p className="text-muted-foreground mt-3 max-w-xs text-sm">
              Powerscaling backed by cited verified evidence, not opinions.
            </p>
            <a
              href={`mailto:${LEGAL.contact}`}
              className="mt-3 inline-block text-sm underline underline-offset-2"
            >
              {LEGAL.contact}
            </a>
          </div>

          {GROUPS.map((group) => (
            <nav key={group.title} aria-label={group.title} className="bg-background p-4 sm:p-5">
              <p className="eyebrow">{group.title}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="underline-offset-4 hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <nav aria-label="Rankings by category" className="mt-3 border p-4 sm:p-5">
          <p className="eyebrow">Rankings</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {MEDIA_TYPES.map((media) => (
              <li key={media}>
                <Link href={rankingPath(media)} className="underline-offset-4 hover:underline">
                  {MEDIA_LABELS[media]}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/idols" className="underline-offset-4 hover:underline">
                Celebrities
              </Link>
            </li>
          </ul>
        </nav>

        <div className="text-muted-foreground mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs">
          <p>
            An independent project. @Copyright 2026NONI.
          </p>
          <div className="flex items-center gap-4">
            <InstallButton />
            <p className="eyebrow flex items-center gap-2">
              <span className="bg-accent size-1.5" aria-hidden />
              Live
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
