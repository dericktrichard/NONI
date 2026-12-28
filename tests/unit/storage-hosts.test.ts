import { describe, expect, it } from "vitest";
import { isStoredAt, keyOf, rehostValue } from "@/lib/storage/hosts";

const OLD = "https://pub-abc.r2.dev";
const NEW = "https://media.example.com";
const BASES = [NEW, OLD];

describe("stored image addresses", () => {
  it("finds the key under either host", () => {
    expect(keyOf(`${NEW}/idols/a/1.webp`, BASES)).toBe("idols/a/1.webp");
    expect(keyOf(`${OLD}/idols/a/1.webp`, BASES)).toBe("idols/a/1.webp");
    expect(keyOf("https://evil.com/idols/a/1.webp", BASES)).toBeNull();
    expect(keyOf(`${NEW}.evil.com/idols/a/1.webp`, BASES)).toBeNull();
  });

  it("checks the folder", () => {
    expect(isStoredAt(`${OLD}/characters/a/1.webp`, BASES, "characters")).toBe(true);
    expect(isStoredAt(`${OLD}/idols/a/1.webp`, BASES, "characters")).toBe(false);
    expect(isStoredAt(`${NEW}/characters2/a.webp`, BASES, "characters")).toBe(false);
  });
});

describe("rehost", () => {
  it("rewrites matching addresses at any depth and counts them", () => {
    const input = {
      imageUrl: `${OLD}/characters/a/1.webp`,
      name: "x",
      nested: { look: { avatarUrl: `${OLD}/users/u/avatar/2.webp` } },
      list: [`${OLD}/idols/a/3.webp`, "plain", 5],
    };
    const out = rehostValue(input, OLD, NEW);
    expect(out.changed).toBe(3);
    expect(out.value).toEqual({
      imageUrl: `${NEW}/characters/a/1.webp`,
      name: "x",
      nested: { look: { avatarUrl: `${NEW}/users/u/avatar/2.webp` } },
      list: [`${NEW}/idols/a/3.webp`, "plain", 5],
    });
    expect(input.imageUrl.startsWith(OLD)).toBe(true);
  });

  it("leaves other values and non-plain objects alone", () => {
    const when = new Date();
    const out = rehostValue({ when, a: `${NEW}/x/1.webp`, b: `${OLD}.evil.com/x` }, OLD, NEW);
    expect(out.changed).toBe(0);
    expect((out.value as { when: Date }).when).toBe(when);
  });
});
