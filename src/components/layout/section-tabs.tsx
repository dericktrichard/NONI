"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/matchups", label: "Matchups" },
  { href: "/play", label: "Higher or lower" },
];

export function SectionTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Play sections" className="grid grid-cols-2 border-b sm:flex">
      {TABS.map(({ href, label }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "hover:bg-muted flex h-11 items-center justify-center border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap transition-colors sm:px-5 sm:shrink-0",
              active && "border-b-accent",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
