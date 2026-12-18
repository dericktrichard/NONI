import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { DEFAULT_COSTS, type Costs } from "@/lib/glaze/breakeven";
import { costsSchema } from "@/lib/validation/costs";

const costsRef = () => adminDb().collection("settings").doc("costs");

/** One read. Anything missing or out of range falls back to the defaults. */
export async function getCosts(): Promise<Costs> {
  const data = (await costsRef().get()).data() ?? {};
  const picked = Object.fromEntries(
    (Object.keys(DEFAULT_COSTS) as Array<keyof Costs>).map((key) => [key, data[key] ?? DEFAULT_COSTS[key]]),
  );
  const parsed = costsSchema.safeParse(picked);
  return parsed.success ? parsed.data : DEFAULT_COSTS;
}

export async function saveCosts(adminUid: string, costs: Costs): Promise<void> {
  await costsRef().set({ ...costs, editedBy: adminUid, updatedAt: FieldValue.serverTimestamp() });
}
