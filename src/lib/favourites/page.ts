/** How many favourites one "Load more" brings */
export const FAVOURITE_PAGE = 24;

const CURSOR_RE = /^[A-Za-z0-9_-]{1,128}$/;

/** The cursor from a query string: null for the first page, undefined when it is not a valid id */
export function parseAfter(raw: string | null): string | null | undefined {
  if (raw === null || raw === "") return null;
  return CURSOR_RE.test(raw) ? raw : undefined;
}
