import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ZOD = /^import (?!type)[^\n]*from "zod(\/[^"]*)?";/m;
const MARK = "@/lib/validation/jitless";

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

describe("zod in the browser", () => {
  it("is switched to its plain parser before any schema is made", () => {
    const missing = sources("src").filter((file) => {
      const text = readFileSync(file, "utf8");
      return ZOD.test(text) && !text.includes(MARK) && !file.endsWith("jitless.ts");
    });
    expect(missing).toEqual([]);
  });
});
