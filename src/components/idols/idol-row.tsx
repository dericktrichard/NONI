import Link from "next/link";
import { Portrait } from "@/components/characters/portrait";
import { RankMovement } from "@/components/characters/rank-movement";
import { IdolTierBadge } from "@/components/idols/tier-badge";
import { formatAudience, type IdolSummary } from "@/lib/belief/view";
import { pad2 } from "@/lib/utils";

export function IdolRow({ item, position }: { item: IdolSummary; position: number }) {
  return (
    <li>
      <Link
        href={`/idols/${item.id}`}
        className="group hover:bg-muted relative flex items-center gap-3 border-b px-2 py-3 transition-colors sm:gap-5 sm:px-3"
      >
        <span
          className="bg-accent absolute inset-y-0 left-0 w-0.75 scale-y-0 transition-transform duration-200 group-hover:scale-y-100"
          aria-hidden
        />
        <span className="font-display text-muted-foreground group-hover:text-foreground w-9 shrink-0 text-right text-2xl leading-none font-semibold tabular-nums transition-colors sm:w-12 sm:text-3xl">
          {pad2(position)}
        </span>
        <Portrait
          name={item.name}
          src={item.imageUrl}
          sizes="64px"
          className="h-18 w-14 shrink-0 sm:h-20 sm:w-16"
        />
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-base leading-tight font-semibold sm:text-lg">
            {item.name}
          </p>
          <p className="eyebrow mt-0.5 truncate">{item.categoryName} / Idols</p>
          <p className="text-muted-foreground mt-2 text-xs">
            {formatAudience(item.audience)} believers
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="tabular text-lg font-semibold sm:text-xl">
            {item.score.toLocaleString("en-US")}
          </span>
          <div className="flex items-center gap-2">
            <RankMovement trend={item.trend} />
            <IdolTierBadge tier={item.tier} index={item.tierIndex} />
          </div>
        </div>
      </Link>
    </li>
  );
}
