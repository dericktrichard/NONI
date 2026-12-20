import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Portrait } from "@/components/characters/portrait";
import { SectionHeading } from "@/components/home/section-heading";
import { SectionTabs } from "@/components/layout/section-tabs";
import { NewMatchupButton, SurpriseButton } from "@/components/matchups/matchup-actions";
import { MatchupCard } from "@/components/matchups/matchup-card";
import { fetchCharacters } from "@/lib/data/characters";
import { DEFAULT_PLAN } from "@/lib/data/query";
import { fetchMatchupFeed } from "@/lib/data/matchup-feed";
import { currentDay, pickPair } from "@/lib/matchup/daily";
import { cn } from "@/lib/utils";
import type { CharacterSummary } from "@/types/character";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Matchups: who would win, decided by feats",
  description:
    "Head to head matchups decided by verified feats, with community votes and arguments.",
};

function DailySide({ c, flip }: { c: CharacterSummary; flip?: boolean }) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3 p-3 sm:gap-4 sm:p-4",
        flip && "sm:flex-row-reverse sm:text-right",
      )}
    >
      <Portrait
        name={c.name}
        src={c.imageUrl}
        sizes="96px"
        priority
        className="aspect-2/3 w-14 shrink-0 sm:w-20"
      />
      <div className="min-w-0 flex-1">
        <p className="font-display truncate text-lg font-semibold sm:text-xl">{c.name}</p>
        <p className="eyebrow truncate">{c.verse}</p>
        <div className={cn("mt-2 flex items-center gap-2", flip && "sm:justify-end")}>
          <span className="eyebrow">Feats {c.featCount}</span>
        </div>
      </div>
    </div>
  );
}

export default async function MatchupsPage() {
  const [pool, feed] = await Promise.all([
    fetchCharacters({ ...DEFAULT_PLAN, limit: 30, fetch: 31 }),
    fetchMatchupFeed(),
  ]);

  const pair = pickPair(pool.items, currentDay());
  const empty = feed.hot.length === 0 && feed.recent.length === 0;

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-16 sm:pt-8">
      <SectionTabs />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-5xl">
          Who wins?
        </h1>
        <div className="flex flex-wrap gap-2">
          <NewMatchupButton className="btn btn-solid">New matchup</NewMatchupButton>
          <SurpriseButton className="btn btn-line">Surprise me</SurpriseButton>
        </div>
      </div>

      {pair ? (
        <Link
          href={`/matchups/${pair[0].id}/${pair[1].id}`}
          className="group hover:border-foreground mt-6 block border transition-colors"
        >
          <div className="flex items-center justify-between gap-4 border-b px-4 py-3">
            <span className="eyebrow flex items-center gap-2">
              <span className="bg-accent size-2" aria-hidden />
              Matchup of the day
            </span>
            <span className="eyebrow flex items-center gap-1 group-hover:underline">
              See the verdict
              <ArrowUpRight className="size-4" aria-hidden />
            </span>
          </div>
          <div className="grid sm:grid-cols-[1fr_auto_1fr]">
            <DailySide c={pair[0]} />
            <span
              className="font-display text-accent-foreground grid h-8 place-items-center bg-(--spark) text-sm font-semibold sm:h-auto sm:w-14 sm:text-xl"
              aria-hidden
            >
              VS
            </span>
            <DailySide c={pair[1]} flip />
          </div>
        </Link>
      ) : null}

      {empty ? (
        <div className="mt-6 border p-4">
          <p className="font-display text-lg font-semibold">No community matchups yet</p>
          <p className="text-muted-foreground mt-1 text-sm">
            A matchup appears here once someone votes or makes an argument. Start one and
            be the first.
          </p>
        </div>
      ) : null}

      {feed.hot.length > 0 ? (
        <section className="mt-8">
          <SectionHeading title="Hot right now" aside="Votes and arguments" />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {feed.hot.map((m) => (
              <MatchupCard key={m.id} m={m} />
            ))}
          </ul>
        </section>
      ) : null}

      {feed.recent.length > 0 ? (
        <section className="mt-8">
          <SectionHeading title="Recently active" />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {feed.recent.map((m) => (
              <MatchupCard key={m.id} m={m} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
