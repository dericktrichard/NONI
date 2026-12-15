"use client";

import { House } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavAvatar } from "@/components/auth/nav-avatar";
import { usePlus } from "@/hooks/use-plus";
import { useSession } from "@/hooks/use-session";
import { OPEN_SIGN_IN } from "@/lib/auth/events";
import { OPEN_PROFILE_SETUP } from "@/lib/ui/events";
import { cn } from "@/lib/utils";

const TAB = "eyebrow relative grid h-14 place-items-center transition-colors";

function Mark() {
  return <span className="bg-accent absolute inset-x-5 top-0 h-0.5" aria-hidden />;
}

export function TabBar() {
  const pathname = usePathname();
  const { state } = useSession();
  const plus = usePlus();
  const user = state.status === "ready" ? state.user : null;

  const tabs = [
    {
      href: "/matchups",
      label: "Play",
      active: pathname.startsWith("/play") || pathname.startsWith("/matchups"),
    },
    { href: "/battle", label: "Battle", active: pathname.startsWith("/battle") },
    { href: "/", label: "Home", active: pathname === "/", home: true },
    { href: "/leaderboard", label: "Board", active: pathname.startsWith("/leaderboard") },
  ];
  const meActive = user?.handle ? pathname === `/u/${user.handle}` : false;

  return (
    <nav
      aria-label="Mobile"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] sm:hidden"
    >
      <div className="acrylic grid grid-cols-5">
        {tabs.map(({ href, label, active, home }) => (
          <Link
            key={href}
            href={href}
            aria-label={home ? "Home" : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(TAB, active && "text-foreground")}
          >
            {active ? <Mark /> : null}
            {home ? <House className="size-5" aria-hidden /> : label}
          </Link>
        ))}

        {state.status === "loading" ? (
          <span className={TAB} aria-hidden />
        ) : !user ? (
          <button
            type="button"
            className={TAB}
            onClick={() => window.dispatchEvent(new Event(OPEN_SIGN_IN))}
          >
            Sign in
          </button>
        ) : user.handle ? (
          <Link
            href={`/u/${user.handle}`}
            aria-label="Your profile"
            aria-current={meActive ? "page" : undefined}
            className={cn(TAB, meActive && "text-foreground")}
          >
            {meActive ? <Mark /> : null}
            {user.avatarUrl ? (
              <span
                className={cn(
                  "bg-muted relative block size-8 overflow-hidden border",
                  plus && "ring-accent ring-2",
                )}
              >
                <NavAvatar user={user} />
              </span>
            ) : (
              "Me"
            )}
          </Link>
        ) : (
          <button
            type="button"
            className={TAB}
            onClick={() => window.dispatchEvent(new Event(OPEN_PROFILE_SETUP))}
          >
            Set up
          </button>
        )}
      </div>
    </nav>
  );
}
