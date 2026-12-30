"use client";

import "./globals.css";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <div className="mx-auto max-w-3xl px-4 py-24">
          <div className="border p-6 sm:p-10">
            <p className="eyebrow">Something went wrong</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
              NONI did not load.
            </h1>
            <p className="text-muted-foreground mt-4 max-w-md">
              NONI is busy or your connection is slow. Nothing you did caused this. Wait a
              minute, then try again.
            </p>
            <div className="mt-8">
              <button type="button" className="btn btn-solid" onClick={reset}>
                Try again
              </button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
