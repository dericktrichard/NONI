/** JSON for a script tag. "<" is escaped so the content can never close the tag early. */
export const jsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");

export const websiteData = (base: string) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "NONI",
  url: base,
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
