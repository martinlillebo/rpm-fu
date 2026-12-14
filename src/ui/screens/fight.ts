import { TOPIC_LABEL, displayOutput } from "../../content/index.ts";
import type { ActiveChallenge, PlayerAnswer } from "../../game/run.ts";
import { RULES } from "../../game/rules.ts";
import { NINJA_COLOURS, bossSvg, ninjaSvg, senseiSvg } from "../characters.ts";
import { Choreo, type ImpactKind, type Move } from "../choreo.ts";
import { h, replay } from "../dom.ts";
import { richPrompt } from "../richPrompt.ts";
import { SwipeCard } from "../swipeCard.ts";

export interface FightHandlers {
  onOption(index: number): void;
  onSwipe(truth: boolean): void;
  /** A blow lands (viewport coordinates): play impact effects and sound. */
  onImpact(x: number, y: number, kind: ImpactKind): void;
  /** A fighter dashes from x0 to x1 at height y. */
  onDash(x0: number, x1: number, y: number): void;
}

/** The fight screen view. Holds no game rules; the App drives it. */
export class FightView {
  readonly el: HTMLElement;
  readonly #hp: HTMLElement[];
  readonly #score: HTMLElement;
  readonly #combo: HTMLElement;
  readonly #comboCount: HTMLElement;
  readonly #comboMult: HTMLElement;
  readonly #timerFill: HTMLElement;
  readonly #timerText: HTMLElement;
  readonly #stage: HTMLElement;
  readonly #sensei: HTMLElement;
  readonly #enemy: HTMLElement;
  readonly #taunt: HTMLElement;
  readonly #label: HTMLElement;
  readonly #arena: HTMLElement;
  readonly #handlers: FightHandlers;
  readonly #choreo: Choreo;
  readonly #enemyBody: HTMLElement;
  #buttons: HTMLButtonElement[] = [];
  #swipe: SwipeCard | null = null;
  #shownScore = 0;
  #scoreRaf = 0;

