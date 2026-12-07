"use client";

import { useSession } from "@/hooks/use-session";

/** Plus status comes with the session answer, so there is no second request after sign-in */
export function usePlus(): boolean {
  const { state } = useSession();
  return state.status === "ready" && state.user?.plus === true;
}
