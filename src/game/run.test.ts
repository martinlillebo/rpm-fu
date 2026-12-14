import { describe, expect, it } from "vitest";
import { TOPIC_ORDER, type Challenge, type Topic } from "../content/index.ts";
import { allChallenges } from "../content/index.ts";
import { Run } from "./run.ts";
import { seededRng } from "./rng.ts";
import { RULES, isBossIndex, maxTierAt, timeLimitMs, typingLimitMs } from "./rules.ts";
import { newlyUnlockedTopic, selectChallenge, unlockedTopics } from "./selection.ts";

let n = 0;
function swipe(topic: Topic, tier: 1 | 2 | 3 = 1): Challenge {
  n++;
  return {
    id: `swipe-${topic}-${tier}-${n}`,
    format: "swipe",
    topic,
    tier,
    technique: "rpm -ql",
    statement: "Statement",
    truth: true,
    explanation: "Because.",
    evidence: [],
  };
}
function which(topic: Topic, tier: 1 | 2 | 3 = 1): Challenge {
  n++;
  return {
    id: `which-${topic}-${tier}-${n}`,
    format: "which-technique",
    topic,
    tier,
    technique: "rpm -qf",
    prompt: "Who owns it?",
    answer: "rpm -qf",
    decoys: ["rpm -ql", "rpm -qi", "rpm -V"],
    explanation: "Because.",
    evidence: [],
  };
}
function scroll(topic: Topic, tier: 1 | 2 | 3 = 2): Challenge {
  n++;
  return {
    id: `scroll-${topic}-${tier}-${n}`,
    format: "scroll",
    topic,
    tier,
    technique: "rpm -V",
    capture: "verify-katana",
    prompt: "What changed?",
    answer: "Size",
    decoys: ["Owner", "Mode", "Nothing"],
    explanation: "Because.",
    evidence: [],
  };
}

/** A realistic pool: 8 per topic, mixed tiers and formats. */
function bigPool(): Challenge[] {
  const pool: Challenge[] = [];
  for (const t of TOPIC_ORDER) {
    pool.push(swipe(t, 1), which(t, 1), swipe(t, 2), which(t, 2), swipe(t, 3), which(t, 3), scroll(t, 2), scroll(t, 3));
  }
  return pool;
}

describe("rules", () => {
  it("makes every 5th Challenge a Boss", () => {
    const bosses = Array.from({ length: 20 }, (_, i) => i).filter(isBossIndex);
    expect(bosses).toEqual([4, 9, 14, 19]);
  });

  it("shrinks the regular timer from 10s to 5s and keeps Boss at 15s", () => {
    expect(timeLimitMs(0, { format: "swipe" })).toBe(10_000);
    expect(timeLimitMs(10, { format: "which-technique" })).toBe(7500);
    expect(timeLimitMs(20, { format: "swipe" })).toBe(5000);
    expect(timeLimitMs(99, { format: "swipe" })).toBe(5000);
    expect(timeLimitMs(0, { format: "scroll" })).toBe(15_000);
    expect(timeLimitMs(50, { format: "scroll" })).toBe(15_000);
  });

  it("gives tier 4 Challenges at least 7s", () => {
    expect(timeLimitMs(30, { format: "swipe", tier: 4 })).toBe(7000);
    expect(timeLimitMs(30, { format: "swipe", tier: 3 })).toBe(5000);
    expect(timeLimitMs(15, { format: "which-technique", tier: 4 })).toBe(7000);
  });

  it("scales the Typing Challenge timer with command length, capped at 20s", () => {
    expect(typingLimitMs(10)).toBe(11_000);
    expect(typingLimitMs(20)).toBe(14_000);
    expect(typingLimitMs(100)).toBe(20_000);
  });

  it("unlocks tier 4 right after the third Boss", () => {
    const thirdBoss = Array.from({ length: 30 }, (_, i) => i).filter(isBossIndex)[2]!;
    expect(maxTierAt(thirdBoss)).toBe(3);
    expect(maxTierAt(thirdBoss + 1)).toBe(4);
  });

  it("unlocks topics progressively in TOPIC_ORDER", () => {
    expect(unlockedTopics(0)).toEqual(["contents"]);
    expect(unlockedTopics(2)).toEqual(["contents"]);
    expect(unlockedTopics(3)).toEqual(["contents", "header"]);
    expect(unlockedTopics(100)).toEqual([...TOPIC_ORDER]);
    expect(newlyUnlockedTopic(0)).toBeUndefined();
    expect(newlyUnlockedTopic(3)).toBe("header");
    expect(newlyUnlockedTopic(4)).toBeUndefined();
    expect(newlyUnlockedTopic(300)).toBeUndefined();
  });
});

