import { cn } from "@/lib/utils";

/** The same italic mark as beside the wordmark, in small letters, shown next to a handle while that person has NONI Plus */
export function PlusTag({
  look,
  className,
}: {
  look: { plus?: boolean };
  className?: string;
}) {
  if (!look.plus) return null;
  return (
    <span
      role="img"
      aria-label="NONI Plus member"
      title="NONI Plus"
      className={cn(
        "text-accent-ink ml-1 inline-block text-[0.9375rem] leading-none italic",
        className,
      )}
      style={{ fontFamily: "var(--font-garamond), Georgia, serif" }}
    >
      plus
    </span>
  );
}
