import { describe, expect, it } from "vitest";
import { isBlocked } from "@/lib/flair/blocklist";
import { CUSTOM_TITLE, checkTitleText, titleWaitDays } from "@/lib/flair/rules";

const DAY = 24 * 60 * 60 * 1000;

describe("checkTitleText", () => {
  it("accepts plain titles and tidies the spacing", () => {
    expect(checkTitleText("Lore Keeper")).toEqual({ ok: true, text: "Lore Keeper" });
    expect(checkTitleText("  Dr.   Strange ")).toEqual({ ok: true, text: "Dr. Strange" });
    expect(checkTitleText("Rock & Roll!")).toEqual({ ok: true, text: "Rock & Roll!" });
  });

  it("enforces the length", () => {
    expect(checkTitleText("a").ok).toBe(false);
    expect(checkTitleText("x".repeat(CUSTOM_TITLE.max)).ok).toBe(true);
    expect(checkTitleText("x".repeat(CUSTOM_TITLE.max + 1)).ok).toBe(false);
  });

  it("refuses links, handles and odd symbols", () => {
    for (const bad of ["see x.com", "http abc", "www site", "@someone", "a<b>c", "hi#tag", "a/b"]) {
      expect(checkTitleText(bad).ok, bad).toBe(false);
    }
  });

  it("refuses hidden characters", () => {
    expect(checkTitleText("Lore\u200bKeeper").ok).toBe(false);
  });

  it("needs real letters", () => {
    expect(checkTitleText("12").ok).toBe(false);
    expect(checkTitleText("...").ok).toBe(false);
  });

  it("refuses blocked words, including simple disguises", () => {
    for (const bad of ["fuck you", "sh1t lord", "F U C K", "b!tch", "Nazi king"]) {
      expect(checkTitleText(bad).ok, bad).toBe(false);
    }
  });
});

describe("isBlocked", () => {
  it("does not trip on ordinary words that contain a short blocked word", () => {
    for (const fine of ["Class Clown", "Assassin", "Cockpit Ace", "Document", "Peacock"]) {
      expect(isBlocked(fine), fine).toBe(false);
    }
  });

  it("matches short words only as whole words", () => {
    expect(isBlocked("big ass")).toBe(true);
  });
});

describe("titleWaitDays", () => {
  const now = Date.UTC(2026, 11, 25);

  it("is zero when the text was never changed", () => {
    expect(titleWaitDays(undefined, now)).toBe(0);
    expect(titleWaitDays("soon", now)).toBe(0);
  });

  it("counts the days left, rounding up", () => {
    expect(titleWaitDays(now, now)).toBe(CUSTOM_TITLE.cooldownDays);
    expect(titleWaitDays(now - 3 * DAY - 1000, now)).toBe(CUSTOM_TITLE.cooldownDays - 3);
  });

  it("is zero once the wait is over", () => {
    expect(titleWaitDays(now - CUSTOM_TITLE.cooldownDays * DAY, now)).toBe(0);
    expect(titleWaitDays(now - 30 * DAY, now)).toBe(0);
  });
});
