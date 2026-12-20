import Link from "next/link";

/** A labelled row of plain links to other ranking pages */
export function LinkList({
  label,
  links,
}: {
  label: string;
  links: ReadonlyArray<{ href: string; text: string }>;
}) {
  if (links.length === 0) return null;
  return (
    <nav aria-label={label} className="mt-12 border-t pt-6">
      <p className="eyebrow">{label}</p>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="underline underline-offset-4">
              {link.text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
