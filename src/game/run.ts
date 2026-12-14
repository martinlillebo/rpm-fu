import type { Challenge, Topic } from "../content/index.ts";
import { rankFor, type Rank } from "./rank.ts";
import { shuffle, type Rng } from "./rng.ts";
import { RULES, isBossIndex, timeLimitMs } from "./rules.ts";
import { scoreCorrectAnswer, type ScoreBreakdown } from "./scoring.ts";
import { selectChallenge } from "./selection.ts";

/** An option index (0–3) for which-technique/scroll, or true/false (真/嘘) for swipe. */
export type PlayerAnswer = number | boolean;

export type RunPhase = "idle" | "challenge" | "resolved" | "over";

/** A Challenge as presented in this Run. */
export interface ActiveChallenge {
  challenge: Challenge;
  /** 0-based position in the Run. */
  index: number;
  /** 1-based, for display. */
  number: number;
  isBoss: boolean;
  timeLimitMs: number;
  /** Shuffled answer + decoys; empty for swipe. */
  options: string[];
  /** Index into `options`, or -1 for swipe. */
  correctOption: number;
}

export interface ReviewEntry {
  number: number;
  challengeId: string;
  format: Challenge["format"];
  topic: Topic;
  technique: string;
  isBoss: boolean;
  /** Prompt or statement as shown. */
  prompt: string;
  /** null when the timer ran out. */
  playerAnswer: string | null;
  correctAnswer: string;
  correct: boolean;
  explanation: string;
  points: number;
}

export interface Outcome {
  correct: boolean;
  timedOut: boolean;
  /** Combo after this answer. */
  combo: number;
  hits: number;
  score: number;
  runOver: boolean;
  /** Present when correct. */
  breakdown?: ScoreBreakdown;
  /** For swipe: the truth value; otherwise the option index. Lets the UI flash it. */
  correctAnswer: PlayerAnswer;
  entry: ReviewEntry;
}

export interface RunResult {
  score: number;
  maxCombo: number;
  cleared: number;
  bossesDefeated: number;
  rank: Rank;
  review: ReviewEntry[];
}

export const SWIPE_LABEL = { true: "真 TRUE", false: "嘘 FALSE" } as const;

export function swipeLabel(truth: boolean): string {
  return truth ? SWIPE_LABEL.true : SWIPE_LABEL.false;
}

export function promptOf(c: Challenge): string {
  return c.format === "swipe" ? c.statement : c.prompt;
}

export function correctAnswerText(c: Challenge): string {
  return c.format === "swipe" ? swipeLabel(c.truth) : c.answer;
}

export interface RunOptions {
  rng?: Rng;
  now?: () => number;
}

/** One Run (試合): survive until the third Hit. Pure state; the UI drives it. */
export class Run {
  readonly #pool: readonly Challenge[];
  readonly #rng: Rng;
  readonly #now: () => number;

  #phase: RunPhase = "idle";
  #current: ActiveChallenge | null = null;
  #startedAt = 0;
  #pausedAt: number | null = null;
  #seen = new Set<string>();
  #lastId: string | undefined;

  score = 0;
  hits = 0;
  combo = 0;
  maxCombo = 0;
  cleared = 0;
  bossesDefeated = 0;
  readonly review: ReviewEntry[] = [];

  constructor(pool: readonly Challenge[], opts: RunOptions = {}) {
    if (pool.length === 0) throw new Error("Cannot start a Run with an empty Challenge pool");
    this.#pool = pool;
    this.#rng = opts.rng ?? Math.random;
    this.#now = opts.now ?? (() => performance.now());
  }

  get phase(): RunPhase {
    return this.#phase;
  }

  get current(): ActiveChallenge | null {
    return this.#current;
  }

  get paused(): boolean {
    return this.#pausedAt !== null;
  }

