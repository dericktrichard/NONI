/** Whether the personal home banner is on and whether it shows. Pure, so the rules are tested. */
export interface BannerInput {
  /** When Plus ends */
  plusUntil: unknown;
  /** The switch the owner sets. Missing on accounts that never used it. */
  homeBanner: unknown;
  /** Left by the old paid banner. Honoured until the owner first touches the switch. */
  bannerUntil: unknown;
  /** The profile banner image */
  bannerUrl: string | null;
}

export interface BannerView {
  /** The switch as the owner sees it */
  on: boolean;
  /** What the home hero shows right now */
  showing: boolean;
}

const active = (until: unknown, now: number): boolean => typeof until === "number" && until > now;

export function bannerView(input: BannerInput, now: number): BannerView {
  const on = typeof input.homeBanner === "boolean" ? input.homeBanner : active(input.bannerUntil, now);
  return { on, showing: on && input.bannerUrl !== null && active(input.plusUntil, now) };
}
