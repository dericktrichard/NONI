"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ExploreFilterBar,
  ExploreToolbar,
  type ChipKey,
} from "@/components/characters/explore-controls";
import { IdolCard } from "@/components/idols/idol-card";
import { IdolPodium } from "@/components/idols/idol-podium";
import { IdolRow } from "@/components/idols/idol-row";
import type { IdolSummary } from "@/lib/belief/view";
import { markOverviewScroll } from "@/lib/explore/arrive";
import { exploreHref, type View } from "@/lib/explore/params";
import { groupSubcategories } from "@/lib/explore/subcategories";
import { cn } from "@/lib/utils";

const chip =
  "inline-flex h-9 shrink-0 items-center border px-3 text-sm font-medium transition-colors";
const ACTIVE = "border-foreground bg-foreground text-background";

interface IdolBoardProps {
  items: IdolSummary[];
  /** Shown last, under the ranking */
  children?: React.ReactNode;
}

/** Same frame as the home ranking, so moving between them feels like one place */
export function IdolBoard({ items, children }: IdolBoardProps) {
  const router = useRouter();
  const [category, setCategory] = useState<string | null>(null);
  const [view, setView] = useState<View>("rows");
  const categories = useMemo(
    () =>
      groupSubcategories(
        items.map((item) => ({ verseId: item.categoryId, verseName: item.categoryName })),
      ),
    [items],
  );
  const shown = category ? items.filter((item) => item.categoryId === category) : items;
  const podium = shown.length >= 3;
  const top = podium ? shown.slice(0, 3) : [];
  const rest = podium ? shown.slice(3) : shown;
  const offset = top.length;

  function select(key: ChipKey) {
    if (key === "idols") return;
    if (key === "overview") markOverviewScroll();
    router.push(
      key === "overview"
        ? "/"
        : key === "all"
          ? exploreHref({ all: true })
          : exploreHref({ media: key }),
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-24">
      <div className="mb-6 flex items-center justify-between border-b pb-3">
        <Link
          href="/"
          onClick={markOverviewScroll}
          className="eyebrow inline-flex items-center gap-1 hover:underline"
        >
          <ChevronLeft className="size-3.5" aria-hidden />
          Overview
        </Link>
        <span className="eyebrow">Ranking</span>
      </div>

      <ExploreToolbar label="Search" />
      <ExploreFilterBar
        active="idols"
        view={view}
        showView
        onSelect={select}
        onView={setView}
      />

      {categories.length > 1 ? (
        <nav aria-label="Idol categories" className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {[{ id: null, name: "All idols" }, ...categories].map((entry) => {
            const selected = category === entry.id;
            return (
              <button
                key={entry.id ?? "all"}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategory(entry.id)}
                className={cn(chip, selected ? ACTIVE : "border-border hover:bg-foreground/10")}
              >
                {entry.name}
              </button>
            );
          })}
        </nav>
      ) : null}

      <div className="mt-6">
        {items.length === 0 ? (
          <p className="text-muted-foreground border p-4 text-sm">No idols are ranked yet.</p>
        ) : (
          <>
            <p className="eyebrow mb-3">Showing {shown.length}</p>

            {podium ? <IdolPodium items={top} /> : null}

            {rest.length > 0 ? (
              <>
                {podium ? (
                  <p className="eyebrow mt-10 mb-3 flex items-center gap-3">
                    Ranks 04 onward
                    <span className="bg-border h-px flex-1" aria-hidden />
                  </p>
                ) : null}

                {view === "rows" ? (
                  <ul className="border-t">
                    {rest.map((item, i) => (
                      <IdolRow key={item.id} item={item} position={offset + i + 1} />
                    ))}
                  </ul>
                ) : (
                  <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
                    {rest.map((item, i) => (
                      <IdolCard key={item.id} item={item} position={offset + i + 1} />
                    ))}
                  </ul>
                )}
              </>
            ) : null}
          </>
        )}
      </div>

      {children}
    </div>
  );
}
