import Link from "next/link";
import { Portrait } from "@/components/characters/portrait";
import { RankMovement } from "@/components/characters/rank-movement";
import { IdolTierBadge } from "@/components/idols/tier-badge";
import type { IdolSummary } from "@/lib/belief/view";
import { cn, pad2 } from "@/lib/utils";

/** Same shape as a character card in a home rail, for an idol */
export function IdolRailCard({ item }: { item: IdolSummary }) {
  return (
    <li className="w-36 shrink-0 snap-start sm:w-40 lg:w-44">
      <Link href={`/idols/${item.id}`} className="group block">
        <div className="relative">
          <Portrait
            name={item.name}
            src={item.imageUrl}
            sizes="176px"
            className="aspect-2/3 w-full"
          />
          <span
            className={cn(
              "font-display absolute top-0 left-0 px-2 py-1 text-sm font-semibold tabular-nums",
              item.rank === 1
                ? "bg-accent text-accent-foreground"
                : "bg-foreground text-background",
            )}
          >
            {pad2(item.rank)}
          </span>
          <span className="absolute top-2 right-2">
            <IdolTierBadge tier={item.tier} index={item.tierIndex} />
          </span>
        </div>

        <span className="bg-accent block h-0.5 w-0 transition-[width] duration-200 group-hover:w-full" />

        <p className="font-display mt-2 truncate text-sm font-semibold underline-offset-4 group-hover:underline sm:text-base">
          {item.name}
        </p>
        <p className="eyebrow truncate">{item.categoryName}</p>
        <div className="mt-1 flex items-center justify-between">
          <span className="tabular text-sm font-semibold">
            {item.score.toLocaleString("en-US")}
          </span>
          <RankMovement trend={item.trend} />
        </div>
      </Link>
    </li>
  );
}
