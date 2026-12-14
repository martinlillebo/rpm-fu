import { describe, expect, it } from "vitest";
import capturesFile from "./captures.json" with { type: "json" };
import { CHALLENGES } from "./challenges.ts";
import { checkContent } from "./check.ts";
import type { CaptureFile, Challenge } from "./types.ts";
import { expandVariants, pickVariant } from "./variants.ts";
import { seededRng } from "../game/rng.ts";

const file = capturesFile as CaptureFile;

const base: Challenge = {
  id: "v",
  format: "scroll",
  topic: "header",
  tier: 1,
  technique: "rpm -q",
  capture: "q-three",
  prompt: "Which package is NOT installed?",
  answer: "whetstone",
  decoys: ["katana", "shuriken", "None, all three are"],
  explanation: "x",
  evidence: [
    {
      capture: "q-three",
      exitCode: 1,
      contains: ["package whetstone is not installed"],
    },
  ],
  variants: [
    {
      capture: "q-three-dark",
      answer: "dark-scroll",
      decoys: ["naginata", "tanto", "None, all three are"],
      evidence: [
        {
          capture: "q-three-dark",
          exitCode: 1,
          contains: ["package dark-scroll is not installed"],
        },
      ],
    },
  ],
};

describe("variant sets", () => {
  it("expands to the base plus each variant, keeping the id and dropping the variant list", () => {
    const all = expandVariants(base);
    expect(all.map((c) => (c.format === "scroll" ? c.answer : ""))).toEqual([
      "whetstone",
      "dark-scroll",
    ]);
    expect(all.every((c) => c.id === "v" && c.variants === undefined)).toBe(
      true,
    );
  });

  it("picks every version over many appearances, and never draws for a plain Challenge", () => {
    const rng = seededRng(7);
    const answers = new Set(
      Array.from(
        { length: 50 },
        () => (pickVariant(base, rng) as { answer: string }).answer,
      ),
    );
    expect(answers).toEqual(new Set(["whetstone", "dark-scroll"]));
    let draws = 0;
    const counting = () => (draws++, 0);
    const { variants: _, ...plain } = base;
    pickVariant(plain as Challenge, counting);
    expect(draws).toBe(0);
  });

  it("the content check proves every variant on both distros", () => {
    expect(checkContent([base], file).filter((e) => e.startsWith("v"))).toEqual(
      [],
    );
    const wrong: Challenge = {
      ...base,
      variants: [
        {
          ...base.variants![0]!,
          evidence: [{ capture: "q-three-dark", exitCode: 0 }],
        },
      ],
    };
    expect(
      checkContent([wrong], file).some(
        (e) => e.startsWith("v (variant 1)") && e.includes("exit"),
      ),
    ).toBe(true);
  });

  it("at least 20 Challenges carry a variant set", () => {
    expect(
      CHALLENGES.filter((c) => (c.variants?.length ?? 0) > 0).length,
    ).toBeGreaterThanOrEqual(20);
  });
});
