import { pickVariant, type Challenge, type Incident, type Topic } from "../content/index.ts";
import { rankFor, type Rank } from "./rank.ts";
import { pick, shuffle, type Rng } from "./rng.ts";
import { RULES, isBossIndex, timeLimitMs, typingLimitMs } from "./rules.ts";
import { scoreCorrectAnswer, type ScoreBreakdown } from "./scoring.ts";
import { selectChallenge } from "./selection.ts";
import { isTypable, matchesCommand } from "./typing.ts";

/** An option index (0–3) for which-technique/scroll, true/false (真/嘘) for swipe, or the typed command. */
export type PlayerAnswer = number | boolean | string;

/** Where an Incident step sits in its investigation. */
export interface IncidentStep {
  id: string;
  name: string;
  nameJa: string;
  romaji?: string;
  /** 1-based. */
  step: number;
  steps: number;
}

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
  /** Index into `options`, or -1 for swipe and Typing Challenges. */
  correctOption: number;
  /** A Typing Challenge (書道 shodō): the player types the command. */
  typing: boolean;
  /** Set when this Boss is a step of an Incident (事件 jiken). */
  incident?: IncidentStep;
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
  typing?: boolean;
  /** Incident name, for Incident steps. */
  incident?: string;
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
  /** For swipe: the truth value; for typing: the command; otherwise the option index. Lets the UI flash it. */
  correctAnswer: PlayerAnswer;
  /** The last step of an Incident solved without a Hit: its points were doubled. */
  incidentCleared?: boolean;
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
  /** Incidents that may replace every other Boss. Steps missing from the pool make an Incident unavailable. */
  incidents?: readonly Incident[];
  /** Techniques whose most recent answer was wrong. */
  weakSpots?: ReadonlySet<string>;
  /** Desktop with a keyboard: mix in Typing Challenges. */
  typing?: boolean;
  /** Practice mode (稽古 keiko): no timer, Hits never end it, no score. Ends with stop(). */
  practice?: boolean;
}

interface ActiveIncident {
  def: Incident;
  challenges: Challenge[];
  /** Steps presented so far. */
  presented: number;
  clean: boolean;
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
  readonly #opts: RunOptions;
  /** Position in the Boss/tier/unlock cadence. Incident steps share one slot. */
  #slot = 0;
  #bosses = 0;
  #incident: ActiveIncident | null = null;
  readonly #usedIncidents = new Set<string>();

  score = 0;
  hits = 0;
  combo = 0;
  maxCombo = 0;
  cleared = 0;
  bossesDefeated = 0;
  /** Continues used this Run. */
  continues = 0;
  readonly review: ReviewEntry[] = [];

  constructor(pool: readonly Challenge[], opts: RunOptions = {}) {
    if (pool.length === 0) throw new Error("Cannot start a Run with an empty Challenge pool");
    this.#pool = pool;
    this.#rng = opts.rng ?? Math.random;
    this.#now = opts.now ?? (() => performance.now());
    this.#opts = opts;
  }

