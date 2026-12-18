import { describe, expect, it } from "vitest";
import { writeLedger } from "@/lib/glaze/ledger";

function fake() {
  const written: Array<{ path: string; data: Record<string, unknown> }> = [];
  const tx = {
    set: (ref: { path: string }, data: Record<string, unknown>) => written.push({ path: ref.path, data }),
  };
  const collection = (name: string) => ({ doc: (id: string) => ({ path: `${name}/${id}` }) });
  const user = { collection, firestore: { collection } };
  return { written, tx: tx as never, user: user as never };
}

describe("writeLedger", () => {
  it("writes one line named after what it records", () => {
    const { written, tx, user } = fake();
    writeLedger(tx, user, {
      id: "order-noni_1",
      amount: 4000,
      reason: "purchase glaze-4000",
      balanceAfter: 4100,
      source: "purchase",
      ref: "noni_1",
      earnedChange: 0,
      boughtChange: 4000,
    });
    const line = written.find((entry) => entry.path === "ledger/order-noni_1");
    expect(line?.data).toMatchObject({
      amount: 4000,
      wanted: 4000,
      stake: 0,
      source: "purchase",
      ref: "noni_1",
      earnedChange: 0,
      boughtChange: 4000,
    });
    expect(line?.data.createdAt).toBeDefined();
  });

  it("keeps an explicit wish and stake, and leaves out a missing reference", () => {
    const { written, tx, user } = fake();
    writeLedger(tx, user, {
      id: "b1",
      amount: -10,
      wanted: -25,
      stake: 25,
      reason: "clash",
      balanceAfter: 90,
      source: "play",
      earnedChange: -10,
      boughtChange: 0,
    });
    const line = written.find((entry) => entry.path === "ledger/b1");
    expect(line?.data).toMatchObject({ wanted: -25, stake: 25 });
    expect("ref" in (line?.data ?? {})).toBe(false);
  });

  it("counts the line in today's economy in the same transaction", () => {
    const { written, tx, user } = fake();
    writeLedger(tx, user, {
      id: "claim-1",
      amount: 20,
      reason: "daily claim",
      balanceAfter: 120,
      source: "daily",
      earnedChange: 20,
      boughtChange: 0,
    });
    const counter = written.find((entry) => entry.path.startsWith("economy/"));
    expect(counter?.data.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(counter?.data.earnedIn).toBeDefined();
  });
});
