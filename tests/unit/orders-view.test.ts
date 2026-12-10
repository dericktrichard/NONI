import { describe, expect, it } from "vitest";
import { orderRow, statusText } from "@/lib/pay/orders-view";

const NOW = 1_800_000_000_000;

describe("statusText", () => {
  it("names each settled state", () => {
    expect(statusText("paid", 0)).toBe("Paid");
    expect(statusText("refunded", 0)).toBe("Refunded");
    expect(statusText("disputed", 0)).toBe("Reversed");
    expect(statusText("review", 0)).toBe("Being checked");
    expect(statusText("failed", 0)).toBe("Failed");
  });

  it("calls a pending order processing for an hour, then not completed", () => {
    expect(statusText("pending", 5 * 60_000)).toBe("Processing");
    expect(statusText("pending", 2 * 60 * 60_000)).toBe("Not completed");
  });

  it("does not guess at an unknown status", () => {
    expect(statusText("weird", 0)).toBe("Unknown");
    expect(statusText(undefined, 0)).toBe("Unknown");
  });
});

describe("orderRow", () => {
  it("shows the item, the price in its own currency and the status", () => {
    const row = orderRow(
      "noni_" + "a".repeat(32),
      { product: "glaze-4000", amount: 6450, currency: "KES", status: "paid", at: NOW - 1000 },
      NOW,
    );
    expect(row).toMatchObject({ label: "4,000 Glaze", price: "KES 65", status: "Paid" });
  });

  it("falls back to a plain label for a product that no longer exists", () => {
    const row = orderRow("r", { product: "old", amount: 100, currency: "USD", status: "paid", at: 1 }, NOW);
    expect(row?.label).toBe("Purchase");
    expect(row?.price).toBe("$1.00");
  });

  it("skips a record with no usable amount", () => {
    expect(orderRow("r", { product: "plus-60", currency: "USD" }, NOW)).toBeNull();
    expect(orderRow("r", { product: "plus-60", amount: 100, currency: "EUR" }, NOW)).toBeNull();
  });
});
