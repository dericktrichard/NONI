import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { ExportCharacters } from "@/components/admin/export-characters";
import { ImportPanel } from "@/components/admin/import-panel";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

export default async function AdminImportPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const { tab } = await searchParams;

  return (
    <>
      <AdminHeader
        title="Import"
        text="Add many characters, feats or idols from a JSON file. Preview shows what would happen and writes nothing. Characters and idols arrive as unpublished drafts and feats arrive as pending, never verified."
      />
      <ExportCharacters />
      <ImportPanel initial={tab === "feats" || tab === "idols" ? tab : "characters"} />
    </>
  );
}
