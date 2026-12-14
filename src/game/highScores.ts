import { rankFor, type RankLetter } from "./rank.ts";
import { RULES } from "./rules.ts";

/** One row of the high-score table (番付 banzuke). Pure; storage lives in the UI. */
export interface HighScoreEntry {
  initials: string;
  score: number;
  rank: RankLetter;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** Hardest Technique solved in the Run (highest tier), if any. */
  technique?: string;
  tier?: number;
}

export const INITIALS_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-";
const RANK_LETTERS: readonly RankLetter[] = ["S", "A", "B", "C", "F"];

/** Best first; ties keep the older entry on top. */
export function insertScore(table: readonly HighScoreEntry[], entry: HighScoreEntry): { table: HighScoreEntry[]; position: number } {
  const next = table.slice();
  let i = next.findIndex((e) => entry.score > e.score);
  if (i < 0) i = next.length;
  next.splice(i, 0, entry);
  const trimmed = next.slice(0, RULES.highScores.size);
  return { table: trimmed, position: i < trimmed.length ? i : -1 };
}

export function qualifies(table: readonly HighScoreEntry[], score: number): boolean {
  if (score <= 0) return false;
  return table.length < RULES.highScores.size || score > table[table.length - 1]!.score;
}

export function topScore(table: readonly HighScoreEntry[]): number {
  return table[0]?.score ?? 0;
}

/** The highest-tier Technique among correct answers; the latest one wins a tie. */
export function hardestSolved(
  review: readonly { correct: boolean; challengeId: string; technique: string }[],
  tierOf: (challengeId: string) => number | undefined,
): { technique: string; tier: number } | undefined {
  let best: { technique: string; tier: number } | undefined;
  for (const e of review) {
    if (!e.correct) continue;
    const tier = tierOf(e.challengeId) ?? 0;
    if (!best || tier >= best.tier) best = { technique: e.technique, tier };
  }
  return best;
}

export function cleanInitials(s: string): string {
  const up = [...s.toUpperCase()].filter((c) => INITIALS_ALPHABET.includes(c)).join("");
  return up.slice(0, RULES.highScores.initials).padEnd(RULES.highScores.initials, "A");
}

/** Step a letter through the alphabet, wrapping. */
export function cycleLetter(letter: string, delta: number): string {
  const n = INITIALS_ALPHABET.length;
  const i = Math.max(0, INITIALS_ALPHABET.indexOf(letter));
  return INITIALS_ALPHABET[(((i + delta) % n) + n) % n]!;
}

/**
 * Tolerant parse of the stored table. `legacy` is the old single high score (rpm-fu:high-score),
 * kept as a "???" row so nobody loses their record.
 */
export function parseHighScores(raw: unknown, legacy = 0): HighScoreEntry[] {
  const out: HighScoreEntry[] = [];
  if (Array.isArray(raw)) {
    for (const v of raw) {
      if (!v || typeof v !== "object") continue;
      const r = v as Record<string, unknown>;
      if (typeof r.score !== "number" || !Number.isFinite(r.score) || r.score <= 0) continue;
      const e: HighScoreEntry = {
        initials: typeof r.initials === "string" && r.initials !== "???" ? cleanInitials(r.initials) : "???",
        score: Math.floor(r.score),
        rank: RANK_LETTERS.includes(r.rank as RankLetter) ? (r.rank as RankLetter) : "F",
        date: typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : "",
      };
      if (typeof r.technique === "string") e.technique = r.technique;
      if (typeof r.tier === "number") e.tier = r.tier;
      out.push(e);
    }
  }
  out.sort((a, b) => b.score - a.score);
  if (legacy > 0 && out.length === 0) out.push({ initials: "???", score: Math.floor(legacy), rank: rankFor(legacy).letter, date: "" });
  return out.slice(0, RULES.highScores.size);
}
