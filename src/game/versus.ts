import { RULES } from "./rules.ts";

/** Versus (対戦 taisen): two players on one device, same Challenge, first correct answer takes the point. Pure. */
export type Side = 0 | 1;

export interface VersusState {
  points: [number, number];
  target: number;
  /** Set once a side has reached the target. */
  winner: Side | null;
}

export function newVersus(target: number = RULES.versus.target): VersusState {
  return { points: [0, 0], target, winner: null };
}

/**
 * Who takes the point for a round. The first answer decides: correct wins it, wrong hands it to the other side.
 * null when nobody answered in time.
 */
export function roundWinner(first: { side: Side; correct: boolean } | null): Side | null {
  if (!first) return null;
  return first.correct ? first.side : other(first.side);
}

export function award(s: VersusState, side: Side | null): VersusState {
  if (s.winner !== null || side === null) return s;
  const points: [number, number] = [s.points[0], s.points[1]];
  points[side] += 1;
  return { ...s, points, winner: points[side] >= s.target ? side : null };
}

export function other(side: Side): Side {
  return side === 0 ? 1 : 0;
}

/** Desktop keyboard: 1–4 for the bottom player (side 0), 7 8 9 0 for the top player (side 1). */
export function versusKey(key: string): { side: Side; option: number } | null {
  const a = "1234".indexOf(key);
  if (a >= 0 && key.length === 1) return { side: 0, option: a };
  const b = "7890".indexOf(key);
  if (b >= 0 && key.length === 1) return { side: 1, option: b };
  return null;
}
