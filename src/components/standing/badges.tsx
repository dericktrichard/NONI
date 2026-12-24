"use client";

import Link from "next/link";
import { useState } from "react";
import { Portrait } from "@/components/characters/portrait";
import { SectionLabel } from "@/components/profile/section-label";
import { SHELF, shelf } from "@/lib/profile/shelf";
import type { Badge } from "@/lib/standing/types";
import { cn } from "@/lib/utils";

interface BadgesProps {
  badges: Badge[];
  isOwner: boolean;
  onBoards: boolean;
}

export function Badges({ badges, isOwner, onBoards }: BadgesProps) {
  const [all, setAll] = useState(false);
  if (badges.length === 0 && !isOwner) return null;
  const { shown } = shelf(badges, SHELF.badges, all);

  return (
    <section>
      <SectionLabel title="Fan badges" aside={badges.length > 0 ? String(badges.length) : undefined} />

      {badges.length === 0 ? (
        <p className="text-muted-foreground mt-4 border p-4 text-sm">
          No badges yet. Battle with a character to start earning fan points.
        </p>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {shown.map((badge) => (
            <li key={badge.slug}>
              <Link
                href={`/characters/${badge.slug}`}
                className={cn(
                  "hover:border-foreground flex h-full items-center gap-2 border p-1.5 transition-colors",
                  badge.rank === 1 && "border-foreground",
                )}
              >
                <Portrait
                  name={badge.name}
                  src={badge.imageUrl}
                  sizes="40px"
                  className="aspect-square w-10 shrink-0"
                />
                <span className="min-w-0">
                  <span className="flex items-start gap-1 text-xs leading-snug font-medium">
                    {badge.rank === 1 ? (
                      <span className="bg-accent mt-1 size-1.5 shrink-0" aria-hidden />
                    ) : null}
                    <span className="line-clamp-2">{badge.label}</span>
                  </span>
                  <span className="eyebrow tabular block">{badge.score} points</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {badges.length > SHELF.badges ? (
        <button
          type="button"
          className="btn btn-line btn-sm mt-3 w-full"
          aria-expanded={all}
          onClick={() => setAll((value) => !value)}
        >
          {all ? "Show fewer" : `Show all ${badges.length}`}
        </button>
      ) : null}

      {isOwner && !onBoards && badges.length > 0 ? (
        <p className="text-muted-foreground mt-3 text-sm">
          Only you can see these until you switch on boards.
        </p>
      ) : null}
    </section>
  );
}
