import { PALETTES, type Palette } from "./palette.ts";

// How each regular Enemy looks, as plain data: no drawing code lives here.

export type Headgear = "hood" | "kasa" | "fedora" | "band" | "mask";
/** What hangs on the back when there is no katana: a woven basket (seoi-kago) or a rolled straw bundle. */
export type Pack = "none" | "kago" | "bundle";
export type Sash = "accent" | "white" | "straw";
/**
 * What a katana-less Enemy holds. Besides kunai, original weapons in honour of editors (ADR 0002):
 * the Emacs-swirl star and fan (purple, white swirl), the Vim sai (green diamond guard, V-shaped prongs)
 * the Neovim blade (blue and green N-shaped segments), and the NixOS snowflake star (adapted from the
 * Nix snowflake logo, CC BY 4.0, credited on the credits screen).
 */
export type Weapon = "kunai" | "emacs-star" | "emacs-fan" | "vim-sai" | "neovim-blade" | "nix-star";

/** How one regular Enemy looks; the same in every pose. */
export interface NinjaLook {
  headgear: Headgear;
  palette: Palette;
  scarf: boolean;
  sleeveless: boolean;
  katana: boolean;
  pack: Pack;
  sash: Sash;
  /** Forearm guards (tekkō). */
  guards: boolean;
  /** What it holds when it has no katana. */
  weapon: Weapon;
}

// Straw hats (kasa or the red fedora) are every other Enemy, so consecutive Enemies never share headgear.
const HEADGEAR: readonly Headgear[] = ["kasa", "hood", "fedora", "band", "kasa", "mask", "fedora", "hood"];
const PACKS: readonly Pack[] = ["none", "kago", "bundle"];
const SASHES: readonly Sash[] = ["accent", "accent", "white", "straw"];
// Two in seven keep kunai; each themed weapon is 1 in 7.
const WEAPONS: readonly Weapon[] = ["kunai", "emacs-star", "vim-sai", "nix-star", "kunai", "neovim-blade", "emacs-fan"];

/** The classic hooded ninja (title screen). */
export const CLASSIC_LOOK: NinjaLook = {
  headgear: "hood", palette: "indigo", scarf: true, sleeveless: false, katana: false, pack: "none", sash: "accent", guards: false, weapon: "kunai",
};

/** A deterministic look for the Enemy at `index` (0-based); neighbours always differ. */
export function ninjaLook(index: number): NinjaLook {
  const i = Math.max(0, Math.floor(index));
  let bits = Math.imul(i + 1, 2654435761);
  bits = Math.imul(bits ^ (bits >>> 15), 0x2c1b3c6d);
  bits = (bits ^ (bits >>> 12)) >>> 0;
  const headgear = HEADGEAR[i % HEADGEAR.length]!;
  return {
    headgear,
    palette: PALETTES[(i + (i >> 2)) % PALETTES.length]!,
    scarf: headgear !== "band" && (bits & 3) !== 0,
    sleeveless: (bits >>> 4) % 3 === 0,
    katana: (bits >>> 9) % 3 === 0,
    pack: PACKS[(bits >>> 13) % PACKS.length]!,
    sash: SASHES[(bits >>> 17) % SASHES.length]!,
    guards: (bits >>> 21) % 2 === 0,
    weapon: WEAPONS[(bits >>> 23) % WEAPONS.length]!,
  };
}

/** How a regular Enemy leaves when launched, chosen from its look. */
export type DefeatReaction = "hat" | "spill" | "headband" | "mask" | "bow";

/** Straw hats fly off, a carried basket or bundle spills straw, the rest lose cloth or bow on the way out. */
export function defeatReaction(v: NinjaLook): DefeatReaction {
  if (v.headgear === "kasa" || v.headgear === "fedora") return "hat";
  if (!v.katana && v.pack !== "none") return "spill";
  if (v.headgear === "band") return "headband";
  if (v.headgear === "mask") return "mask";
  return "bow";
}

/** Idle rates in seconds, so neighbouring Enemies never breathe or blink in step. */
export function idleRates(v: NinjaLook): { breathe: number; blink: number } {
  const p = PALETTES.indexOf(v.palette);
  const h = HEADGEAR.indexOf(v.headgear);
  return { breathe: 1.1 + ((p * 3 + h) % 7) * 0.12, blink: 2.9 + ((p + h * 5) % 9) * 0.37 };
}
