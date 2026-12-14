import { describe, expect, it } from "vitest";
import type { Challenge } from "../content/index.ts";
import { canContinue, pickContinueChallenge } from "./continue.ts";
import { cleanInitials, cycleLetter, hardestSolved, insertScore, parseHighScores, qualifies, type HighScoreEntry } from "./highScores.ts";
import { quizCard, quizPool } from "./quiz.ts";
import { seededRng } from "./rng.ts";
import { RULES } from "./rules.ts";
import { Run } from "./run.ts";
import { award, newVersus, roundWinner, versusKey } from "./versus.ts";

const wt = (id: string, technique: string, tier: 1 | 2 | 3 | 4 = 1): Challenge => ({
  id,
  topic: "contents",
  tier,
  technique,
  explanation: "x",
  evidence: [],
  format: "which-technique",
  prompt: `p ${id}`,
  answer: technique,
  decoys: ["a", "b", "c"],
});
const scroll: Challenge = { ...(wt("s", "rpm -V") as object), format: "scroll", capture: "c" } as Challenge;
const swipe: Challenge = { id: "w", topic: "contents", tier: 1, technique: "rpm -ql", explanation: "x", evidence: [], format: "swipe", statement: "s", truth: false };

describe("Continue", () => {
  it("is offered once per Run and never in Practice mode", () => {
    expect(canContinue(0)).toBe(true);
    expect(canContinue(RULES.continue.perRun)).toBe(false);
    expect(canContinue(0, true)).toBe(false);
  });

  it("picks a Weak spot Challenge when there is one, never a scroll", () => {
    const pool = [wt("a", "rpm -qf"), wt("b", "rpm -qi"), scroll];
    for (let s = 0; s < 20; s++) expect(pickContinueChallenge(pool, new Set(["rpm -qi"]), seededRng(s)).id).toBe("b");
    for (let s = 0; s < 20; s++) expect(pickContinueChallenge(pool, new Set(), seededRng(s)).format).not.toBe("scroll");
  });

  it("restores one Hit and lets the Run go on", () => {
    let t = 0;
    const run = new Run([wt("a", "x"), wt("b", "y"), wt("c", "z")], { rng: seededRng(1), now: () => t });
    run.start();
    for (let i = 0; i < RULES.maxHits; i++) {
      t += 100_000;
      const o = run.checkTimeout()!;
      if (!o.runOver) run.next();
    }
    expect(run.phase).toBe("over");
    run.continueRun();
    expect(run.hits).toBe(RULES.maxHits - 1);
    expect(run.continues).toBe(1);
    expect(run.next().number).toBe(RULES.maxHits + 1);
  });

  it("refuses to continue a Run that is not over", () => {
    const run = new Run([wt("a", "x")], { rng: seededRng(1) });
    run.start();
    expect(() => run.continueRun()).toThrow();
  });
});

describe("Versus", () => {
  it("first correct answer takes the point; a wrong one gives it away", () => {
    expect(roundWinner({ side: 0, correct: true })).toBe(0);
    expect(roundWinner({ side: 0, correct: false })).toBe(1);
    expect(roundWinner(null)).toBeNull();
  });

  it("ends at the target", () => {
    let s = newVersus(2);
    s = award(s, 1);
    s = award(s, null);
    expect(s.winner).toBeNull();
    s = award(s, 1);
    expect(s.winner).toBe(1);
    expect(award(s, 0).points).toEqual([0, 2]);
  });

  it("maps keys 1–4 and 7–0", () => {
    expect(versusKey("1")).toEqual({ side: 0, option: 0 });
    expect(versusKey("0")).toEqual({ side: 1, option: 3 });
    expect(versusKey("5")).toBeNull();
  });
});

describe("High-score table", () => {
  const e = (score: number, initials = "AAA"): HighScoreEntry => ({ initials, score, rank: "F", date: "2026-12-14" });

  it("inserts in order, keeps the top 10 and ties below older entries", () => {
    const table = Array.from({ length: 10 }, (_, i) => e(1000 - i * 100));
    expect(qualifies(table, 100)).toBe(false);
    expect(qualifies(table, 101)).toBe(true);
    const r = insertScore(table, e(500, "NEW"));
    expect(r.position).toBe(6);
    expect(r.table).toHaveLength(10);
    expect(r.table[6]!.initials).toBe("NEW");
    expect(insertScore(table, e(50)).position).toBe(-1);
  });

  it("migrates the old single high score", () => {
    expect(parseHighScores(null, 5500)).toEqual([{ initials: "???", score: 5500, rank: "A", date: "" }]);
    expect(parseHighScores([e(10)], 5500)).toHaveLength(1);
    expect(parseHighScores("junk")).toEqual([]);
    expect(parseHighScores([{ score: -1 }, { score: 7, initials: "zz" }])).toEqual([{ initials: "ZZA", score: 7, rank: "F", date: "" }]);
  });

  it("finds the hardest Technique solved", () => {
    const tiers: Record<string, number> = { a: 1, b: 3, c: 4 };
    const review = [
      { correct: true, challengeId: "a", technique: "rpm -qf" },
      { correct: true, challengeId: "b", technique: "rpm -V" },
      { correct: false, challengeId: "c", technique: "rpm -K" },
    ];
    expect(hardestSolved(review, (id) => tiers[id])).toEqual({ technique: "rpm -V", tier: 3 });
    expect(hardestSolved([], () => 1)).toBeUndefined();
  });

  it("cycles and cleans initials", () => {
    expect(cycleLetter("A", -1)).toBe("-");
    expect(cycleLetter("Z", 1)).toBe("0");
    expect(cleanInitials("m!l")).toBe("MLA");
  });
});

describe("quiz cards", () => {
  it("puts the answer among the options and turns swipes into 真/嘘", () => {
    const c = quizCard(wt("a", "rpm -qf"), seededRng(3));
    expect(c.options[c.correct]).toBe("rpm -qf");
    expect(quizCard(swipe, seededRng(3)).correct).toBe(1);
    expect(quizPool([wt("a", "x", 4), scroll, swipe], 3).map((x) => x.id)).toEqual(["w"]);
  });
});
