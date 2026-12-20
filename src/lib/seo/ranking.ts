import type { MediaType } from "@/types/character";

/** What each medium's characters are called in a page title. Typed as a Record so a new medium cannot be forgotten. */
const NOUN: Record<MediaType, string> = {
  anime: "anime characters",
  manga: "manga characters",
  comic: "comic book characters",
  novel: "novel and light novel characters",
  manhwa: "Korean manhwa characters",
  manhua: "Chinese manhua characters",
  donghua: "Chinese donghua characters",
  "live-action": "live-action film and TV characters",
  "real-world": "real-world fighters and athletes",
};

/** A medium's page, or one subcategory of it such as a sport */
export const rankingPath = (media: MediaType, verse?: string): string =>
  verse ? `/ranking/${media}/${verse}` : `/ranking/${media}`;

export const idolCategoryPath = (categoryId: string): string =>
  `/idols/category/${categoryId}`;

const countLine = (count: number): string =>
  count > 0 ? `See the top ${count}` : "See the ranking";

export const rankingHeading = (media: MediaType): string => `Strongest ${NOUN[media]}`;

export const rankingTitle = (media: MediaType): string =>
  `${rankingHeading(media)}: powerscaling ranking`;

export const rankingDescription = (media: MediaType, count: number): string =>
  `The strongest ${NOUN[media]} ranked on NONI by cited feats, tier and speed. ${countLine(count)} and compare who would win.`;

export const sportHeading = (name: string): string => `${name} power rankings`;

export const sportTitle = (name: string): string =>
  `${sportHeading(name)}: strongest athletes`;

export const sportDescription = (name: string, count: number): string =>
  `The strongest ${name} athletes ranked on NONI by cited feats, tier and speed. ${countLine(count)} and compare who would win.`;

export const idolCategoryTitle = (name: string): string =>
  `Top ${name}: celebrity ranking by audience`;

export const idolCategoryDescription = (name: string, count: number): string =>
  `${name} ranked on NONI by belief, from public audience numbers on YouTube, TikTok, Instagram and more. ${
    count > 0 ? `See the top ${count}.` : "See the ranking."
  }`;
