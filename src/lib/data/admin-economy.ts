import "server-only";
import { AggregateField } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { COL } from "@/lib/firebase/paths";
import { cleanCounts, sumCounts, type Counts } from "@/lib/glaze/counts";
import { ECONOMY, SHARDS } from "@/lib/glaze/economy";
import { GLAZE, dayKey } from "@/lib/glaze/rules";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Flow {
  /** Newest day first */
  days: Array<{ day: string; counts: Counts }>;
  total: Counts;
}

/** The counters of the last `days` days. At most days x 4 reads, whatever the traffic. */
export async function readEconomy(days: number): Promise<Flow> {
  const from = dayKey(new Date(Date.now() - (days - 1) * DAY_MS));
  const snap = await adminDb()
    .collection(ECONOMY)
    .where("day", ">=", from)
    .limit(days * SHARDS)
    .get();

  const byDay = new Map<string, Counts[]>();
  for (const doc of snap.docs) {
    const day = String(doc.get("day"));
    byDay.set(day, [...(byDay.get(day) ?? []), cleanCounts(doc.data())]);
  }
  const list = [...byDay.entries()]
    .map(([day, shards]) => ({ day, counts: sumCounts(shards) }))
    .sort((x, y) => (x.day < y.day ? 1 : -1));
  return { days: list, total: sumCounts(list.map((entry) => entry.counts)) };
}

export interface Circulation {
  accounts: number;
  earned: number;
  bought: number;
}

/**
 * Glaze held right now, summed by the database itself: about one read per thousand accounts. An
 * account that never played has no stored balance yet, so it counts as the starting grant.
 */
export async function circulation(): Promise<Circulation> {
  const users = adminDb().collection(COL.users);
  // One field per query, so the database's automatic indexes answer each of them
  const [earned, bought, stored] = await Promise.all([
    users
      .aggregate({ accounts: AggregateField.count(), earned: AggregateField.sum("glaze") })
      .get(),
    users.aggregate({ bought: AggregateField.sum("bought") }).get(),
    users.where("glaze", ">=", 0).count().get(),
  ]);
  const data = earned.data();
  const untouched = Math.max(0, data.accounts - stored.data().count);
  return {
    accounts: data.accounts,
    earned: data.earned + untouched * GLAZE.start,
    bought: bought.data().bought,
  };
}
