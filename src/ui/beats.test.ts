import { describe, expect, it } from "vitest";
import { beatsMs, defeatBeats, DEFEAT_BUDGET_MS, WINDUP_MAX_MS, WINDUP_MIN_MS, type Move } from "./beats.ts";

const MOVES: Move[] = ["flykick", "roundhouse", "palm"];

describe("defeat choreography", () => {
  it.each(MOVES)("normal defeat with %s reaches the launch within the budget", (m) => {
    expect(beatsMs(defeatBeats(m, false))).toBeLessThanOrEqual(DEFEAT_BUDGET_MS);
  });

  it.each([false, true])("every strike follows a wind-up of 120–180ms (boss: %s)", (boss) => {
    for (const m of MOVES) {
      const beats = defeatBeats(m, boss);
      beats.forEach((b, i) => {
        if (b.do !== "strike") return;
        const prev = beats[i - 1];
        expect(prev?.do).toBe("windup");
        expect(prev?.pose).toBe(`${b.pose}-windup`);
        expect(prev!.ms).toBeGreaterThanOrEqual(WINDUP_MIN_MS);
        expect(prev!.ms).toBeLessThanOrEqual(WINDUP_MAX_MS);
      });
      expect(beats.at(-1)).toMatchObject({ do: "strike", impact: boss ? "finisher" : "strike" });
    }
  });
});
