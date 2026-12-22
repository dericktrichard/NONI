"use client";

import { Fragment } from "react";
import { usePlus } from "@/hooks/use-plus";
import { useSession } from "@/hooks/use-session";
import { orderRails, pinLimit } from "@/lib/home/pins";

/** Puts a signed-in reader's pinned rails first. Everyone else sees the usual order. */
export function PinnedRails({
  rails,
}: {
  rails: { id: string; node: React.ReactNode }[];
}) {
  const { state } = useSession();
  const pins = state.status === "ready" ? (state.user?.pins ?? []) : [];
  const limit = pinLimit(usePlus());

  return (
    <>
      {orderRails(rails, pins, limit).map((rail) => (
        <Fragment key={rail.id}>{rail.node}</Fragment>
      ))}
    </>
  );
}
