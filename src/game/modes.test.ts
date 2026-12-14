import { describe, expect, it } from "vitest";
import { TOPIC_ORDER, type Challenge, type Incident, type Topic } from "../content/index.ts";
import { allChallenges, allIncidents } from "../content/index.ts";
import { MASTERY_STREAK, parseCollection, recordAnswer, techniqueStatus, weakSpots } from "./collection.ts";
import { seededRng } from "./rng.ts";
import { RULES, maxTierAt, typingLimitMs } from "./rules.ts";
import { Run } from "./run.ts";
import { scoreCorrectAnswer } from "./scoring.ts";
import { selectChallenge } from "./selection.ts";
import { isTypable, matchesCommand, normaliseCommand } from "./typing.ts";

let n = 0;
const base = (topic: Topic, tier: 1 | 2 | 3 | 4, technique: string) => ({
  id: `c-${++n}`,
  topic,
  tier,
  technique,
  explanation: "Because.",
  evidence: [],
});
const which = (topic: Topic, tier: 1 | 2 | 3 | 4 = 1, technique = "rpm -qf", accepts?: string[]): Challenge => ({
  ...base(topic, tier, technique),
  format: "which-technique",
  prompt: "Who owns it?",
  answer: "rpm -qf /etc/x",
  decoys: ["rpm -ql /etc/x", "rpm -qi /etc/x", "rpm -V /etc/x"],
  accepts,
});
const scroll = (topic: Topic, tier: 1 | 2 | 3 | 4 = 2): Challenge => ({
  ...base(topic, tier, "rpm -V"),
  format: "scroll",
  capture: "verify-katana",
  prompt: "What changed?",
  answer: "Size",
  decoys: ["Owner", "Mode", "Nothing"],
});
function pool(): Challenge[] {
  return TOPIC_ORDER.flatMap((t) => [which(t, 1), which(t, 2), which(t, 3), scroll(t, 2), scroll(t, 3)]);
}

