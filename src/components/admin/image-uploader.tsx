"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Field, controlClass } from "@/components/ui/fields";
import { fitInside, planFiles } from "@/lib/images/batch";

const BOX = { width: 640, height: 960 };
const QUALITY = 0.82;
const WORKERS = 3;
/** The server allows 60 requests a minute from one address, so uploads start about a second apart */
const SPACING_MS = 1100;
const RETRY_MS = 15_000;

type State = "waiting" | "working" | "done" | "skipped" | "unknown" | "failed";
interface Row {
  name: string;
  state: State;
  note: string;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Shrinks in the browser, because a request over about 4.5 MB is refused by the host */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const size = fitInside(bitmap.width, bitmap.height, BOX.width, BOX.height);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    context.drawImage(bitmap, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", QUALITY),
    );
    if (!blob) throw new Error("no image");
    return blob;
  } finally {
    bitmap.close();
  }
}

const LABELS: Record<State, string> = {
  waiting: "Waiting",
  working: "Uploading",
  done: "Added",
  skipped: "Skipped",
  unknown: "Unknown code",
  failed: "Failed",
};

export function ImageUploader() {
  const [files, setFiles] = useState<File[]>([]);
  const [credit, setCredit] = useState("");
  const [source, setSource] = useState("");
  const [replace, setReplace] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(
    blob: Blob,
    code: string,
    attempt = 0,
  ): Promise<{ state: State; note: string }> {
    const data = new FormData();
    data.set("code", code);
    data.set("credit", credit.trim());
    data.set("source", source.trim());
    if (replace) data.set("replace", "1");
    data.set("file", blob, `${code}.webp`);

    try {
      const response = await fetch("/api/admin/images/batch", { method: "POST", body: data });
      if (response.status === 429 && attempt < 3) {
        await sleep(RETRY_MS);
        return send(blob, code, attempt + 1);
      }
      const json = (await response.json().catch(() => null)) as {
        status?: string;
        error?: string;
      } | null;
      if (response.ok && json?.status === "done") return { state: "done", note: "" };
      if (response.ok && json?.status === "skipped") {
        return { state: "skipped", note: "Already has an image. Tick Replace to change it." };
      }
      if (response.status === 404) {
        return { state: "unknown", note: "No character has this code." };
      }
      return { state: "failed", note: json?.error ?? "Upload failed." };
    } catch {
      return { state: "failed", note: "Network error." };
    }
  }

  async function start() {
    if (!credit.trim() || !source.trim().startsWith("https://")) {
      setError("Add the credit and an https source link first.");
      return;
    }
    if (files.length === 0) {
      setError("Choose the image files first.");
      return;
    }
    setError(null);

    const plan = planFiles(files.map((file) => file.name));
    setRows(
      plan.map((item) => ({
        name: item.name,
        state: item.problem ? "failed" : "waiting",
        note: item.problem ?? "",
      })),
    );
    setRunning(true);

    const queue = plan.flatMap((item, index) => (item.problem ? [] : [index]));
    const patch = (index: number, change: Partial<Row>) =>
      setRows((current) =>
        current.map((row, at) => (at === index ? { ...row, ...change } : row)),
      );

    let next = 0;
    let lastStart = 0;
    const worker = async () => {
      for (;;) {
        const slot = next++;
        const index = queue[slot];
        if (index === undefined) return;

        const wait = Math.max(0, lastStart + SPACING_MS - Date.now());
        lastStart = Date.now() + wait;
        if (wait > 0) await sleep(wait);

        patch(index, { state: "working" });
        try {
          const blob = await shrink(files[index]!);
          patch(index, await send(blob, plan[index]!.code!));
        } catch {
          patch(index, { state: "failed", note: "Could not read that image." });
        }
      }
    };
    await Promise.all(Array.from({ length: WORKERS }, worker));
    setRunning(false);
  }

  const count = (state: State) => rows.filter((row) => row.state === state).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Credit (who made it)">
          <input
            value={credit}
            onChange={(e) => setCredit(e.target.value)}
            maxLength={200}
            disabled={running}
            className={controlClass}
          />
        </Field>
        <Field label="Source link (https)">
          <input
            type="url"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            maxLength={300}
            placeholder="https://"
            disabled={running}
            className={controlClass}
          />
        </Field>
      </div>

      <Field label="Image files, named after the codes">
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={running}
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          className="file:bg-muted block w-full text-sm file:mr-3 file:border file:px-3 file:py-2"
        />
      </Field>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={replace}
          disabled={running}
          onChange={(e) => setReplace(e.target.checked)}
        />
        Replace images that already exist
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="btn btn-solid btn-sm"
          disabled={running || files.length === 0}
          onClick={() => void start()}
        >
          {running ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Upload {files.length > 0 ? files.length : ""} files
        </button>
        {error ? (
          <p role="alert" className="text-sm font-medium">
            {error}
          </p>
        ) : null}
      </div>

      {rows.length > 0 ? (
        <section aria-label="Results" className="space-y-3">
          <p role="status" className="text-sm">
            {count("done")} added, {count("skipped")} skipped, {count("unknown")} unknown,{" "}
            {count("failed")} failed, {count("waiting") + count("working")} to go.
          </p>
          <ul className="divide-y border text-sm">
            {rows.map((row, index) => (
              <li key={`${row.name}-${index}`} className="flex flex-wrap gap-x-3 px-3 py-2">
                <span className="min-w-0 flex-1 break-all">{row.name}</span>
                <span className="font-medium">{LABELS[row.state]}</span>
                {row.note ? (
                  <span className="text-muted-foreground w-full">{row.note}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
