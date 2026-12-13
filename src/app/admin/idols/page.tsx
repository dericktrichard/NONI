import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { IdolActions } from "@/components/admin/idol-actions";
import { Badge } from "@/components/ui/badge";
import { formatAudience } from "@/lib/belief/view";
import { listIdolsAdmin } from "@/lib/data/idols";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Idols | NONI",
  robots: { index: false, follow: false },
};

export default async function AdminIdolsPage() {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const rows = await listIdolsAdmin();
  const drafts = rows.filter((row) => row.draft).length;

  return (
    <>
      <AdminHeader
        title="Idols"
        text="Imported idols wait here as drafts. Check the numbers, then publish them to put them on the board."
        actions={
          <Link href="/admin/import?tab=idols" className="btn btn-line btn-sm">
            Import
          </Link>
        }
      />

      <IdolActions drafts={drafts} />

      {rows.length === 0 ? (
        <p className="text-muted-foreground mt-6 border p-4 text-sm">No idols yet. Import a file.</p>
      ) : (
        <ul className="mt-6 divide-y border">
          {rows.map((row) => (
            <li key={row.slug} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="tabular w-8 font-semibold">{row.rank ?? "--"}</span>
              <Link
                href={`/admin/idols/${row.slug}`}
                className="min-w-0 flex-1 truncate font-medium underline-offset-4 hover:underline"
              >
                {row.name}
              </Link>
              <span className="eyebrow">{row.categoryName}</span>
              <span>{row.tier}</span>
              <span className="tabular">{row.score.toLocaleString("en-US")}</span>
              <span className="text-muted-foreground">{formatAudience(row.audience)}</span>
              <span className="eyebrow">Read {row.oldestAsOf || "unknown"}</span>
              {row.draft ? <Badge variant="outline">Draft</Badge> : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
