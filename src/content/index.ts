import capturesFile from "./captures.json" with { type: "json" };
import { CHALLENGES } from "./challenges.ts";
import type { Capture, CaptureFile, Challenge } from "./types.ts";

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

export * from "./types.ts";
