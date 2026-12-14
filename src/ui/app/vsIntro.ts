import type { Sfx } from "../../audio/sfx.ts";
import type { Effects } from "../../fx/effects.ts";
import type { ActiveChallenge } from "../../game/run.ts";
import { wait } from "../dom.ts";
import type { FightView } from "../screens/fight.ts";
import type { Splash } from "../splash.ts";
import type { VsCard, VsName } from "../vs.ts";
import { TIMING } from "./timing.ts";

export interface IntroStage {
  sfx: Sfx;
  fx: Effects;
  splash: Splash;
  vs: VsCard;
  view: FightView;
}

/**
 * The VS card and the Boss or Incident intro, ending when the new foe has landed.
 * `nextBoss` bills the next Boss name; `alive` is false once the Run this belongs to is gone.
 */
export async function vsIntro(s: IntroStage, a: ActiveChallenge, nextBoss: () => VsName, tux: boolean, alive: () => boolean): Promise<void> {
  const inc = a.incident?.step === 1 ? a.incident : undefined;
  const foe = inc ? { en: inc.name, ja: inc.nameJa, romaji: inc.romaji ?? "", tag: "事件 jiken" } : { ...nextBoss(), tag: "強敵 kyōteki" };
  if (!inc && foe.boss) s.view.setBoss(foe.boss);
  s.sfx.whoosh();
  await s.vs.show(foe, tux);
  if (!alive()) return;
  s.sfx.gong();
  s.fx.flash("#ff2e4d", 0.45, 260);
  s.fx.shake(14, 600);
  s.fx.speedLines(900, "#ff2e4d");
  s.splash.show({
    kind: "boss",
    ...(inc
      ? { kanji: "事件", romaji: "jiken!", note: `${inc.nameJa} · ${inc.name.toUpperCase()} · ${inc.steps} STEPS` }
      : { kanji: "強敵", romaji: "kyōteki!", note: "A BOSS APPROACHES · READ THE SCROLL" }),
    durationMs: TIMING.bossIntroMs,
  });
  await Promise.all([wait(TIMING.bossIntroMs - 100), s.view.entrance(true)]);
}
