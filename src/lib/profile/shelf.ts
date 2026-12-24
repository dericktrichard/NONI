/** How many items each profile section shows before "Show all". One place, so every section agrees. */
export const SHELF = { favourites: 6, lists: 3, listItems: 5, badges: 4 } as const;

/** The first few items, or all of them once opened. `hidden` is how many the cut left out. */
export function shelf<T>(
  items: readonly T[],
  first: number,
  all: boolean,
): { shown: T[]; hidden: number } {
  if (all || items.length <= first) return { shown: [...items], hidden: 0 };
  return { shown: items.slice(0, first), hidden: items.length - first };
}
