import { idolFileSchema, IDOL_IMPORT, type IdolRow } from "@/lib/validation/idol";

export type IdolParse = { ok: true; rows: IdolRow[] } | { ok: false; error: string };

export function parseIdolImport(text: string): IdolParse {
  if (text.length > IDOL_IMPORT.maxBytes) return { ok: false, error: "The file is too large." };

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: "That is not valid JSON." };
  }

  const parsed = idolFileSchema.safeParse(json);
  if (parsed.success) return { ok: true, rows: parsed.data.idols };

  const issue = parsed.error.issues[0]!;
  const [root, index, ...rest] = issue.path;
  const where =
    root === "idols" && typeof index === "number"
      ? `Row ${index + 1}${rest.length > 0 ? `, ${rest.map(String).join(".")}` : ""}`
      : "File";
  return { ok: false, error: `${where}: ${issue.message}` };
}
