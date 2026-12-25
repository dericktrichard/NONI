import {
  CUSTOM_ID,
  CUSTOM_TITLE,
  isFrame,
  isTitle,
  type FrameId,
  type TitleId,
} from "@/lib/flair/rules";
import { isAccent, type AccentId } from "@/lib/plus/accent";
import { isActive } from "@/lib/plus/rules";

export const BANNER_THEMES = ["plain", "grid", "stripes", "dots", "bars", "ink"] as const;
export type BannerTheme = (typeof BANNER_THEMES)[number];

export const THEME_LABELS: Record<BannerTheme, string> = {
  plain: "Plain",
  grid: "Grid",
  stripes: "Stripes",
  dots: "Dots",
  bars: "Bars",
  ink: "Ink",
};

export const DEFAULT_THEME: BannerTheme = "grid";

export interface Look {
  avatarId: string | null;
  avatarName: string | null;
  avatarUrl: string | null;
  bannerTheme: BannerTheme;
  bannerId: string | null;
  bannerUrl: string | null;
  /** Bought flair, only present when the player has equipped one */
  frame?: FrameId;
  title?: TitleId;
  /** The player's own title text, only while it is the one worn */
  customTitle?: string;
  /** NONI Plus is active right now: shown as a small mark beside the handle */
  plus?: true;
  /** Chosen colour, only while NONI Plus is active */
  accent?: AccentId;
}

const isTheme = (value: unknown): value is BannerTheme =>
  typeof value === "string" && (BANNER_THEMES as readonly string[]).includes(value);
const text = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;
const image = (value: unknown): string | null =>
  typeof value === "string" && value.startsWith("https://") ? value : null;

/** Reads the appearance fields of a user document, falling back to safe defaults */
export function readLook(data: { [key: string]: unknown }): Look {
  const plus = isActive(data.plusUntil, Date.now());
  return {
    avatarId: text(data.avatarId),
    avatarName: text(data.avatarName),
    avatarUrl: image(data.avatarUrl),
    bannerTheme: isTheme(data.bannerTheme) ? data.bannerTheme : DEFAULT_THEME,
    bannerId: text(data.bannerId),
    bannerUrl: image(data.bannerUrl),
    ...(isFrame(data.frame) ? { frame: data.frame } : {}),
    ...(isTitle(data.flairTitle) ? { title: data.flairTitle } : {}),
    ...(data.flairTitle === CUSTOM_ID &&
    typeof data.customTitle === "string" &&
    data.customTitle !== "" &&
    [...data.customTitle].length <= CUSTOM_TITLE.max
      ? { customTitle: data.customTitle }
      : {}),
    ...(plus && data.plusMark !== false ? { plus: true as const } : {}),
    ...(plus && isAccent(data.accent) ? { accent: data.accent } : {}),
  };
}
