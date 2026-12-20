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

export const rankingPath = (media: MediaType): string => `/ranking/${media}`;

export const rankingHeading = (media: MediaType): string => `Strongest ${NOUN[media]}`;

export const rankingTitle = (media: MediaType): string =>
  `${rankingHeading(media)}: powerscaling ranking`;

export const rankingDescription = (media: MediaType, count: number): string =>
  `The strongest ${NOUN[media]} ranked on NONI by cited feats, tier and speed. ${
    count > 0 ? `See the top ${count}` : "See the ranking"
  } and compare who would win.`;
