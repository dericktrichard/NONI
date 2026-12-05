import { codeFromFilename } from "@/lib/codes/format";

export interface PlannedFile {
  name: string;
  code: string | null;
  problem: string | null;
}

/** Matches each file to a character code by its name. A code used twice is flagged, and only the first file counts. */
export function planFiles(names: readonly string[]): PlannedFile[] {
  const seen = new Set<string>();
  return names.map((name) => {
    const code = codeFromFilename(name);
    if (!code) return { name, code: null, problem: "Name the file after a code, like CA0001.jpg" };
    if (seen.has(code)) return { name, code, problem: "Another file in this batch has the same code" };
    seen.add(code);
    return { name, code, problem: null };
  });
}

/** The size that fits inside the box without enlarging, keeping the proportions */
export function fitInside(width: number, height: number, maxWidth: number, maxHeight: number) {
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
