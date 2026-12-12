import type { MediaType } from "@/types/character";

export const MEDIA_LABELS: Record<MediaType, string> = {
  anime: "Anime",
  manga: "Manga",
  comic: "Comics",
  novel: "Novels",
  manhwa: "Manhwa",
  manhua: "Manhua",
  donghua: "Donghua",
  "live-action": "Live action",
  "real-world": "Real world",
};

export const MEDIA_TYPES = Object.keys(MEDIA_LABELS) as MediaType[];

/** Media whose characters are split into subcategories by verse, such as a sport */
export const SUBCATEGORY_MEDIA: readonly MediaType[] = ["real-world"];

export const hasSubcategories = (media: MediaType): boolean =>
  SUBCATEGORY_MEDIA.includes(media);

export function isMediaType(value: unknown): value is MediaType {
  return typeof value === "string" && Object.hasOwn(MEDIA_LABELS, value);
}
