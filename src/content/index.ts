import capturesFile from "./captures.json" with { type: "json" };
import { CHALLENGES } from "./challenges.ts";
import { EXAMPLES } from "./examples.ts";
import { DIAGNOSES } from "./diagnoses.ts";
import { INCIDENTS } from "./incidents.ts";
import { SCHOOLS } from "./schools.ts";
import type { Capture, CaptureFile, CaptureResult, Challenge, Diagnosis, Distro, ExampleView, Incident, SchoolsChallenge } from "./types.ts";

const file = capturesFile as CaptureFile;

export function getCapture(id: string): Capture | undefined {
  return file.captures[id];
}

/** The output shown to the player. Fedora and AlmaLinux output is identical for any displayed Capture. */
export function displayOutput(id: string): { command: string; output: string } {
  const c = getCapture(id);
  if (!c) throw new Error(`Unknown capture: ${id}`);
  return { command: c.command, output: c.fedora.stdout.replace(/\s+$/, "") };
}

export function allChallenges(): Challenge[] {
  return CHALLENGES;
}

export function allIncidents(): Incident[] {
  return INCIDENTS;
}

const DISTRO_LABEL = {
  fedora: "Fedora 45 · dnf5 · rpm 6",
  alma: "AlmaLinux 10 · dnf4 · rpm 4",
} as const;

function shownText(r: CaptureResult): string {
  const out = r.stdout.replace(/\s+$/, "");
  if (out) return out;
  // Errors such as "error: file ... No such file" only go to stderr.
  return r.exitCode !== 0 ? r.stderr.replace(/\s+$/, "") : "";
}

export function allDiagnoses(): Diagnosis[] {
  return DIAGNOSES;
}

export function allSchools(): SchoolsChallenge[] {
  return SCHOOLS;
}

export { DISTRO_LABEL };

/** Output of one Capture as shown in Diagnosis: one entry when both distros agree, else one per distro, labelled. */
export function captureRun(id: string): ExampleView["runs"][number] {
  const c = getCapture(id);
  if (!c) throw new Error(`Unknown capture: ${id}`);
  const fedora = shownText(c.fedora);
  const alma = shownText(c.alma);
  const outputs =
    fedora === alma && c.fedora.exitCode === c.alma.exitCode
      ? [{ label: null, text: fedora, exitCode: c.fedora.exitCode }]
      : [
          { label: DISTRO_LABEL.fedora, text: fedora, exitCode: c.fedora.exitCode },
          { label: DISTRO_LABEL.alma, text: alma, exitCode: c.alma.exitCode },
        ];
  return { command: c.command, outputs };
}

/** What one distro printed (stdout, or stderr when stdout is empty). */
export function distroOutput(id: string, d: Distro): string {
  const c = getCapture(id);
  if (!c) throw new Error(`Unknown capture: ${id}`);
  const r = c[d];
  return (r.stdout.replace(/\s+$/, "") || r.stderr.replace(/\s+$/, ""));
}

/** The Example for a Technique, for the Review scroll. */
export function getExample(technique: string): ExampleView | undefined {
  const ex = EXAMPLES.find((e) => e.technique === technique);
  if (!ex) return undefined;
  return {
    technique: ex.technique,
    note: ex.note,
    runs: ex.captures.map((id) => {
      const c = getCapture(id);
      if (!c) throw new Error(`Unknown capture: ${id}`);
      const fedora = shownText(c.fedora);
      const alma = shownText(c.alma);
      const outputs =
        fedora === alma
          ? [{ label: null, text: fedora, exitCode: c.fedora.exitCode }]
          : [
              { label: DISTRO_LABEL.fedora, text: fedora, exitCode: c.fedora.exitCode },
              { label: DISTRO_LABEL.alma, text: alma, exitCode: c.alma.exitCode },
            ];
      return { command: c.command, outputs };
    }),
  };
}

export * from "./types.ts";
