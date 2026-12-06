export const IMAGE_REPORT_REASONS = ["copyright", "inappropriate", "wrong", "other"] as const;
export type ImageReportReason = (typeof IMAGE_REPORT_REASONS)[number];

export const IMAGE_REPORT_LABELS: Record<ImageReportReason, string> = {
  copyright: "I own this image, or it is copyrighted",
  inappropriate: "Inappropriate",
  wrong: "Wrong character",
  other: "Something else",
};
