import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PageTop } from "@/components/layout/page-top";
import { LinkList } from "@/components/ranking/link-list";
import { RankingList } from "@/components/ranking/ranking-list";
import { MEDIA_LABELS, hasSubcategories, isMediaType } from "@/config/media";
import { fetchCharacters } from "@/lib/data/characters";
import { makePlan } from "@/lib/data/query";
import { fetchSubcategories } from "@/lib/data/subcategories";
import { SLUG_RE } from "@/lib/firebase/paths";
import { exploreHref } from "@/lib/explore/params";
import { breadcrumbData, itemListData, jsonLd } from "@/lib/seo/json-ld";
import {
  rankingPath,
  sportDescription,
  sportHeading,
  sportTitle,
} from "@/lib/seo/ranking";
import { siteUrl } from "@/lib/seo/site-url";
import type { MediaType } from "@/types/character";

/** At most 50 reads per category an hour, however many people or crawlers visit */
export const revalidate = 3600;

const TOP = 50;

type Props = { params: Promise<{ media: string; verse: string }> };

const getGroups = cache((media: MediaType) => fetchSubcategories(media));

const getTop = cache(async (verseId: string) =>
  (await fetchCharacters(makePlan({ kind: "verse", verseId }, TOP, null))).items,
);

/** Only a real category of a medium that has them. Throws, never 404s, if the list cannot be read. */
async function resolve(params: Props["params"]) {
  const { media, verse } = await params;
  if (!isMediaType(media) || !hasSubcategories(media)) return null;
  if (verse.length > 80 || !SLUG_RE.test(verse)) return null;
  const groups = await getGroups(media);
  const group = groups.find((entry) => entry.id === verse);
  return group ? { media, group, groups } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await resolve(params);
  if (!found) return { title: "Not found", robots: { index: false, follow: false } };
  const items = await getTop(found.group.id);
  const path = rankingPath(found.media, found.group.id);
  const title = sportTitle(found.group.name);
  const description = sportDescription(found.group.name, items.length);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, siteName: "NONI", type: "website", url: path },
    ...(items.length === 0 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function SportRankingPage({ params }: Props) {
  const found = await resolve(params);
  if (!found) notFound();
  const { media, group, groups } = found;
  const items = await getTop(group.id);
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
              { name: group.name, path: rankingPath(media, group.id) },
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
        back={{ href: rankingPath(media), label }}
        trail={[
          { label: "Explore", href: "/" },
          { label, href: rankingPath(media) },
          { label: group.name },
        ]}
      />

      <p className="eyebrow">
        {label} / {group.name}
      </p>
      <h1 className="font-display mt-2 text-3xl leading-tight font-semibold tracking-tight sm:text-5xl">
        {sportHeading(group.name)}
      </h1>
      <p className="text-muted-foreground mt-3 max-w-2xl text-sm">
        Ranked by powerscaling from cited, community-verified feats. Open anyone to read the
        evidence, or{" "}
        <Link
          href={exploreHref({ media, verse: group.id })}
          className="underline underline-offset-4"
        >
          filter and browse every {group.name} entry
        </Link>
        .
      </p>

      <RankingList items={items} />

      <LinkList
        label={`Other ${label.toLowerCase()} categories`}
        links={[
          { href: rankingPath(media), text: `All ${label.toLowerCase()}` },
          ...groups
            .filter((entry) => entry.id !== group.id)
            .map((entry) => ({ href: rankingPath(media, entry.id), text: entry.name })),
        ]}
      />
    </div>
  );
}
