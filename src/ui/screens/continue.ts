import type { QuizCard } from "../../game/quiz.ts";
import { RULES } from "../../game/rules.ts";
import { h } from "../dom.ts";
import { buildQuiz } from "./quiz.ts";

export interface ContinueHandlers {
  /** The player answered: true restores a Hit. */
  onResult(correct: boolean): void;
  /** Countdown ran out or the player declined. */
  onDecline(): void;
}

/**
 * Continue (コンティニュー): a CONTINUE? countdown; accepting shows one Challenge to answer against a timer.
 * Returns a key handler for desktop (Enter accepts, Escape declines, 1–4 answer).
 */
export function buildContinue(card: QuizCard, weak: boolean, handlers: ContinueHandlers): { el: HTMLElement; key(k: string): boolean; stop(): void } {
  let phase: "countdown" | "quiz" | "done" = "countdown";
  let timer = 0;
  const num = h("span", { class: "continue-num num" });
  const body = h("div", { class: "continue-body" });
  const finish = (fn: () => void) => {
    if (phase === "done") return;
    phase = "done";
    clearInterval(timer);
    fn();
  };
  const countdown = (ms: number, onEnd: () => void) => {
    const end = performance.now() + ms;
    const tick = () => {
      const left = Math.max(0, end - performance.now());
      num.textContent = String(Math.ceil(left / 1000));
      if (left <= 0) onEnd();
    };
    clearInterval(timer);
    tick();
    timer = window.setInterval(tick, 100);
  };
  const quiz = buildQuiz(card, (i) => answer(i), ["1", "2", "3", "4"]);
  const answer = (i: number | null) => {
    if (phase !== "quiz") return;
    phase = "done";
    clearInterval(timer);
    quiz.reveal(i);
    quiz.showExplanation();
    const correct = i === card.correct;
    body.append(
      h("p", { class: `continue-verdict ${correct ? "ok" : "ng"}`, text: correct ? "復活! fukkatsu! · +1 LIFE" : "無念… munen… · GAME OVER" }),
      h("button", { class: "btn retry", attrs: { type: "button" }, on: { click: () => fire() } }, correct ? "FIGHT ON " : "OK ", h("small", { text: "ENTER" })),
    );
    pending = () => handlers.onResult(correct);
  };
  let pending: (() => void) | null = null;
  const fire = () => {
    const p = pending;
    pending = null;
    p?.();
  };
  const accept = () => {
    if (phase !== "countdown") return;
    phase = "quiz";
    body.replaceChildren(
      h("p", { class: "continue-ask", text: weak ? "Answer a Weak spot to rise again!" : "Answer one Challenge to rise again!" }),
      quiz.el,
    );
    countdown(RULES.continue.answerMs, () => answer(null));
  };
  body.append(
    h("button", { class: "btn retry", attrs: { type: "button" }, on: { click: accept } }, "YES! ", h("small", { text: "ENTER" })),
    h("button", { class: "btn share", attrs: { type: "button" }, on: { click: () => finish(handlers.onDecline) } }, "NO ", h("small", { text: "ESC" })),
  );
  const el = h(
    "section",
    { class: "screen continue", attrs: { "aria-label": "Continue" } },
    h("h1", { class: "continue-title" }, "CONTINUE?", h("small", { text: "コンティニュー" })),
    num,
    body,
  );
  countdown(RULES.continue.countdownMs, () => finish(handlers.onDecline));
  return {
    el,
    stop: () => {
      phase = "done";
      clearInterval(timer);
    },
    key(k) {
      if (phase === "countdown") {
        if (k === "Enter" || k === " ") accept();
        else if (k === "Escape") finish(handlers.onDecline);
        else return false;
        return true;
      }
      if (phase === "quiz" && k >= "1" && k <= "4") {
        answer(Number(k) - 1);
        return true;
      }
      if (pending && (k === "Enter" || k === " ")) {
        fire();
        return true;
      }
      return false;
    },
  };
}
