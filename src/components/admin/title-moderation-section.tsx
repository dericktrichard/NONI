import { TitleQueueItem } from "@/components/admin/title-queue-item";
import { SectionLabel } from "@/components/profile/section-label";
import type { ReportedTitle } from "@/lib/data/title-moderation";

export function TitleModerationSection({ items }: { items: ReportedTitle[] }) {
  return (
    <section aria-label="Reported titles">
      <SectionLabel title="Reported titles" aside={`${items.length} open`} />
      {items.length === 0 ? (
        <p className="text-muted-foreground mt-4 border p-4 text-sm">No open reports.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.uid}>
              <TitleQueueItem item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
