import { describe, expect, it } from "vitest";
import type { Challenge } from "../content/index.ts";
import { seededRng } from "./rng.ts";
import { pickByTechnique } from "./selection.ts";
import { editDistance, explainTypingMiss } from "./typing.ts";

const qf = { id: "qf", answer: "rpm -qf /etc/katana.conf", accepts: ["rpm -qf /etc/katana.conf"], decoys: ["rpm -ql /etc/katana.conf", "rpm -qi x", "rpm -qc x"] as [string, string, string] };
const req = { id: "req", answer: "rpm -q --requires katana", accepts: ["rpm -q --requires katana"], decoys: ["a", "b", "c"] as [string, string, string] };
const other: Challenge = {
  id: "ql",
  format: "which-technique",
  topic: "contents",
  tier: 1,
  technique: "rpm -ql",
  prompt: "List every file the katana package installed!",
  answer: "rpm -ql katana",
  accepts: ["rpm -ql katana"],
  decoys: ["a", "b", "c"],
  explanation: "",
  evidence: [],
};

describe("explainTypingMiss", () => {
  it("is empty for an accepted command", () => {
    expect(explainTypingMiss("rpm -fq  /etc/katana.conf", qf)).toEqual([]);
  });
  it("handles empty input", () => {
    expect(explainTypingMiss("  ", qf)).toEqual(["Nothing typed."]);
  });
  it("spots a missing -q", () => {
    expect(explainTypingMiss("rpm -f /etc/katana.conf", qf)[0]).toMatch(/-q is missing/);
    expect(explainTypingMiss("rpm --requires katana", req)[0]).toMatch(/-q is missing/);
  });
  it("names a missing or extra flag", () => {
    expect(explainTypingMiss("rpm -q /etc/katana.conf", qf)[0]).toBe("Missing -f (package owning a file).");
    expect(explainTypingMiss("rpm -qfl /etc/katana.conf", qf)[0]).toBe("Not needed here: -l (list files).");
  });
  it("reports options rpm does not have", () => {
    expect(explainTypingMiss("rpm -qfz /etc/katana.conf", qf)[0]).toBe("rpm has no -z option here.");
  });
  it("spots a wrong or misspelt target", () => {
    expect(explainTypingMiss("rpm -qf /etc/katan.conf", qf)).toEqual(["Typo in the target: /etc/katana.conf, not /etc/katan.conf."]);
    expect(explainTypingMiss("rpm -qf /etc/passwd", qf)).toEqual(["Wrong target: /etc/passwd instead of /etc/katana.conf."]);
  });
  it("spots a misspelt long option or tool", () => {
    expect(explainTypingMiss("rpm -q --requries katana", req)[0]).toBe("Typo: --requires, not --requries.");
    expect(explainTypingMiss("rmp -qf /etc/katana.conf", qf)).toEqual(["Typo: the tool is rpm, not rmp."]);
    expect(explainTypingMiss("dnf -qf /etc/katana.conf", qf)).toEqual(["Wrong tool: this job needs rpm, not dnf."]);
  });
  it("recognises the answer to another question, or a decoy", () => {
    expect(explainTypingMiss("rpm -ql katana", qf, [other])[0]).toMatch(/different question: it answers “List every file/);
    expect(explainTypingMiss("rpm -ql /etc/katana.conf", qf)[0]).toMatch(/different job/);
  });
  it("never returns more than two lines", () => {
    expect(explainTypingMiss("rpm -lz /etc/passwd", qf).length).toBeLessThanOrEqual(2);
  });
});

describe("editDistance", () => {
  it("counts edits", () => {
    expect(editDistance("rpm", "rmp")).toBe(2);
    expect(editDistance("", "abc")).toBe(3);
    expect(editDistance("kitten", "sitting")).toBe(3);
  });
});

describe("pickByTechnique", () => {
  it("draws each Technique about equally, however many Challenges it has", () => {
    const mk = (id: string, technique: string) => ({ ...other, id, technique });
    const pool = [...Array.from({ length: 10 }, (_, i) => mk(`qf${i}`, "rpm -qf")), mk("qd", "rpm -qd"), mk("qs", "rpm -qs")];
    const rng = seededRng(7);
    const counts = new Map<string, number>();
    for (let i = 0; i < 3000; i++) {
      const t = pickByTechnique(pool, rng).technique;
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    for (const t of ["rpm -qf", "rpm -qd", "rpm -qs"]) expect(counts.get(t)!).toBeGreaterThan(850);
  });
});
