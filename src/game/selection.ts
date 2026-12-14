import { TOPIC_ORDER, type Challenge, type Topic } from "../content/index.ts";
import { pick, type Rng } from "./rng.ts";
import { RULES, isBossIndex, maxTierAt, unlockedTopicCount } from "./rules.ts";

export function unlockedTopics(index: number): Topic[] {
  return TOPIC_ORDER.slice(0, unlockedTopicCount(index, TOPIC_ORDER.length));
}

/** The topic that unlocks exactly at `index`, if any (never at index 0). */
export function newlyUnlockedTopic(index: number): Topic | undefined {
  if (index === 0 || index % RULES.challengesPerTopicUnlock !== 0) return undefined;
  const now = unlockedTopicCount(index, TOPIC_ORDER.length);
  const before = unlockedTopicCount(index - 1, TOPIC_ORDER.length);
  return now > before ? TOPIC_ORDER[now - 1] : undefined;
}

type Filter = (c: Challenge) => boolean;

/**
 * Choose the Challenge for position `index` of a Run.
 *
 * Rules are applied as an ordered list of preferences; the first one with any candidate wins,
 * so small or lopsided pools degrade gracefully instead of failing. Repeats happen only once
 * every Challenge in the pool has been seen (and never the same one twice in a row if avoidable).
 */
export function selectChallenge(
  pool: readonly Challenge[],
  index: number,
  seen: ReadonlySet<string>,
  rng: Rng,
  lastId?: string,
  weakSpots?: ReadonlySet<string>,
): Challenge {
  if (pool.length === 0) throw new Error("Challenge pool is empty");
  // Tier 4 (real distro packages) stays out until it unlocks, even in fallbacks, unless nothing else is left.
  if (maxTierAt(index) < 4 && pool.some((c) => c.tier < 4)) pool = pool.filter((c) => c.tier < 4);

  let fresh = pool.filter((c) => !seen.has(c.id));
  if (fresh.length === 0) {
    fresh = pool.filter((c) => c.id !== lastId);
    if (fresh.length === 0) fresh = pool.slice();
  }

  const unlocked = new Set(unlockedTopics(index));
  const maxTier = maxTierAt(index);
  const isUnlocked: Filter = (c) => unlocked.has(c.topic);
  const tierOk: Filter = (c) => c.tier <= maxTier;
  const isScroll: Filter = (c) => c.format === "scroll";
  const regular: Filter = (c) => !isScroll(c);
  const all =
    (...fs: Filter[]): Filter =>
    (c) =>
      fs.every((f) => f(c));

  // [filter, reaches beyond unlocked topics]
  const preferences: Array<[Filter, boolean]> = [];
  if (isBossIndex(index)) {
    preferences.push([all(isScroll, isUnlocked, tierOk), false], [all(isScroll, isUnlocked), false], [isScroll, true]);
  } else {
    // About 1 in 5 regular draws revisits a Weak spot, even one seen earlier in this Run.
    if (weakSpots && weakSpots.size > 0 && rng() < RULES.weakSpotRate) {
      const weak = pool.filter((c) => regular(c) && weakSpots.has(c.technique) && c.id !== lastId);
      const unseen = weak.filter((c) => !seen.has(c.id));
      if (weak.length > 0) return pick(unseen.length > 0 ? unseen : weak, rng);
    }
    // Introduce unlocked topics the Run hasn't shown yet (also catches up when an unlock lands on a Boss slot).
    const shownTopics = new Set(pool.filter((c) => seen.has(c.id)).map((c) => c.topic));
    const fresher: Filter = (c) => isUnlocked(c) && !shownTopics.has(c.topic);
    preferences.push([all(regular, tierOk, fresher), false]);
  }
  preferences.push(
    [all(regular, isUnlocked, tierOk), false],
    [all(regular, tierOk), true],
    [all(regular, isUnlocked), false],
    [regular, true],
    [() => true, true],
  );

  for (const [pref, beyond] of preferences) {
    const candidates = fresh.filter(pref);
    if (candidates.length > 0) return pickByTechnique(beyond ? earliestTopics(candidates) : candidates, rng);
  }
  return pickByTechnique(fresh, rng);
}

/**
 * Pick a Technique uniformly, then one of its Challenges, so Techniques with many Challenges
 * (rpm -qf) do not crowd out the rest.
 */
export function pickByTechnique(candidates: readonly Challenge[], rng: Rng): Challenge {
  const techniques = [...new Set(candidates.map((c) => c.technique))];
  const technique = pick(techniques, rng);
  return pick(candidates.filter((c) => c.technique === technique), rng);
}

/** When reaching past the unlocked topics, borrow from the next topic in TOPIC_ORDER first. */
function earliestTopics(candidates: Challenge[]): Challenge[] {
  const order = (c: Challenge) => TOPIC_ORDER.indexOf(c.topic);
  const min = Math.min(...candidates.map(order));
  return candidates.filter((c) => order(c) === min);
}
