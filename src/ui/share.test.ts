import { describe, expect, it } from "vitest";
import { rankFor } from "../game/rank.ts";
import { CARD_SIZE, cardLines, shareText } from "./share.ts";

describe("shareText", () => {
  it("formats the Rank, Combo, score and URL", () => {
    const text = shareText({ rank: rankFor(1e9), maxCombo: 14, score: 2350 }, "https://example.org/rpm-fu/");
    expect(text).toBe("S-RANK: RPM 将軍!! 14 連撃 | 2350 pts — RPM-FU!! 依存地獄の拳 https://example.org/rpm-fu/");
  });
});

describe("cardLines", () => {
  const lines = cardLines({ rank: rankFor(1e9), maxCombo: 14, score: 2350, bossesDefeated: 3 }, "https://example.org/rpm-fu/");
  const texts = lines.map((l) => l.text);

  it("shows title, Rank, score, max Combo, Bosses defeated and URL", () => {
    expect(texts).toContain("RPM-FU!!");
    expect(texts).toContain("S");
    expect(texts).toContain("RPM 将軍");
    expect(texts).toContain("2350 pts");
    expect(texts.some((t) => t.includes("14") && t.includes("強敵 3"))).toBe(true);
    expect(texts).toContain("example.org/rpm-fu/");
  });

  it("stacks lines top to bottom inside the card", () => {
    const ys = lines.map((l) => l.y);
    expect(ys).toEqual([...ys].sort((a, b) => a - b));
    expect(Math.max(...ys)).toBeLessThan(CARD_SIZE);
  });
});
