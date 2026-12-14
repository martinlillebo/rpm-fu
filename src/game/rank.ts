export type RankLetter = "S" | "A" | "B" | "C" | "F";

export interface Rank {
  letter: RankLetter;
  title: string;
  romaji: string;
  /** Lowest score that earns this Rank. */
  minScore: number;
}

/**
 * Best first. PLACEHOLDER thresholds: tune after playtesting.
 * Rough guide: ~15 correct answers with a few Bosses and a decent Combo lands around 5000–8000.
 */
export const RANKS: readonly Rank[] = [
  { letter: "S", title: "RPM 将軍", romaji: "shōgun", minScore: 10_000 },
  { letter: "A", title: "侍", romaji: "samurai", minScore: 5_000 },
  { letter: "B", title: "弟子", romaji: "deshi", minScore: 2_000 },
  { letter: "C", title: "素人", romaji: "shirōto", minScore: 500 },
  { letter: "F", title: "敗北者", romaji: "haibokusha", minScore: 0 },
];

export function rankFor(score: number): Rank {
  return RANKS.find((r) => score >= r.minScore) ?? RANKS[RANKS.length - 1]!;
}
