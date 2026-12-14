import { TOPIC_LABEL } from "../../content/index.ts";
import type { ActiveChallenge, PlayerAnswer, ReviewEntry } from "../../game/run.ts";
import { rankFor } from "../../game/rank.ts";
import { MAX_AGE, NINJA_COLOURS, bossSvg, ninjaLook, ninjaSvg, senseiSvg, type BossKind, type SenseiLook } from "../characters.ts";
import { Choreo, type ChoreoSound, type ImpactKind, type Move } from "../choreo.ts";
import { h, replay } from "../dom.ts";
import { loadHighScore } from "../storage.ts";
import { SwipeCard } from "../swipeCard.ts";
import { tuxSvg } from "../tux.ts";
import { explanation, promptEl, scrollPanel } from "./fight/arena.ts";
import { GnuElder } from "./fight/elder.ts";
import { Hud } from "./fight/hud.ts";
import { TuxMentor, type MentorHint } from "./fight/mentor.ts";
import { backdrop, temple } from "./fight/scenery.ts";
import { TypingInput } from "./fight/typing.ts";

export interface FightHandlers {
  onOption(index: number): void;
  onSwipe(truth: boolean): void;
  /** A Typing Challenge answer. */
  onType(command: string): void;
  /** A blow lands (viewport coordinates): play impact effects and sound. */
  onImpact(x: number, y: number, kind: ImpactKind): void;
  /** A fighter dashes from x0 to x1 at height y. */
  onDash(x0: number, x1: number, y: number): void;
}

/** The Sensei smirks from this Combo on (×2 multiplier). Cosmetic. */
const SMIRK_COMBO = 5;

/** The fight screen view. Holds no game rules; the App drives it. */
export class FightView {
  readonly el: HTMLElement;
  readonly #hud = new Hud();
  readonly #stage: HTMLElement;
  readonly #sensei: HTMLElement;
  readonly #enemy: HTMLElement;
  readonly #taunt: HTMLElement;
  readonly #label: HTMLElement;
  readonly #arena: HTMLElement;
  readonly #handlers: FightHandlers;
  readonly #choreo: Choreo;
  readonly #enemyBody: HTMLElement;
  readonly #elder = new GnuElder();
  readonly #mentor = new TuxMentor();
  #buttons: HTMLButtonElement[] = [];
  #swipe: SwipeCard | null = null;
  #typing: TypingInput | null = null;
  /** Cosmetic Sensei state: the topic prop and wear from Bosses cleared this Run. */
  #look: SenseiLook = {};
  #drawn = "";

