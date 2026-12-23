/** What one stretch of Firestore reads added up to, biggest sources first */
export interface TallyReport {
  /** Reads since the last report */
  since: number;
  /** Reads since the meter started */
  total: number;
  top: Array<[label: string, reads: number]>;
}

export interface Tally {
  add: (label: string, reads: number) => void;
  /** The report since the last call, or null when nothing was read */
  take: () => TallyReport | null;
}

export function createTally(topCount = 6): Tally {
  let pending = new Map<string, number>();
  let total = 0;
  return {
    add(label, reads) {
      if (reads <= 0) return;
      pending.set(label, (pending.get(label) ?? 0) + reads);
      total += reads;
    },
    take() {
      if (pending.size === 0) return null;
      const entries = [...pending].sort((a, b) => b[1] - a[1]);
      pending = new Map();
      const since = entries.reduce((sum, [, reads]) => sum + reads, 0);
      return { since, total, top: entries.slice(0, topCount) };
    },
  };
}

export function formatTally(report: TallyReport): string {
  const lines = report.top.map(([label, reads]) => `  ${String(reads).padStart(5)}  ${label}`);
  return [`[reads] +${report.since} (${report.total} since start)`, ...lines].join("\n");
}

/** "users/abc/notices/n1" and "users/abc/notices" both become "users/notices": the collections only, no ids */
export function collectionShape(path: string, isDocument: boolean): string {
  const parts = path.split("/").filter(Boolean);
  const collections = isDocument ? parts.slice(0, -1) : parts;
  return collections.filter((_, index) => index % 2 === 0).join("/") || "unknown";
}
