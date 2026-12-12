import { Badge } from "@/components/ui/badge";

/** Icon and above get the accent fill, like the top power tiers */
export function IdolTierBadge({ tier, index }: { tier: string; index: number }) {
  return <Badge variant={index >= 5 ? "accent" : index >= 2 ? "outline" : "default"}>{tier}</Badge>;
}
