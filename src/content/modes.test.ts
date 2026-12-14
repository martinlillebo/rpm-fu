import { describe, expect, it } from "vitest";
import capturesFile from "./captures.json" with { type: "json" };
import { checkDiagnoses, checkSchools } from "./checkModes.ts";
import { DIAGNOSES } from "./diagnoses.ts";
import { SCHOOLS } from "./schools.ts";
import type { CaptureFile } from "./types.ts";

const file = capturesFile as CaptureFile;

describe("Diagnosis and Two schools content", () => {
  it("holds against the Captures", () => {
    expect(checkDiagnoses(DIAGNOSES, file)).toEqual([]);
    expect(checkSchools(SCHOOLS, file)).toEqual([]);
    expect(DIAGNOSES.length).toBeGreaterThanOrEqual(4);
  });

  it("rejects a Two schools Challenge whose mark shows on both distros", () => {
    const bad = { ...SCHOOLS[0]!, fedora: { shows: ["0"] } };
    expect(checkSchools([bad], file).some((e) => e.includes("not a difference"))).toBe(true);
  });

  it("rejects a Diagnosis whose right command differs between distros", () => {
    const d = DIAGNOSES[0]!;
    const bad = { ...d, steps: [{ ...d.steps[0]!, answer: "dx-qf-sshd-config", decoys: d.steps[0]!.decoys }, d.steps[1]!] };
    expect(checkDiagnoses([bad], file).some((e) => e.includes("same on Fedora and AlmaLinux"))).toBe(true);
  });
});
