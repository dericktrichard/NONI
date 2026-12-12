import { hasSubcategories, isMediaType } from "@/config/media";
import { SLUG_RE } from "@/lib/firebase/paths";
import { TIER_GROUPS } from "@/config/scales";
import type { Facet } from "@/lib/data/query";
import type { MediaType } from "@/types/character";

export type View = "rows" | "grid";

export interface ExploreState {
  mode: "overview" | "list";
  facet: Facet;
  view: View;
  /** The medium a subcategory belongs to. Only set when the facet is a verse. */
  parent?: MediaType;
}

export interface ExploreTarget {
  media?: MediaType | null;
  tier?: number | null;
  all?: boolean;
  /** A subcategory of `media`, such as a sport */
  verse?: string | null;
}

interface ParamReader {
  get(name: string): string | null;
}

const TIER_PARAM = /^\d{1,2}$/;

export function parseExplore(params: ParamReader): ExploreState {
  const view: View = params.get("view") === "grid" ? "grid" : "rows";
  const media = params.get("media");
  const tier = params.get("tier");
  const verse = params.get("verse");

  if (
    media !== null &&
    isMediaType(media) &&
    hasSubcategories(media) &&
    verse !== null &&
    verse.length <= 80 &&
    SLUG_RE.test(verse)
  ) {
    return { mode: "list", facet: { kind: "verse", verseId: verse }, view, parent: media };
  }
  if (media !== null && isMediaType(media)) {
    return { mode: "list", facet: { kind: "media", media }, view };
  }
  if (tier !== null && TIER_PARAM.test(tier) && Object.hasOwn(TIER_GROUPS, tier)) {
    return { mode: "list", facet: { kind: "tier", group: Number(tier) }, view };
  }
  if (params.get("all") === "1") {
    return { mode: "list", facet: { kind: "all" }, view };
  }
  return { mode: "overview", facet: { kind: "all" }, view };
}

export function exploreHref(target: ExploreTarget, view: View = "rows"): string {
  const params = new URLSearchParams();

  if (target.media) {
    params.set("media", target.media);
    if (target.verse) params.set("verse", target.verse);
  }
  else if (target.tier !== null && target.tier !== undefined)
    params.set("tier", String(target.tier));
  else if (target.all) params.set("all", "1");

  const filtered = [...params.keys()].length > 0;
  if (filtered && view === "grid") params.set("view", "grid");

  const query = params.toString();
  return query ? `/?${query}` : "/";
}

/** The medium chip that stays lit: the medium itself, or the medium a chosen subcategory sits in */
export function parentOf(state: ExploreState): MediaType | null {
  if (state.facet.kind === "media") return state.facet.media;
  if (state.facet.kind === "verse") return state.parent ?? null;
  return null;
}

export function stateHref(state: ExploreState, view: View = state.view): string {
  if (state.mode === "overview") return "/";
  const { facet } = state;
  return exploreHref(
    {
      media: parentOf(state),
      verse: facet.kind === "verse" ? facet.verseId : null,
      tier: facet.kind === "tier" ? facet.group : null,
      all: facet.kind === "all",
    },
    view,
  );
}

export function facetKey(facet: Facet): string {
  switch (facet.kind) {
    case "all":
      return "all";
    case "media":
      return `media:${facet.media}`;
    case "tier":
      return `tier:${facet.group}`;
    case "verse":
      return `verse:${facet.verseId}`;
    case "search":
      return `search:${facet.term}`;
  }
}
