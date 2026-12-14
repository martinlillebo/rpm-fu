import { displayOutput } from "../../../content/index.ts";
import type { ReviewEntry } from "../../../game/run.ts";
import { h } from "../../dom.ts";
import { richPrompt } from "../../richPrompt.ts";

export function promptEl(text: string): HTMLElement {
  return h("p", { class: "prompt" }, richPrompt(text));
}

/** The Boss scroll: a captured command and its output. */
export function scrollPanel(captureId: string): HTMLElement {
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

/** Practice mode: the explanation right after an answer, with NEXT and STOP. Returns the panel and its NEXT button. */
export function explanation(e: ReviewEntry, onNext: () => void, onStop: () => void): { el: HTMLElement; next: HTMLButtonElement } {
  // Focus moves to NEXT, which reads the explanation as its description: no live region, so it is announced once.
  const id = `keiko-expl-${e.number}`;
  const next = h(
    "button",
    { class: "btn retry", attrs: { type: "button", "aria-describedby": id }, on: { click: onNext } },
    "NEXT ",
    h("small", { text: "ENTER" }),
  );
  const el = h(
    "div",
    { class: `keiko-expl ${e.correct ? "ok" : "ng"}`, attrs: { id } },
    h("p", { class: "keiko-mark", text: e.correct ? "○ 正解 seikai" : "× 惜しい oshii" }),
    h("p", {}, "Answer: ", h("code", { text: e.correctAnswer })),
    h("p", { class: "keiko-text", text: e.explanation }),
    h(
      "div",
      { class: "actions" },
      h("button", { class: "btn share", attrs: { type: "button" }, on: { click: onStop } }, "STOP ", h("small", { text: "ESC" })),
      next,
    ),
  );
  return { el, next };
}
