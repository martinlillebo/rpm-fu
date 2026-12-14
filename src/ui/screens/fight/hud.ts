import { RULES } from "../../../game/rules.ts";
import { h, replay } from "../../dom.ts";

/** The fight HUD: HP pips, score, Combo and the timer bar. */
export class Hud {
  readonly el: HTMLElement;
  readonly timer: HTMLElement;
  readonly #hp: HTMLElement[];
  readonly #score: HTMLElement;
  readonly #combo: HTMLElement;
  readonly #comboCount: HTMLElement;
  readonly #comboMult: HTMLElement;
  readonly #timerFill: HTMLElement;
  readonly #timerText: HTMLElement;
  #shownScore = 0;
  #scoreRaf = 0;

  constructor() {
    this.#hp = Array.from({ length: RULES.maxHits }, () => h("span", { class: "hp-pip" }));
    this.#score = h("span", { class: "score-value num", text: "0" });
    this.#comboCount = h("b", { class: "num", text: "0" });
    this.#comboMult = h("small", { text: "×1.0" });
    this.#combo = h("div", { class: "combo", attrs: { "aria-live": "polite" } }, this.#comboCount, h("span", { class: "combo-kanji", text: "連撃" }), this.#comboMult);
    this.#timerFill = h("div", { class: "timer-fill" });
    this.#timerText = h("span", { class: "timer-text num" });
    this.el = h(
      "header",
      { class: "hud" },
      h("div", { class: "hp", attrs: { "aria-label": "HP" } }, h("span", { class: "hud-label", text: "HP" }), ...this.#hp),
      h("div", { class: "score" }, h("span", { class: "hud-label", text: "SCORE" }), this.#score),
      this.#combo,
    );
    this.timer = h("div", { class: "timer" }, this.#timerFill, this.#timerText);
  }

  reset(): void {
    this.#hp.forEach((p) => p.classList.remove("lost"));
    cancelAnimationFrame(this.#scoreRaf);
    this.#shownScore = 0;
    this.#score.textContent = "0";
    this.setCombo(0, 1);
  }

  setTimer(fraction: number, remainingMs: number): void {
    const f = Math.max(0, Math.min(1, fraction));
    this.#timerFill.style.transform = `scaleX(${f})`;
    this.#timerFill.classList.toggle("urgent", f < 0.34);
    this.#timerText.textContent = (remainingMs / 1000).toFixed(1);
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
}
