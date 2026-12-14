import { describe, expect, it } from "vitest";
import capturesFile from "./captures.json" with { type: "json" };
import { CHALLENGES } from "./challenges.ts";
import { checkContent } from "./check.ts";
import { EXAMPLES } from "./examples.ts";
import { getExample } from "./index.ts";
import { LIMITS, type CaptureFile, type Challenge, type Example } from "./types.ts";

const file = capturesFile as CaptureFile;

describe("content", () => {
  it("every Challenge is proven on both distros and fits the text limits", () => {
    expect(checkContent(CHALLENGES, file, EXAMPLES)).toEqual([]);
  });

  it("every Technique has an Example that renders", () => {
    for (const t of new Set(CHALLENGES.map((c) => c.technique))) {
      const ex = getExample(t);
      expect(ex, t).toBeDefined();
      expect(ex!.runs.length).toBeGreaterThan(0);
      for (const run of ex!.runs) expect(run.outputs.length === 1 || run.outputs.every((o) => o.label)).toBe(true);
    }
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

describe("checkContent reports each kind of problem", () => {
  const result = (stdout: string, exitCode = 0) => ({ stdout, stderr: "", exitCode });
  const fixture = (): CaptureFile => ({
    generatedAt: "2026-12-14T00:00:00Z",
    images: { fedora: "fedora:test", alma: "alma:test" },
    versions: { fedora: { rpm: "6", dnf: "5" }, alma: { rpm: "4", dnf: "4" } },
    captures: {
      "ql-katana": { id: "ql-katana", command: "rpm -ql katana", fedora: result("/usr/bin/katana\n"), alma: result("/usr/bin/katana\n") },
      "search-smoke": { id: "search-smoke", command: "dnf search smoke", fedora: result("smoke-bomb\n"), alma: result("smoke-bomb\n") },
    },
  });
  const base = (): Challenge[] => [
    {
      id: "open-contents",
      format: "which-technique",
      topic: "contents",
      tier: 1,
      technique: "rpm -ql",
      prompt: "Files in katana?",
      answer: "rpm -ql katana",
      decoys: ["rpm -qi katana", "rpm -qc katana", "rpm -qd katana"],
      explanation: "x",
      evidence: [{ capture: "ql-katana", exitCode: 0, contains: ["/usr/bin/katana"], notContains: ["shuriken"] }],
    },
    { id: "open-header", format: "swipe", topic: "header", tier: 1, technique: "rpm -ql", statement: "katana ships a binary.", truth: true, explanation: "x", evidence: [] },
    {
      id: "boss",
      format: "scroll",
      topic: "contents",
      tier: 2,
      technique: "rpm -ql",
      capture: "ql-katana",
      prompt: "Which binary?",
      answer: "/usr/bin/katana",
      decoys: ["a", "b", "c"],
      explanation: "x",
      evidence: [{ capture: "ql-katana", exitCode: 0 }],
    },
  ];
  const examples = (): Example[] => [{ technique: "rpm -ql", captures: ["ql-katana"], note: "x" }];
  const boss = (cs: Challenge[]) => cs.find((c) => c.id === "boss") as Extract<Challenge, { format: "scroll" }>;
  const first = (cs: Challenge[]) => cs[0] as Extract<Challenge, { format: "which-technique" }>;
  const expectError = (errors: string[], text: string) => expect(errors.join("\n")).toContain(text);

  it("the uncorrupted fixture is valid", () => {
    expect(checkContent(base(), fixture(), examples())).toEqual([]);
  });

  it("wrong exit code", () => {
    const f = fixture();
    f.captures["ql-katana"].alma.exitCode = 1;
    expectError(checkContent(base(), f), "[alma] exit 1, expected 0");
  });

  it("missing text", () => {
    const f = fixture();
    f.captures["ql-katana"].fedora.stdout = "/usr/bin/wakizashi\n";
    expectError(checkContent(base(), f), `[fedora] does not contain "/usr/bin/katana"`);
  });

  it("unexpected text", () => {
    const f = fixture();
    f.captures["ql-katana"].alma.stdout += "/usr/bin/shuriken\n";
    expectError(checkContent(base(), f), `[alma] unexpectedly contains "shuriken"`);
  });

  it("a Boss whose output differs between distros", () => {
    const f = fixture();
    f.captures["ql-katana"].alma.stdout = "/usr/bin/katana \n";
    expectError(checkContent(base(), f), "differs between Fedora and AlmaLinux");
  });

  it("dnf output in a Boss", () => {
    const cs = base();
    boss(cs).capture = "search-smoke";
    expectError(checkContent(cs, fixture()), "must be rpm output");
  });

  it("lines too wide", () => {
    const f = fixture();
    const wide = "/usr/bin/" + "k".repeat(LIMITS.scrollCols) + "\n";
    f.captures["ql-katana"].fedora.stdout = f.captures["ql-katana"].alma.stdout = wide + "/usr/bin/katana\n";
    expectError(checkContent(base(), f), `wider than ${LIMITS.scrollCols}`);
  });

  it("too many lines", () => {
    const f = fixture();
    const many = Array.from({ length: LIMITS.scrollLines + 1 }, (_, i) => `/usr/bin/katana${i}`).join("\n");
    f.captures["ql-katana"].fedora.stdout = f.captures["ql-katana"].alma.stdout = many;
    expectError(checkContent(base(), f), `${LIMITS.scrollLines + 1} lines (max ${LIMITS.scrollLines})`);
  });

  it("an option that is too long", () => {
    const cs = base();
    first(cs).decoys[0] = "x".repeat(LIMITS.buttonChars + 1);
    expectError(checkContent(cs, fixture()), `chars (max ${LIMITS.buttonChars})`);
  });

  it("duplicate options", () => {
    const cs = base();
    first(cs).decoys[1] = first(cs).answer;
    expectError(checkContent(cs, fixture()), "answer and decoys must be distinct");
  });

  it("a missing Example", () => {
    const cs = base();
    cs.push({ ...first(cs), id: "other", technique: "rpm -qi" });
    expectError(checkContent(cs, fixture(), examples()), "Technique rpm -qi: no Example");
  });

  it("an accepted spelling whose output does not match the answer's Evidence", () => {
    const f = fixture();
    const cs = base();
    const long = "rpm -q --list katana";
    first(cs).accepts = ["rpm -ql katana", long];
    f.captures["long"] = { id: "long", command: long, fedora: result("/usr/bin/katana\n"), alma: result("/usr/bin/katana\n") };
    expect(checkContent(cs, f, examples())).toEqual([]);
    f.captures["long"].alma.stdout = "/usr/bin/wakizashi\n";
    expectError(checkContent(cs, f), `accepted command "${long}" must satisfy the answer's Evidence`);
  });

  it("an unknown Capture", () => {
    const cs = base();
    first(cs).evidence[0].capture = "nope";
    boss(cs).capture = "gone";
    const ex = examples();
    ex[0].captures = ["missing"];
    const errors = checkContent(cs, fixture(), ex);
    expectError(errors, "open-contents: unknown capture nope");
    expectError(errors, "boss: unknown capture gone");
    expectError(errors, "Example rpm -ql: unknown capture missing");
  });
});
