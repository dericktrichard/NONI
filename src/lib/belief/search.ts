import { fold } from "@/lib/search/fold";
import { firstMatching } from "@/lib/search/match";

/** What the search box shows for one idol */
export interface IdolHit {
  id: string;
  name: string;
  categoryName: string;
  tier: string;
  tierIndex: number;
  imageUrl: string | null;
  /** Set only when the match came through an alias and not the name */
  alias?: string;
}

export interface SearchableIdol extends IdolHit {
  aliases: readonly string[];
  /** Place in the ranking, so better ranked idols come first among equal matches */
  rank: number;
}

const MIN = 2;
const MAX = 40;

/** The typed text cleaned for matching, or null when it is not worth a search */
export function idolTerm(raw: string): string | null {
  const term = fold(raw);
  return term.length >= MIN && term.length <= MAX ? term : null;
}

/** Every typed word must appear in the name or an alias. Names that start with the text come first, then the better ranked. */
export function matchIdols(
  items: readonly SearchableIdol[],
  term: string,
  limit = 6,
): IdolHit[] {
  const words = term.split(" ");
  return items
    .map((item) => ({
      item,
      name: fold(item.name),
      text: fold([item.name, ...item.aliases].join(" ")),
    }))
    .filter(({ text }) => words.every((word) => text.includes(word)))
    .map((entry) => ({
      ...entry,
      alias: words.every((word) => entry.name.includes(word))
        ? null
        : firstMatching(entry.item.aliases, term),
    }))
    .sort(
      (a, b) =>
        Number(a.alias !== null) - Number(b.alias !== null) ||
        Number(b.name.startsWith(term)) - Number(a.name.startsWith(term)) ||
        a.item.rank - b.item.rank,
    )
    .slice(0, limit)
    .map(({ item, alias }) => ({
      id: item.id,
      name: item.name,
      categoryName: item.categoryName,
      tier: item.tier,
      tierIndex: item.tierIndex,
      imageUrl: item.imageUrl,
      ...(alias !== null ? { alias } : {}),
    }));
}
