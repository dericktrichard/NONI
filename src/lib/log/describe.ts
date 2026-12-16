import type { LogEntry } from "@/lib/log/entry";

/** "publish-baseline" becomes "Publish baseline" */
export const humanize = (value: string): string => {
  const words = value.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const detail = (entry: LogEntry, key: string): string | null =>
  entry.details.find(([name]) => name === key)?.[1] ?? null;

const plural = (count: string | null, one: string, many: string): string =>
  count === "1" ? `1 ${one}` : `${count ?? "Some"} ${many}`;

/** One plain sentence for a log entry. Kinds that are not listed fall back to "Action · kind". */
export function describeEntry(entry: LogEntry): string {
  const count = detail(entry, "count");
  const name = detail(entry, "name") ?? entry.target;
  const forced = detail(entry, "forced") === "true" ? " (forced)" : "";

  switch (`${entry.type}:${entry.action}`) {
    case "character:import":
      return `Imported ${plural(count, "character", "characters")} as drafts`;
    case "character:publish":
      return `Published ${name ?? "a character"}${forced}`;
    case "character:publish-baseline":
      return `Published ${plural(count, "draft", "drafts")} at once`;
    case "idol:publish":
      return `Published ${plural(count, "idol draft", "idol drafts")}`;
    case "idol:import":
      return `Imported ${plural(count, "idol", "idols")} as drafts`;
    default:
      return `${humanize(entry.action)} · ${humanize(entry.type)}${
        entry.target ? ` · ${entry.target}` : ""
      }`;
  }
}
