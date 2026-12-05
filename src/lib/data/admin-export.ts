import "server-only";
import type { Firestore } from "firebase-admin/firestore";
import { COL } from "@/lib/firebase/paths";
import type { SheetAbility, SheetCharacter } from "@/lib/xlsx/character-sheet";

/** Far above the roster. A bigger roster needs a paged export. */
const LIMIT = 5000;
const FIELDS = [
  "name",
  "aliases",
  "verseName",
  "media",
  "entity",
  "continuity",
  "tags",
  "seed",
  "profile",
  "draft",
  "rank",
  "imageUrl",
  "imageCredit",
] as const;

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

function abilities(value: unknown): SheetAbility[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const { kind, power } = (item ?? {}) as { kind?: unknown; power?: unknown };
    return typeof kind === "string" && typeof power === "string" ? [{ kind, power }] : [];
  });
}

/** Every character with its admin-only code, in code order. Codes come from a server-only collection. */
export async function loadSheetRows(db: Firestore): Promise<SheetCharacter[]> {
  const [characters, codes] = await Promise.all([
    db.collection(COL.characters).select(...FIELDS).limit(LIMIT).get(),
    db.collection(COL.codes).select("slug").limit(LIMIT).get(),
  ]);
  const codeOf = new Map(codes.docs.map((doc) => [String(doc.get("slug")), doc.id]));

  return characters.docs
    .map((doc): SheetCharacter => {
      const power = (doc.get("seed") ?? doc.get("profile") ?? {}) as Record<string, unknown>;
      const entity = text(doc.get("entity"));
      const dimension = power.dimension;
      const rank = doc.get("rank");
      return {
        code: codeOf.get(doc.id) ?? "",
        slug: doc.id,
        name: text(doc.get("name")),
        verse: text(doc.get("verseName")),
        media: text(doc.get("media")),
        entity: entity === doc.id ? "" : entity,
        continuity: text(doc.get("continuity")),
        attackPotency: text(power.attackPotency),
        durability: text(power.durability),
        speed: text(power.speed),
        dimension: typeof dimension === "number" ? dimension : null,
        aliases: strings(doc.get("aliases")),
        tags: strings(doc.get("tags")),
        hax: abilities(power.hax),
        resistances: abilities(power.resistances),
        status: doc.get("draft") === true ? "draft" : "published",
        rank: typeof rank === "number" ? rank : null,
        imageCredit: text(doc.get("imageCredit")),
        hasImage: text(doc.get("imageUrl")) !== "",
      };
    })
    .sort((a, b) => (a.code || "~").localeCompare(b.code || "~") || a.slug.localeCompare(b.slug));
}
