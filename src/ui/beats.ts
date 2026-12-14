// Pure timelines for the two-frame fight choreography (spec section 1). No DOM here, so the timing budget is testable.

export type Move = "flykick" | "roundhouse" | "palm";
export type ImpactKind = "light" | "strike" | "finisher" | "hurt";

/**
 * One held frame of the Sensei. Positions are cuts, never tweens:
 * `at` is the fraction of the reach to the Enemy, `lift` the fraction of the stage height above the floor.
 */
export type Beat =
  /** Speed lines plus an instant reposition, held for `ms`. */
  | { do: "travel"; pose: string; at: number; lift?: number; ms: number }
  /** Wind-up stance held in place for `ms` (120–180ms). */
  | { do: "windup"; pose: string; ms: number }
  /** Hard cut to the strike pose; impact, then a hit-stop of `ms`. */
  | { do: "strike"; pose: string; at: number; lift?: number; impact: ImpactKind; ms: number };

export const WINDUP_MIN_MS = 120;
export const WINDUP_MAX_MS = 180;
/** Spec section 1: a normal defeat takes about 500ms or less from answer to Enemy launch. */
export const DEFEAT_BUDGET_MS = 500;

const windup = (move: Move, ms = 150): Beat => ({ do: "windup", pose: `${move}-windup`, ms });

const STRIKE_AT: Record<Move, { at: number; lift?: number }> = {
  flykick: { at: 1, lift: 0.16 },
  roundhouse: { at: 0.85 },
  palm: { at: 0.92 },
};

const strike = (move: Move, impact: ImpactKind, ms: number): Beat => ({ do: "strike", pose: move, ...STRIKE_AT[move], impact, ms });

/** Beats from the answer up to the blow that launches the Enemy. Every attack is a wind-up/strike pair. */
export function defeatBeats(move: Move, boss: boolean): Beat[] {
  if (!boss) {
    return [{ do: "travel", pose: "dash", at: STRIKE_AT[move].at - 0.12, ms: 60 }, windup(move), strike(move, "strike", 80)];
  }
  return [
    { do: "travel", pose: "dash", at: 0.8, ms: 60 },
    windup("palm", 120),
    strike("palm", "light", 60),
    windup("roundhouse", 120),
    strike("roundhouse", "light", 60),
    windup("palm", 120),
    strike("palm", "light", 60),
    { do: "travel", pose: "land", at: 0.5, ms: 80 },
    windup("flykick", 180),
    strike("flykick", "finisher", 130),
  ];
}

/** Total time of a beat list, in ms. */
export const beatsMs = (beats: readonly Beat[]): number => beats.reduce((t, b) => t + b.ms, 0);
