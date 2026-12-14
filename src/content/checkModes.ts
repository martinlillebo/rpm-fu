import { displayLines, evidenceProblems } from "./check.ts";
import type { CaptureFile, Diagnosis, Distro, SchoolsChallenge } from "./types.ts";

const DISTROS: Distro[] = ["fedora", "alma"];

/** Limits for the Diagnosis and Two schools screens (wider than a Boss scroll: these are not timed). */
export const MODE_LIMITS = { promptWords: 14, optionChars: 40, answerLines: 8, answerCols: 44, shownLines: 6 } as const;

const words = (s: string) => s.trim().split(/\s+/).length;

/** ADR 0005: every option is a Capture; the right command's output is identical on both distros and proves the step. */
export function checkDiagnoses(list: Diagnosis[], file: CaptureFile): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const d of list) {
    const err = (msg: string) => errors.push(`Diagnosis ${d.id}: ${msg}`);
    if (ids.has(d.id)) err("duplicate id");
    ids.add(d.id);
    if (d.steps.length < 2 || d.steps.length > 3) err("needs 2–3 steps");
    d.steps.forEach((s, i) => {
      const at = (msg: string) => err(`step ${i + 1}: ${msg}`);
      if (words(s.prompt) > MODE_LIMITS.promptWords) at(`prompt has ${words(s.prompt)} words`);
      const options = [s.answer, ...s.decoys];
      if (options.length < 3 || options.length > 4) at("needs 3–4 options");
      if (new Set(options).size !== options.length) at("options must be distinct");
      for (const id of options) {
        const cap = file.captures[id];
        if (!cap) at(`unknown capture ${id}`);
        else if (cap.command.length > MODE_LIMITS.optionChars) at(`command "${cap.command}" is longer than ${MODE_LIMITS.optionChars}`);
      }
      const cap = file.captures[s.answer];
      if (cap) {
        if (cap.fedora.stdout !== cap.alma.stdout || cap.fedora.exitCode !== cap.alma.exitCode) {
          at(`right command ${s.answer} must print the same on Fedora and AlmaLinux`);
        }
        const lines = displayLines(cap.fedora.stdout);
        if (lines.length > MODE_LIMITS.answerLines) at(`right command prints ${lines.length} lines`);
        const wide = lines.filter((l) => l.length > MODE_LIMITS.answerCols);
        if (wide.length) at(`right command lines wider than ${MODE_LIMITS.answerCols}: ${JSON.stringify(wide)}`);
      }
      if (s.evidence.length === 0) at("needs Evidence");
      for (const ev of s.evidence) {
        const c = file.captures[ev.capture];
        if (!c) at(`unknown capture ${ev.capture}`);
        else for (const dist of DISTROS) for (const p of evidenceProblems(ev, c[dist])) at(`${ev.capture} [${dist}] ${p}`);
      }
    });
    const r = d.rootCause;
    const opts = [r.answer, ...r.decoys];
    if (new Set(opts).size !== opts.length) err("root cause options must be distinct");
    for (const o of opts) if (o.length > MODE_LIMITS.optionChars) err(`root cause "${o}" is longer than ${MODE_LIMITS.optionChars}`);
    if (r.evidence.length === 0) err("root cause needs Evidence");
    for (const ev of r.evidence) {
      const c = file.captures[ev.capture];
      if (!c) err(`unknown capture ${ev.capture}`);
      else for (const dist of DISTROS) for (const p of evidenceProblems(ev, c[dist])) err(`root cause ${ev.capture} [${dist}] ${p}`);
    }
  }
  return errors;
}

function output(file: CaptureFile, id: string, d: Distro): string {
  const r = file.captures[id]![d];
  return r.stdout + r.stderr;
}

/** ADR 0006: each Two schools Challenge must name a real difference, proven on both sides. */
export function checkSchools(list: SchoolsChallenge[], file: CaptureFile): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const c of list) {
    const err = (msg: string) => errors.push(`Two schools ${c.id}: ${msg}`);
    if (ids.has(c.id)) err("duplicate id");
    ids.add(c.id);
    if (words(c.prompt) > MODE_LIMITS.promptWords) err(`prompt has ${words(c.prompt)} words`);
    const opts = [c.answer, ...c.decoys];
    if (opts.length < 2 || opts.length > 4) err("needs 2–4 options");
    if (new Set(opts).size !== opts.length) err("options must be distinct");
    for (const o of opts) if (o.length > MODE_LIMITS.optionChars) err(`option "${o}" is longer than ${MODE_LIMITS.optionChars}`);
    const cap = file.captures[c.capture];
    if (!cap) {
      err(`unknown capture ${c.capture}`);
      continue;
    }
    if (cap.fedora.stdout === cap.alma.stdout && cap.fedora.stderr === cap.alma.stderr && cap.fedora.exitCode === cap.alma.exitCode) {
      err("the two schools print the same: no difference to teach");
    }
    for (const d of DISTROS) {
      const other: Distro = d === "fedora" ? "alma" : "fedora";
      const mark = c[d];
      if (mark.shows.length === 0 && mark.exitCode === undefined) err(`[${d}] needs a mark`);
      if (mark.exitCode !== undefined && cap[d].exitCode !== mark.exitCode) err(`[${d}] exit ${cap[d].exitCode}, expected ${mark.exitCode}`);
      if (mark.exitCode !== undefined && cap[other].exitCode === mark.exitCode && mark.shows.length === 0) {
        err(`[${d}] exit code ${mark.exitCode} is the same on ${other}`);
      }
      for (const s of mark.shows) {
        if (!output(file, c.capture, d).includes(s)) err(`[${d}] does not show ${JSON.stringify(s)}`);
        if (output(file, c.capture, other).includes(s)) err(`[${other}] also shows ${JSON.stringify(s)}: not a difference`);
      }
    }
  }
  return errors;
}
