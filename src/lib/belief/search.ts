/** What the search box shows for one idol */
export interface IdolHit {
  id: string;
  name: string;
  categoryName: string;
  tier: string;
  tierIndex: number;
  imageUrl: string | null;
}

export interface SearchableIdol extends IdolHit {
  aliases: readonly string[];
  /** Place in the ranking, so better ranked idols come first among equal matches */
  rank: number;
}

const MIN = 2;
const MAX = 40;

/** Lowercase, no accents, letters and digits only, single spaces */
function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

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
    .sort(
      (a, b) =>
        Number(b.name.startsWith(term)) - Number(a.name.startsWith(term)) ||
        a.item.rank - b.item.rank,
    )
    .slice(0, limit)
    .map(({ item }) => ({
      id: item.id,
      name: item.name,
      categoryName: item.categoryName,
      tier: item.tier,
      tierIndex: item.tierIndex,
      imageUrl: item.imageUrl,
    }));
}
