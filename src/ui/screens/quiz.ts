import type { QuizCard } from "../../game/quiz.ts";
import { h } from "../dom.ts";
import { richPrompt } from "../richPrompt.ts";

export interface QuizView {
  el: HTMLElement;
  buttons: HTMLButtonElement[];
  /** Mark the correct option, and the picked one if wrong. Locks the buttons. */
  reveal(picked: number | null): void;
  showExplanation(): void;
}

/** A Challenge as a prompt and option buttons, used by Attract mode, Continue and Versus. */
export function buildQuiz(card: QuizCard, onPick: ((i: number) => void) | null, keys?: readonly string[]): QuizView {
  const buttons = card.options.map((o, i) =>
    h(
      "button",
      { class: "quiz-opt", attrs: { type: "button" }, on: { click: (e) => (e.stopPropagation(), onPick?.(i)) } },
      keys?.[i] ? h("span", { class: "quiz-key", text: keys[i] }) : null,
      h("code", { text: o }),
    ),
  );
  if (!onPick) for (const b of buttons) b.tabIndex = -1;
  const expl = h("p", { class: "quiz-expl", attrs: { hidden: "" } }, h("code", { text: card.challenge.technique }), " · ", card.challenge.explanation);
  const el = h(
    "div",
    { class: "quiz" },
    h("p", { class: "quiz-prompt" }, richPrompt(card.prompt)),
    h("div", { class: "quiz-opts" }, ...buttons),
    expl,
  );
  return {
    el,
    buttons,
    reveal(picked) {
      buttons.forEach((b, i) => {
        b.disabled = true;
        if (i === card.correct) b.classList.add("ok");
        else if (i === picked) b.classList.add("ng");
      });
    },
    showExplanation() {
      expl.removeAttribute("hidden");
    },
  };
}
