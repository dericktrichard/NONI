import { titleLabel } from "@/lib/flair/rules";
import type { Look } from "@/lib/profile/look";

/** The title line a player has equipped, shown on the handle line after the marks */
export function ProfileTitle({ look }: { look: Look }) {
  const label = look.customTitle ?? titleLabel(look.title);
  return label ? <span className="eyebrow">{label}</span> : null;
}
