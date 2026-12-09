import { PRODUCT_IDS, PRODUCTS, priceText, quote, type ProductId } from "@/lib/pay/catalog";

export interface PriceItem {
  id: ProductId;
  kind: "plus" | "glaze";
  label: string;
  /** Ready to show, for example "$1.50" or "KES 65" */
  price: string;
}

/** The shop window for one buyer. Prices come only from the catalog, never from the browser. */
export function priceList(country: string | null | undefined): PriceItem[] {
  return PRODUCT_IDS.map((id) => ({
    id,
    kind: PRODUCTS[id].kind,
    label: PRODUCTS[id].label,
    price: priceText(quote(id, country)),
  }));
}
