/** Profile accent colours for NONI Plus. A fixed set, so nothing can clash with the theme or hide text. */
export const ACCENT_IDS = [
  "ember",
  "amber",
  "lime",
  "teal",
  "sky",
  "indigo",
  "violet",
  "rose",
] as const;
export type AccentId = (typeof ACCENT_IDS)[number];

export const ACCENTS: ReadonlyArray<{ id: AccentId; label: string; color: string }> = [
  { id: "ember", label: "Ember", color: "#e5532d" },
  { id: "amber", label: "Amber", color: "#d99a00" },
  { id: "lime", label: "Lime", color: "#6aa31a" },
  { id: "teal", label: "Teal", color: "#16a394" },
  { id: "sky", label: "Sky", color: "#2f8fe0" },
  { id: "indigo", label: "Indigo", color: "#4f5bd5" },
  { id: "violet", label: "Violet", color: "#7c5ce0" },
  { id: "rose", label: "Rose", color: "#d6457f" },
];

export const isAccent = (value: unknown): value is AccentId =>
  typeof value === "string" && (ACCENT_IDS as readonly string[]).includes(value);

export const accentColor = (id: AccentId): string =>
  ACCENTS.find((accent) => accent.id === id)?.color ?? ACCENTS[0]!.color;
