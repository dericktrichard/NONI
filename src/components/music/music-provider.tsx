"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import {
  MusicContext,
  MusicTimeContext,
  type MusicApi,
} from "@/components/music/music-context";
import { MusicPlayer } from "@/components/music/music-player";
import { useMusicPrefs } from "@/hooks/use-music-prefs";
import { usePlus } from "@/hooks/use-plus";
import { INITIAL, currentItem, reduce } from "@/lib/music/player-state";
import { REPEAT_CYCLE, orderFor } from "@/lib/music/queue";
import { SOURCE_LABEL, type Item, type Source } from "@/lib/music/types";

/**
 * Owns the one audio element for the whole app, so music keeps playing while people move between pages
 * and through battles. Only NONI Plus members get a player, and signing out or losing Plus removes it.
 */
export function MusicProvider({ children }: { children: React.ReactNode }) {
  const plus = usePlus();
  const [state, dispatch] = useReducer(reduce, INITIAL);
  const [prefs, setPrefs] = useMusicPrefs();
  const [time, setTime] = useState({ now: 0, length: 0 });
  const audioRef = useRef<HTMLAudioElement>(null);

  const current = currentItem(state);
  const src = current?.src ?? null;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = prefs.volume;
    audio.muted = prefs.muted;
  }, [prefs.volume, prefs.muted, plus]);

  // Keeps the audio element in step with the state: the track, and playing or paused
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (src === null) {
      audio.pause();
      if (audio.getAttribute("src")) {
        audio.removeAttribute("src");
        audio.load();
      }
      return;
    }
    if (audio.getAttribute("src") !== src) audio.setAttribute("src", src);
    if (state.playing) void audio.play().catch(() => dispatch({ type: "pause" }));
    else audio.pause();
  }, [src, state.playing, plus]);

  // Lock screen and headset controls
  useEffect(() => {
    if (!plus || !current || !("mediaSession" in navigator)) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({
      title: current.title,
      artist: current.artist,
      album: state.source ? SOURCE_LABEL[state.source] : "NONI",
    });
    session.setActionHandler("play", () => dispatch({ type: "resume" }));
    session.setActionHandler("pause", () => dispatch({ type: "pause" }));
    session.setActionHandler("previoustrack", () =>
      dispatch({ type: "prev", repeat: prefs.repeat }),
    );
    session.setActionHandler("nexttrack", () => dispatch({ type: "next", repeat: prefs.repeat }));
    return () => {
      for (const action of ["play", "pause", "previoustrack", "nexttrack"] as const)
        session.setActionHandler(action, null);
    };
  }, [plus, current, state.source, prefs.repeat]);

  useEffect(() => {
    if (!plus || !current || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = state.playing ? "playing" : "paused";
  }, [plus, current, state.playing]);

  function play(items: Item[], index: number, source: Source) {
    if (items.length === 0) return;
    const first = Math.min(Math.max(index, 0), items.length - 1);
    const order = orderFor(items.length, first, prefs.shuffle, Math.random);
    // Started here, inside the tap, because some phones only allow playback that begins this way
    const audio = audioRef.current;
    if (audio) {
      audio.setAttribute("src", items[first]!.src);
      void audio.play().catch(() => dispatch({ type: "pause" }));
    }
    dispatch({ type: "start", queue: items, order, pos: prefs.shuffle ? 0 : first, source });
  }

  const api: MusicApi = {
    open: state.open,
    mini: state.mini,
    playing: state.playing,
    source: state.source,
    current,
    queue: state.queue,
    order: state.order,
    pos: state.pos,
    error: state.error,
    prefs,
    play,
    toggle: () => {
      const audio = audioRef.current;
      if (state.playing) {
        audio?.pause();
        dispatch({ type: "pause" });
      } else {
        if (audio && src) void audio.play().catch(() => dispatch({ type: "pause" }));
        dispatch({ type: "resume" });
      }
    },
    next: () => dispatch({ type: "next", repeat: prefs.repeat }),
    prev: () => {
      const audio = audioRef.current;
      if (audio && audio.currentTime > 3) audio.currentTime = 0;
      else dispatch({ type: "prev", repeat: prefs.repeat });
    },
    jump: (pos) => dispatch({ type: "jump", pos }),
    seek: (seconds) => {
      const audio = audioRef.current;
      if (audio) audio.currentTime = seconds;
      setTime((value) => ({ ...value, now: seconds }));
    },
    setVolume: (volume) => setPrefs({ volume, muted: false }),
    toggleMute: () => setPrefs({ muted: !prefs.muted }),
    toggleShuffle: () => {
      const shuffle = !prefs.shuffle;
      setPrefs({ shuffle });
      if (!state.open) return;
      const at = state.order[state.pos] ?? 0;
      dispatch({
        type: "reorder",
        order: orderFor(state.queue.length, at, shuffle, Math.random),
        pos: shuffle ? 0 : at,
      });
    },
    cycleRepeat: () => setPrefs({ repeat: REPEAT_CYCLE[prefs.repeat] }),
    toggleMini: () => dispatch({ type: "mini" }),
    close: () => {
      audioRef.current?.pause();
      dispatch({ type: "close" });
      setTime({ now: 0, length: 0 });
    },
  };

  const readTime = (audio: HTMLAudioElement) =>
    setTime({ now: audio.currentTime, length: Number.isFinite(audio.duration) ? audio.duration : 0 });

  return (
    <MusicContext.Provider value={api}>
      <MusicTimeContext.Provider value={time}>
        {children}
        {plus ? (
          <>
            <audio
              ref={audioRef}
              preload="metadata"
              onLoadStart={() => setTime({ now: 0, length: 0 })}
              onLoadedMetadata={(event) => readTime(event.currentTarget)}
              onTimeUpdate={(event) => readTime(event.currentTarget)}
              onPlay={() => dispatch({ type: "resume" })}
              onPause={(event) => {
                const audio = event.currentTarget;
                if (!audio.ended && audio.currentTime > 0) dispatch({ type: "pause" });
              }}
              onEnded={(event) => {
                const audio = event.currentTarget;
                if (prefs.repeat === "one") {
                  audio.currentTime = 0;
                  void audio.play().catch(() => dispatch({ type: "pause" }));
                } else {
                  dispatch({ type: "ended", repeat: prefs.repeat });
                }
              }}
              onError={() => dispatch({ type: "failed" })}
            />
            <MusicPlayer />
          </>
        ) : null}
      </MusicTimeContext.Provider>
    </MusicContext.Provider>
  );
}
