import type { Challenge } from "../content/index.ts";

/** Game rules in one place. Indexes are 0-based positions of a Challenge within a Run. */
export const RULES = {
  maxHits: 3,
  /** Every 5th Challenge (5, 10, 15 …) is a Boss. */
  bossEvery: 5,
  /** The first 3 Challenges are tier 1. */
  easyOpeners: 3,
  /** A new topic unlocks every this many Challenges, in TOPIC_ORDER. */
  challengesPerTopicUnlock: 3,
  /** Tier 2 becomes eligible from this index, tier 3 from the next. */
  tier2From: 3,
  tier3From: 10,
  timer: {
    startMs: 10_000,
    minMs: 5000,
    /** How much the regular timer shrinks per Challenge. Reaches minMs at index 20. */
    shrinkPerChallengeMs: 250,
    bossMs: 15_000,
  },
  scoring: {
    correct: 100,
    boss: 500,
    /** Multiplier = 1 + combo / comboDivisor, capped. */
    comboDivisor: 5,
    comboCap: 4,
    /** Bonus at an instant answer; fades linearly to 0 at speedWindow of the timer. */
    speedBonusMax: 0.5,
    speedWindow: 1 / 3,
  },
} as const;

export function isBossIndex(index: number): boolean {
  return (index + 1) % RULES.bossEvery === 0;
}

/** Number of topics unlocked when presenting the Challenge at `index`. */
export function unlockedTopicCount(index: number, topicCount: number): number {
  return Math.min(topicCount, 1 + Math.floor(index / RULES.challengesPerTopicUnlock));
}

export function maxTierAt(index: number): 1 | 2 | 3 {
  if (index < RULES.easyOpeners || index < RULES.tier2From) return 1;
  return index < RULES.tier3From ? 2 : 3;
}

/** Countdown for a Challenge. Scroll (Boss) Challenges get the long timer. */
export function timeLimitMs(index: number, challenge: Pick<Challenge, "format">): number {
  const t = RULES.timer;
  if (challenge.format === "scroll") return t.bossMs;
  return Math.max(t.minMs, t.startMs - index * t.shrinkPerChallengeMs);
}
