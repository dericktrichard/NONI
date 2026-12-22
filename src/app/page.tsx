import type { Metadata } from "next";
import { Suspense } from "react";
import { MEDIA_TYPES } from "@/config/media";
import { Explore } from "@/components/characters/explore";
import { GuestStrip } from "@/components/home/guest-strip";
import { HomeHero } from "@/components/home/home-hero";
import { LiveStrip } from "@/components/home/live-strip";
import { PinnedRails } from "@/components/home/pinned-rails";
import { RailSection } from "@/components/home/rail";
import { IdolRailCard } from "@/components/home/idol-rail-card";
import { RailCard, RailMore } from "@/components/home/rail-card";
import { fetchCharacters } from "@/lib/data/characters";
import { getBankPage } from "@/lib/data/banks";
import { getFanPage } from "@/lib/data/fan-groups";
import { fetchIdolBoard } from "@/lib/data/idols";
import { getBoard } from "@/lib/data/standing";
import { DEFAULT_PLAN, PAGE, makePlan } from "@/lib/data/query";
import { fetchNotice } from "@/lib/data/site-notice";
import { fetchHero } from "@/lib/data/site-settings";
import type { CharacterPage } from "@/lib/data/summary";
import { IDOLS_RAIL } from "@/lib/home/pins";
import { buildRails } from "@/lib/home/rails";
import { currentDay, pickPair } from "@/lib/matchup/daily";

/**
 * One query of the top 60 feeds the hero pair, every rail and the first page of the full list.
 * Cached thirty minutes: about 180 reads per refresh, so roughly 9k reads a day however many people visit.
 */
export const revalidate = 1800;

/** Said outright: the layout's relative canonical turns into "/index" on the home page, an address that does not exist */
export const metadata: Metadata = { alternates: { canonical: "/" } };

const POOL_SIZE = 60;
const RAIL_SIZE = 12;

export default async function Home() {
  const [pool, hero, glaze, champions, fans, banks, notice, idols, mediaLists] =
    await Promise.all([
      fetchCharacters({ ...DEFAULT_PLAN, limit: POOL_SIZE, fetch: POOL_SIZE + 1 }),
      fetchHero(),
      getBoard("glaze", 3),
      getBoard("champions", 3),
      getFanPage(0, 1),
      getBankPage("all", 0, 3),
      fetchNotice(),
      fetchIdolBoard(RAIL_SIZE),
      Promise.all(
        MEDIA_TYPES.map((type) =>
          fetchCharacters(makePlan({ kind: "media", media: type }, RAIL_SIZE, null)),
        ),
      ),
    ]);

  const items = pool.items;
  const pair = pickPair(items, currentDay());
  const rails = buildRails(items, {
    limit: RAIL_SIZE,
    media: Object.fromEntries(MEDIA_TYPES.map((type, i) => [type, mediaLists[i].items])),
  });

  const initial: CharacterPage = {
    items: items.slice(0, PAGE.default),
    next: items.length > PAGE.default || pool.next !== null ? PAGE.default : null,
  };

  const heroNode = (
    <>
      <HomeHero hero={hero} cycle={items.slice(0, 3)} pair={pair} notice={notice} />
      <div className="mx-auto max-w-6xl px-4 pb-2">
        <LiveStrip
          initial={{
            glaze,
            champions,
            fan: fans.items[0] ?? null,
            banks: banks.items,
          }}
        />
      </div>
    </>
  );

  const overviewNode = (
    <>
      <GuestStrip />
      <PinnedRails
        rails={[
          ...rails.map((rail) => ({
            id: rail.id,
            node: (
              <RailSection
                railId={rail.id}
                eyebrow={rail.eyebrow}
                title={rail.title}
                href={rail.href}
              >
                {rail.items.map(({ c, position }) => (
                  <RailCard key={c.id} c={c} position={position} />
                ))}
                <RailMore
                  images={rail.items
                    .slice(0, 4)
                    .flatMap(({ c }) =>
                      c.imageUrl ? [{ src: c.imageUrl, name: c.name }] : [],
                    )}
                  href={rail.href}
                  label={rail.id === "top" ? "Full ranking" : `All ${rail.title}`}
                />
              </RailSection>
            ),
          })),
          ...(idols.length >= 2
            ? [
                {
                  id: IDOLS_RAIL,
                  node: (
                    <RailSection
                      railId={IDOLS_RAIL}
                      eyebrow="By category"
                      title="Idols"
                      href="/idols"
                    >
                      {idols.map((item) => (
                        <IdolRailCard key={item.id} item={item} />
                      ))}
                      <RailMore
                        images={idols
                          .slice(0, 4)
                          .flatMap((item) =>
                            item.imageUrl ? [{ src: item.imageUrl, name: item.name }] : [],
                          )}
                        href="/idols"
                        label="All Idols"
                      />
                    </RailSection>
                  ),
                },
              ]
            : []),
        ]}
      />
    </>
  );

  return (
    <Suspense
      fallback={
        <>
          {heroNode}
          <div className="mx-auto max-w-6xl px-4 pt-6 pb-24">{overviewNode}</div>
        </>
      }
    >
      <Explore hero={heroNode} overview={overviewNode} initial={initial} />
    </Suspense>
  );
}
