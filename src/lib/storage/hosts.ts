export function keyOf(url: string, bases: readonly string[]): string | null {
  for (const base of bases) if (url.startsWith(`${base}/`)) return url.slice(base.length + 1);
  return null;
}

export const isStoredAt = (url: string, bases: readonly string[], folder: string): boolean =>
  keyOf(url, bases)?.startsWith(`${folder}/`) === true;

export function rehostValue(value: unknown, from: string, to: string): { value: unknown; changed: number } {
  if (typeof value === "string") {
    return value.startsWith(`${from}/`)
      ? { value: `${to}${value.slice(from.length)}`, changed: 1 }
      : { value, changed: 0 };
  }
  if (Array.isArray(value)) {
    let changed = 0;
    const items = value.map((item) => {
      const next = rehostValue(item, from, to);
      changed += next.changed;
      return next.value;
    });
    return changed > 0 ? { value: items, changed } : { value, changed: 0 };
  }
  if (value !== null && typeof value === "object") {
    const proto = Object.getPrototypeOf(value) as unknown;
    if (proto !== Object.prototype && proto !== null) return { value, changed: 0 };
    let changed = 0;
    const entries = Object.entries(value).map(([key, item]) => {
      const next = rehostValue(item, from, to);
      changed += next.changed;
      return [key, next.value] as const;
    });
    return changed > 0 ? { value: Object.fromEntries(entries), changed } : { value, changed: 0 };
  }
  return { value, changed: 0 };
}
