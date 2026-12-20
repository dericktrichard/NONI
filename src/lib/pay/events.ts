/** Our own order references only, so nothing else from a payload is ever used as a document id */
/** 16 characters for new orders, 32 for the first ones */
export const ORDER_REF = /^noni_(?:[a-f0-9]{32}|[a-f0-9]{16})$/;

export interface PayEvent {
  kind: "paid" | "refund" | "dispute";
  /** Possible order references, best guess first */
  references: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Reads a webhook body. Anything that is not a payment, refund or dispute event comes back null. */
export function parseEvent(raw: string): PayEvent | null {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(json) || typeof json.event !== "string" || !isRecord(json.data)) return null;

  const kind =
    json.event === "charge.success"
      ? "paid"
      : json.event === "refund.processed"
        ? "refund"
        : json.event === "charge.dispute.create"
          ? "dispute"
          : null;
  if (!kind) return null;

  const data = json.data;
  const nested = isRecord(data.transaction) ? data.transaction.reference : undefined;
  const candidates =
    kind === "paid" ? [data.reference] : [data.transaction_reference, nested, data.reference];
  const references = candidates.filter(
    (value): value is string => typeof value === "string" && ORDER_REF.test(value),
  );
  return references.length > 0 ? { kind, references } : null;
}
