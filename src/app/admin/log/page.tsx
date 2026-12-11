import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { recentLog } from "@/lib/data/mod-log";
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
  searchParams: Promise<{ type?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const { type } = await searchParams;
  const all = await recentLog();
  const types = [...new Set(all.map((entry) => entry.type))].sort();
  const shown = type ? all.filter((entry) => entry.type === type) : all;

  return (
    <>
      <AdminHeader
        title="Log"
        text="What staff and the system changed: deletions, image decisions, imports, notices and order actions. The latest 200 entries."
      />

      <nav aria-label="Filter by kind" className="flex flex-wrap gap-2">
        {[null, ...types].map((kind) => (
          <Link
            key={kind ?? "all"}
            href={kind ? `/admin/log?type=${encodeURIComponent(kind)}` : "/admin/log"}
            aria-current={(type ?? null) === kind ? "page" : undefined}
            className={cn(
              "btn btn-line btn-sm",
              (type ?? null) === kind && "border-foreground bg-muted",
            )}
          >
            {kind ?? "All"}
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
                <span className="font-medium">
                  {entry.type} · {entry.action}
                </span>
                <span className="text-muted-foreground text-xs">{when(entry.at)}</span>
              </div>
              <p className="text-muted-foreground text-xs break-all">
                {entry.target ? `Target ${entry.target}` : "No target"}
                {entry.actor ? ` · by ${shortId(entry.actor)}` : ""}
              </p>
              {entry.details.length > 0 ? (
                <p className="font-mono text-xs break-words">
                  {entry.details.map(([key, value]) => `${key}: ${value}`).join(" · ")}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
