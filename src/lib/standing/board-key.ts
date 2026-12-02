export const LAZY_BOARDS = ["glaze", "week", "champions"] as const;
export type LazyBoard = (typeof LAZY_BOARDS)[number];

/** Exactly one query value, "key", and it must name a known board. Anything else is refused so the shared cache cannot be sidestepped. */
export function parseBoardKey(params: URLSearchParams): LazyBoard | null {
  const names = [...params.keys()];
  if (names.length !== 1 || names[0] !== "key") return null;
  const value = params.get("key");
  return LAZY_BOARDS.find((board) => board === value) ?? null;
}
