"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { GOOGLE_REDIRECT_FLAG, OPEN_SIGN_IN } from "@/lib/auth/events";
import { HINT_KEY, parseHint, serializeHint } from "@/lib/auth/hint";
import { isPending } from "@/lib/auth/pending";

export type SessionUser = {
  uid: string;
  verified: boolean;
  role: "user" | "moderator" | "admin";
  handle: string | null;
  avatarUrl: string | null;
  avatarName: string | null;
  /** Pinned home rails, at most two */
  pins?: string[];
  /** NONI Plus is active */
  plus?: boolean;
};
export type SessionState =
  { status: "loading" } | { status: "ready"; user: SessionUser | null };

const LOADING: SessionState = { status: "loading" };

let current: SessionState = LOADING;
let started = false;
const listeners = new Set<() => void>();

function publish(next: SessionState) {
  current = next;
  listeners.forEach((listener) => listener());
}

/** A small copy of the last signed-in header, so the avatar starts loading before the server answers */
function saveHint(user: SessionUser | null) {
  try {
    const saved = serializeHint(user);
    if (saved) window.localStorage.setItem(HINT_KEY, saved);
    else window.localStorage.removeItem(HINT_KEY);
  } catch {}
}

function loadHint(): SessionUser | null {
  try {
    return parseHint(window.localStorage.getItem(HINT_KEY));
  } catch {
    return null;
  }
}

async function request(): Promise<SessionState> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (response.status === 503 && attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      const user = response.ok ? ((await response.json()) as SessionUser | null) : null;
      if (response.ok) saveHint(user);
      return { status: "ready", user };
    } catch {
      return { status: "ready", user: null };
    }
  }
  return { status: "ready", user: null };
}

/** Finishes a Google sign-in when this load follows the trip to Google. The sign-in code is only loaded then. */
async function finishRedirect(): Promise<void> {
  try {
    if (window.sessionStorage.getItem(GOOGLE_REDIRECT_FLAG) !== "1") return;
  } catch {
    return;
  }
  try {
    const { completeGoogleRedirect } = await import("@/lib/auth/client");
    await completeGoogleRedirect();
  } catch {
    window.dispatchEvent(new Event(OPEN_SIGN_IN));
  } finally {
    try {
      window.sessionStorage.removeItem(GOOGLE_REDIRECT_FLAG);
    } catch {}
  }
}

/** Finishes a sign-up that was waiting for its email link, so coming back from the link needs no second sign-in */
async function finishVerification(): Promise<void> {
  if (!isPending()) return;
  try {
    const { confirmVerified } = await import("@/lib/auth/client");
    await confirmVerified();
  } catch {}
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getSnapshot = () => current;
const getServerSnapshot = () => LOADING;

export function useSession() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (started) return;
    started = true;
    const hint = loadHint();
    if (hint) publish({ status: "ready", user: hint });
    void finishRedirect().then(finishVerification).then(request).then(publish);
  }, []);

  const refresh = useCallback(async () => {
    publish(await request());
  }, []);

  return { state, refresh };
}
