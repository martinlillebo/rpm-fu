import { describe, expect, it } from "vitest";
import { allChallenges, allIncidents } from "./index.ts";

describe("Incidents", () => {
  it("are 2–3 existing Boss Challenges each", () => {
    const byId = new Map(allChallenges().map((c) => [c.id, c]));
    for (const i of allIncidents()) {
      expect(i.steps.length).toBeGreaterThanOrEqual(2);
      expect(i.steps.length).toBeLessThanOrEqual(3);
      for (const s of i.steps) expect(byId.get(s)?.format, `${i.id}: ${s}`).toBe("scroll");
    }
  });
});
