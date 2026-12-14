"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Portrait } from "@/components/characters/portrait";
import type { IdolEditData } from "@/types/admin-idol";

const field = "bg-background focus:border-foreground w-full border px-3 py-2 text-sm outline-none";

type Busy = "details" | "photo" | "remove" | "delete" | null;

export function IdolEditForm({ idol }: { idol: IdolEditData }) {
  const router = useRouter();
  const [name, setName] = useState(idol.name);
  const [category, setCategory] = useState(idol.category);
  const [aliases, setAliases] = useState(idol.aliases.join(", "));
  const [summary, setSummary] = useState(idol.summary);
  const [file, setFile] = useState<File | null>(null);
  const [credit, setCredit] = useState(idol.imageCredit ?? "");
  const [source, setSource] = useState(idol.imageSource ?? "");
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [sure, setSure] = useState(false);

  async function send(kind: Busy, request: () => Promise<Response>, done: string) {
    setBusy(kind);
    setMessage(null);
    try {
      const response = await request();
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setMessage(data?.error ?? `That did not work (${response.status}).`);
        return;
      }
      setMessage(done);
      setFile(null);
      router.refresh();
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const details = (removeImage?: boolean) =>
    fetch("/api/admin/idols/edit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        slug: idol.slug,
        name,
        category,
        aliases: aliases
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        summary,
        ...(removeImage ? { removeImage: true } : {}),
      }),
    });

  async function destroy() {
    setBusy("delete");
    setMessage(null);
    try {
      const response = await fetch("/api/admin/idols/delete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: idol.slug }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setMessage(data?.error ?? `That did not work (${response.status}).`);
        return;
      }
      router.push("/admin/idols");
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setBusy(null);
    }
  }

  function upload() {
    if (!file) return;
    const form = new FormData();
    form.set("slug", idol.slug);
    form.set("file", file);
    form.set("credit", credit);
    form.set("source", source);
    void send("photo", () => fetch("/api/admin/idols/image", { method: "POST", body: form }), "Photo saved.");
  }

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section aria-label="Details" className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Details</h2>
        <label className="block text-sm">
          <span className="eyebrow">Name</span>
          <input className={field} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="eyebrow">Category</span>
          <input className={field} value={category} maxLength={40} onChange={(e) => setCategory(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="eyebrow">Also known as (separate with commas)</span>
          <input className={field} value={aliases} onChange={(e) => setAliases(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="eyebrow">Summary</span>
          <textarea
            className={field}
            rows={3}
            value={summary}
            maxLength={240}
            onChange={(e) => setSummary(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="btn btn-solid btn-sm"
          disabled={busy !== null}
          onClick={() => void send("details", () => details(), "Details saved.")}
        >
          {busy === "details" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
          Save details
        </button>
      </section>

      <section aria-label="Photo" className="space-y-4">
        <h2 className="font-display text-lg font-semibold">Photo</h2>
        <Portrait name={idol.name} src={idol.imageUrl} sizes="176px" className="aspect-2/3 w-32" />
        <label className="block text-sm">
          <span className="eyebrow">New photo (JPEG, PNG or WebP, up to 4 MB)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={field}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <label className="block text-sm">
          <span className="eyebrow">Credit (photographer or licence)</span>
          <input className={field} value={credit} maxLength={200} onChange={(e) => setCredit(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="eyebrow">Source link (https)</span>
          <input className={field} value={source} maxLength={300} onChange={(e) => setSource(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-solid btn-sm"
            disabled={busy !== null || !file}
            onClick={upload}
          >
            {busy === "photo" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            Upload photo
          </button>
          {idol.imageUrl ? (
            <button
              type="button"
              className="btn btn-line btn-sm"
              disabled={busy !== null}
              onClick={() => void send("remove", () => details(true), "Photo removed.")}
            >
              {busy === "remove" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Remove photo
            </button>
          ) : null}
        </div>
        <p className="text-muted-foreground text-xs">
          Only use photos you may show: your own, or openly licensed with the credit and link above.
        </p>
      </section>

      <section id="danger" aria-label="Delete" className="space-y-3 border-t pt-6 lg:col-span-2">
        <h2 className="font-display text-lg font-semibold">Delete idol</h2>
        <p className="text-muted-foreground text-sm">
          Removes the page, the photo and the place in the ranking. This cannot be undone.
        </p>
        {sure ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-solid btn-sm"
              disabled={busy !== null}
              onClick={() => void destroy()}
            >
              {busy === "delete" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              Yes, delete
            </button>
            <button type="button" className="btn btn-line btn-sm" onClick={() => setSure(false)}>
              Keep
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-line btn-sm" onClick={() => setSure(true)}>
            Delete
          </button>
        )}
      </section>

      {message ? (
        <p role="status" className="text-sm font-medium lg:col-span-2">
          {message}
        </p>
      ) : null}
    </div>
  );
}
