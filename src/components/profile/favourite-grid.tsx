"use client";

import Link from "next/link";
import { useState } from "react";
import { Portrait } from "@/components/characters/portrait";
import type { FavouriteCard } from "@/lib/data/favourites";

interface Page {
  items?: FavouriteCard[];
  next?: string | null;
  error?: string;
}

/** The favourites the page loaded, and a button that brings the rest a page at a time */
export function FavouriteGrid({
  items,
  total,
  handle,
}: {
  items: FavouriteCard[];
  total: number;
  handle: string;
}) {
  const [extra, setExtra] = useState<FavouriteCard[]>([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seen = new Set(items.map((item) => item.id));
  const all = [...items, ...extra.filter((item) => !seen.has(item.id))];
  const last = all.at(-1)?.id ?? null;
  const more = !done && last !== null && all.length < total;

  async function load() {
    if (last === null) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/profile/favourites?handle=${encodeURIComponent(handle)}&after=${encodeURIComponent(last)}`,
        { cache: "no-store" },
      );
      const data = (await response.json().catch(() => null)) as Page | null;
      if (response.ok && Array.isArray(data?.items)) {
        const page = data.items;
        setExtra((current) => [...current, ...page]);
        if (!data.next) setDone(true);
      } else {
        setError(data?.error ?? "Could not load more.");
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {all.map((item) => (
          <li key={item.id}>
            <Link href={`/characters/${item.id}`} className="group block">
              <Portrait
                name={item.name}
                src={item.imageUrl}
                sizes="(min-width: 768px) 112px, 30vw"
                className="aspect-2/3 w-full border"
              />
              <p className="mt-1.5 truncate text-sm font-medium group-hover:underline">
                {item.name}
              </p>
              <p className="eyebrow truncate">{item.verse}</p>
            </Link>
          </li>
        ))}
      </ul>
      {more ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={busy}
            onClick={() => void load()}
          >
            {busy ? "Loading" : "Load more"}
          </button>
          <span className="eyebrow tabular">
            {all.length} of {total}
          </span>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium">
          {error}
        </p>
      ) : null}
    </>
  );
}
