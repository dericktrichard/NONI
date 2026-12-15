"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AccountButton } from "@/components/auth/account-button";
import { AuthHost } from "@/components/auth/auth-host";
import { GlobalSearch } from "@/components/layout/global-search";
import { LogoMark } from "@/components/layout/logo-mark";
import { NoticeBell } from "@/components/layout/notice-bell";
import { PlusMark } from "@/components/layout/plus-mark";
import { RankChip } from "@/components/layout/rank-chip";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { MatchupMaker } from "@/components/matchups/matchup-maker";
import { OPEN_SEARCH } from "@/lib/ui/events";
import { cn } from "@/lib/utils";

const LINKS = [
  {
    href: "/matchups",
    label: "Play",
    match: (path: string) => path.startsWith("/play") || path.startsWith("/matchups"),
  },
  {
    href: "/battle",
    label: "Battle",
    match: (path: string) => path.startsWith("/battle"),
  },
  {
    href: "/leaderboard",
    label: "Leaderboard",
    match: (path: string) => path.startsWith("/leaderboard"),
  },
];

export function Header() {
  const pathname = usePathname();
  const sentinel = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry) setScrolled(!entry.isIntersecting);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <AuthHost />
      <MatchupMaker />
      <div
        ref={sentinel}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-6"
      />
      <header
        data-chrome
        className="pointer-events-none fixed inset-x-0 top-0 z-40 pt-[calc(0.75rem+env(safe-area-inset-top))]"
      >
        <div className="mx-auto max-w-6xl px-4">
          <div
            data-scrolled={scrolled}
            className="acrylic pointer-events-auto flex h-(--nav-height) items-center px-2.5 transition-[background-color] duration-200"
          >
            <Link href="/" className="flex items-center gap-2" aria-label="NONI home">
              <LogoMark className="size-9" />
              <span className="font-display text-xl font-semibold tracking-[0.14em]">
                NONI
              </span>
              <PlusMark />
            </Link>

            <nav
              aria-label="Primary"
              className="mr-auto ml-4 hidden items-center sm:flex"
            >
              {LINKS.map((link) => {
                const active = link.match(pathname);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "eyebrow px-2 py-3 hover:underline",
                      active &&
                        "text-foreground decoration-accent underline decoration-2 underline-offset-10",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <RankChip />
            </nav>

            <div className="ml-auto flex items-center gap-2 sm:ml-0">
              <GlobalSearch />
              <button
                type="button"
                aria-label="Search characters"
                onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH))}
                className="hover:border-foreground grid size-8 place-items-center border transition-colors sm:hidden"
              >
                <Search className="size-4" aria-hidden />
              </button>
              <NoticeBell />
              <ThemeToggle />
              <div className="hidden sm:block">
                <AccountButton />
              </div>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
