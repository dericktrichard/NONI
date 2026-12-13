import type { StaffRole } from "@/lib/team/rules";

const LABEL: Record<StaffRole, string> = { moderator: "Moderator", admin: "Admin" };

/** Public mark for staff. It shows the role only, never who or when. */
export function StaffTag({ role }: { role: StaffRole }) {
  return (
    <span
      title={`${LABEL[role]} on NONI`}
      className="eyebrow ml-2 inline-block border px-1.5 py-0.5 align-middle"
    >
      {LABEL[role]}
    </span>
  );
}