  get practice(): boolean {
    return this.#opts.practice === true;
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
    if (!this.#incident) this.#slot += 1;
    return this.#present(this.#current.index + 1);
  }

  /** Continue (コンティニュー): after the Run ended on Hits, restore Hits and make it resumable with next(). */
  continueRun(hitsRestored: number = RULES.continue.hitsRestored): void {
    if (this.#phase !== "over" || this.practice || this.hits < RULES.maxHits) throw new Error("Nothing to continue");
    this.hits = Math.max(0, this.hits - hitsRestored);
    this.continues += 1;
    this.#phase = "resolved";
  }

  /** End a Practice mode session. */
  stop(): void {
    this.#phase = "over";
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
    const slot = this.#slot;
    let challenge: Challenge;
    let isBoss: boolean;
    let incident: IncidentStep | undefined;
    if (this.practice) {
      challenge = this.#practiceDraw();
      isBoss = challenge.format === "scroll";
    } else {
      isBoss = isBossIndex(slot);
      if (isBoss && !this.#incident) {
        this.#bosses += 1;
        if (this.#bosses % RULES.incidentEvery === 0) this.#incident = this.#openIncident();
      }
      const inc = this.#incident;
      if (inc) {
        challenge = inc.challenges[inc.presented]!;
        inc.presented += 1;
        const { id, name, nameJa, romaji } = inc.def;
        incident = { id, name, nameJa, romaji, step: inc.presented, steps: inc.challenges.length };
      } else {
        challenge = selectChallenge(this.#pool, slot, this.#seen, this.#rng, this.#lastId, this.#opts.weakSpots);
      }
    }
    // Incident steps tell one story, so they keep their base version.
    if (!incident) challenge = pickVariant(challenge, this.#rng);
    this.#seen.add(challenge.id);
    this.#lastId = challenge.id;

    const typing = this.#opts.typing === true && !isBoss && isTypable(challenge) && this.#rng() < RULES.typingRate[challenge.tier];
    let options: string[] = [];
    let correctOption = -1;
    if (challenge.format !== "swipe" && !typing) {
      options = shuffle([challenge.answer, ...challenge.decoys], this.#rng);
      correctOption = options.indexOf(challenge.answer);
    }

    let limit: number;
    if (this.practice) limit = Infinity;
    else if (incident) limit = RULES.timer.bossMs;
    else if (typing) limit = typingLimitMs(isTypable(challenge) ? challenge.accepts[0]!.length : 0);
    else limit = timeLimitMs(slot, challenge);

    this.#current = {
      challenge,
      index,
      number: index + 1,
      isBoss,
      timeLimitMs: limit,
      options,
      correctOption,
      typing,
      incident,
    };
    this.#startedAt = this.#now();
    this.#pausedAt = null;
    this.#phase = "challenge";
    return this.#current;
  }

  #practiceDraw(): Challenge {
    let fresh = this.#pool.filter((c) => !this.#seen.has(c.id));
    if (fresh.length === 0) {
      this.#seen.clear();
      fresh = this.#pool.filter((c) => c.id !== this.#lastId);
      if (fresh.length === 0) fresh = this.#pool.slice();
    }
    return pick(fresh, this.#rng);
  }

  /** An unused Incident whose every step is in the pool, or null to fall back to a regular Boss. */
  #openIncident(): ActiveIncident | null {
    const byId = new Map(this.#pool.map((c) => [c.id, c]));
    const ready = (this.#opts.incidents ?? []).filter(
      (i) => !this.#usedIncidents.has(i.id) && i.steps.length > 0 && i.steps.every((s) => byId.has(s)),
    );
    if (ready.length === 0) return null;
    const def = pick(ready, this.#rng);
    this.#usedIncidents.add(def.id);
    return { def, challenges: def.steps.map((s) => byId.get(s)!), presented: 0, clean: true };
  }

  #resolve(active: ActiveChallenge, answer: PlayerAnswer | null): Outcome {
    const c = active.challenge;
    const elapsed = this.elapsedMs();
    const timedOut = answer === null;

    let correct = false;
    let playerAnswer: string | null = null;
    let correctAnswer: PlayerAnswer;
    if (active.typing && c.format === "which-technique") {
      correctAnswer = c.answer;
      if (typeof answer === "string") {
        correct = matchesCommand(answer, c.accepts ?? [c.answer]);
        playerAnswer = answer.trim().replace(/\s+/g, " ");
      }
    } else if (c.format === "swipe") {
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

    const inc = this.#incident;
    const lastStep = !!inc && inc.presented >= inc.challenges.length;
    if (inc && !correct) inc.clean = false;
    const incidentCleared = !!inc && lastStep && inc.clean;

    let breakdown: ScoreBreakdown | undefined;
    if (correct) {
      if (!this.practice) {
        breakdown = scoreCorrectAnswer({
          isBoss: active.isBoss,
          comboBefore: this.combo,
          elapsedMs: elapsed,
          limitMs: active.timeLimitMs,
        });
        if (incidentCleared) breakdown = { ...breakdown, points: breakdown.points * RULES.scoring.incidentClearMultiplier };
        this.score += breakdown.points;
      }
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.cleared += 1;
      if (!this.practice && active.isBoss && (!inc || lastStep)) this.bossesDefeated += 1;
    } else {
      this.combo = 0;
      if (!this.practice) this.hits += 1;
    }
    if (lastStep) this.#incident = null;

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
    if (active.typing) entry.typing = true;
    if (active.incident) entry.incident = active.incident.name;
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
      incidentCleared: incidentCleared || undefined,
      entry,
    };
  }
}
