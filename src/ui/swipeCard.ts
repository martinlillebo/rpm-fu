import { h } from "./dom.ts";
import { richPrompt } from "./richPrompt.ts";

/** Pixels (or fraction of card width, whichever is smaller) needed to commit a swipe. */
const COMMIT_PX = 80;
const COMMIT_FRACTION = 0.3;
const FLING_PX_PER_MS = 0.6;

/**
 * The Swipe of judgement: drag right for 真 (true), left for 嘘 (false).
 * Tappable 嘘/真 buttons are always visible as a fallback and for keyboard users.
 */
export class SwipeCard {
  readonly el: HTMLElement;
  readonly #card: HTMLElement;
  readonly #lie: HTMLButtonElement;
  readonly #truth: HTMLButtonElement;
  readonly #onCommit: (truth: boolean) => void;
  #locked = true;
  #drag: { id: number; x0: number; y0: number; t0: number; dx: number } | null = null;

  constructor(statement: string, onCommit: (truth: boolean) => void) {
    this.#onCommit = onCommit;
    this.#card = h(
      "div",
      { class: "swipe-card", attrs: { role: "group", "aria-label": "Statement. Swipe right for true, left for false." } },
      h("div", { class: "stamp stamp-lie", text: "嘘" }),
      h("div", { class: "stamp stamp-truth", text: "真" }),
      h("p", { class: "swipe-statement" }, richPrompt(statement)),
    );
    this.#lie = h(
      "button",
      { class: "swipe-btn lie", attrs: { type: "button", disabled: "", "aria-label": "False (嘘), left arrow" }, on: { click: () => this.commit(false) } },
      h("span", { class: "arrow", text: "←" }),
      h("span", { class: "kanji", text: "嘘" }),
      h("small", { text: "FALSE" }),
    );
    this.#truth = h(
      "button",
      { class: "swipe-btn truth", attrs: { type: "button", disabled: "", "aria-label": "True (真), right arrow" }, on: { click: () => this.commit(true) } },
      h("small", { text: "TRUE" }),
      h("span", { class: "kanji", text: "真" }),
      h("span", { class: "arrow", text: "→" }),
    );
    this.el = h("div", { class: "swipe" }, this.#card, h("div", { class: "swipe-buttons" }, this.#lie, this.#truth));

    this.#card.addEventListener("pointerdown", (e) => this.#down(e));
    this.#card.addEventListener("pointermove", (e) => this.#move(e));
    this.#card.addEventListener("pointerup", (e) => this.#up(e));
    this.#card.addEventListener("pointercancel", () => this.#cancel());
  }

  /** Programmatic answer (keyboard or buttons). Animates the card off-screen. */
  commit(truth: boolean): void {
    if (this.#locked) return;
    this.#locked = true;
    this.#drag = null;
    this.#card.classList.remove("dragging");
    this.#card.style.transform = `translateX(${truth ? 130 : -130}%) rotate(${truth ? 18 : -18}deg)`;
    this.#card.style.opacity = "0";
    (truth ? this.#truth : this.#lie).classList.add("chosen");
    this.#lie.disabled = this.#truth.disabled = true;
    this.#onCommit(truth);
  }

  /** Cards start locked; the App unlocks them once the countdown runs. */
  setEnabled(on: boolean): void {
    this.#locked = !on;
    this.#lie.disabled = !on;
    this.#truth.disabled = !on;
    if (!on) this.#cancel();
  }

  /** After a Hit: bring the card back with the correct stamp, and light up the correct side. */
  reveal(truth: boolean): void {
    this.#card.style.transform = "";
    this.#card.style.opacity = "";
    this.#card.classList.add(truth ? "show-truth" : "show-lie", "revealed");
    (truth ? this.#truth : this.#lie).classList.add("reveal");
  }

  #down(e: PointerEvent): void {
    if (this.#locked || !e.isPrimary) return;
    this.#card.setPointerCapture(e.pointerId);
    this.#drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), dx: 0 };
    this.#card.classList.add("dragging");
  }

  #move(e: PointerEvent): void {
    if (!this.#drag || e.pointerId !== this.#drag.id) return;
    const dx = e.clientX - this.#drag.x0;
    this.#drag.dx = dx;
    const w = this.#card.offsetWidth || 300;
    const k = Math.max(-1, Math.min(1, dx / (w * COMMIT_FRACTION)));
    this.#card.style.transform = `translateX(${dx}px) rotate(${dx * 0.05}deg)`;
    this.#card.style.setProperty("--lean", String(k));
    this.#card.classList.toggle("lean-truth", k > 0.15);
    this.#card.classList.toggle("lean-lie", k < -0.15);
  }

  #up(e: PointerEvent): void {
    const d = this.#drag;
    if (!d || e.pointerId !== d.id) return;
    const w = this.#card.offsetWidth || 300;
    const dt = Math.max(1, performance.now() - d.t0);
    const threshold = Math.min(COMMIT_PX, w * COMMIT_FRACTION);
    const fling = Math.abs(d.dx) / dt > FLING_PX_PER_MS && Math.abs(d.dx) > 30;
    if (Math.abs(d.dx) >= threshold || fling) this.commit(d.dx > 0);
    else this.#cancel();
  }

  #cancel(): void {
    this.#drag = null;
    this.#card.classList.remove("dragging", "lean-truth", "lean-lie");
    this.#card.style.removeProperty("--lean");
    if (!this.#locked) this.#card.style.transform = "";
  }
}
