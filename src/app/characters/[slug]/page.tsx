import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CharacterAside } from "@/components/characters/character-aside";
import { CharacterHero } from "@/components/characters/character-hero";
import { PowerProfileCard } from "@/components/characters/power-profile";
import { FeatSection } from "@/components/feats/feat-section";
import { AdminBar } from "@/components/admin/admin-bar";
import { PageTop } from "@/components/layout/page-top";
import { BankPanel } from "@/components/bank/bank-panel";
import { AuraPanel } from "@/components/characters/aura-panel";
import { TopFans } from "@/components/standing/top-fans";
import { fetchCharacterPage } from "@/lib/data/character-page";
import { getAuraSummary } from "@/lib/data/aura";
import { getBank } from "@/lib/data/banks";
import { getTopFans } from "@/lib/data/standing";
import { getVersions } from "@/lib/data/versions";
import { OtherVersions } from "@/components/characters/other-versions";
import { breadcrumbData, jsonLd } from "@/lib/seo/json-ld";
import { siteUrl } from "@/lib/seo/site-url";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

const getPage = cache(fetchCharacterPage);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPage(slug);
  if (!data) return { title: "Not found", robots: { index: false, follow: false } };
  const { character } = data;
  const title = `${character.name} power level (${character.verse}): tier, speed and feats`;
  const description = `${character.name} from ${character.verse}: powerscaling tier ${character.tier}, speed ${character.speed}. Read the cited feats, compare matchups and see how it ranks on NONI.`;
  return {
    title,
    description,
    alternates: { canonical: `/characters/${slug}` },
    openGraph: {
      title,
      description,
      siteName: "NONI",
      type: "website",
      url: `/characters/${slug}`,
    },
    ...(character.draft ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function CharacterPage({ params }: Props) {
  const { slug } = await params;
  const data = await getPage(slug);
  if (!data) notFound();
  const [fans, bank, versions, aura] = await Promise.all([
    getTopFans(slug),
    getBank(slug),
    getVersions(slug, data.character.entity ?? slug),
    getAuraSummary(slug),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbData(siteUrl(), [
              { name: "Explore", path: "/" },
              { name: data.character.name, path: `/characters/${slug}` },
            ]),
          ),
        }}
      />
      <PageTop
        back={{ href: "/", label: "Explore" }}
        trail={[
          { label: "Explore", href: "/" },
          { label: data.character.verse },
          { label: data.character.name },
        ]}
      />

      <AdminBar slug={data.character.id} draft={data.character.draft === true} />

      {data.character.draft ? (
        <p className="border-foreground bg-muted mb-4 border-l-2 p-3 text-sm">
          Draft, not ranked yet. It joins the ranking once its feats are verified.
        </p>
      ) : null}

      {!data.character.draft && data.character.evidence === 0 ? (
        <p className="border-foreground bg-muted mb-4 border-l-2 p-3 text-sm">
          Baseline estimate. No verified feats yet, so this rank comes from an editor
          estimate. Treat it as a starting point and add a feat with proof to improve it.
        </p>
      ) : null}

      <CharacterHero c={data.character} />

      <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="min-w-0">
          <PowerProfileCard profile={data.character.profile} />
          <OtherVersions versions={versions} />
          <FeatSection characterId={data.character.id} initialFeats={data.feats} />
        </div>
        <CharacterAside c={data.character}>
          <AuraPanel slug={slug} name={data.character.name} initial={aura} />
          <TopFans fans={fans} name={data.character.name} />
          <BankPanel slug={slug} name={data.character.name} bank={bank} />
        </CharacterAside>
      </div>
    </div>
  );
}
