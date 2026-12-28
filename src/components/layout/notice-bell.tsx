"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PushToggle } from "@/components/layout/push-toggle";
import { Modal } from "@/components/ui/modal";
import { useSession } from "@/hooks/use-session";
import { postJson } from "@/lib/battle/client";
import type { Notice } from "@/lib/data/notices";
import { noticeHref, pendingAfterOpen } from "@/lib/notices/daily";
import { NOTICES_CHANGED } from "@/lib/notices/events";
import { ago } from "@/lib/notices/time";
import { cn } from "@/lib/utils";

const REFRESH_MS = 60_000;

interface Inbox {
  items: Notice[];
  unread: number;
}

type Badging = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

/** Rank, badge and daily Glaze notices. Checked after sign-in and after navigation, at most once a minute. */
export function NoticeBell() {
  const { state } = useSession();
  const signedIn = state.status === "ready" && state.user !== null;
  const handle = state.status === "ready" ? (state.user?.handle ?? null) : null;
  const pathname = usePathname();
  const [inbox, setInbox] = useState<Inbox>({ items: [], unread: 0 });
  const [open, setOpen] = useState(false);
  const [ring, setRing] = useState(false);
  /** Notices that were unread when the inbox was opened, kept marked while it stays open */
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const [now, setNow] = useState(0);
  const last = useRef(0);
  /** The unread count last seen, so the bell rings only when it goes up. Null until the first answer. */
  const seen = useRef<number | null>(null);
  const unread = signedIn ? inbox.unread : 0;

  const load = useCallback(
    (force: boolean) => {
      if (!signedIn || (!force && Date.now() - last.current < REFRESH_MS)) return;
      last.current = Date.now();
      void postJson<Inbox>("/api/notices", {}).then((reply) => {
        if (!reply.ok) return;
        if (seen.current !== null && reply.data.unread > seen.current) setRing(true);
        seen.current = reply.data.unread;
        setInbox(reply.data);
      });
    },
    [signedIn],
  );

  useEffect(() => {
    load(false);
  }, [load, pathname]);

  useEffect(() => {
    const refresh = () => load(true);
    window.addEventListener(NOTICES_CHANGED, refresh);
    return () => window.removeEventListener(NOTICES_CHANGED, refresh);
  }, [load]);

  /** A soft glow along the screen edge (see globals.css) and the number on the installed app's icon */
  useEffect(() => {
    const root = document.documentElement;
    const badging = navigator as Badging;
    if (unread > 0) {
      root.dataset.unread = "true";
      void badging.setAppBadge?.(unread)?.catch(() => undefined);
    } else {
      delete root.dataset.unread;
      void badging.clearAppBadge?.()?.catch(() => undefined);
    }
    return () => {
      delete root.dataset.unread;
    };
  }, [unread]);

  function show() {
    setNow(Date.now());
    setFresh(new Set(inbox.items.filter((item) => !item.read).map((item) => item.id)));
    setOpen(true);
    void postJson<Inbox>("/api/notices", { markRead: true }).then((reply) => {
      if (!reply.ok) return;
      const pending = pendingAfterOpen(reply.data.items);
      seen.current = pending;
      setFresh(
        new Set(reply.data.items.filter((item) => !item.read).map((item) => item.id)),
      );
      setInbox({ items: reply.data.items, unread: pending });
    });
  }

  if (!signedIn) return null;

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label={unread > 0 ? `Notices, ${unread} unread` : "Notices"}
        className="hover:border-foreground relative grid size-8 place-items-center border transition-colors"
      >
        <Bell
          className={cn("size-4", ring && "notice-ring")}
          onAnimationEnd={() => setRing(false)}
          aria-hidden
        />
        {unread > 0 ? (
          <span
            className="bg-accent text-accent-foreground absolute -top-1.5 -right-1.5 grid h-4 min-w-4 place-items-center px-1 font-mono text-[0.625rem] leading-none font-semibold"
            aria-hidden
          >
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Notices" eyebrow="Inbox">
        {inbox.items.length === 0 ? (
          <div className="border p-4">
            <p className="text-sm font-medium">Nothing yet.</p>
            <p className="text-muted-foreground mt-1 text-sm">
              With boards on, you will see it here when you take a No. 1 spot, or when
              someone passes you. Your daily Glaze shows here while it waits.
            </p>
          </div>
        ) : (
          <ul className="border">
            {inbox.items.map((item) => (
              <li key={item.id} className="border-b last:border-b-0">
                <Link
                  href={noticeHref(item, handle)}
                  onClick={() => setOpen(false)}
                  className="hover:bg-muted flex items-start gap-3 px-3 py-3 transition-colors"
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0",
                      fresh.has(item.id) ? "bg-accent" : "border",
                    )}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{item.text}</span>
                    <span className="eyebrow block">
                      {item.kind === "daily" ? "Today" : ago(item.at, now)}
                    </span>
                  </span>
                  {fresh.has(item.id) ? <span className="sr-only">Unread</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <PushToggle />
      </Modal>
    </>
  );
}
