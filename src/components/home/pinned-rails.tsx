"use client";

import { Fragment } from "react";
import { useSession } from "@/hooks/use-session";
import { orderRails } from "@/lib/home/pins";

/** Puts a signed-in reader's pinned rails first. Everyone else sees the usual order. */
export function PinnedRails({
  rails,
}: {
  rails: { id: string; node: React.ReactNode }[];
}) {
  const { state } = useSession();
  const pins = state.status === "ready" ? (state.user?.pins ?? []) : [];

  return (
    <>
      {orderRails(rails, pins).map((rail) => (
        <Fragment key={rail.id}>{rail.node}</Fragment>
      ))}
    </>
  );
}
