"use client";

import { Pause, Play } from "lucide-react";
import { useRef } from "react";
import { useMusic } from "@/components/music/music-context";
import { useMySongs } from "@/hooks/use-my-songs";
import { songUrl, type Song } from "@/lib/music/device-library";
import type { Item } from "@/lib/music/types";

const itemOf = (song: Song): Item => ({
  id: song.id,
  title: song.title,
  artist: "On this device",
  src: songUrl(song),
});

export function MySongs() {
  const music = useMusic();
  const { slots, songs, error, busy, add, remove, buy } = useMySongs();
  const input = useRef<HTMLInputElement>(null);

  if (!slots) return <p className="text-muted-foreground border p-4 text-sm">{error ?? "Loading."}</p>;

  const full = songs.length >= slots.slots;
  const play = (index: number) => music?.play(songs.map(itemOf), index, "mine");

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="eyebrow">
          Your Library <span className="tabular opacity-70">{songs.length} of {slots.slots}</span>
        </p>
        <div className="flex gap-2">
          {songs.length > 0 ? (
            <button type="button" className="btn btn-line btn-sm" onClick={() => play(0)}>
              Play all
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-solid btn-sm"
            disabled={busy || full}
            onClick={() => input.current?.click()}
          >
            Add songs
          </button>
        </div>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept=".mp3,.ogg,.opus,.m4a,audio/*"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void add(files);
          }}
        />
      </div>

      {error ? (
        <p role="alert" className="mb-3 text-sm font-medium">
          {error}
        </p>
      ) : null}

      {songs.length === 0 ? (
        <p className="text-muted-foreground border p-4 text-sm">No songs yet.</p>
      ) : (
        <ul className="divide-y border">
          {songs.map((song, index) => {
            const active = music?.source === "mine" && music.current?.id === song.id;
            return (
              <li key={song.id} className="flex items-center gap-3 p-2">
                <button
                  type="button"
                  aria-label={active && music?.playing ? `Pause ${song.title}` : `Play ${song.title}`}
                  onClick={() => (active ? music?.toggle() : play(index))}
                  className="hover:bg-muted grid size-10 shrink-0 place-items-center border"
                >
                  {active && music?.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
                </button>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{song.title}</span>
                <button
                  type="button"
                  className="eyebrow hover:bg-muted border px-2 py-1"
                  onClick={() => void remove(song.id)}
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {slots.nextSlot !== null ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border p-3">
          <p className="text-sm">
            Slot {slots.nextSlot}: {slots.price} bought Glaze
            <span className="text-muted-foreground block text-xs">
              You have {slots.bought} bought Glaze.
            </span>
          </p>
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={busy || slots.bought < slots.price}
            onClick={() => void buy()}
          >
            Unlock slot
          </button>
        </div>
      ) : null}

      <p className="text-muted-foreground mt-3 text-xs">
        Songs stay on this device and are never uploaded. Clearing your browser data removes them.
      </p>
    </div>
  );
}