describe("selectChallenge", () => {
  it("throws on an empty pool", () => {
    expect(() => selectChallenge([], 0, new Set(), seededRng(1))).toThrow();
  });

  it("first 3 Challenges are tier 1 and Bosses are scrolls, with no repeats", () => {
    for (let seed = 0; seed < 50; seed++) {
      const pool = bigPool();
      const rng = seededRng(seed);
      const seen = new Set<string>();
      let last: string | undefined;
      for (let i = 0; i < pool.length; i++) {
        const c = selectChallenge(pool, i, seen, rng, last);
        expect(seen.has(c.id)).toBe(false);
        seen.add(c.id);
        last = c.id;
        if (i < 3) expect(c.tier).toBe(1);
        if (isBossIndex(i)) expect(c.format).toBe("scroll");
      }
      expect(seen.size).toBe(pool.length);
    }
  });

  it("only uses unlocked topics while they have Challenges left", () => {
    const pool = [...bigPool(), swipe("contents", 1), which("header", 1)];
    const rng = seededRng(7);
    const seen = new Set<string>();
    for (let i = 0; i < 12; i++) {
      const c = selectChallenge(pool, i, seen, rng);
      seen.add(c.id);
      expect(unlockedTopics(i)).toContain(c.topic);
    }
  });

  it("introduces a newly unlocked topic straight away", () => {
    const pool = bigPool();
    const shown = new Set(pool.filter((c) => c.topic === "contents").slice(0, 3).map((c) => c.id));
    for (let s = 0; s < 20; s++) expect(selectChallenge(pool, 3, shown, seededRng(s)).topic).toBe("header");
  });

  it("catches up on a topic whose unlock landed on a Boss slot", () => {
    const pool = bigPool();
    const shownTopics = ["contents", "header", "changelog"];
    const shown = new Set(shownTopics.flatMap((t) => pool.filter((c) => c.topic === t).slice(0, 3)).map((c) => c.id));
    for (let s = 0; s < 20; s++) expect(selectChallenge(pool, 10, shown, seededRng(s)).topic).toBe("dependencies");
  });

  it("keeps scrolls for Boss slots", () => {
    const pool = bigPool();
    const rng = seededRng(11);
    for (let i = 0; i < 30; i++) {
      if (isBossIndex(i)) continue;
      expect(selectChallenge(pool, i, new Set(), rng).format).not.toBe("scroll");
    }
  });

  it("falls back to any scroll, then any Challenge, for a Boss", () => {
    const lateScroll = scroll("verification");
    const pool = [swipe("contents"), lateScroll];
    expect(selectChallenge(pool, 4, new Set(), seededRng(1)).id).toBe(lateScroll.id);
    const noScroll = [swipe("contents"), which("contents")];
    expect(() => selectChallenge(noScroll, 4, new Set(), seededRng(1))).not.toThrow();
  });

  it("borrows from the next topic in order when unlocked ones run dry", () => {
    const pool = [swipe("verification"), swipe("header"), swipe("changelog")];
    for (let s = 0; s < 20; s++) {
      expect(selectChallenge(pool, 0, new Set(), seededRng(s)).topic).toBe("header");
    }
  });

  it("falls back to other topics and tiers when unlocked ones are exhausted", () => {
    const pool = [which("verification", 3)];
    expect(selectChallenge(pool, 0, new Set(), seededRng(1)).id).toBe(pool[0]!.id);
  });

  it("allows repeats only once the pool is exhausted, avoiding back-to-back", () => {
    const a = swipe("contents");
    const b = swipe("contents");
    const seen = new Set([a.id, b.id]);
    for (let s = 0; s < 20; s++) {
      expect(selectChallenge([a, b], 6, seen, seededRng(s), a.id).id).toBe(b.id);
    }
    expect(selectChallenge([a], 6, new Set([a.id]), seededRng(1), a.id).id).toBe(a.id);
  });
});

