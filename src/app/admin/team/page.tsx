import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminHeader } from "@/components/admin/admin-header";
import { AddModerator, RemoveModerator } from "@/components/admin/team-actions";
import { Badge } from "@/components/ui/badge";
import { listStaff } from "@/lib/data/team";
import { hasRole } from "@/lib/security/roles";
import { getSessionUser } from "@/lib/security/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Team | NONI",
  robots: { index: false, follow: false },
};

export default async function TeamPage() {
  const user = await getSessionUser();
  if (!user || !hasRole(user, "admin")) notFound();

  const { staff, truncated } = await listStaff();
  const moderators = staff.filter((member) => member.role === "moderator").length;

  return (
    <>
      <AdminHeader
        title="Team"
        text={`${moderators} ${moderators === 1 ? "moderator" : "moderators"} and ${staff.length - moderators} ${staff.length - moderators === 1 ? "admin" : "admins"}. Moderators can review reports and images. Only you can change the team. A person added or removed is signed out and signs in again.`}
      />

      <AddModerator />

      <ul className="mt-8 divide-y border">
        {staff.map((member) => (
          <li key={member.uid} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">
                {member.handle ? (
                  <Link href={`/u/${member.handle}`} className="underline-offset-4 hover:underline">
                    @{member.handle}
                  </Link>
                ) : (
                  "No handle"
                )}
              </span>
              <span className="text-muted-foreground block truncate text-xs">{member.email ?? member.uid}</span>
            </span>
            <Badge variant={member.role === "admin" ? "accent" : "outline"}>{member.role}</Badge>
            <span className="tabular text-muted-foreground">{member.actions} actions</span>
            <Link href={`/admin/log?actor=${encodeURIComponent(member.uid)}`} className="btn btn-line btn-sm">
              Activity
            </Link>
            {member.role === "moderator" ? <RemoveModerator uid={member.uid} /> : null}
          </li>
        ))}
      </ul>

      {truncated ? (
        <p className="text-muted-foreground mt-3 text-xs">
          Only the first 5,000 accounts were checked, so the list may be missing staff.
        </p>
      ) : null}
    </>
  );
}
