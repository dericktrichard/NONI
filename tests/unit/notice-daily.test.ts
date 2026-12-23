import { describe, expect, it } from "vitest";
import { dailyNotice, noticeHref, pendingAfterOpen, withDaily } from "@/lib/notices/daily";

const open = { canClaim: true, claimAmount: 25 };
const lost = { id: "l", kind: "lost", text: "x", href: "/leaderboard", read: false, at: 1 };

describe("dailyNotice", () => {
  it("appears while today's claim is open", () => {
    expect(dailyNotice(open, 5)).toMatchObject({ kind: "daily", read: false, at: 5 });
    expect(dailyNotice(open, 5)?.text).toContain("25");
  });
  it("is absent once claimed, or while a new account's first claim is locked", () => {
    expect(dailyNotice({ canClaim: false, claimAmount: 25 }, 5)).toBeNull();
    expect(dailyNotice({ ...open, opensAt: 99 }, 5)).toBeNull();
  });
});

describe("withDaily", () => {
  it("puts the line first and adds one to the unread count", () => {
    const result = withDaily({ items: [lost], unread: 1 }, open, 5);
    expect(result.items.map((item) => item.id)).toEqual(["daily", "l"]);
    expect(result.unread).toBe(2);
  });
  it("leaves the inbox alone when nothing is claimable", () => {
    const inbox = { items: [lost], unread: 1 };
    expect(withDaily(inbox, { canClaim: false, claimAmount: 25 }, 5)).toBe(inbox);
  });
});

describe("noticeHref", () => {
  it("sends the daily line to the profile, and falls back to the home page without a handle", () => {
    expect(noticeHref({ kind: "daily", href: "/" }, "ayo")).toBe("/u/ayo");
    expect(noticeHref({ kind: "daily", href: "/" }, null)).toBe("/");
    expect(noticeHref({ kind: "lost", href: "/leaderboard" }, "ayo")).toBe("/leaderboard");
  });
});

describe("pendingAfterOpen", () => {
  it("keeps only the unclaimed daily line", () => {
    expect(pendingAfterOpen([{ kind: "daily", read: false }, { kind: "lost", read: false }])).toBe(1);
    expect(pendingAfterOpen([{ kind: "lost", read: false }])).toBe(0);
  });
});
