import { beliefOf, type Reach } from "@/lib/belief/rules";
import type { ReadyIdol } from "@/lib/belief/plan";
import { buildSearchKeys } from "@/lib/search-keys";
import { slugify } from "@/lib/slug";

/** An idol document without server-assigned fields (timestamps, draft flag, rank) */
export interface IdolDocData {
  slug: string;
  name: string;
  aliases: string[];
  searchKeys: string[];
  categoryId: string;
  categoryName: string;
  /** Only the year is kept. The full date is used once, to check the person is an adult. */
  bornYear: number;
  summary: string;
  reach: Reach[];
  audience: number;
  points: number;
  bonus: number;
  score: number;
  tierIndex: number;
  tier: string;
  /** NONI readers who favourited this idol. Feeds the capped bonus. */
  favourites: number;
  imageUrl: string | null;
  imageCredit: string | null;
  imageSource: string | null;
}

export function buildIdolDoc(row: ReadyIdol): IdolDocData {
  const aliases = row.aliases ?? [];
  const reach = [...row.reach].sort((a, b) => b.count - a.count);
  const belief = beliefOf(reach, 0);

  return {
    slug: row.slug,
    name: row.name,
    aliases,
    searchKeys: buildSearchKeys([row.name, ...aliases, row.category]),
    categoryId: slugify(row.category),
    categoryName: row.category,
    bornYear: Number(row.born.slice(0, 4)),
    summary: row.summary ?? "",
    reach,
    ...belief,
    favourites: 0,
    imageUrl: null,
    imageCredit: null,
    imageSource: null,
  };
}
