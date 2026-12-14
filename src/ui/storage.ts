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

const HIGH_SCORE_KEY = "rpm-fu:high-score";

export function loadHighScore(): number {
  return loadNumber(HIGH_SCORE_KEY, 0);
}

/** Stores the score if it beats the record. Returns true on a new record. */
export function submitHighScore(score: number): boolean {
  if (score <= loadHighScore()) return false;
  saveNumber(HIGH_SCORE_KEY, score);
  return true;
}
