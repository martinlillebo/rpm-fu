import type { Challenge } from "../content/index.ts";

const BOSS_EVERY = 5;

/** Game rules in one place. Indexes are 0-based positions of a Challenge within a Run. */
export const RULES = {
  maxHits: 3,
  /** Every 5th Challenge (5, 10, 15 …) is a Boss. */
  bossEvery: BOSS_EVERY,
  /** The first 3 Challenges are tier 1. */
  easyOpeners: 3,
  /** A new topic unlocks every this many Challenges, in TOPIC_ORDER. */
  challengesPerTopicUnlock: 3,
  /** Tier 2 becomes eligible from this index, tier 3 from the next. */
  tier2From: 3,
  tier3From: 10,
  /** Tier 4 (real distro packages) unlocks after the third Boss slot (Incident steps share one slot). */
  tier4From: 3 * BOSS_EVERY,
  /** Every this-many-th Boss is an Incident (事件 jiken) when one is available. */
  incidentEvery: 2,
  /** Share of regular Challenges drawn from a Weak spot when the player has any. */
  weakSpotRate: 0.2,
  /** Share of typable Challenges shown as a Typing Challenge (書道 shodō) on desktop. */
  typingRate: 0.25,
  timer: {
    startMs: 10_000,
    minMs: 5000,
    /** How much the regular timer shrinks per Challenge. Reaches minMs at index 20. */
    shrinkPerChallengeMs: 250,
    bossMs: 15_000,
    /** Minimum for a tier 4 (real package) Challenge in a normal Run. */
    tier4MinMs: 7000,
    /** Typing Challenge: typingBaseMs + typingPerCharMs per character of the command, capped at typingMs. */
    typingBaseMs: 8000,
    typingPerCharMs: 300,
    typingMs: 20_000,
  },
  /** Continue (コンティニュー): offered once per Run after the final Hit; one correct answer restores one Hit. */
  continue: {
    perRun: 1,
    countdownMs: 10_000,
    /** Time to answer the Continue Challenge. */
    answerMs: 15_000,
    hitsRestored: 1,
  },
  /** Attract mode (デモ demo): starts after this long idle on the title screen. */
  attract: {
    idleMs: 20_000,
    challenges: 4,
    /** How long the demo "thinks" before answering, and how long the explanation stays. */
    thinkMs: 2200,
    explainMs: 4500,
  },
  /** High-score table (番付 banzuke). */
  highScores: {
    size: 10,
    initials: 3,
  },
  /** Versus (対戦 taisen): two players on one device. */
  versus: {
    /** First to this many points wins (best of 2 × target − 1). */
    target: 3,
    timeLimitMs: 12_000,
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
    /** An Incident's last step solved without a Hit scores this many times its points. */
    incidentClearMultiplier: 2,
  },
} as const;

export function isBossIndex(index: number): boolean {
  return (index + 1) % RULES.bossEvery === 0;
}

/** Number of topics unlocked when presenting the Challenge at `index`. */
export function unlockedTopicCount(index: number, topicCount: number): number {
  return Math.min(topicCount, 1 + Math.floor(index / RULES.challengesPerTopicUnlock));
}

export function maxTierAt(index: number): 1 | 2 | 3 | 4 {
  if (index < RULES.easyOpeners || index < RULES.tier2From) return 1;
  if (index < RULES.tier3From) return 2;
  return index < RULES.tier4From ? 3 : 4;
}

/** Countdown for a Challenge. Scroll (Boss) Challenges get the long timer. */
export function timeLimitMs(index: number, challenge: Pick<Challenge, "format"> & Partial<Pick<Challenge, "tier">>): number {
  const t = RULES.timer;
  if (challenge.format === "scroll") return t.bossMs;
  const base = Math.max(t.minMs, t.startMs - index * t.shrinkPerChallengeMs);
  return "tier" in challenge && challenge.tier === 4 ? Math.max(t.tier4MinMs, base) : base;
}

/** Typing Challenge countdown, scaled by the length of the command to type. */
export function typingLimitMs(commandLength: number): number {
  const t = RULES.timer;
  return Math.min(t.typingMs, t.typingBaseMs + t.typingPerCharMs * commandLength);
}
