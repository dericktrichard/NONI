import type { Notice } from "@/lib/data/notices";

export const DAILY_ID = "daily";

export interface DailyWallet {
  canClaim: boolean;
  claimAmount: number;
  /** Set while a new account's first claim is still locked */
  opensAt?: number;
}

/** The inbox line for an open daily claim. It is worked out from the wallet and never stored. */
export function dailyNotice(wallet: DailyWallet, now: number): Notice | null {
  if (!wallet.canClaim || wallet.opensAt !== undefined) return null;
  return {
    id: DAILY_ID,
    kind: "daily",
    text: `Your daily Glaze is ready. Claim ${wallet.claimAmount}.`,
    href: "/",
    read: false,
    at: now,
  };
}

/** Puts the daily line first and counts it as unread until it is claimed */
export function withDaily(
  inbox: { items: Notice[]; unread: number },
  wallet: DailyWallet,
  now: number,
): { items: Notice[]; unread: number } {
  const daily = dailyNotice(wallet, now);
  return daily ? { items: [daily, ...inbox.items], unread: inbox.unread + 1 } : inbox;
}

/** The daily line opens the player's own profile, where the claim button is. Everything else keeps its address. */
export function noticeHref(item: Pick<Notice, "kind" | "href">, handle: string | null): string {
  return item.kind === "daily" && handle ? `/u/${handle}` : item.href;
}

/** What still counts after the inbox was opened: only the unclaimed daily line stays */
export const pendingAfterOpen = (items: ReadonlyArray<Pick<Notice, "kind" | "read">>): number =>
  items.filter((item) => item.kind === "daily" && !item.read).length;
