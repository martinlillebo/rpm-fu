/** Technique collection (目録 mokuroku): the player's record per Technique. Pure; storage lives in the UI. */

export interface TechniqueRecord {
  /** Correct answers ever. */
  correct: number;
  /** Consecutive correct answers up to the most recent one. */
  streak: number;
  /** The most recent answer was wrong: a Weak spot. */
  weak: boolean;
}

export type Collection = Record<string, TechniqueRecord>;

export type TechniqueStatus = "unseen" | "missed" | "learned" | "mastered";

/** Correct this many times in a row to master a Technique. */
export const MASTERY_STREAK = 3;

export function recordAnswer(col: Collection, technique: string, correct: boolean): Collection {
  const prev = col[technique] ?? { correct: 0, streak: 0, weak: false };
  const next: TechniqueRecord = correct
    ? { correct: prev.correct + 1, streak: prev.streak + 1, weak: false }
    : { correct: prev.correct, streak: 0, weak: true };
  return { ...col, [technique]: next };
}

/** Mastery follows the current streak: a wrong answer drops a mastered Technique back to a Weak spot. */
export function techniqueStatus(rec: TechniqueRecord | undefined): TechniqueStatus {
  if (!rec) return "unseen";
  if (rec.streak >= MASTERY_STREAK) return "mastered";
  return rec.correct > 0 ? "learned" : "missed";
}

export function weakSpots(col: Collection): Set<string> {
  return new Set(Object.entries(col).filter(([, r]) => r.weak).map(([t]) => t));
}

/** Tolerant parse of stored data; anything malformed is dropped. */
export function parseCollection(raw: unknown): Collection {
  const out: Collection = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!v || typeof v !== "object") continue;
    const r = v as Record<string, unknown>;
    const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    out[k] = { correct: n(r.correct), streak: n(r.streak), weak: r.weak === true };
  }
  return out;
}
