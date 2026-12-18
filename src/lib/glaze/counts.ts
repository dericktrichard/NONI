/** Counter documents hold numbers, or maps of numbers, so adding two of them is the whole maths */
export type Counts = { [key: string]: number | Counts };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Keeps numbers and maps of numbers only, so a stray field never reaches a page */
export function cleanCounts(value: unknown): Counts {
  if (!isRecord(value)) return {};
  const out: Counts = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "number" && Number.isFinite(item)) out[key] = item;
    else if (isRecord(item)) out[key] = cleanCounts(item);
  }
  return out;
}

export function addCounts(a: Counts, b: Counts): Counts {
  const out: Counts = { ...a };
  for (const [key, item] of Object.entries(b)) {
    const have = out[key];
    if (typeof item === "number") out[key] = (typeof have === "number" ? have : 0) + item;
    else out[key] = addCounts(typeof have === "object" ? have : {}, item);
  }
  return out;
}

export const sumCounts = (list: readonly Counts[]): Counts => list.reduce(addCounts, {});

const part = (value: number, into: string, out: string, source: string): Counts =>
  value > 0
    ? { [into]: { [source]: value } }
    : value < 0
      ? { [out]: { [source]: -value } }
      : {};

/** What one ledger line adds to the day's counters: Glaze created or removed, earned and bought apart */
export function ledgerCounts(line: {
  source: string;
  earnedChange: number;
  boughtChange: number;
}): Counts {
  return {
    ...part(line.earnedChange, "earnedIn", "earnedOut", line.source),
    ...part(line.boughtChange, "boughtIn", "boughtOut", line.source),
  };
}

interface Sale {
  product: string;
  currency: string;
  /** In the smallest unit of the currency */
  amount: number;
}

export function saleCounts(sale: Sale & { region: string; channel: string | null }): Counts {
  return {
    salesCount: { [sale.product]: 1 },
    salesRegion: { [sale.region]: 1 },
    salesChannel: { [sale.channel ?? "unknown"]: 1 },
    revenue: { [sale.currency]: sale.amount },
    revenueChannel: { [sale.channel ?? "unknown"]: { [sale.currency]: sale.amount } },
  };
}

export function refundCounts(sale: Sale): Counts {
  return { refundCount: { [sale.product]: 1 }, refundMoney: { [sale.currency]: sale.amount } };
}

/** One group of counters as rows, biggest first */
export function groupRows(counts: Counts, group: string): Array<[string, number]> {
  const rows = counts[group];
  if (typeof rows !== "object") return [];
  return Object.entries(rows)
    .flatMap(([key, value]): Array<[string, number]> => (typeof value === "number" ? [[key, value]] : []))
    .sort((x, y) => y[1] - x[1]);
}

export const groupTotal = (counts: Counts, groups: readonly string[]): number =>
  groups.reduce((sum, group) => sum + groupRows(counts, group).reduce((s, [, n]) => s + n, 0), 0);
