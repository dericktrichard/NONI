import { describe, expect, it } from "vitest";
import { fileIsFree } from "@/lib/characters/image-submissions";

describe("fileIsFree", () => {
  const url = "https://cdn.example/characters/a/1.webp";

  it("frees a file nobody else uses", () => {
    expect(fileIsFree({ url, characterUrl: null, heldByOthers: false })).toBe(true);
  });

  it("keeps a file another person still waits on", () => {
    expect(fileIsFree({ url, characterUrl: null, heldByOthers: true })).toBe(false);
  });

  it("keeps a file the character already shows", () => {
    expect(fileIsFree({ url, characterUrl: url, heldByOthers: false })).toBe(false);
  });
});
