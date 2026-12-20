import type { Metadata } from "next";
import { IdolBoard } from "@/components/idols/idol-board";
import { TIERS } from "@/lib/belief/rules";
import { formatAudience } from "@/lib/belief/view";
import { fetchIdolBoard } from "@/lib/data/idols";
import { LinkList } from "@/components/ranking/link-list";
import { groupSubcategories } from "@/lib/explore/subcategories";
import { itemListData, jsonLd } from "@/lib/seo/json-ld";
import { idolCategoryPath } from "@/lib/seo/ranking";
import { siteUrl } from "@/lib/seo/site-url";

/** One read per ranked idol, at most once an hour. Publishing and the daily recount refresh it at once. */
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Celebrity rankings: singers, creators and athletes",
  description:
    "Celebrity and creator rankings by belief: singers, YouTubers, TikTokers, athletes and more, ranked from public audience numbers.",
  alternates: { canonical: "/idols" },
};

export default async function IdolsPage() {
  const items = await fetchIdolBoard();
  const categories = groupSubcategories(
    items.map((idol) => ({ verseId: idol.categoryId, verseName: idol.categoryName })),
  ).filter((category) => category.id);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            itemListData(
              siteUrl(),
              items.slice(0, 20).map((idol) => ({ name: idol.name, path: `/idols/${idol.id}` })),
            ),
          ),
        }}
      />
      <IdolBoard items={items}>
      <LinkList
        label="Rankings by category"
        links={categories.map((category) => ({
          href: idolCategoryPath(category.id),
          text: category.name,
        }))}
      />
      <section className="mt-16 border-t pt-6" aria-label="How belief works">
        <h1 className="font-display text-xl font-semibold">How idols are ranked</h1>
        <p className="text-muted-foreground mt-3 max-w-2xl text-sm">
          Idols are not fighters. Their power is belief: the more people follow them, the
          stronger they are. They are ranked only against each other, from public audience
          numbers.
        </p>
        <ul className="text-muted-foreground mt-3 max-w-2xl list-disc space-y-1 pl-5 text-sm">
          <li>
            Audience is the biggest platform in full plus a quarter of the others, because
            the same fan often follows on several.
          </li>
          <li>Every tenfold in audience adds 1,000 points.</li>
          <li>
            NONI favourites add a small bonus of up to 300 points, so readers cannot lift an
            idol past a far bigger one.
          </li>
          <li>
            Tiers start at:{" "}
            {TIERS.map((tier) =>
              tier.from === 0
                ? `${tier.name}`
                : `${tier.name} ${formatAudience(Math.round(10 ** (tier.from / 1000)))}`,
            ).join(", ")}
            .
          </li>
        </ul>
      </section>
      </IdolBoard>
    </>
  );
}
