"use client";

import { createContext, useContext } from "react";
import type { MusicPrefs } from "@/lib/music/prefs";
import type { Item, Source } from "@/lib/music/types";

export interface MusicApi {
  open: boolean;
  mini: boolean;
  playing: boolean;
  source: Source | null;
  current: Item | null;
  queue: Item[];
  /** Queue indexes in play order, and the position inside it */
  order: number[];
  pos: number;
  error: string | null;
  prefs: MusicPrefs;
  play: (items: Item[], index: number, source: Source) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  jump: (pos: number) => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleMini: () => void;
  close: () => void;
}

export interface MusicTime {
  now: number;
  length: number;
}

export const MusicContext = createContext<MusicApi | null>(null);
/** The clock is separate, so a ticking time bar does not redraw every screen that reads the player */
export const MusicTimeContext = createContext<MusicTime>({ now: 0, length: 0 });

export const useMusic = () => useContext(MusicContext);
export const useMusicTime = () => useContext(MusicTimeContext);
