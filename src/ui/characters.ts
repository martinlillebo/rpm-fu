// Inline SVG fighters, one module per character under ./characters/ (shared parts in skeleton, feet, palette, pose).
export { BOSS_KINDS, bossSvg, type BossKind } from "./characters/boss.ts";
export { ninjaSvg } from "./characters/ninja.ts";
export { CLASSIC_LOOK, defeatReaction, ninjaLook, type DefeatReaction, type Headgear, type NinjaLook, type Pack, type Sash } from "./characters/ninjaLook.ts";
export { NINJA_COLOURS, type Palette } from "./characters/palette.ts";
export { setPose } from "./characters/pose.ts";
export { MAX_AGE, senseiSvg, type SenseiLook } from "./characters/sensei.ts";
