"use client";

import { useCallback, useEffect, useState } from "react";
import { postJson } from "@/lib/battle/client";
import type { MusicSlots } from "@/lib/data/music-slots";
import { addSong, listSongs, removeSong, type Song } from "@/lib/music/device-library";
import { checkSong } from "@/lib/music/songs";

const STORAGE_ERROR = "This browser would not let NONI keep songs on your device.";

export function useMySongs() {
  const [slots, setSlots] = useState<MusicSlots | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const uid = slots?.uid ?? null;

  useEffect(() => {
    let live = true;
    void postJson<MusicSlots>("/api/music", { op: "state" }).then((reply) => {
      if (!live) return;
      if (reply.ok) setSlots(reply.data);
      else setError(reply.error);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!uid) return;
    let live = true;
    listSongs(uid)
      .then((list) => {
        if (live) setSongs(list);
      })
      .catch(() => {
        if (live) setError(STORAGE_ERROR);
      });
    return () => {
      live = false;
    };
  }, [uid]);

  const add = useCallback(
    async (files: File[]) => {
      if (!slots) return;
      setBusy(true);
      let count = songs.length;
      const added: Song[] = [];
      let problem: string | null = null;
      for (const file of files) {
        if (count >= slots.slots) {
          problem = "All your slots are full.";
          break;
        }
        const bad = checkSong(file);
        if (bad) {
          problem = bad;
          continue;
        }
        try {
          added.push(await addSong(slots.uid, file));
          count += 1;
        } catch {
          problem = STORAGE_ERROR;
          break;
        }
      }
      if (added.length > 0) setSongs((list) => [...list, ...added]);
      setError(problem);
      setBusy(false);
    },
    [slots, songs.length],
  );

  const remove = useCallback(async (id: string) => {
    try {
      await removeSong(id);
      setSongs((list) => list.filter((song) => song.id !== id));
      setError(null);
    } catch {
      setError(STORAGE_ERROR);
    }
  }, []);

  const buy = useCallback(async () => {
    if (!slots || slots.nextSlot === null) return;
    setBusy(true);
    setError(null);
    const reply = await postJson<MusicSlots>("/api/music", { op: "buy", slot: slots.nextSlot });
    if (reply.ok) setSlots(reply.data);
    else setError(reply.error);
    setBusy(false);
  }, [slots]);

  return { slots, songs, error, busy, add, remove, buy };
}
