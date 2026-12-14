import type { Challenge, WhichTechniqueChallenge } from "../content/index.ts";

const SHORT_FLAGS = /^-[A-Za-z]+$/;

const SEGMENT_END = /[|;&]|\$\(/;

/**
 * Canonical form of a typed command, so equivalent spellings compare equal:
 * whitespace is collapsed and the short flags of the first command are merged and sorted
 * (`-q -f` = `-qf` = `-fq`). From the first `|`, `;`, `&&` or `$(` on, tokens are kept verbatim.
 * Long options keep their place; there is no option parser.
 */
export function normaliseCommand(input: string): string {
  const tokens = input.trim().split(/\s+/).filter(Boolean);
  const flags = new Set<string>();
  const head: string[] = [];
  let i = 0;
  for (; i < tokens.length; i++) {
    const t = tokens[i]!;
    if (SEGMENT_END.test(t)) break;
    if (SHORT_FLAGS.test(t)) for (const ch of t.slice(1)) flags.add(ch);
    else head.push(t);
  }
  const [program = "", ...args] = head;
  const merged = flags.size ? [`-${[...flags].sort().join("")}`] : [];
  return [program, ...merged, ...args, ...tokens.slice(i)].join(" ");
}

export function matchesCommand(input: string, accepted: readonly string[]): boolean {
  const typed = normaliseCommand(input);
  return typed !== "" && accepted.some((a) => normaliseCommand(a) === typed);
}

/** What each rpm short flag means in the query/verify modes the game teaches. */
const RPM_FLAGS: Record<string, string> = {
  q: "query",
  a: "all packages",
  f: "package owning a file",
  l: "list files",
  c: "config files",
  d: "doc files",
  i: "info (install without -q)",
  p: "a .rpm package file",
  R: "requires",
  s: "file states",
  V: "verify",
  K: "check digests and signatures",
  v: "verbose",
  e: "erase",
  U: "upgrade",
  h: "hash marks",
};

interface Parsed {
  program: string;
  flags: Set<string>;
  longs: string[];
  args: string[];
}

function parse(normalised: string): Parsed {
  const tokens = normalised.split(" ").filter(Boolean);
  const [program = "", ...rest] = tokens;
  const p: Parsed = { program, flags: new Set(), longs: [], args: [] };
  for (const t of rest) {
    if (SEGMENT_END.test(t)) break;
    if (SHORT_FLAGS.test(t)) for (const ch of t.slice(1)) p.flags.add(ch);
    else if (t.startsWith("--")) p.longs.push(t.split("=")[0]!);
    else p.args.push(t);
  }
  return p;
}

/** Levenshtein distance. */
export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length]!;
}

const flagName = (f: string) => (RPM_FLAGS[f] ? `-${f} (${RPM_FLAGS[f]})` : `-${f}`);
const list = (xs: string[]) => xs.join(", ");

/**
 * Why a typed command is not accepted, as 1–2 short lines for the player.
 * `others` are the rest of the Challenges, used to spot a command that answers a different question.
 * Returns [] when the input is accepted.
 */
export function explainTypingMiss(
  input: string,
  challenge: Pick<WhichTechniqueChallenge, "id" | "answer" | "decoys" | "accepts">,
  others: readonly Challenge[] = [],
): string[] {
  const accepted = challenge.accepts?.length ? challenge.accepts : [challenge.answer];
  const typed = normaliseCommand(input);
  if (!typed) return ["Nothing typed."];
  if (matchesCommand(input, accepted)) return [];

  const nearest = accepted
    .map((a) => ({ a, n: normaliseCommand(a) }))
    .sort((x, y) => editDistance(typed, x.n) - editDistance(typed, y.n))[0]!;
  const want = parse(nearest.n);
  const got = parse(typed);
  const reasons: string[] = [];

  if (got.program !== want.program) {
    if (editDistance(got.program, want.program) <= 2) reasons.push(`Typo: the tool is ${want.program}, not ${got.program}.`);
    else reasons.push(`Wrong tool: this job needs ${want.program}, not ${got.program}.`);
    return reasons;
  }

  const elsewhere = others.find(
    (o) => o.id !== challenge.id && o.format === "which-technique" && (o.accepts ?? [o.answer]).some((a) => normaliseCommand(a) === typed),
  );
  if (elsewhere && elsewhere.format === "which-technique") {
    reasons.push(`Right command, different question: it answers “${elsewhere.prompt}”`);
  } else if (challenge.decoys.some((d) => normaliseCommand(d) === typed)) {
    reasons.push("That is a real command, but it does a different job.");
  }

  if (got.program === "rpm") {
    const unknown = [...got.flags].filter((f) => !RPM_FLAGS[f] && !want.flags.has(f));
    if (unknown.length) reasons.push(`rpm has no ${list(unknown.map((f) => `-${f}`))} option here.`);
  }
  const missing = [...want.flags].filter((f) => !got.flags.has(f));
  const extra = [...got.flags].filter((f) => !want.flags.has(f) && (got.program !== "rpm" || RPM_FLAGS[f]));
  if (missing.includes("q") && (want.flags.size > 1 || want.longs.length)) {
    reasons.push("-q is missing: rpm needs query mode to read the database.");
  } else if (missing.length) {
    reasons.push(`Missing ${list(missing.map(flagName))}.`);
  }
  if (extra.length) reasons.push(`Not needed here: ${list(extra.map(flagName))}.`);

  const missingLong = want.longs.filter((l) => !got.longs.includes(l));
  const extraLong = got.longs.filter((l) => !want.longs.includes(l));
  for (const l of extraLong) {
    const close = missingLong.find((m) => editDistance(l, m) <= 2);
    if (close) reasons.push(`Typo: ${close}, not ${l}.`);
  }
  if (missingLong.length && !extraLong.some((l) => missingLong.some((m) => editDistance(l, m) <= 2))) {
    reasons.push(`Missing ${list(missingLong)}.`);
  } else if (extraLong.length && !missingLong.length) {
    reasons.push(`Not needed here: ${list(extraLong)}.`);
  }

  if (got.args.join(" ") !== want.args.join(" ")) {
    const g = got.args.join(" ");
    const w = want.args.join(" ");
    if (!g) reasons.push(`Missing the target: ${w}.`);
    else if (!w) reasons.push(`No target needed: ${g}.`);
    else if (editDistance(g, w) <= 2) reasons.push(`Typo in the target: ${w}, not ${g}.`);
    else reasons.push(`Wrong target: ${g} instead of ${w}.`);
  }

  if (!reasons.length) {
    const d = editDistance(typed, nearest.n);
    reasons.push(d <= 3 ? `A typo away (${d} character${d === 1 ? "" : "s"}) from: ${nearest.a}` : `Expected: ${nearest.a}`);
  }
  return reasons.slice(0, 2);
}

/** Full-command Challenges with proven accepted commands can be typed. */
export function isTypable(c: Challenge): c is WhichTechniqueChallenge & { accepts: string[] } {
  return c.format === "which-technique" && (c.accepts?.length ?? 0) > 0;
}
