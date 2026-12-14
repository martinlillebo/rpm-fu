import { parseCollection, type Collection } from "../game/collection.ts";
import { parseHighScores, topScore, type HighScoreEntry } from "../game/highScores.ts";

// localStorage can throw (private mode, disabled storage); the game must keep working without it.

export function loadNumber(key: string, fallback = 0): number {
  try {
    const v = Number(localStorage.getItem(key));
    return Number.isFinite(v) && v > 0 ? v : fallback;
  } catch {
    return fallback;
  }
}

export function saveNumber(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* ignore */
  }
}

export function loadBool(key: string, fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v === "1";
  } catch {
    return fallback;
  }
}

export function saveBool(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? "1" : "0");
  } catch {
    /* ignore */
  }
}

/** Legacy single record, migrated into the table on first load. */
const HIGH_SCORE_KEY = "rpm-fu:high-score";
const HIGH_SCORES_KEY = "rpm-fu:high-scores";

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    return parseHighScores(raw === null ? null : JSON.parse(raw), raw === null ? loadNumber(HIGH_SCORE_KEY, 0) : 0);
  } catch {
    return [];
  }
}

export function saveHighScores(table: readonly HighScoreEntry[]): void {
  try {
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(table));
    localStorage.removeItem(HIGH_SCORE_KEY);
  } catch {
    /* ignore */
  }
}

export function loadHighScore(): number {
  return topScore(loadHighScores());
}

const COLLECTION_KEY = "rpm-fu:collection";

export function loadCollection(): Collection {
  try {
    return parseCollection(JSON.parse(localStorage.getItem(COLLECTION_KEY) ?? "{}"));
  } catch {
    return {};
  }
}

export function saveCollection(col: Collection): void {
  try {
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(col));
  } catch {
    /* ignore */
  }
}
