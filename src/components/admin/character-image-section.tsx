import { CharacterImageItem } from "@/components/admin/character-image-item";
import { SectionLabel } from "@/components/profile/section-label";
import type { ReportedCharacterImage } from "@/lib/data/character-image-reports";

export function CharacterImageSection({ items }: { items: ReportedCharacterImage[] }) {
  return (
    <section aria-label="Reported character images" className="mt-10">
      <SectionLabel title="Reported character images" aside={`${items.length} open`} />
      {items.length === 0 ? (
        <p className="text-muted-foreground mt-4 border p-4 text-sm">No open reports.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.slug}>
              <CharacterImageItem item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
