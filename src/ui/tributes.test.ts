import { describe, expect, it } from "vitest";
import { seededRng } from "../game/rng.ts";
import { KONAMI, KonamiDetector, mentorHint, mentorVisits } from "./tributes.ts";

describe("Konami code", () => {
  it("completes on ↑↑↓↓←→←→BA", () => {
    const k = new KonamiDetector();
    expect(KONAMI.map((i) => k.push(i))).toEqual([...Array(9).fill(false), true]);
  });

  it("tolerates an extra ↑ and restarts on a wrong input", () => {
    const k = new KonamiDetector();
    for (const i of ["up", "up", "up"] as const) k.push(i);
    expect(KONAMI.slice(2).map((i) => k.push(i)).at(-1)).toBe(true);
    k.push("up");
    k.push("left");
    expect(KONAMI.map((i) => k.push(i)).at(-1)).toBe(true);
  });

  it("waits for B and A after the arrows", () => {
    const k = new KonamiDetector();
    KONAMI.slice(0, 8).forEach((i) => k.push(i));
    expect(k.awaitingButtons).toBe(true);
  });
});

describe("Tux Mentor", () => {
  it("visits after the 1st, 4th and 7th Boss", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].filter(mentorVisits)).toEqual([1, 4, 7]);
  });

  it("hints at a Weak spot when there is one, else gives a tip", () => {
    const rng = seededRng(1);
    expect(mentorHint([{ technique: "rpm -qf", explanation: "x" }], rng)).toEqual({ technique: "rpm -qf", text: "x" });
    expect(mentorHint([], rng).technique).toBeUndefined();
  });
});

