/** The order number NONI creates for each checkout: letters and digits only, so it is safe in addresses and logs */
export const isReference = (value: unknown): value is string =>
  typeof value === "string" && /^noni_[0-9a-f]{16,40}$/.test(value);
