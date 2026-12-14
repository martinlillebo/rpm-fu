import { describe, expect, it } from "vitest";
import capturesFile from "./captures.json" with { type: "json" };
import { CHALLENGES } from "./challenges.ts";
import { checkContent } from "./check.ts";
import type { CaptureFile, Challenge } from "./types.ts";

const file = capturesFile as CaptureFile;

describe("content", () => {
  it("every Challenge is proven on both distros and fits the text limits", () => {
    expect(checkContent(CHALLENGES, file)).toEqual([]);
  });

  it("rejects a Challenge whose Evidence only holds on one distro", () => {
    const bad: Challenge = {
      id: "bad",
      format: "which-technique",
      topic: "transaction-history",
      tier: 2,
      technique: "dnf history list",
      prompt: "Transactions that touched katana?",
      answer: "dnf history list katana",
      decoys: ["a", "b", "c"],
      explanation: "x",
      evidence: [{ capture: "history-list-katana", exitCode: 0 }],
    };
    expect(checkContent([bad], file).some((e) => e.includes("[fedora] exit"))).toBe(true);
  });

  it("rejects a Boss showing dnf output", () => {
    const bad: Challenge = {
      id: "bad-boss",
      format: "scroll",
      topic: "repository-metadata",
      tier: 2,
      technique: "dnf search",
      capture: "search-smoke",
      prompt: "What matched?",
      answer: "smoke-bomb",
      decoys: ["a", "b", "c"],
      explanation: "x",
      evidence: [{ capture: "search-smoke", exitCode: 0 }],
    };
    const errors = checkContent([bad], file);
    expect(errors.some((e) => e.includes("differs between Fedora and AlmaLinux"))).toBe(true);
    expect(errors.some((e) => e.includes("must be rpm output"))).toBe(true);
  });
});
