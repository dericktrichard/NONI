"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/hooks/use-session";

/** The signed-in player's Glaze balance. Nothing is asked of the server for a visitor who is not signed in. */
export function useGlaze() {
  const { state } = useSession();
  const signedIn = state.status === "ready" && state.user !== null;
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    fetch("/api/glaze", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (live && typeof data?.balance === "number") setBalance(data.balance);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [signedIn]);

  return [signedIn ? balance : null, setBalance] as const;
}
