import type { Metadata } from "next";
import { BoardTabs } from "@/components/standing/board-tabs";
import { getBoard } from "@/lib/data/standing";

/** Only the first tab is read here (about 50 reads). The others load when opened, from small cached endpoints. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Leaderboard",
  description:
    "Top Glaze, weekly climbers, tournament champions, the biggest fans and new lists.",
};

export default async function LeaderboardPage() {
  const glaze = await getBoard("glaze");

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-16 sm:pt-8">
      <BoardTabs glaze={glaze} />
    </div>
  );
}
