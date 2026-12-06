import { SubmissionItem } from "@/components/admin/submission-item";
import { SectionLabel } from "@/components/profile/section-label";
import type { PendingSubmission } from "@/lib/data/image-submissions";

export function SubmissionSection({ items }: { items: PendingSubmission[] }) {
  return (
    <section aria-label="Suggested images">
      <SectionLabel title="Suggested images" aside={`${items.length} waiting`} />
      {items.length === 0 ? (
        <p className="text-muted-foreground mt-4 border p-4 text-sm">Nothing waiting.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={`${item.slug}/${item.uid}`}>
              <SubmissionItem item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
