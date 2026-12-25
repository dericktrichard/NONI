"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useMusic } from "@/components/music/music-context";
import { MySongs } from "@/components/profile/my-songs";
import { TRACKS } from "@/config/music";
import type { Item } from "@/lib/music/types";
import { mediaUrl } from "@/lib/music/url";

const ITEMS: Item[] = TRACKS.flatMap((track) => {
  const src = mediaUrl(track.file);
  return src ? [{ id: track.id, title: track.title, artist: track.artist, src }] : [];
});

const VIEWS = [
  { id: "noni", label: "Noni Music" },
  { id: "mine", label: "My songs" },
] as const;

function NoniMusic() {
  const music = useMusic();

  if (ITEMS.length === 0)
    return <p className="text-muted-foreground border p-4 text-sm">No tracks yet.</p>;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="eyebrow">Noni Music</p>
        <button
          type="button"
          className="btn btn-solid btn-sm"
          onClick={() => music?.play(ITEMS, 0, "noni")}
        >
          Play all
        </button>
      </div>
      <ul className="divide-y border">
        {ITEMS.map((item, index) => {
          const active = music?.source === "noni" && music.current?.id === item.id;
          return (
            <li key={item.id} className="flex items-center gap-3 p-2">
              <button
                type="button"
                aria-label={active && music?.playing ? `Pause ${item.title}` : `Play ${item.title}`}
                onClick={() => (active ? music?.toggle() : music?.play(ITEMS, index, "noni"))}
                className="hover:bg-muted grid size-10 shrink-0 place-items-center border"
              >
                {active && music?.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              </button>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{item.title}</span>
                <span className="eyebrow block truncate">{item.artist}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="text-muted-foreground mt-3 text-xs">
        Instrumental tracks. Licences and sources are on the{" "}
        <Link href="/credits" className="underline underline-offset-4">
          Credits
        </Link>{" "}
        page.
      </p>
    </div>
  );
}

export function MusicLibrary() {
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("noni");

  return (
    <div>
      <div className="mb-4 flex gap-2">
        {VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={view === item.id}
            onClick={() => setView(item.id)}
            className="eyebrow hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background border px-3 py-2"
          >
            {item.label}
          </button>
        ))}
      </div>
      {view === "noni" ? <NoniMusic /> : <MySongs />}
    </div>
  );
}
