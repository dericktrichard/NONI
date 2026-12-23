import { fold } from "@/lib/search/fold";

/** How a result matched what was typed: through its name or verse, an alias, or a tag */
export type MatchVia = "name" | "alias" | "tag";

const ORDER: Record<MatchVia, number> = { name: 0, alias: 1, tag: 2 };

export interface Searchable {
  name: string;
  verse?: string;
  aliases?: readonly string[];
  tags?: readonly string[];
}

const wordsOf = (text: string): string[] => fold(text).split(" ").filter(Boolean);

/** Every typed word must be found. The first group that holds them all decides: name and verse, then aliases, then tags. */
export function matchVia(item: Searchable, text: string): MatchVia | null {
  const typed = wordsOf(text);
  if (typed.length === 0) return null;
  const holds = (hay: string) => typed.every((word) => hay.includes(word));

  const base = fold(`${item.name} ${item.verse ?? ""}`);
  if (holds(base)) return "name";
  const withAliases = fold([base, ...(item.aliases ?? [])].join(" "));
  if (holds(withAliases)) return "alias";
  return holds(fold([withAliases, ...(item.tags ?? [])].join(" "))) ? "tag" : null;
}

/** Drops what does not match, and puts names first, then aliases, then tags. The order inside each group is kept. */
export function rankByMatch<T extends Searchable>(
  items: readonly T[],
  text: string,
): Array<{ item: T; via: MatchVia }> {
  return items
    .flatMap((item) => {
      const via = matchVia(item, text);
      return via ? [{ item, via }] : [];
    })
    .sort((a, b) => ORDER[a.via] - ORDER[b.via]);
}

/** The first alias or tag that holds any typed word, to show why a result matched */
export function firstMatching(values: readonly string[] | undefined, text: string): string | null {
  const typed = wordsOf(text);
  return (
    values?.find((value) => {
      const folded = fold(value);
      return typed.some((word) => folded.includes(word));
    }) ?? null
  );
}
