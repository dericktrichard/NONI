export interface Subcategory {
  id: string;
  name: string;
  count: number;
}

/** The distinct verses among a medium's characters, biggest first. Rows without both an id and a name are skipped. */
export function groupSubcategories(
  rows: ReadonlyArray<{ verseId?: unknown; verseName?: unknown }>,
): Subcategory[] {
  const found = new Map<string, Subcategory>();
  for (const row of rows) {
    const id = typeof row.verseId === "string" ? row.verseId : "";
    const name = typeof row.verseName === "string" ? row.verseName : "";
    if (!id || !name) continue;
    const entry = found.get(id);
    if (entry) entry.count += 1;
    else found.set(id, { id, name, count: 1 });
  }
  return [...found.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
}