function clock(start = 1000) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

/** Answer correctly or wrongly, regardless of format. */
function correctAnswer(run: Run): number | boolean {
  const cur = run.current!;
  return cur.challenge.format === "swipe" ? cur.challenge.truth : cur.correctOption;
}
function wrongAnswer(run: Run): number | boolean {
  const cur = run.current!;
  return cur.challenge.format === "swipe" ? !cur.challenge.truth : (cur.correctOption + 1) % 4;
}

describe("Run", () => {
  it("rejects an empty pool", () => {
    expect(() => new Run([])).toThrow();
  });

  it("starts with a tier-1 Challenge and shuffled options containing the answer", () => {
    const run = new Run(bigPool(), { rng: seededRng(1), now: clock().now });
    expect(run.phase).toBe("idle");
    const cur = run.start();
    expect(run.phase).toBe("challenge");
    expect(cur.number).toBe(1);
    expect(cur.challenge.tier).toBe(1);
    if (cur.challenge.format !== "swipe") {
      expect(cur.options).toHaveLength(4);
      expect(cur.options[cur.correctOption]).toBe(cur.challenge.answer);
    } else {
      expect(cur.options).toEqual([]);
      expect(cur.correctOption).toBe(-1);
    }
  });

  it("scores a correct answer, builds Combo, and records the Review scroll", () => {
    const c = clock();
    const run = new Run(bigPool(), { rng: seededRng(2), now: c.now });
    run.start();
    c.advance(5000); // late: no speed bonus
    const o1 = run.answer(correctAnswer(run));
    expect(o1.correct).toBe(true);
    expect(o1.breakdown!.points).toBe(100);
    expect(o1.combo).toBe(1);
    expect(run.phase).toBe("resolved");

    run.next();
    c.advance(5000);
    const o2 = run.answer(correctAnswer(run));
    expect(o2.breakdown!.multiplier).toBeCloseTo(1.2);
    expect(o2.breakdown!.points).toBe(120);
    expect(run.score).toBe(220);
    expect(run.review).toHaveLength(2);
    expect(run.review[0]!.correct).toBe(true);
    expect(run.review[0]!.explanation).toBe("Because.");
  });

  it("gives a speed bonus for instant answers", () => {
    const run = new Run(bigPool(), { rng: seededRng(3), now: clock().now });
    run.start();
    const o = run.answer(correctAnswer(run));
    expect(o.breakdown!.speedBonus).toBeCloseTo(0.5);
    expect(o.breakdown!.points).toBe(150);
  });

  it("a wrong answer is a Hit, resets Combo and records both answers", () => {
    const c = clock();
    const run = new Run(bigPool(), { rng: seededRng(4), now: c.now });
    run.start();
    run.answer(correctAnswer(run));
    run.next();
    const o = run.answer(wrongAnswer(run));
    expect(o.correct).toBe(false);
    expect(o.timedOut).toBe(false);
    expect(o.hits).toBe(1);
    expect(o.combo).toBe(0);
    const e = run.review[1]!;
    expect(e.playerAnswer).not.toBeNull();
    expect(e.playerAnswer).not.toBe(e.correctAnswer);
    expect(e.points).toBe(0);
  });

  it("times out after the limit and counts it as a Hit", () => {
    const c = clock();
    const run = new Run(bigPool(), { rng: seededRng(5), now: c.now });
    const cur = run.start();
    c.advance(cur.timeLimitMs - 1);
    expect(run.checkTimeout()).toBeNull();
    expect(run.remainingMs()).toBe(1);
    c.advance(1);
    const o = run.checkTimeout()!;
    expect(o.timedOut).toBe(true);
    expect(o.hits).toBe(1);
    expect(run.review[0]!.playerAnswer).toBeNull();
    expect(run.checkTimeout()).toBeNull();
  });

  it("an answer after the deadline counts as a timeout", () => {
    const c = clock();
    const run = new Run(bigPool(), { rng: seededRng(5), now: c.now });
    const cur = run.start();
    c.advance(cur.timeLimitMs + 100);
    const o = run.answer(correctAnswer(run));
    expect(o.correct).toBe(false);
    expect(o.timedOut).toBe(true);
  });

  it("pausing freezes the countdown", () => {
    const c = clock();
    const run = new Run(bigPool(), { rng: seededRng(6), now: c.now });
    const cur = run.start();
    c.advance(1000);
    run.pause();
    c.advance(60_000);
    expect(run.checkTimeout()).toBeNull();
    run.resume();
    expect(run.remainingMs()).toBe(cur.timeLimitMs - 1000);
  });

  it("ends after 3 Hits and refuses further input", () => {
    const run = new Run(bigPool(), { rng: seededRng(7), now: clock().now });
    run.start();
    run.answer(wrongAnswer(run));
    run.next();
    run.answer(wrongAnswer(run));
    run.next();
    const o = run.answer(wrongAnswer(run));
    expect(o.runOver).toBe(true);
    expect(run.phase).toBe("over");
    expect(() => run.next()).toThrow();
    expect(() => run.answer(0)).toThrow();
    const r = run.result();
    expect(r.rank.letter).toBe("F");
    expect(r.review).toHaveLength(3);
  });

  it("refuses to answer twice", () => {
    const run = new Run(bigPool(), { rng: seededRng(8), now: clock().now });
    run.start();
    run.answer(0);
    expect(() => run.answer(0)).toThrow();
  });

  it("awards 500 base for a Boss and counts it", () => {
    const c = clock();
    const run = new Run(bigPool(), { rng: seededRng(9), now: c.now });
    run.start();
    for (let i = 0; i < 4; i++) {
      run.answer(correctAnswer(run));
      run.next();
    }
    const boss = run.current!;
    expect(boss.isBoss).toBe(true);
    expect(boss.challenge.format).toBe("scroll");
    expect(boss.timeLimitMs).toBe(RULES.timer.bossMs);
    c.advance(9000);
    const o = run.answer(correctAnswer(run));
    expect(o.breakdown!.base).toBe(500);
    expect(o.breakdown!.multiplier).toBeCloseTo(1.8);
    expect(run.bossesDefeated).toBe(1);
  });

  it("plays long Runs on the real pool: no repeats, tier-1 openers, Bosses are scrolls while they last", () => {
    const pool = allChallenges();
    const scrolls = pool.filter((c) => c.format === "scroll").length;
    for (let seed = 0; seed < 25; seed++) {
      const run = new Run(pool, { rng: seededRng(seed), now: clock().now });
      const ids: string[] = [run.start().challenge.id];
      let bosses = 0;
      for (let i = 1; i < pool.length; i++) {
        run.answer(correctAnswer(run));
        const cur = run.next();
        ids.push(cur.challenge.id);
        if (i < 3) expect(cur.challenge.tier).toBe(1);
        if (cur.isBoss && ++bosses <= scrolls) expect(cur.challenge.format).toBe("scroll");
      }
      expect(new Set(ids).size).toBe(pool.length);
      expect(run.review).toHaveLength(pool.length - 1);
    }
  });

  it("survives a Run longer than the pool", () => {
    const pool = allChallenges().slice(0, 6);
    const run = new Run(pool, { rng: seededRng(10), now: clock().now });
    let prev = run.start().challenge.id;
    for (let i = 0; i < 40; i++) {
      run.answer(correctAnswer(run));
      const id = run.next().challenge.id;
      expect(id).not.toBe(prev);
      prev = id;
    }
    expect(run.cleared).toBe(40);
    expect(run.combo).toBe(40);
  });

  it("is reproducible with the same seed", () => {
    const ids = (seed: number) => {
      const run = new Run(bigPool().map((c, i) => ({ ...c, id: `c${i}` })), { rng: seededRng(seed), now: clock().now });
      const out = [run.start().challenge.id];
      for (let i = 0; i < 10; i++) {
        run.answer(correctAnswer(run));
        out.push(run.next().challenge.id);
      }
      return out;
    };
    expect(ids(42)).toEqual(ids(42));
  });
});
