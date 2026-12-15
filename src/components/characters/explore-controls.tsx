"use client";

import { ChevronDown, LayoutGrid, List, Search } from "lucide-react";
import { MEDIA_LABELS, MEDIA_TYPES } from "@/config/media";
import { TIER_GROUPS } from "@/config/scales";
import type { View } from "@/lib/explore/params";
import { OPEN_SEARCH } from "@/lib/ui/events";
import { cn } from "@/lib/utils";
import type { MediaType } from "@/types/character";

export type ChipKey = "overview" | "all" | MediaType | "idols";

/** Strongest first: Boundless, Extradimensional, Multiversal, Cosmic, and so on down */
const TIER_OPTIONS = Object.entries(TIER_GROUPS)
  .map(([group, name]) => ({ group: Number(group), name }))
  .sort((a, b) => a.group - b.group);

const ACTIVE =
  "border-foreground bg-foreground text-background [box-shadow:inset_0_-2px_0_var(--color-accent)]";

interface ToolbarProps {
  tier?: number | null;
  /** Left out where power scales do not apply, like idols */
  onTier?: (group: number | null) => void;
  label?: string;
}

export function ExploreToolbar({
  tier = null,
  onTier,
  label = "Search characters or verses",
}: ToolbarProps) {
  return (
    <div className="flex flex-col gap-2 pb-3 sm:flex-row">
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH))}
        className="text-muted-foreground hover:border-foreground hover:text-foreground flex h-11 min-w-0 shrink-0 items-center gap-3 border px-3 text-left text-sm transition-colors sm:flex-1"
      >
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="flex-1 truncate">{label}</span>
        <kbd className="eyebrow hidden border px-1.5 sm:block">/</kbd>
      </button>

      {onTier ? (
        <div className="relative shrink-0 sm:w-56">
          <select
            value={tier === null ? "" : String(tier)}
            onChange={(event) =>
              onTier(event.target.value === "" ? null : Number(event.target.value))
            }
            aria-label="Filter by power scale"
            className="bg-background focus:border-foreground h-11 w-full appearance-none border pr-10 pl-3 text-sm outline-none"
          >
            <option value="">All power scales</option>
            {TIER_OPTIONS.map(({ group, name }) => (
              <option key={group} value={group}>
                {`Tier ${group}: ${name}`}
              </option>
            ))}
          </select>
          <ChevronDown
            className="text-muted-foreground pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2"
            aria-hidden
          />
        </div>
      ) : null}
    </div>
  );
}

interface FilterBarProps {
  active: ChipKey | null;
  view: View;
  showView: boolean;
  onSelect: (key: ChipKey) => void;
  onView: (view: View) => void;
}

/** Overview and All lead; the categories follow in alphabetical order, Idols among them */
const CHIPS: Array<{ key: ChipKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "all", label: "All" },
  ...[
    ...MEDIA_TYPES.map((type) => ({ key: type as ChipKey, label: MEDIA_LABELS[type] })),
    { key: "idols" as ChipKey, label: "Idols" },
  ].sort((a, b) => a.label.localeCompare(b.label)),
];

/** Floats just under the nav while scrolling: where to look, and how to lay it out */
export function ExploreFilterBar({
  active,
  view,
  showView,
  onSelect,
  onView,
}: FilterBarProps) {
  return (
    <div className="sticky top-[calc(var(--nav-space)+0.5rem)] z-30">
      <div className="acrylic flex items-center gap-3 px-3 py-2">
        <div className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto">
          {CHIPS.map((chip) => {
            const selected = active === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(chip.key)}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center border px-3 text-sm font-medium transition-colors",
                  selected
                    ? ACTIVE
                    : "border-border hover:bg-foreground/10 bg-transparent",
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {showView ? (
          <div className="flex shrink-0 border" role="group" aria-label="View">
            {(
              [
                ["rows", List, "List view"],
                ["grid", LayoutGrid, "Grid view"],
              ] as const
            ).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                aria-label={label}
                onClick={() => onView(key)}
                className={cn(
                  "grid size-10 place-items-center transition-colors",
                  view === key
                    ? "bg-foreground text-background"
                    : "hover:bg-foreground/10",
                )}
              >
                <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
