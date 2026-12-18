import Link from "next/link";
import type { UserLedger } from "@/lib/data/admin-ledger";

const number = (value: number) => value.toLocaleString("en-US");
const signed = (value: number) => (value > 0 ? "+" : "") + number(value);

const when = (ms: number) =>
  ms > 0
    ? new Date(ms).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }) + " UTC"
    : "unknown time";

/** One account's latest Glaze lines, with earned and bought told apart where they were recorded */
export function LedgerList({ wallet }: { wallet: UserLedger }) {
  return (
    <section aria-label="Glaze history" className="mt-4 border p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium">
          Glaze history{wallet.handle ? ` for @${wallet.handle}` : ""}
        </p>
        <Link href="/admin/orders" className="text-xs underline underline-offset-4">
          Close
        </Link>
      </div>
      <p className="eyebrow mt-1">
        Earned {number(wallet.earned)} / Bought {number(wallet.bought)} / latest{" "}
        {wallet.entries.length} lines
      </p>
      {wallet.entries.length === 0 ? (
        <p className="text-muted-foreground mt-3">No Glaze lines yet.</p>
      ) : (
        <ul className="mt-3 divide-y">
          {wallet.entries.map((line) => (
            <li key={line.id} className="py-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span>
                  {line.reason}
                  {line.source ? <span className="eyebrow ml-2">{line.source}</span> : null}
                </span>
                <span className="tabular">{signed(line.amount)}</span>
              </div>
              <p className="text-muted-foreground text-xs">
                {when(line.at)}
                {line.earnedChange !== null && line.boughtChange !== null
                  ? ` / earned ${signed(line.earnedChange)}, bought ${signed(line.boughtChange)}`
                  : ""}
                {line.balanceAfter !== null ? ` / balance ${number(line.balanceAfter)}` : ""}
                {line.ref ? ` / ${line.ref}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
