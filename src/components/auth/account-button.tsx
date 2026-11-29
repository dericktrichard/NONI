"use client";

import Link from "next/link";
import { shownName } from "@/lib/format/handle";
import { NavAvatar } from "@/components/auth/nav-avatar";
import { usePlus } from "@/hooks/use-plus";
import { useSession } from "@/hooks/use-session";
import { OPEN_SIGN_IN } from "@/lib/auth/events";
import { OPEN_PROFILE_SETUP } from "@/lib/ui/events";

export function AccountButton() {
  const { state } = useSession();
  const plus = usePlus();

  if (state.status === "loading") return <div className="h-10 w-20" aria-hidden />;

  const user = state.user;

  if (!user) {
    return (
      <button
        type="button"
        className="btn btn-line btn-sm"
        onClick={() => window.dispatchEvent(new Event(OPEN_SIGN_IN))}
      >
        Sign in
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {user.role !== "user" ? (
        <Link href="/admin" className="eyebrow px-2 py-3 hover:underline">
          Admin
        </Link>
      ) : null}

      {user.handle ? (
        <Link
          href={`/u/${user.handle}`}
          aria-label="Your profile"
          title={shownName(user.handle)}
          className={`bg-muted hover:border-foreground relative block size-9 overflow-hidden border transition-colors${plus ? "ring-accent ring-2" : ""}`}
        >
          <NavAvatar user={user} />
        </Link>
      ) : (
        <button
          type="button"
          className="btn btn-line btn-sm"
          onClick={() => window.dispatchEvent(new Event(OPEN_PROFILE_SETUP))}
        >
          Set up profile
        </button>
      )}
    </div>
  );
}
