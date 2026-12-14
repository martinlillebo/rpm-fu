import { describe, expect, it } from "vitest";
import { rankFor } from "../game/rank.ts";
import { shareText } from "./share.ts";

describe("shareText", () => {
  it("formats the Rank, Combo, score and URL", () => {
    const text = shareText({ rank: rankFor(1e9), maxCombo: 14, score: 2350 }, "https://example.org/rpm-fu/");
    expect(text).toBe("S-RANK: RPM 将軍!! 14 連撃 | 2350 pts — RPM-FU!! 依存地獄の拳 https://example.org/rpm-fu/");
  });
});
