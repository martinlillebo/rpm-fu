import type { Sfx } from "../../audio/sfx.ts";
import type { Effects } from "../../fx/effects.ts";
import type { ImpactKind } from "../choreo.ts";

const SPARKS = ["#ffcc33", "#ffffff", "#ff2e4d", "#3be8ff"] as const;
const BLOOD = ["#ff2e4d", "#8a0f22", "#ffffff"] as const;

/** Sound and screen effects when a blow lands at (x, y) in viewport coordinates. */
export function playImpact(fx: Effects, sfx: Sfx, x: number, y: number, kind: ImpactKind): void {
  switch (kind) {
    case "light":
      sfx.punch();
      fx.burst(x, y, 24, SPARKS, 0.6);
      fx.shake(5, 120);
      break;
    case "strike":
      sfx.punch();
      fx.burst(x, y, 70, SPARKS);
      fx.speedLines(450, "#ffffff", x, y);
      fx.flash("#ffffff", 0.45, 160);
      fx.shake(9, 260);
      break;
    case "finisher":
      sfx.punch();
      sfx.hit();
      fx.burst(x, y, 160, SPARKS, 1.4);
      fx.speedLines(650, "#ffcc33", x, y);
      fx.flash("#ffffff", 0.7, 200);
      fx.shake(18, 500);
      break;
    case "hurt":
      sfx.hit();
      fx.burst(x, y, 40, BLOOD, 0.7);
      fx.flash("#ff2e4d", 0.5, 240);
      fx.shake(16, 420);
      break;
  }
}
