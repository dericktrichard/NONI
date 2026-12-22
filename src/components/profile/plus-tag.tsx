/** The same italic mark as beside the wordmark, shown next to a handle while that person has NONI Plus */
export function PlusTag({ look }: { look: { plus?: boolean } }) {
  if (!look.plus) return null;
  return (
    <span
      role="img"
      aria-label="NONI Plus member"
      title="NONI Plus"
      className="text-accent-ink ml-1.5 inline-block text-sm leading-none italic"
      style={{ fontFamily: "var(--font-garamond), Georgia, serif" }}
    >
      Plus
    </span>
  );
}
