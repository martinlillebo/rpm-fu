import { quizCard, type QuizCard } from "../../game/quiz.ts";
import type { Challenge } from "../../content/index.ts";
import { pick, type Rng } from "../../game/rng.ts";
import { RULES } from "../../game/rules.ts";
import { h, wait } from "../dom.ts";
import { buildQuiz } from "./quiz.ts";

/**
 * Attract mode (デモ demo): a self-playing loop of Challenges, answered correctly with the explanation shown.
 * Never records anything. Any input calls onExit.
 */
export function startAttract(pool: readonly Challenge[], rng: Rng, onExit: () => void): { el: HTMLElement; stop(): void } {
  let alive = true;
  const stage = h("div", { class: "attract-stage" });
  const counter = h("span", { class: "attract-count num" });
  const exit = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    if (!alive) return;
    stop();
    onExit();
  };
  const el = h(
    "section",
    { class: "screen attract", attrs: { "aria-label": "Demo", tabindex: "-1" }, on: { pointerdown: exit } },
    h("p", { class: "attract-banner" }, h("span", { class: "kanji", text: "デモ" }), " DEMO PLAY ", counter),
    stage,
    h("p", { class: "attract-press", text: "PRESS START · タッチしてね" }),
  );
  const onKey = (e: KeyboardEvent) => exit(e);
  window.addEventListener("keydown", onKey, { capture: true, once: true });
  const stop = () => {
    alive = false;
    window.removeEventListener("keydown", onKey, { capture: true });
  };

  void (async () => {
    const { challenges, thinkMs, explainMs } = RULES.attract;
    for (let n = 0; alive; n = (n + 1) % challenges) {
      const card: QuizCard = quizCard(pick(pool, rng), rng);
      const q = buildQuiz(card, null);
      counter.textContent = `${n + 1}/${challenges}`;
      stage.replaceChildren(q.el);
      await wait(thinkMs);
      if (!alive) return;
      q.buttons[card.correct]?.classList.add("pressed");
      q.reveal(card.correct);
      q.showExplanation();
      await wait(explainMs);
    }
  })();
  return { el, stop };
}
