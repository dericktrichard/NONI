import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { SectionLabel } from "@/components/profile/section-label";
import { CostsForm } from "@/components/admin/costs-form";
import { getCosts } from "@/lib/data/admin-costs";
import { circulation, readEconomy } from "@/lib/data/admin-economy";
import { breakEven } from "@/lib/glaze/breakeven";
import { groupRows, groupTotal, sumCounts } from "@/lib/glaze/counts";
import { dayKey } from "@/lib/glaze/rules";
import { FX, PRODUCTS, isProductId, priceText } from "@/lib/pay/catalog";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Economy | NONI",
  robots: { index: false, follow: false },
};

const number = (value: number) => value.toLocaleString("en-US");
const usd = (value: number) => `${value < 0 ? "-" : ""}$${Math.abs(value).toFixed(2)}`;

const label = (key: string) =>
  isProductId(key) ? PRODUCTS[key].label : key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const money = (currency: string, amount: number) =>
  currency === "USD" || currency === "KES"
    ? priceText({ currency, amount })
    : `${number(amount / 100)} ${currency}`;

function Breakdown({
  title,
  rows,
  format = (_key, value) => number(value),
}: {
  title: string;
  rows: Array<[string, number]>;
  format?: (key: string, value: number) => string;
}) {
  return (
    <div className="border p-4">
      <p className="eyebrow">{title}</p>
      {rows.length === 0 ? (
        <p className="text-muted-foreground mt-2 text-sm">Nothing yet.</p>
      ) : (
        <dl className="mt-2 divide-y text-sm">
          {rows.map(([key, value]) => (
            <div key={key} className="flex justify-between gap-4 py-1.5">
              <dt>{label(key)}</dt>
              <dd className="tabular">{format(key, value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export default async function AdminEconomyPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const days = (await searchParams).days === "30" ? 30 : 7;
  const now = new Date();
  const monthDay = now.getUTCDate();
  const monthKey = now.toISOString().slice(0, 7);
  const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
  // One read covers both the chosen period and the whole month so far
  const [flow, held, costs] = await Promise.all([
    readEconomy(Math.max(days, monthDay)),
    circulation(),
    getCosts(),
  ]);
  const from = dayKey(new Date(now.getTime() - (days - 1) * 86_400_000));
  const shown = flow.days.filter((entry) => entry.day >= from);
  const total = sumCounts(shown.map((entry) => entry.counts));
  const month = sumCounts(
    flow.days.filter((entry) => entry.day.startsWith(monthKey)).map((entry) => entry.counts),
  );
  const be = breakEven(month, costs, FX.KES, monthDay, daysInMonth);

  return (
    <>
      <AdminHeader
        title="Economy"
        text="Glaze made and removed, and what was sold. Counted from the day this page went live."
        actions={null}
      />

      <section aria-label="Glaze held now">
        <SectionLabel title="Held right now" />
        <dl className="mt-4 grid grid-cols-2 divide-x divide-y border sm:grid-cols-4 sm:divide-y-0">
          {[
            ["Accounts", held.accounts],
            ["Earned Glaze", held.earned],
            ["Bought Glaze", held.bought],
            ["In circulation", held.earned + held.bought],
          ].map(([name, value]) => (
            <div key={name} className="px-4 py-3">
              <dt className="eyebrow">{name}</dt>
              <dd className="tabular font-display text-2xl font-semibold">{number(Number(value))}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10" aria-label="Glaze flow">
        <SectionLabel title="Glaze made and removed" />
        <nav aria-label="Period" className="mt-2 flex gap-3 text-xs">
          {[7, 30].map((n) => (
            <Link
              key={n}
              href={n === 7 ? "/admin/economy" : `/admin/economy?days=${n}`}
              aria-current={days === n ? "page" : undefined}
              className={days === n ? "underline underline-offset-4" : "text-muted-foreground"}
            >
              Last {n} days
            </Link>
          ))}
        </nav>
        <p className="text-muted-foreground mt-2 text-xs">
          Play shows the net result of battles: wins add earned Glaze, losses and the house edge remove it.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Breakdown
            title={`Earned Glaze made (${number(groupTotal(total, ["earnedIn"]))})`}
            rows={groupRows(total, "earnedIn")}
          />
          <Breakdown
            title={`Bought Glaze made (${number(groupTotal(total, ["boughtIn"]))})`}
            rows={groupRows(total, "boughtIn")}
          />
          <Breakdown
            title={`Earned Glaze removed (${number(groupTotal(total, ["earnedOut"]))})`}
            rows={groupRows(total, "earnedOut")}
          />
          <Breakdown
            title={`Bought Glaze removed (${number(groupTotal(total, ["boughtOut"]))})`}
            rows={groupRows(total, "boughtOut")}
          />
        </div>
      </section>

      <section className="mt-10" aria-label="Sales">
        <SectionLabel title="Sales" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Breakdown title="Money in" rows={groupRows(total, "revenue")} format={money} />
          <Breakdown title="Packs sold" rows={groupRows(total, "salesCount")} />
          <Breakdown title="By price region" rows={groupRows(total, "salesRegion")} />
          <Breakdown title="By payment method" rows={groupRows(total, "salesChannel")} />
          <Breakdown title="Refunds and chargebacks" rows={groupRows(total, "refundCount")} />
          <Breakdown title="Money back" rows={groupRows(total, "refundMoney")} format={money} />
        </div>
      </section>

      <section className="mt-10" aria-label="Break-even">
        <SectionLabel title="This month against costs" />
        <p className="text-muted-foreground mt-2 text-xs">
          Paystack fees are estimated from the rates below. Amounts in US dollars, Kenyan shillings at the shop rate.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Breakdown
            title="Month so far"
            format={(_key, value) => usd(value)}
            rows={[
              ["Money in", be.grossUsd],
              ["Refunded", -be.refundsUsd],
              ["Paystack fees", -be.feesUsd],
              ["Net money", be.netUsd],
              ["Fixed costs", -be.fixedUsd],
              ["Left over", be.resultUsd],
            ]}
          />
          <Breakdown
            title="At this pace, whole month"
            format={(_key, value) => usd(value)}
            rows={[
              ["Net money", be.projectedNetUsd],
              ["Fixed costs", -be.fixedUsd],
              ["Left over", be.projectedResultUsd],
            ]}
          />
        </div>
        <CostsForm costs={costs} />
      </section>

      <section className="mt-10" aria-label="Day by day">
        <SectionLabel title="Day by day" />
        {shown.length === 0 ? (
          <p className="text-muted-foreground mt-4 border p-4 text-sm">No activity counted yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto border">
            <table className="w-full text-sm">
              <thead>
                <tr className="eyebrow text-left">
                  <th className="px-4 py-2 font-normal">Day (UTC)</th>
                  <th className="px-4 py-2 text-right font-normal">Made</th>
                  <th className="px-4 py-2 text-right font-normal">Removed</th>
                  <th className="px-4 py-2 text-right font-normal">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {shown.map(({ day, counts }) => (
                  <tr key={day}>
                    <td className="tabular px-4 py-2">{day}</td>
                    <td className="tabular px-4 py-2 text-right">
                      {number(groupTotal(counts, ["earnedIn", "boughtIn"]))}
                    </td>
                    <td className="tabular px-4 py-2 text-right">
                      {number(groupTotal(counts, ["earnedOut", "boughtOut"]))}
                    </td>
                    <td className="tabular px-4 py-2 text-right">
                      {number(groupTotal(counts, ["salesCount"]))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
