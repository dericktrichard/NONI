import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { CharacterTable } from "@/components/admin/character-table";
import { PublishAllButton } from "@/components/admin/publish-all-button";
import { searchKeyOf, tabOf } from "@/lib/admin/character-list";
import { countDrafts, listCharacters } from "@/lib/data/admin-characters";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export default async function AdminCharactersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; after?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 40);
  const tab = tabOf(params.tab, searchKeyOf(q));
  const [page, drafts] = await Promise.all([
    listCharacters(tab, q, params.after ?? null),
    countDrafts(),
  ]);

  return (
    <>
      <AdminHeader
        title="Characters"
        actions={
          <>
            <Link href="/admin/import" className="btn btn-line btn-sm">
              Import
            </Link>
            <Link href="/admin/characters/new" className="btn btn-solid btn-sm">
              Add a character
            </Link>
          </>
        }
      />
      <PublishAllButton count={drafts} />
      <div className="mt-6">
        <CharacterTable page={page} tab={tab} q={q} paged={Boolean(params.after)} />
      </div>
    </>
  );
}
