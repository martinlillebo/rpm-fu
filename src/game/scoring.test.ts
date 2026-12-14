import { describe, expect, it } from "vitest";
import { attackName, shoutTechnique, techniqueNoun } from "./attackName.ts";
import { RANKS, rankFor } from "./rank.ts";
import { pick, seededRng, shuffle } from "./rng.ts";
import { comboMultiplier, scoreCorrectAnswer, speedBonus } from "./scoring.ts";

describe("comboMultiplier", () => {
  it("is ×(1 + combo/5), capped at ×4", () => {
    expect(comboMultiplier(0)).toBe(1);
    expect(comboMultiplier(5)).toBe(2);
    expect(comboMultiplier(10)).toBe(3);
    expect(comboMultiplier(15)).toBe(4);
    expect(comboMultiplier(100)).toBe(4);
    expect(comboMultiplier(-3)).toBe(1);
  });
});

describe("speedBonus", () => {
  it("is +50% at once, fading to 0 at a third of the timer", () => {
    expect(speedBonus(0, 6000)).toBe(0.5);
    expect(speedBonus(1000, 6000)).toBeCloseTo(0.25);
    expect(speedBonus(2000, 6000)).toBe(0);
    expect(speedBonus(5999, 6000)).toBe(0);
    expect(speedBonus(100, 0)).toBe(0);
  });
});

describe("scoreCorrectAnswer", () => {
  it("combines base, Combo and speed", () => {
    expect(scoreCorrectAnswer({ isBoss: false, comboBefore: 0, elapsedMs: 5000, limitMs: 6000 }).points).toBe(100);
    expect(scoreCorrectAnswer({ isBoss: true, comboBefore: 0, elapsedMs: 9000, limitMs: 10000 }).points).toBe(500);
    expect(scoreCorrectAnswer({ isBoss: false, comboBefore: 15, elapsedMs: 0, limitMs: 6000 }).points).toBe(600);
    expect(scoreCorrectAnswer({ isBoss: true, comboBefore: 20, elapsedMs: 0, limitMs: 10000 }).points).toBe(3000);
  });
});

describe("rankFor", () => {
  it("maps scores to Ranks, best first", () => {
    expect(rankFor(0).letter).toBe("F");
    expect(rankFor(-5).letter).toBe("F");
    expect(rankFor(RANKS[0]!.minScore).letter).toBe("S");
    expect(rankFor(1e9).title).toBe("RPM 将軍");
    for (const r of RANKS) expect(rankFor(r.minScore)).toBe(r);
  });

  it("has strictly descending thresholds ending at 0", () => {
    for (let i = 1; i < RANKS.length; i++) expect(RANKS[i]!.minScore).toBeLessThan(RANKS[i - 1]!.minScore);
    expect(RANKS[RANKS.length - 1]!.minScore).toBe(0);
  });
});

describe("rng", () => {
  it("is deterministic per seed and in [0,1)", () => {
    const a = seededRng(1);
    const b = seededRng(1);
    for (let i = 0; i < 100; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it("shuffle keeps every item", () => {
    const items = [1, 2, 3, 4, 5, 6];
    expect(shuffle(items, seededRng(3)).sort()).toEqual(items);
    expect(() => pick([], seededRng(1))).toThrow();
  });
});

describe("attackName", () => {
  it("picks nouns from the Technique", () => {
    expect(techniqueNoun("rpm -qf", "contents").ja).toBe("所有者");
    expect(techniqueNoun("rpm -qlp", "contents").ja).toBe("中身");
    expect(techniqueNoun("rpm -qip", "header").ja).toBe("情報");
    expect(techniqueNoun("rpm -V", "verification").ja).toBe("検証");
    expect(techniqueNoun("rpm -q --whatrequires", "dependencies").ja).toBe("逆依存");
    expect(techniqueNoun("rpm -qR", "dependencies").ja).toBe("依存");
    expect(techniqueNoun("rpm -q --changelog", "changelog").ja).toBe("変更履歴");
    expect(techniqueNoun("dnf history info", "transaction-history").ja).toBe("履歴");
    expect(techniqueNoun("dnf history undo", "transaction-history").ja).toBe("取り消し");
    expect(techniqueNoun("dnf repoquery", "repository-metadata").ja).toBe("倉庫");
    expect(techniqueNoun("something odd", "scriptlets").ja).toBe("呪文");
  });

  it("shouts the command name but keeps flag case", () => {
    expect(shoutTechnique("rpm -qf")).toBe("RPM -qf");
    expect(shoutTechnique(" dnf history ")).toBe("DNF history");
  });

  it("builds a full shout", () => {
    for (let s = 0; s < 30; s++) {
      const a = attackName("rpm -qf", "contents", seededRng(s), s % 2 === 0);
      expect(a.shout.startsWith("RPM -qf: ")).toBe(true);
      expect(a.shout.endsWith("!!")).toBe(true);
      expect(a.ja).toContain("所有者");
      expect(a.romaji).toContain("shoyūsha");
      expect(a.en).toContain("OWNER");
      if (s % 2 === 0) expect(a.ja).toContain("・");
    }
  });
});
