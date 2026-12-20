import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PageTop } from "@/components/layout/page-top";
import { LinkList } from "@/components/ranking/link-list";
import { RankingList } from "@/components/ranking/ranking-list";
import { MEDIA_LABELS, MEDIA_TYPES, hasSubcategories, isMediaType } from "@/config/media";
import { fetchCharacters } from "@/lib/data/characters";
import { makePlan } from "@/lib/data/query";
import { fetchSubcategories } from "@/lib/data/subcategories";
import { exploreHref } from "@/lib/explore/params";
import { breadcrumbData, itemListData, jsonLd } from "@/lib/seo/json-ld";
import {
  rankingDescription,
  rankingHeading,
  rankingPath,
  rankingTitle,
} from "@/lib/seo/ranking";
import { siteUrl } from "@/lib/seo/site-url";
import type { MediaType } from "@/types/character";

/** At most 50 reads per medium an hour, however many people or crawlers visit */
export const revalidate = 3600;

const TOP = 50;

type Props = { params: Promise<{ media: string }> };

const getTop = cache(async (media: MediaType) =>
  (await fetchCharacters(makePlan({ kind: "media", media }, TOP, null))).items,
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { media } = await params;
  if (!isMediaType(media)) return { title: "Not found", robots: { index: false, follow: false } };
  const items = await getTop(media);
  const title = rankingTitle(media);
  const description = rankingDescription(media, items.length);
  return {
    title,
    description,
    alternates: { canonical: rankingPath(media) },
    openGraph: { title, description, siteName: "NONI", type: "website", url: rankingPath(media) },
    ...(items.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function RankingPage({ params }: Props) {
  const { media } = await params;
  if (!isMediaType(media)) notFound();
  const [items, groups] = await Promise.all([
    getTop(media),
    hasSubcategories(media) ? fetchSubcategories(media).catch(() => []) : Promise.resolve([]),
  ]);
  const label = MEDIA_LABELS[media];

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbData(siteUrl(), [
              { name: "Explore", path: "/" },
              { name: label, path: rankingPath(media) },
            ]),
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            itemListData(
              siteUrl(),
              items.slice(0, 20).map((c) => ({ name: c.name, path: `/characters/${c.id}` })),
            ),
          ),
        }}
      />
      <PageTop
        back={{ href: "/", label: "Explore" }}
        trail={[{ label: "Explore", href: "/" }, { label }]}
      />

      <p className="eyebrow">{label} / Ranking</p>
      <h1 className="font-display mt-2 text-3xl leading-tight font-semibold tracking-tight sm:text-5xl">
        {rankingHeading(media)}
      </h1>
      <p className="text-muted-foreground mt-3 max-w-2xl text-sm">
        Ranked by powerscaling from cited, community-verified feats. Open any character to read
        the evidence, or{" "}
        <Link href={exploreHref({ media })} className="underline underline-offset-4">
          filter and browse every {label.toLowerCase()} entry
        </Link>
        .
      </p>

      <RankingList items={items} />

      <LinkList
        label="Categories"
        links={groups.map((group) => ({
          href: rankingPath(media, group.id),
          text: group.name,
        }))}
      />
      <LinkList
        label="More rankings"
        links={[
          ...MEDIA_TYPES.filter((type) => type !== media).map((type) => ({
            href: rankingPath(type),
            text: MEDIA_LABELS[type],
          })),
          { href: "/idols", text: "Celebrities" },
        ]}
      />
    </div>
  );
}
