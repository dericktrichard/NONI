import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { IdolEditForm } from "@/components/admin/idol-edit-form";
import { getIdolForEdit } from "@/lib/data/idol-edit";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Edit idol | NONI",
  robots: { index: false, follow: false },
};

export default async function EditIdolPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const { slug } = await params;
  const idol = await getIdolForEdit(slug);
  if (!idol) notFound();

  return (
    <>
      <AdminHeader
        title={idol.name}
        text="Change the name, category, aliases, summary and photo. The address stays the same. The numbers come from the import."
        actions={
          <>
            <Link href="/admin/idols" className="btn btn-line btn-sm">
              All idols
            </Link>
            {idol.draft ? null : (
              <Link href={`/idols/${idol.slug}`} className="btn btn-line btn-sm">
                View page
              </Link>
            )}
          </>
        }
      />
      <IdolEditForm idol={idol} />
    </>
  );
}
