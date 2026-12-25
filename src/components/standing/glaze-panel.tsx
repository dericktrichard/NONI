import Link from "next/link";
import { DailyClaim } from "@/components/standing/daily-claim";
import { TopReward } from "@/components/standing/top-reward";
import type { Standing } from "@/lib/standing/types";

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));
const grouped = (value: number) => value.toLocaleString("en-US");

export function GlazePanel({
  standing,
  isOwner,
}: {
  standing: Standing;
  isOwner: boolean;
}) {
  const earned = standing.glaze.value;
  /** Bought Glaze is the owner's own business. Visitors only ever see the earned balance. */
  const bought = isOwner ? (standing.bought ?? 0) : 0;
  const split = bought > 0;

  const cells = [
    {
      label: "Rank",
      value: standing.glaze.rank === null ? "--" : `#${standing.glaze.rank}`,
    },
    { label: "Week", value: signed(standing.week.value) },
    { label: "Titles", value: String(standing.champions.value) },
  ];

  return (
    <section aria-label="Glaze" className="border">
      <div className="flex items-center justify-between gap-4 p-4">
        <div className="min-w-0">
          <p className="eyebrow">{split ? "Total Glaze" : "Glaze"}</p>
          <p className="tabular font-display mt-1 text-4xl leading-none font-semibold">
            {grouped(earned + bought)}
          </p>
        </div>
        {isOwner ? (
          <Link href="/battle" className="btn btn-solid btn-sm">
            Play
          </Link>
        ) : null}
      </div>
      {split ? (
        <dl className="bg-border grid grid-cols-2 gap-px border-t">
          <div className="bg-background px-4 py-3">
            <dt className="eyebrow">Earned</dt>
            <dd className="tabular font-display mt-0.5 text-lg font-semibold">
              {grouped(earned)}
            </dd>
          </div>
          <div className="bg-background px-4 py-3">
            <dt className="eyebrow">Bought</dt>
            <dd className="tabular font-display mt-0.5 text-lg font-semibold">
              {grouped(bought)}
            </dd>
          </div>
        </dl>
      ) : null}
      <dl className="bg-border grid grid-cols-3 gap-px border-t">
        {cells.map((cell) => (
          <div key={cell.label} className="bg-background px-4 py-3">
            <dt className="eyebrow">{cell.label}</dt>
            <dd className="tabular font-display mt-0.5 text-lg font-semibold">
              {cell.value}
            </dd>
          </div>
        ))}
      </dl>
      {isOwner ? <DailyClaim /> : null}
      {isOwner ? <TopReward boards={standing.boards} /> : null}
      {isOwner && !standing.boards ? (
        <p className="text-muted-foreground border-t px-4 py-3 text-xs">
          Switch on leaderboards to show your rank.
        </p>
      ) : null}
    </section>
  );
}
