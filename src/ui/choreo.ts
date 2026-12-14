import { reducedMotion } from "../fx/motion.ts";
import { setPose } from "./characters.ts";
import { defeatBeats, type ImpactKind, type Move } from "./beats.ts";
import { wait } from "./dom.ts";

export type { ImpactKind, Move } from "./beats.ts";
export const MOVES: readonly Move[] = ["flykick", "roundhouse", "palm"];

/** The sounds the choreography cues itself; the game passes its Sfx, tests pass a fake. */
export interface ChoreoSound {
  kick(heavy?: boolean): void;
}

export interface ChoreoHooks {
  /** Viewport coordinates of the contact point. */
  impact(x: number, y: number, kind: ImpactKind): void;
  /** A fighter is moving fast from x0 to x1 (viewport coordinates) at height y. */
  dash(x0: number, x1: number, y: number): void;
}

interface T {
  x: number;
  y: number;
  r: number;
  /** Spin around the vertical axis, in degrees. */
  ry?: number;
}

const ZERO: T = { x: 0, y: 0, r: 0 };

/** Sleeves and hakama trail behind a strike for one drawn frame (24 fps), then cut away. */
const TRAIL_MS = 42;
/** Expression classes on a fighter: narrowed eyes on a wind-up, a wince when hit. */
const FACES = ["windup", "wince", "trailing"] as const;

// Every keyframe uses the same transform function list so spins interpolate instead of collapsing to a matrix.
const css = (t: T): Keyframe => ({
  transform: `translate(${t.x}px, ${t.y}px) rotate(${t.r}deg) perspective(400px) rotateY(${t.ry ?? 0}deg)`,
});

/**
 * Fight choreography on the stage: the Sensei defeats each Enemy, or the Enemy strikes back.
 * Positions move with the Web Animations API on the `.fighter` wrappers; poses swap SVG groups.
 */
export class Choreo {
  readonly #stage: HTMLElement;
  readonly #sensei: HTMLElement;
  readonly #enemy: () => HTMLElement;
  readonly #hooks: ChoreoHooks;
  readonly #sound: ChoreoSound;
  readonly #running = new Set<Animation>();

  constructor(stage: HTMLElement, sensei: HTMLElement, enemy: () => HTMLElement, hooks: ChoreoHooks, sound: ChoreoSound) {
    this.#stage = stage;
    this.#sensei = sensei;
    this.#enemy = enemy;
    this.#hooks = hooks;
    this.#sound = sound;
  }

