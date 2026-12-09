import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Payment",
  robots: { index: false, follow: false },
};

export default function PayReturnPage() {
  return (
    <div className="mx-auto max-w-xl px-4 pt-10 pb-24">
      <p className="eyebrow">Payment</p>
      <h1 className="font-display mt-1 text-3xl font-semibold">Thank you</h1>
      <p className="text-muted-foreground mt-3 text-sm">
        Your purchase is added as soon as the payment is confirmed, usually within a minute.
        If it does not show up, write to us and quote the reference on your receipt.
      </p>
      <Link href="/" className="btn btn-line btn-sm mt-6 inline-block">
        Back to NONI
      </Link>
    </div>
  );
}
