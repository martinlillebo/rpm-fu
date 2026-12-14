import { RULES } from "./rules.ts";

/** ×(1 + combo/5), capped at ×4. `combo` is the streak before this answer. */
export function comboMultiplier(combo: number): number {
  const s = RULES.scoring;
  return Math.min(s.comboCap, 1 + Math.max(0, combo) / s.comboDivisor);
}

/** Up to +50% for an instant answer, fading linearly to 0 at the end of the first third. */
export function speedBonus(elapsedMs: number, limitMs: number): number {
  const s = RULES.scoring;
  if (limitMs <= 0) return 0;
  const f = Math.max(0, elapsedMs) / limitMs;
  if (f >= s.speedWindow) return 0;
  return s.speedBonusMax * (1 - f / s.speedWindow);
}

export interface ScoreBreakdown {
  base: number;
  multiplier: number;
  speedBonus: number;
  points: number;
}

export function scoreCorrectAnswer(opts: {
  isBoss: boolean;
  comboBefore: number;
  elapsedMs: number;
  limitMs: number;
}): ScoreBreakdown {
  const base = opts.isBoss ? RULES.scoring.boss : RULES.scoring.correct;
  const multiplier = comboMultiplier(opts.comboBefore);
  const bonus = speedBonus(opts.elapsedMs, opts.limitMs);
  return { base, multiplier, speedBonus: bonus, points: Math.round(base * multiplier * (1 + bonus)) };
}
