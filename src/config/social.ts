/** NONI's public pages. A link without an address yet stays hidden until one is added. */
export type SocialId = "tiktok" | "instagram" | "threads" | "x" | "facebook" | "discord";

export interface Social {
  id: SocialId;
  label: string;
  href: string | null;
}

export const SOCIALS: readonly Social[] = [
  { id: "tiktok", label: "TikTok", href: "https://www.tiktok.com/@noniscale" },
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/inst_noniscale" },
  { id: "threads", label: "Threads", href: "https://www.threads.com/@th_noniscale" },
  { id: "x", label: "X", href: "https://x.com/noniscale" },
  { id: "facebook", label: "Facebook", href: null },
  { id: "discord", label: "Discord", href: null },
];
