/** JSON for a script tag. "<" is escaped so the content can never close the tag early. */
export const jsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");

export const websiteData = (base: string) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "NONI",
  url: base,
});

/** Real public people, from public audience numbers. Only fields NONI actually holds are included. */
export const idolData = (
  base: string,
  idol: {
    id: string;
    name: string;
    aliases: readonly string[];
    summary: string;
    imageUrl: string | null;
  },
) => ({
  "@context": "https://schema.org",
  "@type": "Person",
  name: idol.name,
  url: `${base}/idols/${idol.id}`,
  ...(idol.aliases.length > 0 ? { alternateName: [...idol.aliases] } : {}),
  ...(idol.summary ? { description: idol.summary } : {}),
  ...(idol.imageUrl ? { image: idol.imageUrl } : {}),
});

export const itemListData = (
  base: string,
  items: ReadonlyArray<{ name: string; path: string }>,
) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    url: base + item.path,
  })),
});

export const breadcrumbData = (
  base: string,
  items: ReadonlyArray<{ name: string; path: string }>,
) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: base + item.path,
  })),
});
