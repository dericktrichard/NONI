/**
 * What is for sale and what it costs. The server and the screens share this file, and the browser
 * never sends a price. Prices are in US cents. PROPOSED numbers: change them here and nowhere else.
 */
export const REGIONS = ["africa", "americas", "world"] as const;
export type Region = (typeof REGIONS)[number];

export interface Product {
  kind: "plus" | "glaze";
  label: string;
  /** Days of Plus a plus product adds */
  days: number;
  /** Spend-only Glaze a glaze product adds */
  glaze: number;
  usd: Record<Region, number>;
}

export const PRODUCTS = {
  "plus-60": {
    kind: "plus",
    label: "NONI Plus, 60 days",
    days: 60,
    glaze: 0,
    usd: { americas: 130, world: 100, africa: 50 },
  },
  "glaze-4000": {
    kind: "glaze",
    label: "4,000 Glaze",
    days: 0,
    glaze: 4000,
    usd: { americas: 80, world: 50, africa: 40 },
  },
  "glaze-10000": {
    kind: "glaze",
    label: "10,000 Glaze",
    days: 0,
    glaze: 10000,
    usd: { americas: 160, world: 100, africa: 80 },
  },
  "glaze-20000": {
    kind: "glaze",
    label: "20,000 Glaze",
    days: 0,
    glaze: 20000,
    usd: { americas: 280, world: 180, africa: 140 },
  },
} as const satisfies Record<string, Product>;

export type ProductId = keyof typeof PRODUCTS;
export const PRODUCT_IDS = Object.keys(PRODUCTS) as [ProductId, ...ProductId[]];

export const isProductId = (value: unknown): value is ProductId =>
  typeof value === "string" && Object.hasOwn(PRODUCTS, value);

/** Kenyan shillings per US dollar. Update when the rate moves a lot. */
export const FX = { KES: 129 } as const;

const AFRICA = new Set(
  (
    "DZ AO BJ BW BF BI CV CM CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW " +
    "ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW"
  ).split(" "),
);
const AMERICAS = new Set(["US", "CA"]);

/** Cheapest first. Used to compare where a card was issued with the price that was charged. */
const PRICE_RANK: Record<Region, number> = { africa: 0, world: 1, americas: 2 };

/**
 * True when the card comes from a dearer region than the price charged, which is what using a VPN
 * to see a cheaper price looks like. A payment with no card country (such as mobile money) is not judged.
 */
export function underpaid(quoted: Region, cardCountry: string | null | undefined): boolean {
  if (!cardCountry) return false;
  return PRICE_RANK[regionOf(cardCountry)] > PRICE_RANK[quoted];
}

/** Unknown countries pay the highest price, so a missing header never gives a discount */
export function regionOf(country: string | null | undefined): Region {
  const code = (country ?? "").toUpperCase();
  if (AFRICA.has(code)) return "africa";
  if (code === "" || AMERICAS.has(code)) return "americas";
  return "world";
}

export interface Quote {
  product: ProductId;
  region: Region;
  currency: "USD" | "KES";
  /** In the smallest unit of the currency */
  amount: number;
}

export function quote(product: ProductId, country: string | null | undefined): Quote {
  const region = regionOf(country);
  const usd = PRODUCTS[product].usd[region];
  if ((country ?? "").toUpperCase() === "KE") {
    return {
      product,
      region,
      currency: "KES",
      amount: Math.round((usd * FX.KES) / 100) * 100,
    };
  }
  return { product, region, currency: "USD", amount: usd };
}

export const priceText = (q: Pick<Quote, "currency" | "amount">): string =>
  q.currency === "KES"
    ? `KES ${Math.round(q.amount / 100).toLocaleString("en-US")}`
    : `$${(q.amount / 100).toFixed(2)}`;

const DAY_MS = 24 * 60 * 60 * 1000;

/** What a refund or a chargeback takes back. Spent Glaze cannot be taken, so only what is left goes. */
export function reversal(
  product: ProductId,
  state: { bought: number; plusUntil: number },
): { bought: number; plusUntil: number; took: number } {
  const item: Product = PRODUCTS[product];
  if (item.kind === "glaze") {
    const took = Math.min(state.bought, item.glaze);
    return { bought: state.bought - took, plusUntil: state.plusUntil, took };
  }
  return {
    bought: state.bought,
    plusUntil: Math.max(0, state.plusUntil - item.days * DAY_MS),
    took: 0,
  };
}
