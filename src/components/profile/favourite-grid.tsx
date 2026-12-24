"use client";

import Link from "next/link";
import { useState } from "react";
import { Portrait } from "@/components/characters/portrait";
import { Modal } from "@/components/ui/modal";
import type { FavouriteCard } from "@/lib/data/favourites";
import { SHELF, shelf } from "@/lib/profile/shelf";

function Tile({ item }: { item: FavouriteCard }) {
  return (
    <Link href={`/characters/${item.id}`} className="group block">
      <Portrait
        name={item.name}
        src={item.imageUrl}
        sizes="(min-width: 768px) 112px, 30vw"
        className="aspect-2/3 w-full border"
      />
      <p className="mt-1.5 truncate text-sm font-medium group-hover:underline">{item.name}</p>
      <p className="eyebrow truncate">{item.verse}</p>
    </Link>
  );
}

/** The first few favourites, with the whole collection in a window so a long list never stretches the page */
export function FavouriteGrid({
  items,
  total,
  handle,
}: {
  items: FavouriteCard[];
  total: number;
  handle: string;
}) {
  const [open, setOpen] = useState(false);
  const { shown } = shelf(items, SHELF.favourites, false);
  const count = Math.max(total, items.length);

  return (
    <>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {shown.map((item) => (
          <li key={item.id}>
            <Tile item={item} />
          </li>
        ))}
      </ul>
      {items.length > SHELF.favourites ? (
        <button
          type="button"
          className="btn btn-line btn-sm mt-4 w-full"
          onClick={() => setOpen(true)}
        >
          Show all {count}
        </button>
      ) : null}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Favourite characters"
        eyebrow={`@${handle}`}
        wide
      >
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {items.map((item) => (
            <li key={item.id}>
              <Tile item={item} />
            </li>
          ))}
        </ul>
        {items.length < count ? (
          <p className="text-muted-foreground mt-4 text-sm">
            Showing {items.length} of {count}.
          </p>
        ) : null}
      </Modal>
    </>
  );
}
