import Link from "next/link";
import { Portrait } from "@/components/characters/portrait";
import { RankMovement } from "@/components/characters/rank-movement";
import { IdolTierBadge } from "@/components/idols/tier-badge";
import type { IdolSummary } from "@/lib/belief/view";
import { cn } from "@/lib/utils";

/** The top three, laid out like the podium on the home ranking */
export function IdolPodium({ items }: { items: IdolSummary[] }) {
  return (
    <ul className="bg-border grid gap-px border md:grid-cols-3">
      {items.slice(0, 3).map((item, i) => {
        const place = i + 1;
        const first = place === 1;

        return (
          <li key={item.id} className="bg-background">
            <Link
              href={`/idols/${item.id}`}
              className="group relative flex gap-3 p-3 sm:gap-4 sm:p-4"
            >
              {first ? (
                <span className="bg-accent absolute inset-x-0 top-0 h-1" aria-hidden />
              ) : null}

              <Portrait
                name={item.name}
                src={item.imageUrl}
                priority={first}
                sizes="96px"
                className="aspect-2/3 w-20 shrink-0 self-start sm:w-24"
              />

              <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 self-stretch">
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={cn(
                      "font-display text-4xl leading-none font-semibold tracking-tighter sm:text-5xl",
                      first
                        ? "bg-accent text-accent-foreground px-2 py-1"
                        : "text-muted-foreground group-hover:text-foreground",
                    )}
                  >
                    {place}
                  </span>
                  <IdolTierBadge tier={item.tier} index={item.tierIndex} />
                </div>

                <div className="min-w-0">
                  <p className="font-display truncate text-lg font-semibold underline-offset-4 group-hover:underline">
                    {item.name}
                  </p>
                  <p className="eyebrow truncate">{item.categoryName}</p>
                </div>

                <div className="flex items-end justify-between">
                  <span className="tabular text-xl font-semibold">
                    {item.score.toLocaleString("en-US")}
                  </span>
                  <RankMovement trend={item.trend} />
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
