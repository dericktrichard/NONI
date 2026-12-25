"use client";

import {
  ChevronDown,
  ChevronUp,
  ListMusic,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import { useMusic, useMusicTime, type MusicApi } from "@/components/music/music-context";
import { clock } from "@/lib/music/queue";
import { SOURCE_LABEL } from "@/lib/music/types";
import { cn } from "@/lib/utils";

const WINDOW =
  "acrylic fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-80 max-sm:[html[data-play=true]_&]:bottom-3";

function IconButton({
  label,
  onClick,
  pressed,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background grid size-9 shrink-0 place-items-center transition-colors disabled:opacity-40"
    >
      {children}
    </button>
  );
}

/** Same look as the Esc button on every window, and it stops the music */
function EscButton({ music }: { music: MusicApi }) {
  return (
    <button
      type="button"
      onClick={music.close}
      aria-label="Close player and stop the music"
      className="eyebrow hover:bg-muted border px-2 py-1"
    >
      Esc
    </button>
  );
}

function Mini({ music }: { music: MusicApi }) {
  return (
    <section aria-label="Music player" data-music className={WINDOW}>
      <div className="flex items-center gap-2 p-2">
        <IconButton label={music.playing ? "Pause" : "Play"} onClick={music.toggle}>
          {music.playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        </IconButton>
        <p className="min-w-0 flex-1 truncate text-sm">
          <span className="font-medium">{music.current?.title}</span>
          <span className="text-muted-foreground"> {music.current?.artist}</span>
        </p>
        <IconButton label="Expand" onClick={music.toggleMini}>
          <ChevronUp className="size-4" />
        </IconButton>
        <EscButton music={music} />
      </div>
    </section>
  );
}

function Full({ music }: { music: MusicApi }) {
  const time = useMusicTime();
  const [queueOpen, setQueueOpen] = useState(false);
  const { volume, muted, shuffle, repeat } = music.prefs;
  const silent = muted || volume === 0;

  return (
    <section aria-label="Music player" data-music className={WINDOW}>
      <div className="flex items-center gap-1 border-b px-1.5 py-1">
        <IconButton label={silent ? "Unmute" : "Mute"} onClick={music.toggleMute}>
          {silent ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </IconButton>
        <input
          type="range"
          aria-label="Volume"
          min={0}
          max={1}
          step={0.05}
          value={muted ? 0 : volume}
          onChange={(event) => music.setVolume(Number(event.target.value))}
          className="accent-foreground h-9 min-w-0 flex-1"
        />
        <IconButton label="Shuffle" pressed={shuffle} onClick={music.toggleShuffle}>
          <Shuffle className="size-4" />
        </IconButton>
        <IconButton label={`Repeat: ${repeat}`} pressed={repeat !== "off"} onClick={music.cycleRepeat}>
          {repeat === "one" ? <Repeat1 className="size-4" /> : <Repeat className="size-4" />}
        </IconButton>
        <IconButton label="Queue" pressed={queueOpen} onClick={() => setQueueOpen((open) => !open)}>
          <ListMusic className="size-4" />
        </IconButton>
        <IconButton label="Minimise" onClick={music.toggleMini}>
          <ChevronDown className="size-4" />
        </IconButton>
      </div>

      <div className="p-3">
        <div className="flex items-center gap-3">
          <div className="bg-muted relative grid size-14 shrink-0 place-items-center border">
            <Music className="size-6" aria-hidden />
            <span className="bg-accent absolute -top-px -left-px size-2" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="font-display truncate text-base leading-tight font-semibold">
              {music.current?.title}
            </p>
            <p className="eyebrow truncate">{music.current?.artist}</p>
            {music.error ? (
              <p role="alert" className="mt-1 text-xs font-medium">
                {music.error}
              </p>
            ) : null}
          </div>
        </div>

        <input
          type="range"
          aria-label="Seek"
          min={0}
          max={time.length || 1}
          step={1}
          value={Math.min(time.now, time.length || 1)}
          disabled={time.length === 0}
          onChange={(event) => music.seek(Number(event.target.value))}
          className="accent-foreground mt-3 w-full"
        />
        <div className="eyebrow tabular flex justify-between">
          <span>{clock(time.now)}</span>
          <span>{clock(time.length)}</span>
        </div>

        <div className="mt-2 flex items-center justify-center gap-3">
          <IconButton label="Previous" onClick={music.prev}>
            <SkipBack className="size-5" />
          </IconButton>
          <button
            type="button"
            aria-label={music.playing ? "Pause" : "Play"}
            onClick={music.toggle}
            className="bg-foreground text-background grid size-12 place-items-center hover:opacity-85"
          >
            {music.playing ? <Pause className="size-5" /> : <Play className="size-5" />}
          </button>
          <IconButton label="Next" onClick={music.next}>
            <SkipForward className="size-5" />
          </IconButton>
        </div>
      </div>

      {queueOpen ? (
        <ol className="max-h-48 overflow-y-auto border-t">
          {music.order.map((index, position) => {
            const item = music.queue[index];
            if (!item) return null;
            const active = position === music.pos;
            return (
              <li key={`${item.id}-${position}`}>
                <button
                  type="button"
                  onClick={() => music.jump(position)}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "hover:bg-muted flex w-full items-center gap-2 px-3 py-2 text-left text-sm",
                    active && "bg-muted font-medium",
                  )}
                >
                  <span className="eyebrow tabular w-5 shrink-0">{position + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <span className="eyebrow max-w-24 truncate">{item.artist}</span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}

      <div className="flex items-center justify-between border-t px-3 py-2">
        <span className="eyebrow">{music.source ? SOURCE_LABEL[music.source] : ""}</span>
        <EscButton music={music} />
      </div>
    </section>
  );
}

/** The floating player. It only exists while something has been started, and pausing does not dismiss it. */
export function MusicPlayer() {
  const music = useMusic();
  if (!music || !music.open) return null;
  return music.mini ? <Mini music={music} /> : <Full music={music} />;
}
