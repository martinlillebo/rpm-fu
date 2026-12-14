import { describe, expect, it } from "vitest";
import { TOPIC_ORDER } from "../content/types.ts";
import { BOSS_KINDS, bossSvg, defeatReaction, ninjaLook, ninjaSvg, senseiSvg } from "./characters.ts";
import { BOSS_NAMES } from "./vs.ts";

// Snapshots so any art change shows up in review. Update with `npx vitest run -u` when the change is intended.
describe("character art", () => {
  it("every ninja look (one full HEADGEAR × PALETTE cycle and then some)", () => {
    const looks = Array.from({ length: 48 }, (_, i) => ninjaLook(i));
    expect(looks).toMatchSnapshot();
  });

  it("neighbouring Enemies never share headgear", () => {
    for (let i = 0; i < 200; i++) expect(ninjaLook(i).headgear).not.toBe(ninjaLook(i + 1).headgear);
  });

  it("two in seven katana-less Enemies carry kunai, the rest a themed weapon (about 1 in 7 each)", () => {
    const looks = Array.from({ length: 800 }, (_, i) => ninjaLook(i));
    for (const w of ["emacs-star", "emacs-fan", "vim-sai", "neovim-blade", "nix-star"] as const) {
      const n = looks.filter((l) => l.weapon === w).length;
      expect(n, w).toBeGreaterThan(75);
      expect(n, w).toBeLessThan(160);
      expect(ninjaSvg(looks.find((l) => l.weapon === w && !l.katana))).toContain(w);
    }
  });

  it.each([0, 1, 2, 3, 5, 7])("ninja SVG for index %i", (i) => {
    expect(ninjaSvg(ninjaLook(i))).toMatchSnapshot();
  });

  it("classic ninja, Sensei and Boss SVG", () => {
    expect(ninjaSvg()).toMatchSnapshot();
    expect(senseiSvg()).toMatchSnapshot();
    expect(bossSvg()).toMatchSnapshot();
  });

  it.each(BOSS_KINDS)("Boss outline %s", (kind) => {
    expect(bossSvg(kind)).toMatchSnapshot();
  });

  it("every billed Boss name has its own outline", () => {
    expect(new Set(BOSS_NAMES.map((n) => n.boss)).size).toBe(BOSS_NAMES.length);
  });

  it("Sensei with a worn headband and the Signatures prop", () => {
    expect(senseiSvg({ topic: "signatures", age: 3 })).toMatchSnapshot();
  });

  it("a distinct prop for every topic, and wear is capped", () => {
    const svgs = TOPIC_ORDER.map((topic) => senseiSvg({ topic }));
    expect(new Set(svgs).size).toBe(TOPIC_ORDER.length);
    expect(senseiSvg({ age: 99 })).toBe(senseiSvg({ age: 3 }));
  });

  it("every defeat reaction shows up within a few Enemies", () => {
    const seen = new Set(Array.from({ length: 40 }, (_, i) => defeatReaction(ninjaLook(i))));
    expect([...seen].sort()).toEqual(["bow", "hat", "headband", "mask", "spill"]);
  });
});
