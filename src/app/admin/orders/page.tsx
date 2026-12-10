import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { OrderActions } from "@/components/admin/order-actions";
import { findOrderByReference, recentOrders } from "@/lib/data/admin-orders";
import { ORDER_REF } from "@/lib/pay/events";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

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

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const { ref } = await searchParams;
  const reference = (ref ?? "").trim();
  const searching = reference !== "";
  const orders = ORDER_REF.test(reference)
    ? await findOrderByReference(reference)
    : searching
      ? []
      : await recentOrders();

  return (
    <>
      <AdminHeader
        title="Orders"
        text="Payments from Paystack. Reversing an order takes back what it gave. Refund the payment itself in the Paystack dashboard too."
        actions={null}
      />

      <form method="get" className="flex flex-wrap gap-2">
        <input
          name="ref"
          defaultValue={reference}
          placeholder="Find by reference (noni_...)"
          aria-label="Order reference"
          className="bg-background focus:border-foreground h-10 min-w-0 flex-1 border px-3 font-mono text-sm outline-none"
        />
        <button type="submit" className="btn btn-line btn-sm">
          Find
        </button>
        {searching ? (
          <Link href="/admin/orders" className="btn btn-quiet btn-sm">
            Clear
          </Link>
        ) : null}
      </form>

      <p className="text-muted-foreground mt-3 text-xs">
        {searching ? `${orders.length} found.` : `The latest ${orders.length} orders, newest first.`}
      </p>

      {orders.length === 0 ? (
        <p className="text-muted-foreground mt-4 border p-4 text-sm">No orders to show.</p>
      ) : (
        <ul className="mt-4 divide-y border">
          {orders.map((order) => (
            <li key={order.reference} className="space-y-2 p-4 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{order.product}</span>
                <span className="tabular">{order.price}</span>
              </div>
              <p className="text-muted-foreground text-xs">
                <span className="eyebrow mr-2">{order.status}</span>
                {when(order.at)}
                {order.country ? `, ${order.country}` : ""}
                {" · "}
                {order.handle ? (
                  <Link href={`/u/${order.handle}`} className="underline underline-offset-4">
                    @{order.handle}
                  </Link>
                ) : (
                  "deleted account"
                )}
                {order.flagged ? " · purchases paused" : ""}
              </p>
              <p className="font-mono text-xs break-all">{order.reference}</p>
              <OrderActions
                reference={order.reference}
                status={order.status}
                flagged={order.flagged}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
