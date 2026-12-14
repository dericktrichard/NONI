import type { StaffRole } from "@/lib/team/rules";

const MARK: Record<StaffRole, { letter: string; label: string; tone: string }> = {
  moderator: { letter: "M", label: "Moderator", tone: "bg-[var(--spark)]" },
  admin: { letter: "A", label: "Admin", tone: "bg-accent" },
};

/** Public mark for staff: one letter in an accent colour. It shows the role only, never who or when. */
export function StaffTag({ role }: { role: StaffRole }) {
  const mark = MARK[role];
  return (
    <span
      role="img"
      aria-label={`${mark.label} on NONI`}
      title={`${mark.label} on NONI`}
      className={`text-accent-foreground inline-flex size-5 shrink-0 items-center justify-center font-mono text-[0.6875rem] leading-none font-semibold ${mark.tone}`}
    >
      {mark.letter}
    </span>
  );
}
