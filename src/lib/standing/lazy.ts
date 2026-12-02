import type { Page } from "@/lib/paging/rules";
import type { BoardRow } from "@/lib/standing/types";

/** Checks a board reply from the network. Returns null for anything malformed. */
export function parseRows(data: unknown): BoardRow[] | null {
  if (!Array.isArray(data)) return null;
  const ok = data.every(
    (row) =>
      typeof row === "object" &&
      row !== null &&
      typeof (row as { handle?: unknown }).handle === "string" &&
      typeof (row as { value?: unknown }).value === "number" &&
      typeof (row as { rank?: unknown }).rank === "number",
  );
  return ok ? (data as BoardRow[]) : null;
}

/** Checks a paged reply from the network. The next marker must be null or the expected kind. */
export function parsePage<T, N>(
  data: unknown,
  kind: "number" | "string",
): Page<T, N> | null {
  if (typeof data !== "object" || data === null) return null;
  const { items, next } = data as { items?: unknown; next?: unknown };
  if (!Array.isArray(items)) return null;
  if (next !== null && typeof next !== kind) return null;
  return data as Page<T, N>;
}
