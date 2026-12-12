import { describe, expect, it } from "vitest";
import { collectKeys, findOrphans, keysIn, parseList } from "@/lib/storage/orphans";

const hash = "0123456789abcdef0123";
const character = `characters/goku/${hash}.webp`;
const avatar = `users/u_1/avatar/${hash}.webp`;

describe("keysIn", () => {
  it("finds stored image keys inside addresses and ignores everything else", () => {
    const text = `https://cdn.example/${character} and https://cdn.example/${avatar} and https://x.test/a.webp`;
    expect(keysIn(text)).toEqual([character, avatar]);
    expect(keysIn("nothing here")).toEqual([]);
  });
});

describe("collectKeys", () => {
  it("reads nested plain values and skips other objects", () => {
    const found = new Set<string>();
    collectKeys({ a: [{ b: `https://cdn/${character}` }], c: new Date(), d: 5 }, found);
    expect([...found]).toEqual([character]);
  });
});

describe("findOrphans", () => {
  const day = 86_400_000;
  const objects = [
    { key: character, modified: 0, size: 1 },
    { key: avatar, modified: 0, size: 1 },
    { key: `characters/naruto/${hash}.webp`, modified: 9 * day, size: 1 },
  ];

  it("keeps referenced files and files younger than the minimum age", () => {
    const orphans = findOrphans(objects, new Set([character]), 10 * day, day * 2);
    expect(orphans.map((item) => item.key)).toEqual([avatar]);
  });
});

describe("parseList", () => {
  const page = (extra: string) =>
    `<ListBucketResult><Contents><Key>${character}</Key><LastModified>2026-12-01T00:00:00.000Z</LastModified><Size>120</Size></Contents>${extra}</ListBucketResult>`;

  it("reads objects and the next token", () => {
    const parsed = parseList(
      page("<IsTruncated>true</IsTruncated><NextContinuationToken>a&amp;b</NextContinuationToken>"),
    );
    expect(parsed.objects).toEqual([
      { key: character, modified: Date.parse("2026-12-01T00:00:00.000Z"), size: 120 },
    ]);
    expect(parsed.next).toBe("a&b");
  });

  it("has no next token on the last page", () => {
    expect(parseList(page("<IsTruncated>false</IsTruncated>")).next).toBeNull();
  });
});