/** A clock the test moves by hand. */
function clock() {
  let t = 0;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

/** Answer the current Challenge correctly (or not). */
function answer(run: Run, correct: boolean) {
  const a = run.current!;
  const c = a.challenge;
  if (a.typing) return run.answer(correct ? c.format === "which-technique" ? c.answer : "" : "nope");
  if (c.format === "swipe") return run.answer(correct ? c.truth : !c.truth);
  return run.answer(correct ? a.correctOption : (a.correctOption + 1) % 4);
}

describe("Typing Challenge matching", () => {
  it("ignores extra whitespace", () => {
    expect(normaliseCommand("  rpm   -qf    /etc/katana.conf ")).toBe("rpm -fq /etc/katana.conf");
  });

  it("treats combined, separated and reordered short flags as equal", () => {
    const accepted = ["rpm -qf /etc/katana.conf"];
    for (const typed of ["rpm -qf /etc/katana.conf", "rpm -fq /etc/katana.conf", "rpm -q -f /etc/katana.conf", "rpm -f -q /etc/katana.conf"]) {
      expect(matchesCommand(typed, accepted), typed).toBe(true);
    }
    expect(matchesCommand("rpm -ql /etc/katana.conf", accepted)).toBe(false);
    expect(matchesCommand("rpm -qf /etc/other.conf", accepted)).toBe(false);
    expect(matchesCommand("", accepted)).toBe(false);
  });

  it("keeps long options and arguments as typed, with flags merged around them", () => {
    expect(matchesCommand("rpm -q --requires katana", ["rpm -q --requires katana"])).toBe(true);
    expect(matchesCommand("rpm --requires -q katana", ["rpm -q --requires katana"])).toBe(true);
    expect(matchesCommand("rpm -q --provides katana", ["rpm -q --requires katana"])).toBe(false);
    expect(matchesCommand("rpm -q --file katana", ["rpm -qf katana"])).toBe(false);
  });

  it("merges short flags only in the first command of a pipeline", () => {
    expect(normaliseCommand("rpm -q -a | grep -i -v x")).toBe("rpm -aq | grep -i -v x");
    expect(normaliseCommand("rpm -qa ; ls -l -a")).toBe("rpm -aq ; ls -l -a");
    expect(normaliseCommand("cd /tmp && ls -l -a")).toBe("cd /tmp && ls -l -a");
    expect(normaliseCommand("rpm -q -f $(which -a katana)")).toBe("rpm -fq $(which -a katana)");
    expect(matchesCommand("rpm -qa | grep -iv x", ["rpm -qa | grep -i -v x"])).toBe(false);
  });

  it("leaves flags inside $( ) alone", () => {
    const accepted = ["rpm -qf $(command -v katana)"];
    expect(matchesCommand("rpm -q -f $(command -v katana)", accepted)).toBe(true);
    expect(normaliseCommand("rpm -q -f $(command -v katana)")).toBe("rpm -fq $(command -v katana)");
    expect(matchesCommand("rpm -qfv $(command katana)", accepted)).toBe(false);
  });

  it("every accepted command on real content matches its own answer when it is the answer", () => {
    for (const c of allChallenges().filter(isTypable)) {
      expect(matchesCommand(c.answer, c.accepts), c.id).toBe(true);
    }
  });
});

describe("Typing Challenge in a Run", () => {
  it("appears for the tier's share of typable Challenges with a 20s timer, only when enabled", () => {
    const typable = TOPIC_ORDER.flatMap((t) => Array.from({ length: 30 }, () => which(t, 1, "rpm -qf", ["rpm -qf /etc/x"])));
    let typed = 0;
    let total = 0;
    for (let seed = 0; seed < 40; seed++) {
      const run = new Run(typable, { rng: seededRng(seed), typing: true, now: () => 0 });
      run.start();
      for (let i = 0; i < 20 && run.phase !== "over"; i++) {
        const a = run.current!;
        if (!a.isBoss) {
          total++;
          if (a.typing) {
            typed++;
            expect(a.timeLimitMs).toBe(typingLimitMs((a.challenge as { accepts: string[] }).accepts[0]!.length));
            expect(a.options).toEqual([]);
          }
        }
        answer(run, true);
        run.next();
      }
    }
    expect(typed / total).toBeGreaterThan(RULES.typingRate[1] - 0.07);
    expect(typed / total).toBeLessThan(RULES.typingRate[1] + 0.07);

    const off = new Run(typable, { rng: seededRng(1), now: () => 0 });
    expect(off.start().typing).toBe(false);
  });

  it("scores a typed answer with reordered flags as correct", () => {
    const c = which("contents", 1, "rpm -qf", ["rpm -qf /etc/x"]);
    const run = new Run([c], { rng: () => 0, typing: true, now: () => 0 });
    expect(run.start().typing).toBe(true);
    const o = run.answer("rpm  -f -q /etc/x");
    expect(o.correct).toBe(true);
    expect(o.entry.typing).toBe(true);
    expect(o.entry.playerAnswer).toBe("rpm -f -q /etc/x");
  });
});

describe("Weak spots", () => {
  it("draws about 1 in 5 regular Challenges from a Weak spot", () => {
    const p = pool();
    const weakChallenge = which("verification", 3, "rpm -Va");
    p.push(weakChallenge);
    const weak = new Set(["rpm -Va"]);
    let hits = 0;
    const draws = 5000;
    const rng = seededRng(42);
    for (let i = 0; i < draws; i++) {
      // Index 0: the Weak spot's topic and tier are not unlocked yet, so it only appears as a Weak spot draw.
      if (selectChallenge(p, 0, new Set(), rng, undefined, weak).technique === "rpm -Va") hits++;
    }
    expect(hits / draws).toBeGreaterThan(0.17);
    expect(hits / draws).toBeLessThan(0.23);
  });

  it("never replaces a Boss and does nothing without Weak spots", () => {
    const p = [...pool(), which("contents", 1, "rpm -Va")];
    for (let s = 0; s < 50; s++) {
      expect(selectChallenge(p, 4, new Set(), seededRng(s), undefined, new Set(["rpm -Va"])).format).toBe("scroll");
    }
  });
});

describe("Technique collection", () => {
  it("tracks learned, mastered after 3 in a row, and Weak spots", () => {
    let col = recordAnswer({}, "rpm -qf", false);
    expect(techniqueStatus(col["rpm -qf"])).toBe("missed");
    expect(weakSpots(col)).toEqual(new Set(["rpm -qf"]));
    col = recordAnswer(col, "rpm -qf", true);
    expect(techniqueStatus(col["rpm -qf"])).toBe("learned");
    expect(weakSpots(col).size).toBe(0);
    for (let i = 1; i < MASTERY_STREAK; i++) col = recordAnswer(col, "rpm -qf", true);
    expect(techniqueStatus(col["rpm -qf"])).toBe("mastered");
    col = recordAnswer(col, "rpm -qf", false);
    expect(techniqueStatus(col["rpm -qf"])).toBe("learned");
    expect(techniqueStatus(col["rpm -ql"])).toBe("unseen");
  });

  it("parses stored data tolerantly", () => {
    expect(parseCollection(null)).toEqual({});
    expect(parseCollection({ a: { correct: 2, streak: -1, weak: true }, b: 5 })).toEqual({ a: { correct: 2, streak: 0, weak: true } });
  });
});

describe("tier 4", () => {
  it("unlocks after the third Boss", () => {
    expect(maxTierAt(14)).toBe(3);
    expect(maxTierAt(15)).toBe(4);
  });
});

describe("Incidents", () => {
  function setup() {
    const p = pool();
    const steps = [scroll("contents", 2), which("contents", 2, "rpm -qf"), scroll("contents", 2)];
    p.push(...steps);
    const incident: Incident = { id: "case", name: "The case", nameJa: "事件", steps: steps.map((s) => s.id) };
    return { p, steps, incident };
  }

  /** Answer everything correctly until the Run reaches the first Incident step. */
  function toIncident(run: Run) {
    run.start();
    while (!run.current!.incident) {
      answer(run, true);
      run.next();
    }
  }

  it("replaces every other Boss, steps in order, each with the Boss timer", () => {
    const { p, steps, incident } = setup();
    const t = clock();
    const run = new Run(p, { rng: seededRng(3), now: t.now, incidents: [incident] });
    toIncident(run);
    expect(run.current!.index).toBe(9); // the second Boss slot
    expect(run.bossesDefeated).toBe(1);
    for (let i = 0; i < steps.length; i++) {
      const a = run.current!;
      expect(a.challenge.id).toBe(steps[i]!.id);
      expect(a.isBoss).toBe(true);
      expect(a.typing).toBe(false);
      expect(a.timeLimitMs).toBe(RULES.timer.bossMs);
      expect(a.incident).toMatchObject({ id: "case", step: i + 1, steps: 3 });
      answer(run, true);
      run.next();
    }
    expect(run.current!.incident).toBeUndefined();
    expect(run.current!.isBoss).toBe(false);
    expect(run.bossesDefeated).toBe(2);
  });

  it("scores each step as a Boss and doubles the last step when solved without a Hit", () => {
    const { p, incident } = setup();
    const run = new Run(p, { rng: seededRng(3), now: () => 1e6, incidents: [incident] });
    toIncident(run);
    const outcomes = [];
    for (let i = 0; i < 3; i++) {
      const combo = run.combo;
      const o = answer(run, true);
      const boss = scoreCorrectAnswer({ isBoss: true, comboBefore: combo, elapsedMs: 0, limitMs: RULES.timer.bossMs }).points;
      outcomes.push(o);
      expect(o.breakdown!.points).toBe(i === 2 ? boss * 2 : boss);
      run.next();
    }
    expect(outcomes[2]!.incidentCleared).toBe(true);
  });

  it("a Hit costs a Hit but the investigation continues, without the bonus", () => {
    const { p, incident } = setup();
    const run = new Run(p, { rng: seededRng(3), now: () => 0, incidents: [incident] });
    toIncident(run);
    const miss = answer(run, false);
    expect(miss.hits).toBe(1);
    expect(miss.runOver).toBe(false);
    run.next();
    expect(run.current!.incident?.step).toBe(2);
    answer(run, true);
    run.next();
    const last = answer(run, true);
    expect(last.incidentCleared).toBeUndefined();
    const combo = run.combo - 1;
    expect(last.breakdown!.points).toBe(scoreCorrectAnswer({ isBoss: true, comboBefore: combo, elapsedMs: 0, limitMs: RULES.timer.bossMs }).points);
  });

  it("falls back to a regular Boss when no Incident fits the pool", () => {
    const run = new Run(pool(), { rng: seededRng(3), now: () => 0, incidents: [{ id: "x", name: "X", nameJa: "X", steps: ["missing"] }] });
    run.start();
    for (let i = 0; i < 12; i++) {
      expect(run.current!.incident).toBeUndefined();
      answer(run, true);
      run.next();
    }
  });

  it("real Incidents reference real Challenges", () => {
    const ids = new Set(allChallenges().map((c) => c.id));
    for (const i of allIncidents()) for (const s of i.steps) expect(ids.has(s), `${i.id}: ${s}`).toBe(true);
  });
});

describe("Practice mode", () => {
  it("has no timer, never ends on Hits, scores nothing, and stops on request", () => {
    const t = clock();
    const run = new Run(pool(), { rng: seededRng(5), now: t.now, practice: true });
    run.start();
    for (let i = 0; i < 10; i++) {
      t.advance(60_000);
      expect(run.checkTimeout()).toBeNull();
      const o = answer(run, i % 2 === 0);
      expect(o.runOver).toBe(false);
      expect(o.timedOut).toBe(false);
      run.next();
    }
    expect(run.hits).toBe(0);
    expect(run.score).toBe(0);
    run.stop();
    expect(run.phase).toBe("over");
  });

  it("never counts Bosses defeated", () => {
    const run = new Run(pool(), { rng: seededRng(9), now: () => 0, practice: true });
    run.start();
    let bosses = 0;
    for (let i = 0; i < 40; i++) {
      if (run.current!.isBoss) bosses++;
      answer(run, true);
      run.next();
    }
    expect(bosses).toBeGreaterThan(0);
    expect(run.bossesDefeated).toBe(0);
    expect(run.result().bossesDefeated).toBe(0);
  });
});

describe("tier 4 selection", () => {
  it("never draws a tier-4 Challenge before the third Boss, even in fallbacks", () => {
    const hard = TOPIC_ORDER.flatMap((t) => [which(t, 4), scroll(t, 4)]);
    const p = [...pool(), ...hard];
    for (let s = 0; s < 30; s++) {
      const rng = seededRng(s);
      const seen = new Set<string>();
      for (let i = 0; i < 15; i++) {
        const c = selectChallenge(p, i, seen, rng);
        seen.add(c.id);
        expect(c.tier, `index ${i}`).toBeLessThan(4);
      }
    }
    const seen = new Set(pool().map((c) => c.id));
    expect(selectChallenge(p, 20, seen, seededRng(1)).tier).toBeDefined();
  });
});
