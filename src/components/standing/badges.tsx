import Link from "next/link";
import { Portrait } from "@/components/characters/portrait";
import type { Badge } from "@/lib/standing/types";
import { cn } from "@/lib/utils";

interface BadgesProps {
  badges: Badge[];
  isOwner: boolean;
  onBoards: boolean;
}

export function Badges({ badges, isOwner, onBoards }: BadgesProps) {
  if (badges.length === 0) {
    return (
      <p className="text-muted-foreground border p-4 text-sm">
        {isOwner ? "No badges yet. Battle with a character to earn fan points." : "No badges yet."}
      </p>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-2">
        {badges.map((badge) => (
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
      {isOwner && !onBoards ? (
        <p className="text-muted-foreground mt-3 text-sm">
          Only you see these until you switch on boards.
        </p>
      ) : null}
    </>
  );
}
