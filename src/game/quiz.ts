import { pickVariant, type Challenge } from "../content/index.ts";
import { shuffle, type Rng } from "./rng.ts";
import { SWIPE_LABEL, promptOf } from "./run.ts";

/** A Challenge as plain buttons, for the side modes (Attract mode, Continue). Scroll Challenges are left out. */
export interface QuizCard {
  challenge: Challenge;
  prompt: string;
  options: string[];
  correct: number;
}

/** Swipe Challenges become two buttons: 真 TRUE first, 嘘 FALSE second. */
export function quizCard(challenge: Challenge, rng: Rng): QuizCard {
  const c = pickVariant(challenge, rng);
  if (c.format === "swipe") {
    return { challenge: c, prompt: c.statement, options: [SWIPE_LABEL.true, SWIPE_LABEL.false], correct: c.truth ? 0 : 1 };
  }
  const options = shuffle([c.answer, ...c.decoys], rng);
  return { challenge: c, prompt: promptOf(c), options, correct: options.indexOf(c.answer) };
}

export function quizPool(pool: readonly Challenge[], maxTier = 4): Challenge[] {
  return pool.filter((c) => c.format !== "scroll" && c.tier <= maxTier);
}
