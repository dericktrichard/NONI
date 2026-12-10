import { PRODUCTS, isProductId, priceText } from "@/lib/pay/catalog";

/** One line of a buyer's purchase history, ready to show */
export interface OrderRow {
  reference: string;
  label: string;
  price: string;
  status: string;
  /** When the order was started, in milliseconds */
  at: number;
}

const HOUR = 60 * 60 * 1000;

export function statusText(status: unknown, ageMs: number): string {
  switch (status) {
    case "paid":
      return "Paid";
    case "refunded":
      return "Refunded";
    case "disputed":
      return "Reversed";
    case "review":
      return "Being checked";
    case "failed":
      return "Failed";
    case "pending":
      return ageMs > HOUR ? "Not completed" : "Processing";
    default:
      return "Unknown";
  }
}

/** Null for a record that cannot be shown, so one odd order never breaks the list */
export function orderRow(
  reference: string,
  data: Record<string, unknown>,
  now: number,
): OrderRow | null {
  const { amount, currency, product } = data;
  if (typeof amount !== "number" || (currency !== "USD" && currency !== "KES")) return null;
  const at = typeof data.at === "number" ? data.at : 0;
  return {
    reference,
    label: isProductId(product) ? PRODUCTS[product].label : "Purchase",
    price: priceText({ currency, amount }),
    status: statusText(data.status, now - at),
    at,
  };
}
