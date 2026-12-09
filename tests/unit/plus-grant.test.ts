import { describe, expect, it } from "vitest";
import { planGrant } from "@/lib/plus/grant";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_700_000_000_000;

describe("planGrant", () => {
  it("gives the welcome Glaze on the first grant only", () => {
    expect(planGrant({}, NOW, 30)).toMatchObject({ welcome: true, until: NOW + 30 * DAY });
    expect(planGrant({ plusWelcome: true }, NOW, 30).welcome).toBe(false);
  });

  it("keeps the time left on an active period and reads balances safely", () => {
    const plan = planGrant({ plusUntil: NOW + 10 * DAY, glaze: 40, bought: "x" }, NOW, 30);
    expect(plan.until).toBe(NOW + 40 * DAY);
    expect(plan).toMatchObject({ earned: 40, bought: 0 });
    expect(planGrant({}, NOW, 30)).toMatchObject({ earned: 100, bought: 0 });
  });
});