  /** Stop everything and return both fighters to their stance. */
  reset(): void {
    for (const a of [...this.#sensei.getAnimations(), ...this.#enemy().getAnimations()]) a.cancel();
    this.#running.clear();
    this.#stage.classList.remove("hitstop");
    setPose(this.#sensei, "stance");
    setPose(this.#enemy(), "stance");
    this.#enemy().classList.remove("impact-frame", ...FACES);
    this.#sensei.classList.remove(...FACES);
  }

  /** New Enemy: drops in (Boss lands heavily). Resolves when it is in place. */
  async enter(boss: boolean): Promise<void> {
    const e = this.#enemy();
    setPose(e, "stance");
    if (reducedMotion()) {
      await this.#anim(e, [{ opacity: 0 }, { opacity: 1 }], 200, "ease-out");
      return;
    }
    const h = this.#stage.clientHeight;
    await this.#anim(
      e,
      [
        { transform: `translate(0, ${-h}px) scale(0.8, 1.2)`, opacity: 1 },
        { transform: "translate(0, 0) scale(1.15, 0.85)", offset: 0.75 },
        { transform: "translate(0, 0) scale(1, 1)" },
      ],
      boss ? 480 : 320,
      "cubic-bezier(.5,0,.9,.5)",
    );
    if (boss) this.#hooks.impact(...this.#feet(e), "light");
  }

  /**
   * Correct answer: the Sensei defeats the Enemy. Every attack is a wind-up pose then a hard cut to the
   * strike pose; travel is a cut with speed lines. See `defeatBeats()` for the timing.
   */
  async defeat(move: Move, boss: boolean): Promise<void> {
    if (reducedMotion()) return this.#calmDefeat(move);
    const dx = this.#reach();
    const h = this.#stage.clientHeight;
    const e = this.#enemy();
    let at: T = ZERO;
    for (const beat of defeatBeats(move, boss)) {
      if (beat.do === "windup") {
        setPose(this.#sensei, beat.pose);
        this.#sensei.classList.add("windup");
        await wait(beat.ms);
        continue;
      }
      const to: T = { x: dx * beat.at, y: -h * (beat.lift ?? 0), r: 0 };
      if (beat.do === "travel") {
        this.#travel(beat.pose, at, to);
        at = to;
        await wait(beat.ms);
        continue;
      }
      setPose(this.#sensei, beat.pose);
      this.#sensei.classList.remove("windup");
      this.#sensei.classList.add("trailing");
      setTimeout(() => this.#sensei.classList.remove("trailing"), TRAIL_MS);
      if (beat.pose !== "palm") this.#sound.kick(beat.impact === "finisher");
      this.#cut(this.#sensei, to);
      at = to;
      setPose(e, "hurt");
      e.classList.add("impact-frame", "wince");
      this.#hooks.impact(...this.#contact(), beat.impact);
      await this.#hitStop(beat.ms);
      e.classList.remove("impact-frame");
    }
    setPose(e, "launched");
    const launched = this.#launch(boss ? "flykick" : move, boss);
    await wait(120);
    this.#travel("stance", at, ZERO);
    await wait(60);
    for (const a of this.#sensei.getAnimations()) a.cancel();
    await launched;
  }

  /** Hit: the Enemy dashes in and strikes the Sensei, who recoils. ~650ms. */
  async strikeBack(): Promise<void> {
    const e = this.#enemy();
    if (reducedMotion()) {
      setPose(e, "attack");
      setPose(this.#sensei, "recoil");
      this.#sensei.classList.add("wince");
      this.#hooks.impact(...this.#centre(this.#sensei), "hurt");
      await wait(450);
      setPose(e, "stance");
      setPose(this.#sensei, "stance");
      this.#sensei.classList.remove("wince");
      return;
    }
    const s = this.#sensei.getBoundingClientRect();
    const r = e.getBoundingClientRect();
    const dx = -(r.left - s.right + s.width * 0.15);
    setPose(e, "attack");
    e.classList.add("windup");
    await wait(150);
    e.classList.remove("windup");
    this.#hooks.dash(r.left + r.width / 2, s.right, r.top + r.height * 0.4);
    this.#cut(e, { x: dx, y: 0, r: 0 });
    setPose(this.#sensei, "recoil");
    this.#sensei.classList.add("wince");
    this.#hooks.impact(...this.#centre(this.#sensei), "hurt");
    await this.#hitStop(70);
    // Knockback is a cut: the recoil pose snaps back, holds, then snaps home.
    this.#cut(this.#sensei, { x: -s.width * 0.25, y: 0, r: -10 });
    await wait(140);
    this.#hooks.dash(s.right, r.left + r.width / 2, r.top + r.height * 0.4);
    for (const a of e.getAnimations()) a.cancel();
    setPose(e, "stance");
    await wait(280);
    for (const a of this.#sensei.getAnimations()) a.cancel();
    setPose(this.#sensei, "stance");
    this.#sensei.classList.remove("wince");
  }

  /** Run over: the Sensei falls. */
  fall(): void {
    setPose(this.#sensei, "recoil");
    this.#sensei.classList.add("wince");
    if (reducedMotion()) {
      this.#sensei.animate([{ opacity: 1 }, { opacity: 0.5 }], { duration: 600, fill: "forwards" });
      return;
    }
    this.#sensei.animate([css(ZERO), css({ x: -10, y: this.#stage.clientHeight * 0.1, r: -80 })], {
      duration: 700,
      easing: "cubic-bezier(.5,0,1,.5)",
      fill: "forwards",
    });
  }

  async #calmDefeat(move: Move): Promise<void> {
    const e = this.#enemy();
    setPose(this.#sensei, move);
    if (move !== "palm") this.#sound.kick();
    setPose(e, "hurt");
    e.classList.add("wince");
    this.#hooks.impact(...this.#centre(e), "strike");
    await this.#anim(e, [{ opacity: 1 }, { opacity: 0 }], 450, "ease-in", true);
    setPose(this.#sensei, "stance");
  }

  /** Travel as a cut: speed lines, then an instant reposition into `poseName`. */
  #travel(poseName: string, from: T, to: T): void {
    const s = this.#sensei.getBoundingClientRect();
    const x0 = s.left + s.width / 2;
    this.#hooks.dash(x0, x0 + (to.x - from.x), s.top + s.height * 0.45);
    setPose(this.#sensei, poseName);
    this.#cut(this.#sensei, to);
  }

  /** Hold `el` at `t` with no interpolation. */
  #cut(el: HTMLElement, t: T): void {
    for (const a of el.getAnimations()) a.cancel();
    el.animate([css(t), css(t)], { duration: 1, fill: "forwards" });
  }

  #launch(move: Move, boss: boolean): Promise<void> {
    const e = this.#enemy();
    const w = this.#stage.clientWidth;
    const h = this.#stage.clientHeight;
    const path: Record<Move, T> = {
      flykick: { x: w * 0.9, y: -h * 0.9, r: 900 },
      roundhouse: { x: w, y: -h * 0.3, r: 0, ry: 1080 },
      palm: { x: w * 1.1, y: -h * 0.1, r: 140 },
    };
    const end = path[move];
    return this.#anim(
      e,
      [
        { ...css(ZERO), opacity: 1 },
        { ...css({ x: end.x * 0.6, y: end.y * 0.7, r: end.r * 0.6, ry: (end.ry ?? 0) * 0.6 }), opacity: 1, offset: 0.6 },
        { ...css(end), opacity: 0 },
      ],
      boss ? 520 : 560,
      "cubic-bezier(.3,.45,.55,1)",
      true,
    );
  }

  async #hitStop(ms: number): Promise<void> {
    for (const a of this.#running) a.pause();
    this.#stage.classList.add("hitstop");
    await wait(ms);
    this.#stage.classList.remove("hitstop");
    for (const a of this.#running) a.play();
  }

  async #anim(el: HTMLElement, frames: Keyframe[], ms: number, easing: string, keep = false): Promise<void> {
    const a = el.animate(frames, { duration: ms, easing, fill: "forwards" });
    this.#running.add(a);
    try {
      await a.finished;
    } catch {
      // Cancelled by reset().
    } finally {
      this.#running.delete(a);
    }
    if (!keep) a.cancel();
  }

  /** How far the Sensei must travel so a kick lands on the Enemy. */
  #reach(): number {
    const s = this.#sensei.getBoundingClientRect();
    const e = this.#enemy().getBoundingClientRect();
    return Math.max(0, e.left + e.width * 0.3 - s.right);
  }

  #contact(): [number, number] {
    const e = this.#enemy().getBoundingClientRect();
    return [e.left + e.width * 0.35, e.top + e.height * 0.4];
  }

  #centre(el: Element): [number, number] {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height * 0.4];
  }

  #feet(el: Element): [number, number] {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.bottom];
  }
}
