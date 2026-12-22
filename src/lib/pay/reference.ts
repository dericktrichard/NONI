/** The order number NONI creates for each checkout: letters and digits only, so it is safe in addresses and logs */
export const isReference = (value: unknown): value is string =>
  typeof value === "string" && /^noni_[0-9a-f]{16,40}$/.test(value);

/** The last 8 characters: enough to recognise an order on screen. The full reference is copied for support. */
export const shortReference = (reference: string): string => reference.slice(-8);