  start(): ActiveChallenge {
    if (this.#phase !== "idle") throw new Error("Run already started");
    return this.#present(0);
  }

  /** Advance after a resolved Challenge. */
  next(): ActiveChallenge {
    if (this.#phase !== "resolved" || !this.#current) throw new Error(`Cannot advance from ${this.#phase}`);
    return this.#present(this.#current.index + 1);
  }

  elapsedMs(): number {
    if (!this.#current) return 0;
    const t = this.#pausedAt ?? this.#now();
    return Math.max(0, t - this.#startedAt);
  }

  remainingMs(): number {
    if (!this.#current) return 0;
    return Math.max(0, this.#current.timeLimitMs - this.elapsedMs());
  }

  pause(): void {
    if (this.#pausedAt === null) this.#pausedAt = this.#now();
  }

  resume(): void {
    if (this.#pausedAt === null) return;
    this.#startedAt += this.#now() - this.#pausedAt;
    this.#pausedAt = null;
  }

  answer(answer: PlayerAnswer): Outcome {
    const active = this.#requireChallenge();
    if (this.remainingMs() <= 0) return this.#resolve(active, null);
    return this.#resolve(active, answer);
  }

  /** Resolve as a timeout if the countdown has run out. */
  checkTimeout(): Outcome | null {
    if (this.#phase !== "challenge" || !this.#current || this.paused) return null;
    return this.remainingMs() <= 0 ? this.#resolve(this.#current, null) : null;
  }

  result(): RunResult {
    return {
      score: this.score,
      maxCombo: this.maxCombo,
      cleared: this.cleared,
      bossesDefeated: this.bossesDefeated,
      rank: rankFor(this.score),
      review: this.review.slice(),
    };
  }

  #requireChallenge(): ActiveChallenge {
    if (this.#phase !== "challenge" || !this.#current) throw new Error(`No Challenge to answer (${this.#phase})`);
    return this.#current;
  }

  #present(index: number): ActiveChallenge {
    const challenge = selectChallenge(this.#pool, index, this.#seen, this.#rng, this.#lastId);
    this.#seen.add(challenge.id);
    this.#lastId = challenge.id;

    let options: string[] = [];
    let correctOption = -1;
    if (challenge.format !== "swipe") {
      options = shuffle([challenge.answer, ...challenge.decoys], this.#rng);
      correctOption = options.indexOf(challenge.answer);
    }

    this.#current = {
      challenge,
      index,
      number: index + 1,
      isBoss: isBossIndex(index),
      timeLimitMs: timeLimitMs(index, challenge),
      options,
      correctOption,
    };
    this.#startedAt = this.#now();
    this.#pausedAt = null;
    this.#phase = "challenge";
    return this.#current;
  }

  #resolve(active: ActiveChallenge, answer: PlayerAnswer | null): Outcome {
    const c = active.challenge;
    const elapsed = this.elapsedMs();
    const timedOut = answer === null;

    let correct = false;
    let playerAnswer: string | null = null;
    let correctAnswer: PlayerAnswer;
    if (c.format === "swipe") {
      correctAnswer = c.truth;
      if (typeof answer === "boolean") {
        correct = answer === c.truth;
        playerAnswer = swipeLabel(answer);
      }
    } else {
      correctAnswer = active.correctOption;
      if (typeof answer === "number") {
        correct = answer === active.correctOption;
        playerAnswer = active.options[answer] ?? null;
      }
    }

    let breakdown: ScoreBreakdown | undefined;
    if (correct) {
      breakdown = scoreCorrectAnswer({
        isBoss: active.isBoss,
        comboBefore: this.combo,
        elapsedMs: elapsed,
        limitMs: active.timeLimitMs,
      });
      this.score += breakdown.points;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.cleared += 1;
      if (active.isBoss) this.bossesDefeated += 1;
    } else {
      this.combo = 0;
      this.hits += 1;
    }

    const entry: ReviewEntry = {
      number: active.number,
      challengeId: c.id,
      format: c.format,
      topic: c.topic,
      technique: c.technique,
      isBoss: active.isBoss,
      prompt: promptOf(c),
      playerAnswer,
      correctAnswer: correctAnswerText(c),
      correct,
      explanation: c.explanation,
      points: breakdown?.points ?? 0,
    };
    this.review.push(entry);

    const runOver = this.hits >= RULES.maxHits;
    this.#phase = runOver ? "over" : "resolved";
    return {
      correct,
      timedOut,
      combo: this.combo,
      hits: this.hits,
      score: this.score,
      runOver,
      breakdown,
      correctAnswer,
      entry,
    };
  }
}
