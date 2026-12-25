import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { OwnFeat } from "@/lib/data/activity";

const LABELS: Record<string, string> = {
  verified: "Verified",
  pending: "Pending",
  rejected: "Rejected",
};

export function OwnFeats({ feats }: { feats: OwnFeat[] }) {
  if (feats.length === 0) {
    return (
      <p className="text-muted-foreground border p-4 text-sm">
        No feats yet. Open a character and use Submit a feat.
      </p>
    );
  }

  return (
    <>
      <p className="eyebrow mb-3">Only you see this</p>
      <ul className="divide-y border">
        {feats.map((feat) => (
          <li key={feat.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
            <Badge variant={feat.status === "verified" ? "accent" : "outline"}>
              {LABELS[feat.status] ?? feat.status}
            </Badge>
            <div className="min-w-0 flex-1">
              <Link
                href={`/characters/${feat.characterId}`}
                className="font-medium underline underline-offset-4"
              >
                {feat.title}
              </Link>
              <p className="eyebrow mt-1 truncate">
                {feat.characterName} / {feat.createdAt}
              </p>
            </div>
            <span className="tabular text-sm">
              {feat.netScore > 0 ? `+${feat.netScore}` : feat.netScore}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
