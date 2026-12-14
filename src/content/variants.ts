import type { Challenge } from "./types.ts";

/** Every version of a Challenge: the base first, then each variant applied on top of it. */
export function expandVariants(c: Challenge): Challenge[] {
  const { variants, ...base } = c;
  return [
    base as Challenge,
    ...(variants ?? []).map((v) => ({ ...base, ...v }) as Challenge),
  ];
}

/** One version of a Challenge for this appearance. Draws from `rng` only when there is a choice. */
export function pickVariant(c: Challenge, rng: () => number): Challenge {
  if (!c.variants?.length) return c;
  const all = expandVariants(c);
  return all[Math.min(all.length - 1, Math.floor(rng() * all.length))]!;
}
