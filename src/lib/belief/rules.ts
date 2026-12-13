/**
 * Belief: an idol's power is how many people believe in them. Fixed rules, so the same numbers always give the same place.
 * Idols are ranked only against each other and never enter the fighter rankings, matchups or battles.
 */
import { doubtPenalty } from "@/lib/belief/doubt";

export const PLATFORMS = [
  "youtube",
  "tiktok",
  "instagram",
  "spotify",
  "x",
  "twitch",
  "facebook",
] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABELS: Record<Platform, string> = {
  youtube: "YouTube subscribers",
  tiktok: "TikTok followers",
  instagram: "Instagram followers",
  spotify: "Spotify monthly listeners",
  x: "X followers",
  twitch: "Twitch followers",
  facebook: "Facebook followers",
};

/** One public audience number, with where it came from and the day it was read */
export interface Reach {
  platform: Platform;
  count: number;
  /** YYYY-MM-DD */
  asOf: string;
  /** https page where the number is public */
  source: string;
}

/** The same fan often follows on several platforms, so the biggest counts in full and the others at a quarter */
export const SPREAD = 0.25;

export function audienceOf(reach: readonly { count: number }[]): number {
  const counts = reach.map((item) => Math.max(0, item.count)).sort((a, b) => b - a);
  const [first = 0, ...rest] = counts;
  return first + SPREAD * rest.reduce((sum, value) => sum + value, 0);
}

/** A log scale: every tenfold in audience adds 1,000 points */
export const pointsOf = (audience: number): number =>
  Math.round(Math.log10(Math.max(0, audience) + 1) * 1000);

/** Lowest points of each tier. 5,000 is 100 thousand people, 8,000 is 100 million. */
export const TIERS = [
  { name: "Spark", from: 0 },
  { name: "Rising", from: 5000 },
  { name: "Beloved", from: 6000 },
  { name: "Star", from: 6700 },
  { name: "Superstar", from: 7300 },
  { name: "Icon", from: 7700 },
  { name: "Legend", from: 8000 },
  { name: "Mythic", from: 8400 },
] as const;

export function tierFor(points: number): { index: number; name: string } {
  let index = 0;
  TIERS.forEach((tier, at) => {
    if (points >= tier.from) index = at;
  });
  return { index, name: TIERS[index]!.name };
}

/** What NONI readers add on top of real world reach is capped, so a fan army cannot outrank a bigger star */
export const BONUS_MAX = 300;

export const noniBonus = (favourites: number): number =>
  Math.min(BONUS_MAX, Math.round(Math.log10(1 + Math.max(0, favourites)) * 100));

export interface Belief {
  audience: number;
  points: number;
  bonus: number;
  score: number;
  tierIndex: number;
  tier: string;
}

export function beliefOf(
  reach: readonly { count: number }[],
  favourites = 0,
  doubts = 0,
): Belief {
  const audience = Math.round(audienceOf(reach));
  const points = pointsOf(audience);
  const bonus = noniBonus(favourites);
  const score = points + bonus - doubtPenalty(points + bonus, favourites, doubts);
  const { index, name } = tierFor(score);
  return { audience, points, bonus, score, tierIndex: index, tier: name };
}

// Plain code-unit comparison, so the order never depends on locale
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function compareIdols(
  a: { score: number; name: string; slug: string },
  b: { score: number; name: string; slug: string },
): number {
  return (
    b.score - a.score ||
    cmp(a.name.toLowerCase(), b.name.toLowerCase()) ||
    cmp(a.slug, b.slug)
  );
}
