import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { TierBadge } from "@/components/characters/tier-badge";
import { PageTop } from "@/components/layout/page-top";
import { MEDIA_LABELS, MEDIA_TYPES, isMediaType } from "@/config/media";
import { fetchCharacters } from "@/lib/data/characters";
import { makePlan } from "@/lib/data/query";
import { exploreHref } from "@/lib/explore/params";
import { breadcrumbData, itemListData, jsonLd } from "@/lib/seo/json-ld";
import {
  rankingDescription,
  rankingHeading,
  rankingPath,
  rankingTitle,
} from "@/lib/seo/ranking";
import { siteUrl } from "@/lib/seo/site-url";
import { formatScore, pad2 } from "@/lib/utils";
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
  const items = await getTop(media);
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

      {items.length === 0 ? (
        <p className="mt-10 text-sm">No characters here yet.</p>
      ) : (
        <ol className="mt-8 border-t">
          {items.map((c, index) => (
            <li key={c.id}>
              <Link
                href={`/characters/${c.id}`}
                className="group flex items-center gap-3 border-b py-3"
              >
                <span className="font-display w-8 shrink-0 text-sm font-semibold tabular-nums">
                  {pad2(index + 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-display block truncate font-semibold underline-offset-4 group-hover:underline">
                    {c.name}
                  </span>
                  <span className="eyebrow block truncate">{c.verse}</span>
                </span>
                <span className="text-muted-foreground hidden w-40 truncate text-sm sm:block">
                  {c.speed}
                </span>
                <TierBadge tier={c.tier} />
                <span className="tabular w-16 shrink-0 text-right text-sm font-semibold">
                  {formatScore(c.score)}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}

      <nav aria-label="Other rankings" className="mt-12 border-t pt-6">
        <p className="eyebrow">More rankings</p>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {MEDIA_TYPES.filter((type) => type !== media).map((type) => (
            <li key={type}>
              <Link href={rankingPath(type)} className="underline underline-offset-4">
                {MEDIA_LABELS[type]}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/idols" className="underline underline-offset-4">
              Celebrities
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}
