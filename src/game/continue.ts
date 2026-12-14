import type { Challenge } from "../content/index.ts";
import { pick, type Rng } from "./rng.ts";
import { RULES } from "./rules.ts";

/** Continue (コンティニュー) is offered when the Run just ended on Hits and the Run still has one left. */
export function canContinue(continuesUsed: number, practice = false): boolean {
  return !practice && continuesUsed < RULES.continue.perRun;
}

/** The Continue Challenge: a Weak spot Challenge if the player has any, else any Challenge. Never a Boss scroll. */
export function pickContinueChallenge(pool: readonly Challenge[], weak: ReadonlySet<string>, rng: Rng): Challenge {
  const plain = pool.filter((c) => c.format !== "scroll");
  const base = plain.length > 0 ? plain : pool;
  const weakOnes = base.filter((c) => weak.has(c.technique));
  return pick(weakOnes.length > 0 ? weakOnes : base, rng);
}
