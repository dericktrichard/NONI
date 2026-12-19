import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { LedgerList } from "@/components/admin/ledger-list";
import { OrderActions } from "@/components/admin/order-actions";
import { UID, userLedger } from "@/lib/data/admin-ledger";
import { findOrderByReference, recentOrders } from "@/lib/data/admin-orders";
import { ORDER_REF } from "@/lib/pay/events";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Orders | NONI",
  robots: { index: false, follow: false },
};

const when = (ms: number) =>
  ms > 0
    ? new Date(ms).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }) + " UTC"
    : "unknown time";

/** Paid stands out, anything that needs a person looks urgent, the rest stays quiet */
const BADGE: Record<string, string> = {
  paid: "border-accent bg-accent text-accent-foreground",
  review: "border-danger text-danger",
  disputed: "border-danger text-danger",
};

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-0.5 truncate">{children}</dd>
    </div>
  );
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; ledger?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const { ref, ledger } = await searchParams;
  const reference = (ref ?? "").trim();
  const searching = reference !== "";
  const orders = ORDER_REF.test(reference)
    ? await findOrderByReference(reference)
    : searching
      ? []
      : await recentOrders();
  const wallet = ledger && UID.test(ledger) ? await userLedger(ledger) : null;

  return (
    <>
      <AdminHeader
        title="Orders"
        text="Payments from Paystack. Reversing an order takes back what it gave. Refund the payment itself in the Paystack dashboard too."
        actions={null}
      />

      <form method="get" className="flex gap-2">
        <input
          name="ref"
          defaultValue={reference}
          placeholder="Find by reference (noni_...)"
          aria-label="Order reference"
          className="bg-background focus:border-foreground h-10 min-w-0 flex-1 border px-3 font-mono text-sm outline-none"
        />
        <button type="submit" className="btn btn-solid btn-sm">
          Find
        </button>
        {searching ? (
          <Link href="/admin/orders" className="btn btn-quiet btn-sm">
            Clear
          </Link>
        ) : null}
      </form>

      {wallet ? <LedgerList wallet={wallet} /> : null}

      <p className="eyebrow mt-6">
        {searching ? `${orders.length} found` : `Latest ${orders.length} orders, newest first`}
      </p>

      {orders.length === 0 ? (
        <p className="text-muted-foreground mt-3 border p-4 text-sm">No orders to show.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {orders.map((order) => (
            <li key={order.reference} className="border p-4 text-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium">{order.product}</p>
                  <p className="text-muted-foreground mt-0.5 text-xs">{when(order.at)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular font-display text-lg font-semibold">{order.price}</p>
                  <span
                    className={cn(
                      "tabular mt-1 inline-block border px-2 py-0.5 text-[11px] tracking-wider uppercase",
                      BADGE[order.status],
                    )}
                  >
                    {order.status}
                  </span>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-4">
                <Meta label="Buyer">
                  {order.handle ? (
                    <Link href={`/u/${order.handle}`} className="underline underline-offset-4">
                      @{order.handle}
                    </Link>
                  ) : (
                    "Deleted account"
                  )}
                </Meta>
                <Meta label="Country">{order.country ?? "Unknown"}</Meta>
                <Meta label="Paid with">
                  {(order.channel ? order.channel.replace(/_/g, " ") : "Unknown") +
                    (order.mode === "test" ? " (test)" : "")}
                </Meta>
                <Meta label="Account">{order.flagged ? "Purchases paused" : "Normal"}</Meta>
              </dl>

              <p className="text-muted-foreground mt-4 font-mono text-xs break-all">
                {order.reference}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
                <Link
                  href={`/admin/orders?ledger=${order.uid}`}
                  className="btn btn-line btn-sm"
                >
                  Glaze history
                </Link>
                <OrderActions
                  reference={order.reference}
                  status={order.status}
                  flagged={order.flagged}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
