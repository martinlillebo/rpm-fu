// FOSS tributes (see ADR 0002): cosmetic only, never touching score or Rank.
import type { Rng } from "../game/rng.ts";

/** GNU elder (ヌー仙人 Nū-sennin) proverbs, shown in Practice mode. */
export const PROVERBS = [
  "Freedom is the first technique.",
  "Read the source, young one.",
  "Free as in freedom, not as in free beer.",
  "Four freedoms, four stances: run, study, share, improve.",
  "Ask rpm before you blame the network.",
  "A package shared is a package improved.",
  "Even the kernel began as a hobby.",
  "Release early, release often.",
] as const;

/** The Tux Mentor visits after the 1st, 4th, 7th… Boss cleared in a Run. */
export const MENTOR_EVERY = 3;

export function mentorVisits(bossesCleared: number): boolean {
  return bossesCleared > 0 && bossesCleared % MENTOR_EVERY === 1;
}

/** General tips when the player has no Weak spot. */
export const MENTOR_TIPS = [
  "rpm asks the local database; dnf also asks the repositories.",
  "rpm -qf answers “which package owns this file?”",
  "dnf history remembers every Transaction. Read it like a diary.",
  "rpm -V compares files on disk with what the package shipped.",
] as const;

export interface HintSource {
  technique: string;
  explanation: string;
}

/** A free hint: a Weak spot's explanation if there is one, else a general tip. */
export function mentorHint(weak: readonly HintSource[], rng: Rng): { technique?: string; text: string } {
  if (weak.length > 0) {
    const w = weak[Math.floor(rng() * weak.length)]!;
    return { technique: w.technique, text: w.explanation };
  }
  return { text: MENTOR_TIPS[Math.floor(rng() * MENTOR_TIPS.length)]! };
}

export type KonamiInput = "up" | "down" | "left" | "right" | "b" | "a";

export const KONAMI: readonly KonamiInput[] = ["up", "up", "down", "down", "left", "right", "left", "right", "b", "a"];

/** Tracks ↑↑↓↓←→←→BA; `push` returns true when the code completes. */
export class KonamiDetector {
  #at = 0;

  push(input: KonamiInput): boolean {
    if (input === KONAMI[this.#at]) this.#at++;
    // A wrong input restarts; an extra ↑ after ↑↑ keeps the last two.
    else this.#at = input !== "up" ? 0 : this.#at === 2 ? 2 : 1;
    if (this.#at === KONAMI.length) {
      this.#at = 0;
      return true;
    }
    return false;
  }

  /** All arrows are in; the next inputs are B then A (taps on touch screens). */
  get awaitingButtons(): boolean {
    return this.#at >= 8;
  }

  reset(): void {
    this.#at = 0;
  }
}

export function konamiKey(key: string): KonamiInput | null {
  switch (key) {
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    case "ArrowLeft":
      return "left";
    case "ArrowRight":
      return "right";
    case "b":
    case "B":
      return "b";
    case "a":
    case "A":
      return "a";
    default:
      return null;
  }
}
