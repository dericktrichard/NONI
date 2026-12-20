import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { IdolTierBadge } from "@/components/idols/tier-badge";
import { PageTop } from "@/components/layout/page-top";
import { LinkList } from "@/components/ranking/link-list";
import { formatAudience } from "@/lib/belief/view";
import { fetchIdolCategories, fetchIdolCategory } from "@/lib/data/idol-categories";
import { breadcrumbData, itemListData, jsonLd } from "@/lib/seo/json-ld";
import {
  idolCategoryDescription,
  idolCategoryPath,
  idolCategoryTitle,
} from "@/lib/seo/ranking";
import { siteUrl } from "@/lib/seo/site-url";
import { pad2 } from "@/lib/utils";

/** The idol board is read at most once every ten minutes per server, whatever the number of pages */
export const revalidate = 3600;

type Props = { params: Promise<{ category: string }> };

const getCategory = cache(fetchIdolCategory);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const found = await getCategory(category);
  if (!found) return { title: "Not found", robots: { index: false, follow: false } };
  const title = idolCategoryTitle(found.name);
  const description = idolCategoryDescription(found.name, found.items.length);
  const path = idolCategoryPath(category);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, siteName: "NONI", type: "website", url: path },
  };
}

export default async function IdolCategoryPage({ params }: Props) {
  const { category } = await params;
  const found = await getCategory(category);
  if (!found) notFound();
  const categories = await fetchIdolCategories();
  const top = found.items.slice(0, 50);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbData(siteUrl(), [
              { name: "Idols", path: "/idols" },
              { name: found.name, path: idolCategoryPath(category) },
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
              top.slice(0, 20).map((idol) => ({ name: idol.name, path: `/idols/${idol.id}` })),
            ),
          ),
        }}
      />
      <PageTop
        back={{ href: "/idols", label: "Idols" }}
        trail={[{ label: "Idols", href: "/idols" }, { label: found.name }]}
      />

      <p className="eyebrow">Idols / {found.name}</p>
      <h1 className="font-display mt-2 text-3xl leading-tight font-semibold tracking-tight sm:text-5xl">
        Top {found.name}
      </h1>
      <p className="text-muted-foreground mt-3 max-w-2xl text-sm">
        Ranked by belief, which comes from public audience numbers. Open anyone to see where
        their numbers come from, or see{" "}
        <Link href="/idols" className="underline underline-offset-4">
          every idol ranked together
        </Link>
        .
      </p>

      <ol className="mt-8 border-t">
        {top.map((idol, index) => (
          <li key={idol.id}>
            <Link href={`/idols/${idol.id}`} className="group flex items-center gap-3 border-b py-3">
              <span className="font-display w-8 shrink-0 text-sm font-semibold tabular-nums">
                {pad2(index + 1)}
              </span>
              <span className="font-display min-w-0 flex-1 truncate font-semibold underline-offset-4 group-hover:underline">
                {idol.name}
              </span>
              <IdolTierBadge tier={idol.tier} index={idol.tierIndex} />
              <span className="tabular w-16 shrink-0 text-right text-sm font-semibold">
                {formatAudience(idol.audience)}
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <LinkList
        label="Other idol categories"
        links={[
          { href: "/idols", text: "All idols" },
          ...categories
            .filter((entry) => entry.id !== category)
            .map((entry) => ({ href: idolCategoryPath(entry.id), text: entry.name })),
        ]}
      />
    </div>
  );
}
