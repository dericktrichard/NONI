"use client";

import { useEffect, useState } from "react";
import { MEDIA_LABELS } from "@/config/media";
import type { Subcategory } from "@/lib/explore/subcategories";
import { cn } from "@/lib/utils";
import type { MediaType } from "@/types/character";

interface SubcategoryBarProps {
  media: MediaType;
  /** The chosen subcategory, or null for all of the medium */
  active: string | null;
  onSelect: (id: string | null) => void;
}

const chip =
  "inline-flex h-9 shrink-0 items-center border px-3 text-sm font-medium transition-colors";
const ACTIVE = "border-foreground bg-foreground text-background";

/** Mount with a `key` per medium. Shows nothing until the list arrives, and nothing when there is only one choice. */
export function SubcategoryBar({ media, active, onSelect }: SubcategoryBarProps) {
  const [items, setItems] = useState<Subcategory[]>([]);

  useEffect(() => {
    let live = true;
    fetch(`/api/subcategories?media=${media}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { items?: Subcategory[] } | null) => {
        if (live && Array.isArray(data?.items)) setItems(data.items);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [media]);

  if (items.length < 2) return null;

  return (
    <nav
      aria-label={`${MEDIA_LABELS[media]} categories`}
      className="no-scrollbar mt-3 flex gap-2 overflow-x-auto"
    >
      {[{ id: null, name: `All ${MEDIA_LABELS[media]}` }, ...items].map((item) => {
        const selected = active === item.id;
        return (
          <button
            key={item.id ?? "all"}
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(item.id)}
            className={cn(chip, selected ? ACTIVE : "border-border hover:bg-foreground/10")}
          >
            {item.name}
          </button>
        );
      })}
    </nav>
  );
}
