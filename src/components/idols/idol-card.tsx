import Link from "next/link";
import { Portrait } from "@/components/characters/portrait";
import { RankMovement } from "@/components/characters/rank-movement";
import { IdolTierBadge } from "@/components/idols/tier-badge";
import type { IdolSummary } from "@/lib/belief/view";
import { pad2 } from "@/lib/utils";

export function IdolCard({ item, position }: { item: IdolSummary; position: number }) {
  return (
    <li>
      <Link
        href={`/idols/${item.id}`}
        className="group bg-background hover:border-foreground block border transition-colors"
      >
        <div className="relative">
          <Portrait
            name={item.name}
            src={item.imageUrl}
            sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
            className="aspect-4/5 w-full"
          />
          <span className="bg-foreground font-display text-background absolute top-0 left-0 px-2 py-1 text-sm font-semibold tabular-nums">
            {pad2(position)}
          </span>
          <span className="absolute top-2 right-2">
            <IdolTierBadge tier={item.tier} index={item.tierIndex} />
          </span>
        </div>

        <span className="bg-accent block h-1 w-0 transition-[width] duration-200 group-hover:w-full" />

        <div className="p-3">
          <p className="font-display truncate font-semibold underline-offset-4 group-hover:underline">
            {item.name}
          </p>
          <p className="eyebrow truncate">{item.categoryName}</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="tabular font-semibold">{item.score.toLocaleString("en-US")}</span>
            <RankMovement trend={item.trend} />
          </div>
        </div>
      </Link>
    </li>
  );
}
