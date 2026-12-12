import { PLATFORM_LABELS, type Reach } from "@/lib/belief/rules";

/** Every public number behind a score, with where it was read and when */
export function ReachTable({ reach }: { reach: readonly Reach[] }) {
  return (
    <ul className="divide-y border">
      {reach.map((item) => (
        <li key={item.platform} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm">
          <span className="min-w-0 flex-1 font-medium">{PLATFORM_LABELS[item.platform]}</span>
          <span className="tabular font-display text-lg font-semibold">
            {item.count.toLocaleString("en-US")}
          </span>
          <span className="eyebrow">
            As of {item.asOf}{" "}
            <a
              href={item.source}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline underline-offset-4"
            >
              Source
            </a>
          </span>
        </li>
      ))}
    </ul>
  );
}
