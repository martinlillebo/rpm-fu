import { describe, expect, it } from "vitest";
import { BOSS_NAMES, bossName } from "./vs.ts";

describe("VS card names", () => {
  it("cycles the roster from an offset", () => {
    expect(bossName(0, 2)).toBe(BOSS_NAMES[2]);
    expect(bossName(BOSS_NAMES.length, 0)).toBe(BOSS_NAMES[0]);
    expect(new Set(BOSS_NAMES.map((_, i) => bossName(i, 3))).size).toBe(BOSS_NAMES.length);
  });

  it("has English, Japanese and Hepburn romaji for every Boss", () => {
    for (const n of BOSS_NAMES) {
      expect(n.ja).toMatch(/[\u3040-\u30ff\u4e00-\u9fff]/);
      expect(n.romaji).toMatch(/^[a-zāēīōū ]+$/);
      expect(n.en.length).toBeGreaterThan(0);
    }
  });
});
