import { PRODUCTS, type ProductId } from "@/lib/pay/catalog";

export interface ReceiptInput {
  handle: string | null;
  product: ProductId;
  /** The price as paid, such as "$0.54" or "KES 3,300" */
  paid: string;
  reference: string;
  /** The public address of the site, without a trailing slash */
  site: string;
  contact: string;
}

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** What the purchase added, in words */
function added(product: ProductId): string {
  const item = PRODUCTS[product];
  return item.kind === "glaze"
    ? item.glaze.toLocaleString("en-US") + " Glaze, spend only"
    : item.days + " days of NONI Plus";
}

function next(product: ProductId): string {
  return PRODUCTS[product].kind === "glaze"
    ? "Spend it on flair and character banks. Spend-only Glaze is never staked, so it cannot be lost in a battle."
    : "Open Settings on your profile to switch your banner on for your home page, and enjoy the higher daily limits.";
}

/** The thank-you email for one paid order. Pure: the caller sends it. Everything from outside is escaped. */
export function receiptMail(input: ReceiptInput): { subject: string; html: string; text: string } {
  const name = input.handle ? "@" + input.handle : "there";
  const rows: [string, string][] = [
    ["Item", PRODUCTS[input.product].label],
    ["Added", added(input.product)],
    ["Paid", input.paid],
    ["Order", input.reference],
  ];
  const more = [
    "Glaze packs and Plus passes are in Settings on your profile. A Plus pass adds days and never renews by itself.",
    "Browse the rankings, Idols and the Real world for free, and settle an argument in a battle.",
  ];
  const terms = input.site + "/terms#sale";

  const subject = "Thank you for your NONI purchase";
  const text = [
    "Hi " + name + ",",
    "",
    "Thank you. Your payment went through and your purchase is on your account.",
    "",
    ...rows.map(([label, value]) => label + ": " + value),
    "",
    next(input.product),
    "",
    "While you are here:",
    ...more.map((line) => "- " + line),
    "",
    "Questions about this order? Write to " + input.contact + " and quote the order number.",
    "Terms of sale: " + terms,
  ].join("\n");

  const cell = "padding:6px 0;font-size:14px;line-height:20px;";
  const html =
    '<!doctype html><html><body style="margin:0;background:#f4f4f2;">' +
    '<div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111;">' +
    '<div style="background:#000;color:#fff;padding:16px 20px;font-size:20px;font-weight:700;letter-spacing:2px;">NONI</div>' +
    '<div style="background:#fff;padding:24px 20px;">' +
    '<p style="margin:0 0 12px;font-size:16px;">Hi ' + escapeHtml(name) + ",</p>" +
    '<p style="margin:0 0 16px;font-size:14px;line-height:20px;">Thank you. Your payment went through and your purchase is on your account.</p>' +
    '<table role="presentation" style="width:100%;border-collapse:collapse;border-top:3px solid #c8f400;margin:0 0 16px;">' +
    rows
      .map(
        ([label, value]) =>
          '<tr><td style="' + cell + 'color:#666;width:90px;">' + escapeHtml(label) +
          '</td><td style="' + cell + 'font-weight:600;word-break:break-all;">' + escapeHtml(value) + "</td></tr>",
      )
      .join("") +
    "</table>" +
    '<p style="margin:0 0 20px;font-size:14px;line-height:20px;">' + escapeHtml(next(input.product)) + "</p>" +
    '<p style="margin:0 0 6px;font-size:13px;font-weight:700;">While you are here</p>' +
    '<ul style="margin:0 0 20px;padding-left:18px;font-size:13px;line-height:20px;color:#333;">' +
    more.map((line) => "<li>" + escapeHtml(line) + "</li>").join("") +
    "</ul>" +
    '<p style="margin:0;font-size:12px;line-height:18px;color:#666;">Questions about this order? Write to ' +
    escapeHtml(input.contact) + " and quote the order number. " +
    '<a href="' + escapeHtml(terms) + '" style="color:#666;">Terms of sale</a></p>' +
    "</div></div></body></html>";

  return { subject, html, text };
}