  constructor(handlers: FightHandlers) {
    this.#handlers = handlers;
    this.#hp = Array.from({ length: RULES.maxHits }, () => h("span", { class: "hp-pip" }));
    this.#score = h("span", { class: "score-value num", text: "0" });
    this.#comboCount = h("b", { class: "num", text: "0" });
    this.#comboMult = h("small", { text: "×1.0" });
    this.#combo = h("div", { class: "combo", attrs: { "aria-live": "polite" } }, this.#comboCount, h("span", { class: "combo-kanji", text: "連撃" }), this.#comboMult);
    this.#timerFill = h("div", { class: "timer-fill" });
    this.#timerText = h("span", { class: "timer-text num" });
    this.#sensei = h("div", { class: "fighter sensei" }, h("div", { class: "body", html: senseiSvg() }));
    this.#enemyBody = h("div", { class: "body" });
    this.#enemy = h("div", { class: "fighter enemy" }, this.#enemyBody);
    this.#taunt = h("div", { class: "taunt" });
    this.#label = h("div", { class: "stage-label" });
    this.#stage = h(
      "div",
      { class: "stage" },
      h("div", { class: "sun" }),
      h("div", { class: "mountains" }),
      h("div", { class: "ground" }),
      this.#label,
      this.#sensei,
      this.#enemy,
      this.#taunt,
    );
    this.#choreo = new Choreo(this.#stage, this.#sensei, () => this.#enemy, {
      impact: (x, y, kind) => this.#handlers.onImpact(x, y, kind),
      dash: (x0, x1, y) => this.#handlers.onDash(x0, x1, y),
    });
    this.#arena = h("div", { class: "arena" });
    this.el = h(
      "section",
      { class: "screen fight", attrs: { "aria-label": "試合 shiai" } },
      h(
        "header",
        { class: "hud" },
        h("div", { class: "hp", attrs: { "aria-label": "HP" } }, h("span", { class: "hud-label", text: "HP" }), ...this.#hp),
        h("div", { class: "score" }, h("span", { class: "hud-label", text: "SCORE" }), this.#score),
        this.#combo,
      ),
      h("div", { class: "timer" }, this.#timerFill, this.#timerText),
      this.#stage,
      this.#arena,
    );
  }

  reset(): void {
    this.#hp.forEach((p) => p.classList.remove("lost"));
    cancelAnimationFrame(this.#scoreRaf);
    this.#shownScore = 0;
    this.#score.textContent = "0";
    this.setCombo(0, 1);
    this.#arena.replaceChildren();
    this.#choreo.reset();
    this.#enemyBody.replaceChildren();
    this.#taunt.classList.remove("show");
    this.el.classList.remove("over");
  }

  present(a: ActiveChallenge): void {
    const c = a.challenge;
    this.#buttons = [];
    this.#swipe = null;

    this.#stage.classList.toggle("boss", a.isBoss);
    this.el.classList.toggle("is-boss", a.isBoss);
    this.#enemy.className = `fighter enemy${a.isBoss ? " boss" : ""}`;
    this.#enemy.style.setProperty("--accent", a.isBoss ? "#ff2e4d" : NINJA_COLOURS[a.index % NINJA_COLOURS.length]!);
    this.#choreo.reset();
    this.#enemyBody.innerHTML = a.isBoss ? bossSvg() : ninjaSvg();
    this.#enemy.style.opacity = "0";

    const topic = TOPIC_LABEL[c.topic];
    this.#label.replaceChildren(
      a.isBoss ? h("span", { class: "teki", text: "強敵" }) : h("span", { class: "teki" }, "敵 ", h("span", { class: "num", text: String(a.number) })),
      h("span", { class: "topic", text: `${topic.ja} · ${topic.en}` }),
    );

    if (c.taunt) {
      this.#taunt.textContent = `“${c.taunt}”`;
      replay(this.#taunt, "show");
    } else {
      this.#taunt.classList.remove("show");
    }

    this.setTimer(1, a.timeLimitMs);
    this.#arena.className = `arena arena-${c.format}`;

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
    const f = Math.max(0, Math.min(1, fraction));
    this.#timerFill.style.transform = `scaleX(${f})`;
    this.#timerFill.classList.toggle("urgent", f < 0.34);
    this.#timerText.textContent = (remainingMs / 1000).toFixed(1);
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
  }

  /** Mark the player's answer and, after a Hit, reveal the correct one. */
  showResult(player: PlayerAnswer | null, correct: PlayerAnswer, wasCorrect: boolean): void {
    if (typeof correct === "number") {
      if (typeof player === "number") this.#buttons[player]?.classList.add(wasCorrect ? "correct" : "wrong");
      if (!wasCorrect) this.#buttons[correct]?.classList.add("reveal");
    } else if (this.#swipe && !wasCorrect) {
      this.#swipe.reveal(correct);
    }
  }

  setHits(hits: number): void {
    this.#hp.forEach((p, i) => {
      const lost = i >= RULES.maxHits - hits;
      if (lost && !p.classList.contains("lost")) replay(p, "lost");
    });
  }

  setScore(target: number): void {
    cancelAnimationFrame(this.#scoreRaf);
    const from = this.#shownScore;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 450);
      this.#shownScore = Math.round(from + (target - from) * (1 - (1 - k) ** 3));
      this.#score.textContent = String(this.#shownScore);
      if (k < 1) this.#scoreRaf = requestAnimationFrame(step);
    };
    this.#scoreRaf = requestAnimationFrame(step);
  }

  setCombo(combo: number, multiplier: number): void {
    this.#comboCount.textContent = String(combo);
    this.#comboMult.textContent = `×${multiplier.toFixed(1)}`;
    this.#combo.classList.toggle("active", combo >= 2);
    this.#combo.classList.toggle("hot", combo >= 10);
    if (combo >= 2) replay(this.#combo, "pop");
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
  defeatEnemy(move: Move, boss: boolean): Promise<void> {
    this.#taunt.classList.remove("show");
    return this.#choreo.defeat(move, boss);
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

function promptEl(text: string): HTMLElement {
  return h("p", { class: "prompt" }, richPrompt(text));
}

function scrollPanel(captureId: string): HTMLElement {
  let command = "";
  let output = "";
  try {
    ({ command, output } = displayOutput(captureId));
  } catch {
    output = `(missing Capture: ${captureId})`;
  }
  return h(
    "div",
    { class: "scroll-panel" },
    h("div", { class: "scroll-cmd" }, h("span", { class: "ps1", text: "$ " }), command),
    h("pre", { class: "scroll-out", text: output }),
  );
}
