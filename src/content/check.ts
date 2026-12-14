import { expandVariants } from "./variants.ts";
import {
  LIMITS,
  TOPIC_ORDER,
  type CaptureFile,
  type CaptureResult,
  type Challenge,
  type Distro,
  type Evidence,
  type Example,
} from "./types.ts";

const DISTROS: Distro[] = ["fedora", "alma"];
const MAX_COMMAND_CHARS = 60;

const words = (s: string) => s.trim().split(/\s+/).length;

export function displayLines(stdout: string): string[] {
  return stdout.replace(/\s+$/, "").split("\n");
}

export function evidenceProblems(ev: Evidence, r: CaptureResult): string[] {
  const problems: string[] = [];
  if (ev.exitCode !== undefined && r.exitCode !== ev.exitCode)
    problems.push(`exit ${r.exitCode}, expected ${ev.exitCode}`);
  const out = r.stdout + r.stderr;
  for (const s of ev.contains ?? [])
    if (!out.includes(s))
      problems.push(`does not contain ${JSON.stringify(s)}`);
  for (const s of ev.notContains ?? [])
    if (r.stdout.includes(s))
      problems.push(`unexpectedly contains ${JSON.stringify(s)}`);
  return problems;
}

/**
 * Enforces ADR 0001 and the text limits. Returns a list of problems; empty means valid.
 */
export function checkContent(
  challenges: Challenge[],
  file: CaptureFile,
  examples: Example[] = [],
): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();

  for (const base of challenges) {
    if (ids.has(base.id)) errors.push(`${base.id}: duplicate id`);
    ids.add(base.id);
    const versions = expandVariants(base);
    for (const [i, c] of versions.entries()) {
      const err = (msg: string) =>
        errors.push(`${c.id}${i ? ` (variant ${i})` : ""}: ${msg}`);
      if (
        c.format === "swipe" ? "answer" in c || "decoys" in c : "statement" in c
      )
        err("variant fields do not match the format");
      if (!TOPIC_ORDER.includes(c.topic)) err(`unknown topic ${c.topic}`);
      if (!c.explanation.trim()) err("missing explanation");

      const text = c.format === "swipe" ? c.statement : c.prompt;
      if (words(text) > LIMITS.promptWords)
        err(`prompt has ${words(text)} words (max ${LIMITS.promptWords})`);

      if (c.format !== "swipe") {
        const options = [c.answer, ...c.decoys];
        for (const o of options) {
          if (o.length > LIMITS.buttonChars)
            err(
              `option "${o}" is ${o.length} chars (max ${LIMITS.buttonChars})`,
            );
        }
        if (new Set(options).size !== options.length)
          err("answer and decoys must be distinct");
        if (c.evidence.length === 0)
          err("needs Evidence: the correct answer must be proven by a Capture");
      }

      if (c.format === "which-technique") {
        // Evidence about the canonical command must also hold for every accepted spelling.
        const canonical = c.evidence.filter(
          (ev) => file.captures[ev.capture]?.command === c.answer,
        );
        for (const a of c.accepts ?? []) {
          const caps = Object.values(file.captures).filter(
            (cap) => cap.command === a,
          );
          if (!caps.some((cap) => cap.fedora.exitCode === cap.alma.exitCode)) {
            err(
              `accepted command "${a}" needs a Capture of exactly that command with the same exit code on both distros`,
            );
            continue;
          }
          if (a === c.answer) continue;
          const proven = caps.some((cap) =>
            canonical.length
              ? canonical.every((ev) =>
                  DISTROS.every(
                    (d) => evidenceProblems(ev, cap[d]).length === 0,
                  ),
                )
              : cap.fedora.stdout === cap.alma.stdout,
          );
          if (!proven) {
            err(
              `accepted command "${a}" must satisfy the answer's Evidence (or give identical output on both distros)`,
            );
          }
        }
      }

      for (const ev of c.evidence) {
        const cap = file.captures[ev.capture];
        if (!cap) {
          err(`unknown capture ${ev.capture}`);
          continue;
        }
        for (const d of DISTROS) {
          for (const p of evidenceProblems(ev, cap[d]))
            err(`${ev.capture} [${d}] ${p}`);
        }
      }

      if (c.format === "scroll") {
        const cap = file.captures[c.capture];
        if (!cap) {
          err(`unknown capture ${c.capture}`);
          continue;
        }
        if (cap.fedora.stdout !== cap.alma.stdout)
          err(
            `displayed capture ${c.capture} differs between Fedora and AlmaLinux`,
          );
        if (cap.fedora.exitCode !== cap.alma.exitCode)
          err(`displayed capture ${c.capture} exit codes differ`);
        if (cap.command.length > MAX_COMMAND_CHARS)
          err(
            `command is ${cap.command.length} chars (max ${MAX_COMMAND_CHARS})`,
          );
        const lines = displayLines(cap.fedora.stdout);
        if (lines.length > LIMITS.scrollLines)
          err(`output has ${lines.length} lines (max ${LIMITS.scrollLines})`);
        const wide = lines.filter((l) => l.length > LIMITS.scrollCols);
        if (wide.length)
          err(
            `output lines wider than ${LIMITS.scrollCols}: ${JSON.stringify(wide)}`,
          );
        if (cap.command.startsWith("dnf"))
          err(
            "Boss output must be rpm output (dnf output differs between versions)",
          );
      }
    }
  }

  for (const topic of TOPIC_ORDER.slice(0, 2)) {
    if (
      !challenges.some(
        (c) => c.topic === topic && c.tier === 1 && c.format !== "scroll",
      )
    ) {
      errors.push(
        `topic ${topic}: needs a tier 1 non-Boss Challenge for the opening of a Run`,
      );
    }
  }

  const exampleTechniques = new Set<string>();
  for (const ex of examples) {
    if (exampleTechniques.has(ex.technique))
      errors.push(`Example ${ex.technique}: duplicate`);
    exampleTechniques.add(ex.technique);
    if (ex.captures.length === 0)
      errors.push(`Example ${ex.technique}: needs at least one Capture`);
    for (const id of ex.captures) {
      if (!file.captures[id])
        errors.push(`Example ${ex.technique}: unknown capture ${id}`);
    }
  }
  if (examples.length) {
    for (const t of new Set(challenges.map((c) => c.technique))) {
      if (!exampleTechniques.has(t))
        errors.push(`Technique ${t}: no Example for the Review scroll`);
    }
  }

  return errors;
}
