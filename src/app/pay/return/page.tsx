import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmPayment } from "@/components/pay/confirm-payment";
import { isReference } from "@/lib/pay/reference";

export const metadata: Metadata = {
  title: "Payment",
  robots: { index: false, follow: false },
};

export default async function PayReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const { reference, trxref } = await searchParams;
  const order = [reference, trxref].find(isReference) ?? null;

  return (
    <div className="mx-auto max-w-xl px-4 pt-10 pb-24">
      <p className="eyebrow">Payment</p>
      <h1 className="font-display mt-1 text-3xl font-semibold">Thank you</h1>
      <ConfirmPayment reference={order} />
      <Link href="/" className="btn btn-line btn-sm mt-6">
        Back to NONI
      </Link>
    </div>
  );
}