  constructor(handlers: FightHandlers, sound: ChoreoSound) {
    this.#handlers = handlers;
    this.#sensei = h("div", { class: "fighter sensei" }, h("div", { class: "body", html: senseiSvg() }));
    this.#enemyBody = h("div", { class: "body" });
    this.#enemy = h("div", { class: "fighter enemy" }, this.#enemyBody);
    this.#taunt = h("div", { class: "taunt" });
    this.#label = h("div", { class: "stage-label" });
    this.#stage = h(
      "div",
      { class: "stage" },
      ...backdrop(),
      temple(),
      this.#elder.el,
      this.#label,
      this.#sensei,
      this.#enemy,
      this.#taunt,
      this.#mentor.el,
    );
    this.#choreo = new Choreo(
      this.#stage,
      this.#sensei,
      () => this.#enemy,
      {
        impact: (x, y, kind) => this.#handlers.onImpact(x, y, kind),
        dash: (x0, x1, y) => this.#handlers.onDash(x0, x1, y),
      },
      sound,
    );
    this.#arena = h("div", { class: "arena" });
    this.el = h(
      "section",
      { class: "screen fight", attrs: { "aria-label": "試合 shiai" } },
      this.#hud.el,
      this.#hud.timer,
      this.#stage,
      this.#arena,
    );
  }

  /** Each Run starts at a random point in the Enemy look sequence, so every Run meets different Enemies. */
  #lookOffset = 0;

  reset(): void {
    this.#lookOffset = Math.floor(Math.random() * 4096);
    this.#hud.reset();
    this.#arena.replaceChildren();
    this.#choreo.reset();
    this.#enemyBody.replaceChildren();
    this.#taunt.classList.remove("show");
    this.el.classList.remove("over");
    this.#look = {};
    // Belt colour follows the best Rank ever reached on this device.
    this.#sensei.className = this.#sensei.className.replace(/\s*rank-\w/g, "") + ` rank-${rankFor(loadHighScore()).letter}`;
    this.#drawSensei();
  }

  #drawSensei(): void {
    if (this.#sensei.classList.contains("tux-look")) return;
    const svg = senseiSvg(this.#look);
    if (svg === this.#drawn) return;
    this.#drawn = svg;
    this.#sensei.firstElementChild!.innerHTML = svg;
  }

  /** The named Boss about to be billed on the VS card: draw its own outline. */
  setBoss(kind: BossKind): void {
    this.#enemyBody.innerHTML = bossSvg(kind);
  }

  present(a: ActiveChallenge): void {
    const c = a.challenge;
    this.#buttons = [];
    this.#swipe = null;
    this.#typing = null;

    this.#stage.classList.toggle("boss", a.isBoss);
    this.#stage.classList.toggle("temple", a.incident !== undefined);
    this.#mentor.hide();
    this.el.classList.toggle("is-boss", a.isBoss);
    this.#enemy.className = `fighter enemy${a.isBoss ? " boss" : ""}`;
    this.#enemy.style.setProperty("--accent", a.isBoss ? "#ff2e4d" : NINJA_COLOURS[a.index % NINJA_COLOURS.length]!);
    this.#choreo.reset();
    this.#enemyBody.innerHTML = a.isBoss ? bossSvg() : ninjaSvg(ninjaLook(a.index + this.#lookOffset));
    this.#look = { ...this.#look, topic: c.topic };
    this.#drawSensei();
    this.#enemy.style.opacity = "0";

    const topic = TOPIC_LABEL[c.topic];
    const inc = a.incident;
    this.#label.replaceChildren(
      inc
        ? h("span", { class: "teki" }, `事件 ${inc.nameJa} `, h("span", { class: "num", text: `${inc.step}/${inc.steps}` }))
        : a.isBoss
          ? h("span", { class: "teki", text: "強敵" })
          : h("span", { class: "teki" }, a.typing ? "書道 " : "敵 ", h("span", { class: "num", text: String(a.number) })),
      h("span", { class: "topic", text: inc ? `${inc.name} · ${topic.en}` : `${topic.ja} · ${topic.en}` }),
    );

    if (c.taunt) {
      this.#taunt.textContent = `“${c.taunt}”`;
      replay(this.#taunt, "show");
    } else {
      this.#taunt.classList.remove("show");
    }

    this.setTimer(1, a.timeLimitMs);
    this.#arena.className = `arena arena-${a.typing ? "typing" : c.format}`;

    if (a.typing && c.format === "which-technique") {
      this.#typing = new TypingInput(c, (t) => this.#handlers.onType(t));
      this.#arena.replaceChildren(promptEl(c.prompt), this.#typing.form);
      return;
    }

    if (c.format === "swipe") {
      this.#swipe = new SwipeCard(c.statement, (t) => this.#handlers.onSwipe(t));
      this.#arena.replaceChildren(this.#swipe.el);
      return;
    }

    const parts: HTMLElement[] = [];
    if (c.format === "scroll") parts.push(scrollPanel(c.capture));
    parts.push(promptEl(c.prompt));
    this.#buttons = a.options.map((text, i) =>
      h(
        "button",
        { class: "opt", attrs: { type: "button", disabled: "" }, on: { click: () => this.#handlers.onOption(i) } },
        h("kbd", { text: String(i + 1) }),
        h("span", { text }),
      ),
    );
    parts.push(h("div", { class: "options" }, ...this.#buttons));
    this.#arena.replaceChildren(...parts);
  }

  setTimer(fraction: number, remainingMs: number): void {
    this.#hud.setTimer(fraction, remainingMs);
  }

  /** Programmatic answer via keyboard: route through the same path as a tap. */
  pressOption(index: number): void {
    this.#buttons[index]?.click();
  }

  pressSwipe(truth: boolean): void {
    this.#swipe?.commit(truth);
  }

  get hasSwipe(): boolean {
    return this.#swipe !== null;
  }

  enableInput(on: boolean): void {
    this.#buttons.forEach((b) => (b.disabled = !on));
    this.#swipe?.setEnabled(on);
    this.#typing?.setEnabled(on);
  }

  /** Mark the player's answer and, after a Hit, reveal the correct one. */
  showResult(player: PlayerAnswer | null, correct: PlayerAnswer, wasCorrect: boolean): void {
    if (typeof correct === "string") {
      this.#typing?.showResult(player, correct, wasCorrect);
    } else if (typeof correct === "number") {
      if (typeof player === "number") this.#buttons[player]?.classList.add(wasCorrect ? "correct" : "wrong");
      if (!wasCorrect) this.#buttons[correct]?.classList.add("reveal");
    } else if (this.#swipe && !wasCorrect && typeof correct === "boolean") {
      this.#swipe.reveal(correct);
    }
  }

  /** Practice mode (稽古 keiko): no timer and no HP. */
  setPractice(on: boolean): void {
    this.el.classList.toggle("practice", on);
  }

  /** Practice mode: the explanation right after an answer, with NEXT and STOP. */
  showExplanation(e: ReviewEntry, onNext: () => void, onStop: () => void): void {
    const { el, next } = explanation(e, onNext, onStop);
    this.#arena.append(el);
    next.focus();
  }

  setHits(hits: number): void {
    this.#hud.setHits(hits);
  }

  setScore(target: number): void {
    this.#hud.setScore(target);
  }

  setCombo(combo: number, multiplier: number): void {
    this.#hud.setCombo(combo, multiplier);
    this.#sensei.classList.toggle("smirk", combo >= SMIRK_COMBO);
  }

  /** Floating "+150" over the Enemy. */
  popPoints(points: number): void {
    const el = h("div", { class: "points-pop num", text: `+${points}` });
    this.#stage.append(el);
    el.addEventListener("animationend", () => el.remove());
  }

  /** The new Enemy drops in. Resolves once it has landed. */
  async entrance(boss: boolean): Promise<void> {
    this.#enemy.style.opacity = "";
    await this.#choreo.enter(boss);
  }

  /** Correct answer: the Sensei defeats the Enemy with `move` (a Boss gets a combo and finisher). */
  async defeatEnemy(move: Move, boss: boolean): Promise<void> {
    this.#taunt.classList.remove("show");
    await this.#choreo.defeat(move, boss);
    // Each Boss cleared wears the headband a little more (redrawn on the next Challenge).
    if (boss) this.#look = { ...this.#look, age: Math.min(MAX_AGE, (this.#look.age ?? 0) + 1) };
  }

  /** Tux mode: the Sensei is drawn as a penguin. Cosmetic only. */
  setTux(on: boolean): void {
    if (this.#sensei.classList.contains("tux-look") === on) return;
    this.#sensei.classList.toggle("tux-look", on);
    this.#drawn = "";
    if (on) this.#sensei.firstElementChild!.innerHTML = tuxSvg();
    else this.#drawSensei();
  }

  /** Practice mode host: the GNU elder and a proverb, or null to hide him. */
  setProverb(text: string | null): void {
    this.#elder.setProverb(text);
  }

  /** The Tux Mentor bows and drops a free hint. Resolves after `ms` or a tap. */
  showMentor(hint: MentorHint, ms: number): Promise<void> {
    return this.#mentor.show(hint, ms);
  }

  /** Hit: the Enemy strikes the Sensei. */
  enemyStrikes(): Promise<void> {
    this.#taunt.classList.remove("show");
    return this.#choreo.strikeBack();
  }

  /** Run over: Sensei falls, screen dims. */
  defeat(): void {
    this.el.classList.add("over");
    this.#choreo.fall();
  }

  enemyCenter(): { x: number; y: number } {
    return center(this.#enemy);
  }

  senseiCenter(): { x: number; y: number } {
    return center(this.#sensei);
  }
}

function center(el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 };
}
