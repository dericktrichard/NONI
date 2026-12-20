import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FavouriteButton } from "@/components/characters/favourite-button";
import { Portrait } from "@/components/characters/portrait";
import { IdolTierBadge } from "@/components/idols/tier-badge";
import { ReachTable } from "@/components/idols/reach-table";
import { PageTop } from "@/components/layout/page-top";
import { ShareButton } from "@/components/share/share-button";
import { IdolAdminBar } from "@/components/admin/idol-admin-bar";
import { DoubtButton } from "@/components/idols/doubt-button";
import { DOUBT, doubtPenalty } from "@/lib/belief/doubt";
import { formatAudience } from "@/lib/belief/view";
import { getDoubtCount } from "@/lib/data/idol-doubts";
import { fetchIdol } from "@/lib/data/idols";
import { breadcrumbData, idolData, jsonLd } from "@/lib/seo/json-ld";
import { siteUrl } from "@/lib/seo/site-url";
import { pad2 } from "@/lib/utils";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

const getIdol = cache(fetchIdol);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const idol = await getIdol(slug);
  if (!idol) return { title: "Not found", robots: { index: false, follow: false } };
  const title = `${idol.name}: audience, reach and ranking`;
  const description = `${idol.name} (${idol.categoryName}) is ${idol.tier} tier on NONI with about ${formatAudience(idol.audience)} believers. See the audience numbers and how they rank among celebrities and creators.`;
  return {
    title,
    description,
    alternates: { canonical: `/idols/${slug}` },
    openGraph: { title, description, siteName: "NONI", type: "website", url: `/idols/${slug}` },
  };
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-background p-4">
      <dt className="eyebrow">{label}</dt>
      <dd className="font-display mt-1 text-2xl leading-tight font-semibold tabular-nums wrap-break-word">
        {children}
      </dd>
    </div>
  );
}

export default async function IdolPage({ params }: Props) {
  const { slug } = await params;
  const idol = await getIdol(slug);
  if (!idol) notFound();
  const doubts = await getDoubtCount(slug);
  const penalty = doubtPenalty(idol.points + idol.bonus, idol.favourites, doubts);

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbData(siteUrl(), [
              { name: "Idols", path: "/idols" },
              { name: idol.name, path: `/idols/${slug}` },
            ]),
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(idolData(siteUrl(), idol)) }}
      />
      <PageTop
        back={{ href: "/idols", label: "Idols" }}
        trail={[
          { label: "Idols", href: "/idols" },
          {
            label: idol.categoryName,
            href: idol.categoryId ? `/idols/category/${idol.categoryId}` : undefined,
          },
          { label: idol.name },
        ]}
      />

      <IdolAdminBar slug={idol.id} />

      <section className="grid grid-cols-[6.5rem_1fr] gap-4 sm:grid-cols-[11rem_1fr] sm:gap-8">
        <div>
          <Portrait
            name={idol.name}
            src={idol.imageUrl}
            sizes="176px"
            priority
            className="aspect-2/3 w-full"
          />
          {idol.imageCredit ? (
            <p className="eyebrow mt-2 wrap-break-word">
              Image: {idol.imageCredit}
              {idol.imageSource ? (
                <>
                  {" "}
                  <a
                    href={idol.imageSource}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="underline underline-offset-4"
                  >
                    Source
                  </a>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col">
          <p className="eyebrow">{idol.categoryName} / Idols</p>
          <h1 className="font-display mt-2 text-3xl leading-[0.95] font-semibold tracking-tight sm:text-6xl">
            {idol.name}
          </h1>
          {idol.aliases.length > 0 ? (
            <p className="text-muted-foreground mt-3 text-sm">Also known as {idol.aliases.join(", ")}</p>
          ) : null}
          {idol.summary ? <p className="mt-3 max-w-xl text-sm">{idol.summary}</p> : null}
          <div className="mt-5 flex flex-wrap items-start gap-2 sm:mt-auto sm:pt-5">
            <FavouriteButton characterId={idol.id} endpoint="/api/idols/favourite" />
            <DoubtButton slug={idol.id} />
            <ShareButton
              title={`${idol.name} on NONI`}
              text={`${idol.name} is ranked #${idol.rank} among idols on NONI.`}
              className="btn btn-line btn-sm"
            />
          </div>
        </div>
      </section>

      <dl className="bg-border mt-6 grid grid-cols-2 gap-px border sm:grid-cols-4">
        <Stat label="Rank">{pad2(idol.rank)}</Stat>
        <Stat label="Belief">{idol.score.toLocaleString("en-US")}</Stat>
        <Stat label="Tier">
          <IdolTierBadge tier={idol.tier} index={idol.tierIndex} />
        </Stat>
        <Stat label="Believers">{formatAudience(idol.audience)}</Stat>
      </dl>

      <section className="mt-10" aria-label="Where the numbers come from">
        <h2 className="font-display text-xl font-semibold">Where the numbers come from</h2>
        <div className="mt-4">
          <ReachTable reach={idol.reach} />
        </div>
        <p className="text-muted-foreground mt-3 text-sm">
          {idol.points.toLocaleString("en-US")} points from audience
          {idol.bonus > 0 ? `, plus ${idol.bonus} from NONI favourites` : ""}.
        </p>
      </section>

      <section className="mt-10" aria-label="Doubt">
        <h2 className="font-display text-xl font-semibold">Doubt</h2>
        <p className="text-muted-foreground mt-2 max-w-2xl text-sm">
          Players can doubt an idol. It is the opposite of belief, and it can lower the score by
          at most {Math.round(DOUBT.cap * 100)}%, so it can never erase a real audience.{" "}
          {doubts === 0
            ? "Nobody has doubted this idol yet."
            : `${doubts} ${doubts === 1 ? "player doubts" : "players doubt"} ${idol.name}${penalty > 0 ? `, which takes about ${penalty.toLocaleString("en-US")} points off belief` : ""}.`}{" "}
          Doubt is counted at the daily recount, and it has no comments, only a count.
        </p>
        <p className="text-muted-foreground mt-2 max-w-2xl text-xs">
          The idea of belief that fear can weaken is inspired by the trust and fear values in the
          donghua To Be Hero X. NONI is not affiliated with it.
        </p>
      </section>

      <p className="text-muted-foreground mt-10 max-w-2xl text-sm">
        These are public audience counts read from the sources above on the dates shown.
        Belief is an entertainment ranking of popularity. It is not a statement about the
        person.
      </p>
    </div>
  );
}
