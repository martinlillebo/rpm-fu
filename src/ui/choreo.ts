import { reducedMotion } from "../fx/motion.ts";
import { setPose } from "./characters.ts";
import { wait } from "./dom.ts";

export type Move = "flykick" | "roundhouse" | "palm";
export const MOVES: readonly Move[] = ["flykick", "roundhouse", "palm"];

export type ImpactKind = "light" | "strike" | "finisher" | "hurt";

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

const HIT_STOP_MS = 80;
const ZERO: T = { x: 0, y: 0, r: 0 };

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
  readonly #running = new Set<Animation>();
  #ghostTimer = 0;

  constructor(stage: HTMLElement, sensei: HTMLElement, enemy: () => HTMLElement, hooks: ChoreoHooks) {
    this.#stage = stage;
    this.#sensei = sensei;
    this.#enemy = enemy;
    this.#hooks = hooks;
  }

  /** Stop everything and return both fighters to their stance. */
  reset(): void {
    for (const a of [...this.#sensei.getAnimations(), ...this.#enemy().getAnimations()]) a.cancel();
    this.#running.clear();
    this.#stopGhosts();
    this.#stage.classList.remove("hitstop");
    setPose(this.#sensei, "stance");
    setPose(this.#enemy(), "stance");
    this.#enemy().classList.remove("impact-frame");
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

  /** Correct answer: the Sensei defeats the Enemy. ~650–750ms, Boss ~1.25s. */
  async defeat(move: Move, boss: boolean): Promise<void> {
    if (reducedMotion()) return this.#calmDefeat(move);
    const dx = this.#reach();
    if (boss) {
      // Three quick hits, a hop back, then the flying-kick finisher.
      move = "flykick";
      await this.#step("dash", { x: dx * 0.75, y: 0, r: 4 }, 120, "ease-in", true);
      await this.#strike("palm", { x: dx * 0.82, y: 0, r: 0 }, 60, "light", 40);
      await this.#strike("roundhouse", { x: dx * 0.8, y: 0, r: 0, ry: 360 }, 110, "light", 40);
      await this.#strike("palm", { x: dx * 0.84, y: 0, r: 0 }, 60, "light", 40);
      await this.#step("land", { x: dx * 0.45, y: 0, r: 0 }, 90, "ease-out");
    }
    switch (move) {
      case "flykick":
        if (!boss) await this.#step("dash", { x: dx * 0.45, y: 0, r: 6 }, 110, "ease-in", true);
        await this.#strike("flykick", { x: dx, y: -this.#stage.clientHeight * 0.16, r: -8 }, boss ? 110 : 120, boss ? "finisher" : "strike", boss ? 120 : HIT_STOP_MS);
        break;
      case "roundhouse":
        await this.#step("dash", { x: dx * 0.6, y: 0, r: 6 }, 120, "ease-in", true);
        await this.#strike("roundhouse", { x: dx * 0.85, y: 0, r: 0, ry: 360 }, 150, boss ? "finisher" : "strike", boss ? 130 : HIT_STOP_MS);
        break;
      case "palm":
        await this.#step("dash", { x: dx * 0.8, y: 0, r: 8 }, 130, "ease-in", true);
        await this.#strike("palm", { x: dx * 0.92, y: 0, r: 0 }, 60, boss ? "finisher" : "strike", boss ? 130 : HIT_STOP_MS);
        break;
    }
    const launched = this.#launch(move, boss);
    const at = this.#current();
    await this.#step("land", { x: at.x * 0.95, y: 0, r: 0 }, 110, "ease-in");
    await wait(60);
    await this.#hopHome(at.x * 0.95);
    await launched;
  }

  /** Hit: the Enemy dashes in and strikes the Sensei, who recoils. ~650ms. */
  async strikeBack(): Promise<void> {
    const e = this.#enemy();
    if (reducedMotion()) {
      setPose(e, "attack");
      setPose(this.#sensei, "recoil");
      this.#hooks.impact(...this.#centre(this.#sensei), "hurt");
      await wait(450);
      setPose(e, "stance");
      setPose(this.#sensei, "stance");
      return;
    }
    const s = this.#sensei.getBoundingClientRect();
    const r = e.getBoundingClientRect();
    const dx = -(r.left - s.right + s.width * 0.15);
    setPose(e, "attack");
    this.#hooks.dash(r.left + r.width / 2, s.right, r.top + r.height * 0.4);
    await this.#anim(e, [css(ZERO), css({ x: dx, y: 0, r: -6 })], 150, "ease-in");
    setPose(this.#sensei, "recoil");
    this.#hooks.impact(...this.#centre(this.#sensei), "hurt");
    await this.#hitStop(70);
    const knock = this.#anim(
      this.#sensei,
      [css(ZERO), css({ x: -s.width * 0.25, y: 0, r: -10 }), css(ZERO)],
      420,
      "ease-out",
    );
    await this.#anim(e, [css({ x: dx, y: 0, r: -6 }), css({ x: dx * 0.3, y: -this.#stage.clientHeight * 0.08, r: 0 }), css(ZERO)], 260, "ease-out");
    setPose(e, "stance");
    await knock;
    setPose(this.#sensei, "stance");
  }

  /** Run over: the Sensei falls. */
  fall(): void {
    setPose(this.#sensei, "recoil");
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
    setPose(e, "hurt");
    this.#hooks.impact(...this.#centre(e), "strike");
    await this.#anim(e, [{ opacity: 1 }, { opacity: 0 }], 450, "ease-in", true);
    setPose(this.#sensei, "stance");
  }

  /** Move the Sensei into a pose, optionally leaving afterimages. */
  async #step(poseName: string, to: T, ms: number, easing: string, ghosts = false): Promise<void> {
    const from = this.#current();
    setPose(this.#sensei, poseName);
    if (ghosts) {
      this.#startGhosts();
      const s = this.#sensei.getBoundingClientRect();
      this.#hooks.dash(s.left + s.width / 2, s.left + s.width / 2 + (to.x - from.x), s.top + s.height * 0.45);
    }
    await this.#anim(this.#sensei, [css(from), css(to)], ms, easing, true);
    this.#stopGhosts();
  }

  /** Strike pose into contact, then impact + hit-stop. */
  async #strike(poseName: string, to: T, ms: number, kind: ImpactKind, stopMs: number, ghosts = true): Promise<void> {
    await this.#step(poseName, to, ms, "cubic-bezier(.2,.8,.4,1)", ghosts);
    const e = this.#enemy();
    setPose(e, "hurt");
    e.classList.add("impact-frame");
    this.#hooks.impact(...this.#contact(), kind);
    await this.#hitStop(stopMs);
    e.classList.remove("impact-frame");
    if (kind === "light") {
      void this.#anim(e, [css(ZERO), css({ x: 12, y: 0, r: 6 }), css(ZERO)], 120, "ease-out").then(() => setPose(e, "stance"));
    }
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

  async #hopHome(fromX: number): Promise<void> {
    setPose(this.#sensei, "stance");
    const h = this.#stage.clientHeight;
    await this.#anim(this.#sensei, [css({ x: fromX, y: 0, r: 0 }), css({ x: fromX / 2, y: -h * 0.08, r: -6 }), css(ZERO)], 220, "ease-in-out");
    for (const a of this.#sensei.getAnimations()) a.cancel();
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

  /** The Sensei's current translate/rotate, read back from the running animations. */
  #current(): T {
    const m = new DOMMatrix(getComputedStyle(this.#sensei).transform);
    return { x: m.e, y: m.f, r: (Math.atan2(m.b, m.a) * 180) / Math.PI };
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

  #startGhosts(): void {
    this.#stopGhosts();
    const spawn = () => {
      const g = this.#sensei.cloneNode(true) as HTMLElement;
      g.classList.add("ghost");
      g.style.transform = getComputedStyle(this.#sensei).transform;
      this.#stage.insertBefore(g, this.#sensei);
      g.animate([{ opacity: 0.5 }, { opacity: 0 }], { duration: 220, easing: "ease-out" }).finished.then(
        () => g.remove(),
        () => g.remove(),
      );
    };
    spawn();
    this.#ghostTimer = window.setInterval(spawn, 35);
  }

  #stopGhosts(): void {
    clearInterval(this.#ghostTimer);
    this.#ghostTimer = 0;
  }
}
