import Link from "next/link";
import { PublishButton } from "@/components/admin/publish-button";
import { TierBadge } from "@/components/characters/tier-badge";
import type { ListTab } from "@/lib/admin/character-list";
import type { CharacterListPage } from "@/types/admin-character";
import { cn } from "@/lib/utils";

const TABS: Array<{ key: ListTab; label: string }> = [
  { key: "rank", label: "Ranked" },
  { key: "drafts", label: "Drafts" },
];

function href(tab: ListTab, q: string, after?: string | null): string {
  const params = new URLSearchParams();
  if (tab === "drafts") params.set("tab", "drafts");
  if (q) params.set("q", q);
  if (after) params.set("after", after);
  const text = params.toString();
  return text ? `/admin/characters?${text}` : "/admin/characters";
}

/** One page at a time, read on the server. Search is the start of a name, verse or alias word. */
export function CharacterTable({
  page,
  tab,
  q,
  paged,
}: {
  page: CharacterListPage;
  tab: ListTab;
  q: string;
  paged: boolean;
}) {
  const { items, next } = page;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter characters" className="flex border-b">
          {TABS.map(({ key, label }) => (
            <Link
              key={key}
              href={href(key, "")}
              aria-current={tab === key && !q ? "page" : undefined}
              className={cn(
                "hover:bg-muted flex h-10 items-center border-b-2 border-transparent px-4 text-sm font-medium transition-colors",
                tab === key && !q && "border-b-accent",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <form method="get" className="flex w-full gap-2 sm:w-auto">
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={40}
            placeholder="Start of a name or verse"
            aria-label="Search characters"
            autoComplete="off"
            spellCheck={false}
            className="bg-background placeholder:text-muted-foreground focus:border-foreground h-10 min-w-0 flex-1 border px-3 text-sm outline-none sm:w-64"
          />
          <button type="submit" className="btn btn-line btn-sm">
            Search
          </button>
          {q ? (
            <Link href="/admin/characters" className="btn btn-quiet btn-sm">
              Clear
            </Link>
          ) : null}
        </form>
      </div>

      <p className="eyebrow mt-3">
        {items.length} {items.length === 1 ? "character" : "characters"} on this page
      </p>

      {items.length === 0 ? (
        <p className="text-muted-foreground mt-3 border p-4 text-sm">
          No character matches that.
        </p>
      ) : (
        <ul className="mt-3 divide-y border">
          {items.map((character) => (
            <li
              key={character.slug}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3"
            >
              <span className="eyebrow tabular w-12 shrink-0">
                {character.draft ? "Draft" : (character.rank ?? "--")}
              </span>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/characters/${character.slug}`}
                  className="font-medium underline underline-offset-4"
                >
                  {character.name}
                </Link>
                <p className="eyebrow truncate">
                  {character.verse} / {character.verifiedFeatCount} of{" "}
                  {character.featCount} feats verified
                </p>
              </div>
              <TierBadge tier={character.tier} />
              {character.draft ? <PublishButton slug={character.slug} /> : null}
              <Link
                href={`/admin/characters/${character.slug}/edit`}
                className="btn btn-line btn-sm"
              >
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {paged ? (
          <Link href={href(tab, q)} className="btn btn-quiet btn-sm">
            First page
          </Link>
        ) : null}
        {next ? (
          <Link href={href(tab, q, next)} className="btn btn-line btn-sm">
            Next page
          </Link>
        ) : null}
      </div>
    </div>
  );
}
