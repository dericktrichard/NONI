import Link from "next/link";
import { TierBadge } from "@/components/characters/tier-badge";
import { formatScore, pad2 } from "@/lib/utils";
import type { CharacterSummary } from "@/types/character";

/** The ranking as plain links, so a crawler and a screen reader read it the same way */
export function RankingList({ items }: { items: readonly CharacterSummary[] }) {
  if (items.length === 0) return <p className="mt-10 text-sm">No characters here yet.</p>;

  return (
    <ol className="mt-8 border-t">
      {items.map((c, index) => (
        <li key={c.id}>
          <Link href={`/characters/${c.id}`} className="group flex items-center gap-3 border-b py-3">
            <span className="font-display w-8 shrink-0 text-sm font-semibold tabular-nums">
              {pad2(index + 1)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="font-display block truncate font-semibold underline-offset-4 group-hover:underline">
                {c.name}
              </span>
              <span className="eyebrow block truncate">{c.verse}</span>
            </span>
            <span className="text-muted-foreground hidden w-40 truncate text-sm sm:block">
              {c.speed}
            </span>
            <TierBadge tier={c.tier} />
            <span className="tabular w-16 shrink-0 text-right text-sm font-semibold">
              {formatScore(c.score)}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
