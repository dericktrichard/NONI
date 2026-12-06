"use client";

import Link from "next/link";
import { useState } from "react";
import { Field, controlClass } from "@/components/ui/fields";
import { useSession } from "@/hooks/use-session";
import { OPEN_SIGN_IN } from "@/lib/auth/events";
import { shrinkImage } from "@/lib/images/shrink";

/** For a character with no image. The suggestion waits for a moderator before it shows. */
export function SuggestCharacterImage({
  slug,
  realPerson = false,
}: {
  slug: string;
  realPerson?: boolean;
}) {
  const { state } = useSession();
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [credit, setCredit] = useState("");
  const [source, setSource] = useState("");
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const signedIn = state.status === "ready" && state.user !== null;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Choose an image.");
      return;
    }
    if (!credit.trim() || !source.trim().startsWith("https://")) {
      setError("Add the credit and an https source link.");
      return;
    }
    if (!rights) {
      setError("Confirm you made the image or have permission to share it.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const blob = await shrinkImage(file);
      const data = new FormData();
      data.set("slug", slug);
      data.set("credit", credit.trim());
      data.set("source", source.trim());
      data.set("rights", "1");
      data.set("file", blob, "image.webp");
      const response = await fetch("/api/characters/image-submit", {
        method: "POST",
        body: data,
      });
      if (response.ok) {
        setDone(true);
        return;
      }
      const json = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(json?.error ?? "Could not send the image.");
    } catch {
      setError("Could not read that image.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p role="status" className="eyebrow self-center">
        Thanks. A moderator will review it.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-line btn-sm"
        onClick={() =>
          signedIn ? setOpen(true) : window.dispatchEvent(new Event(OPEN_SIGN_IN))
        }
      >
        Suggest an image
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="w-full max-w-md space-y-3 border p-3">
      <Field label="Image (JPEG, PNG or WebP)">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="file:bg-muted block w-full text-sm file:mr-3 file:border file:px-3 file:py-2"
        />
      </Field>
      <Field label="Credit (who made it)">
        <input
          value={credit}
          onChange={(e) => setCredit(e.target.value)}
          maxLength={200}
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
          className={controlClass}
        />
      </Field>
      {realPerson ? (
        <p className="text-muted-foreground text-xs">
          This is a real person. Use only your own photo, or one with an open licence such as
          CC BY, and name the licence in the credit.
        </p>
      ) : null}
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={rights}
          onChange={(e) => setRights(e.target.checked)}
          className="mt-1"
        />
        <span>
          I made this image or have permission to share it, and I accept the{" "}
          <Link href="/terms" className="underline underline-offset-4">
            Terms
          </Link>
          .
        </span>
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-solid btn-sm" disabled={busy}>
          Send image
        </button>
        <button
          type="button"
          className="btn btn-quiet btn-sm"
          disabled={busy}
          onClick={() => setOpen(false)}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
