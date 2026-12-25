export const TITLE_REPORT_REASONS = [
  "hateful",
  "sexual",
  "harassment",
  "impersonation",
  "other",
] as const;
export type TitleReportReason = (typeof TITLE_REPORT_REASONS)[number];

export const TITLE_REPORT_LABELS: Record<TitleReportReason, string> = {
  hateful: "Hateful or abusive",
  sexual: "Sexual",
  harassment: "Harassment or targeting someone",
  impersonation: "Pretending to be someone",
  other: "Something else",
};

/** Remove clears the title, block also stops the account from setting another one */
export const TITLE_MOD_ACTIONS = ["remove", "block", "dismiss"] as const;
export type TitleModAction = (typeof TITLE_MOD_ACTIONS)[number];
