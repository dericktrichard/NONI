import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { recentLog } from "@/lib/data/mod-log";
import { describeEntry, humanize } from "@/lib/log/describe";
import { shortId } from "@/lib/log/entry";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Log | NONI",
  robots: { index: false, follow: false },
};

const when = (ms: number) =>
  ms > 0
    ? new Date(ms).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }) + " UTC"
    : "unknown time";

export default async function AdminLogPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; actor?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const { type, actor } = await searchParams;
  const everything = await recentLog();
  const all = actor ? everything.filter((entry) => entry.actor === actor) : everything;
  const types = [...new Set(all.map((entry) => entry.type))].sort();
  const shown = type ? all.filter((entry) => entry.type === type) : all;
  const href = (kind: string | null) => {
    const query = new URLSearchParams();
    if (kind) query.set("type", kind);
    if (actor) query.set("actor", actor);
    const text = query.toString();
    return text ? `/admin/log?${text}` : "/admin/log";
  };

  return (
    <>
      <AdminHeader
        title="Log"
        text="What staff and the system changed: deletions, image decisions, imports, notices and order actions. The latest 200 entries."
      />

      {actor ? (
        <p className="text-muted-foreground mb-3 text-sm">
          Only entries by {shortId(actor)}, within the latest 200.{" "}
          <Link href="/admin/log" className="underline underline-offset-4">
            Show everyone
          </Link>
        </p>
      ) : null}

      <nav aria-label="Filter by kind" className="flex flex-wrap gap-2">
        {[null, ...types].map((kind) => (
          <Link
            key={kind ?? "all"}
            href={href(kind)}
            aria-current={(type ?? null) === kind ? "page" : undefined}
            className={cn(
              "btn btn-line btn-sm",
              (type ?? null) === kind && "border-foreground bg-muted",
            )}
          >
            {kind ? humanize(kind) : "All"}
          </Link>
        ))}
      </nav>

      {shown.length === 0 ? (
        <p className="text-muted-foreground mt-4 border p-4 text-sm">Nothing logged yet.</p>
      ) : (
        <ul className="mt-4 divide-y border">
          {shown.map((entry) => (
            <li key={entry.id} className="space-y-1 p-4 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{describeEntry(entry)}</span>
                <span className="text-muted-foreground text-xs">{when(entry.at)}</span>
              </div>
              <p className="text-muted-foreground text-xs break-all">
                {entry.target ? `Target ${entry.target}` : "No target"}
                {entry.actor ? ` · by ${shortId(entry.actor)}` : ""}
              </p>
              {entry.details.length > 0 ? (
                <details className="text-xs">
                  <summary className="text-muted-foreground cursor-pointer">Details</summary>
                  <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                    {entry.details.map(([key, value]) => (
                      <Fragment key={key}>
                        <dt className="text-muted-foreground">{humanize(key)}</dt>
                        <dd className="break-words">{value}</dd>
                      </Fragment>
                    ))}
                  </dl>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
