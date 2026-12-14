"use client";

import { useEffect, useRef, useState } from "react";
import { OPEN_SIGN_IN } from "@/lib/auth/events";
import { cn } from "@/lib/utils";

/** Previews are smaller than the saved image so they move smoothly */
const PREVIEW_LONG = { avatar: 320, banner: 640 } as const;
const MAX_INPUT = 20 * 1024 * 1024;
const MAX_ZOOM = 4;

/** A banner keeps the photo's own shape, or is cut to the wide strip */
type Shape = "full" | "wide";

const fitTo = (source: Size, longest: number): [number, number] => {
  const k = Math.min(1, longest / Math.max(source.width, source.height));
  return [Math.round(source.width * k), Math.round(source.height * k)];
};

/** Size of the saved image and of its preview */
function framesOf(kind: "avatar" | "banner", shape: Shape, source: Size) {
  if (kind === "avatar") return { out: [512, 512], preview: [320, 320] };
  if (shape === "wide") return { out: [1920, 720], preview: [640, 240] };
  return { out: fitTo(source, 1920), preview: fitTo(source, PREVIEW_LONG.banner) };
}

interface View {
  zoom: number;
  /** Centre of the visible part, in pixels of the original image */
  x: number;
  y: number;
}

type Size = { width: number; height: number };

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** The part of the original that shows in a frame of this size, kept inside the image */
function windowOf(source: Size, width: number, height: number, view: View) {
  const scale = Math.max(width / source.width, height / source.height) * view.zoom;
  const sw = width / scale;
  const sh = height / scale;
  return {
    sw,
    sh,
    sx: clamp(view.x - sw / 2, 0, source.width - sw),
    sy: clamp(view.y - sh / 2, 0, source.height - sh),
  };
}

/** Pulls a view back inside the image so dragging past the edge does not build up */
function settle(source: Size, width: number, height: number, view: View): View {
  const { sx, sy, sw, sh } = windowOf(source, width, height, view);
  return { zoom: view.zoom, x: sx + sw / 2, y: sy + sh / 2 };
}

function paint(
  canvas: HTMLCanvasElement,
  source: ImageBitmap,
  width: number,
  height: number,
  view: View,
): boolean {
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return false;
  const { sx, sy, sw, sh } = windowOf(source, width, height, view);
  context.drawImage(source, sx, sy, sw, sh, 0, 0, width, height);
  return true;
}

/** Draws the chosen area at full size and encodes it as a small JPEG */
function encode(source: ImageBitmap, width: number, height: number, view: View) {
  const canvas = document.createElement("canvas");
  if (!paint(canvas, source, width, height, view)) throw new Error("canvas unavailable");
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))),
      "image/jpeg",
      0.86,
    ),
  );
}

interface ImageUploadProps {
  kind: "avatar" | "banner";
  onUploaded: (url: string) => void;
}

export function ImageUpload({ kind, onUploaded }: ImageUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 });
  const [shape, setShape] = useState<Shape>("full");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const frames = bitmap ? framesOf(kind, shape, bitmap) : null;
  const [width, height] = frames?.out ?? [1, 1];
  const [pw, ph] = frames?.preview ?? [1, 1];

  useEffect(() => {
    if (bitmap && preview.current) paint(preview.current, bitmap, pw, ph, view);
  }, [bitmap, view, pw, ph]);

  useEffect(() => () => bitmap?.close(), [bitmap]);

  function reshape(next: Shape) {
    setShape(next);
    if (bitmap) setView({ zoom: 1, x: bitmap.width / 2, y: bitmap.height / 2 });
  }

  async function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError("Use a JPEG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_INPUT) {
      setError("That image is too large.");
      return;
    }
    setError(null);
    try {
      const next = await createImageBitmap(file);
      setView({ zoom: 1, x: next.width / 2, y: next.height / 2 });
      setBitmap(next);
    } catch {
      setError("Could not read that image.");
    }
  }

  async function save() {
    if (!bitmap) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await encode(bitmap, width, height, view);
      const form = new FormData();
      form.set("kind", kind);
      form.set("file", new File([blob], "image.jpg", { type: "image/jpeg" }));

      const response = await fetch("/api/profile/image", { method: "POST", body: form });
      if (response.status === 401) {
        window.dispatchEvent(new Event(OPEN_SIGN_IN));
        setError("Sign in to upload.");
        return;
      }
      const data = (await response.json().catch(() => null)) as {
        url?: string;
        error?: string;
      } | null;
      if (response.ok && data?.url) {
        setBitmap(null);
        onUploaded(data.url);
        return;
      }
      setError(data?.error ?? "Could not upload that image.");
    } catch {
      setError("Could not upload that image.");
    } finally {
      setBusy(false);
    }
  }

  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    const from = drag.current;
    if (!from || !bitmap) return;
    const { sx, sy, sw, sh } = windowOf(bitmap, pw, ph, view);
    const k = sw / event.currentTarget.getBoundingClientRect().width;
    setView(
      settle(bitmap, pw, ph, {
        zoom: view.zoom,
        x: sx + sw / 2 - (event.clientX - from.x) * k,
        y: sy + sh / 2 - (event.clientY - from.y) * k,
      }),
    );
    drag.current = { x: event.clientX, y: event.clientY };
  }

  if (bitmap) {
    return (
      <div className="space-y-3">
        {kind === "banner" ? (
          <div role="group" aria-label="Shape" className="flex border-b">
            {(["full", "wide"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={shape === value}
                onClick={() => reshape(value)}
                className={cn(
                  "hover:bg-muted h-9 border-b-2 border-transparent px-3 text-xs font-medium transition-colors",
                  shape === value && "border-b-accent",
                )}
              >
                {value === "full" ? "Full image" : "Wide crop"}
              </button>
            ))}
          </div>
        ) : null}
        <canvas
          ref={preview}
          aria-label="Drag to move the image"
          className={cn(
            "block cursor-grab touch-none border",
            kind === "avatar" && "w-full max-w-60",
            kind === "banner" && shape === "wide" && "w-full",
            kind === "banner" && shape === "full" && "max-h-80 w-auto max-w-full",
          )}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
        <label className="flex items-center gap-3">
          <span className="eyebrow">Zoom</span>
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.05}
            value={view.zoom}
            className="w-full max-w-60"
            onChange={(event) =>
              setView(settle(bitmap, pw, ph, { ...view, zoom: Number(event.target.value) }))
            }
          />
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn btn-solid btn-sm"
            disabled={busy}
            onClick={() => void save()}
          >
            {busy ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            className="btn btn-line btn-sm"
            disabled={busy}
            onClick={() => setBitmap(null)}
          >
            Cancel
          </button>
        </div>
        {error ? (
          <p role="alert" className="text-sm font-medium">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => void choose(event)}
      />
      <button
        type="button"
        className="btn btn-line btn-sm"
        onClick={() => input.current?.click()}
      >
        Upload your own
      </button>
      <p className="text-muted-foreground mt-2 text-xs">JPEG, PNG or WebP.</p>
      {error ? (
        <p role="alert" className="mt-2 text-sm font-medium">
          {error}
        </p>
      ) : null}
    </div>
  );
}
