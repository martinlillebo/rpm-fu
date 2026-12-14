import type { Challenge } from "../../content/index.ts";
import { quizCard } from "../../game/quiz.ts";
import { pick, type Rng } from "../../game/rng.ts";
import { RULES } from "../../game/rules.ts";
import { award, newVersus, versusKey, roundWinner, type Side, type VersusState } from "../../game/versus.ts";
import { h, wait } from "../dom.ts";
import { buildQuiz, type QuizView } from "./quiz.ts";

const KEYS: readonly [readonly string[], readonly string[]] = [
  ["1", "2", "3", "4"],
  ["7", "8", "9", "0"],
];
const NAMES = ["東 HIGASHI", "西 NISHI"] as const;

/**
 * Versus (対戦 taisen) on one phone: player 1 (東 higashi) holds the bottom, player 2 (西 nishi) the top half,
 * rotated 180°. Both see the same Challenge; the first answer decides the point. Nothing is recorded.
 */
export function startVersus(pool: readonly Challenge[], rng: Rng, onExit: () => void): { el: HTMLElement; key(k: string): boolean; stop(): void } {
  let state: VersusState = newVersus();
  let alive = true;
  let open = false;
  let views: [QuizView, QuizView] | null = null;
  let resolveRound: ((first: { side: Side; correct: boolean } | null) => void) | null = null;
  let correctIdx = -1;
  let optionCount = 0;

  const halves = ([0, 1] as const).map((side) => {
    const score = h("span", { class: "vs-pts num" });
    const status = h("p", { class: "vs-status" });
    const body = h("div", { class: "vs-body" });
    const el = h("div", { class: `vs-half p${side + 1}` }, h("p", { class: "vs-head" }, NAMES[side], " ", score), body, status);
    return { el, score, status, body };
  }) as { el: HTMLElement; score: HTMLElement; status: HTMLElement; body: HTMLElement }[];
  const timerBar = h("div", { class: "vs-timer" });
  const quit = h("button", { class: "vs-quit", text: "✕", attrs: { type: "button", "aria-label": "Quit Versus" }, on: { click: () => exit() } });
  const el = h("section", { class: "screen versus", attrs: { "aria-label": "Versus" } }, halves[1]!.el, h("div", { class: "vs-mid" }, timerBar, quit), halves[0]!.el);

  const exit = () => {
    if (!alive) return;
    alive = false;
    resolveRound?.(null);
    onExit();
  };
  const pickAnswer = (side: Side, i: number) => {
    if (!open || !resolveRound || i >= optionCount) return;
    open = false;
    resolveRound({ side, correct: i === correctIdx });
    views?.[side].reveal(i);
  };
  const setScores = () => halves.forEach((hf, i) => (hf.score.textContent = String(state.points[i])));
  const say = (text: [string, string]) => halves.forEach((hf, i) => (hf.status.textContent = text[i]!));

  void (async () => {
    const used = new Set<string>();
    setScores();
    say(["始め! hajime!", "始め! hajime!"]);
    await wait(900);
    while (alive && state.winner === null) {
      let fresh = pool.filter((c) => !used.has(c.id));
      if (fresh.length === 0) (used.clear(), (fresh = pool.slice()));
      const c = pick(fresh, rng);
      used.add(c.id);
      const card = quizCard(c, rng);
      correctIdx = card.correct;
      optionCount = card.options.length;
      views = [buildQuiz(card, (i) => pickAnswer(0, i), KEYS[0]), buildQuiz(card, (i) => pickAnswer(1, i), KEYS[1])];
      halves.forEach((hf, i) => hf.body.replaceChildren(views![i as Side].el));
      say(["", ""]);
      const first = await new Promise<{ side: Side; correct: boolean } | null>((res) => {
        resolveRound = res;
        open = true;
        const t0 = performance.now();
        const tick = () => {
          if (!open) return;
          const left = Math.max(0, 1 - (performance.now() - t0) / RULES.versus.timeLimitMs);
          timerBar.style.setProperty("--left", String(left));
          if (left <= 0) {
            open = false;
            res(null);
          } else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      resolveRound = null;
      open = false;
      if (!alive) return;
      const winner = roundWinner(first);
      state = award(state, winner);
      setScores();
      for (const v of views) (v.reveal(null), v.showExplanation());
      if (winner === null) say(["時間切れ · TIME'S UP", "時間切れ · TIME'S UP"]);
      else {
        const reason = first!.correct ? "" : " (foul)";
        const msg = (s: Side): string => (s === winner ? `一本! ippon!${reason}` : first!.side === s ? "未熟者! mijukumono!" : "遅い! osoi! · too slow");
        say([msg(0), msg(1)]);
      }
      await wait(3200);
    }
    if (!alive || state.winner === null) return;
    const w = state.winner;
    say([w === 0 ? "勝利! shōri! · YOU WIN" : "敗北 haiboku", w === 1 ? "勝利! shōri! · YOU WIN" : "敗北 haiboku"]);
    halves.forEach((hf) =>
      hf.body.replaceChildren(
        h("button", { class: "btn retry", attrs: { type: "button" }, on: { click: exit } }, "TITLE ", h("small", { text: "ENTER" })),
      ),
    );
  })();

  return {
    el,
    stop: () => {
      alive = false;
      resolveRound?.(null);
    },
    key(k) {
      if (k === "Escape" || (state.winner !== null && k === "Enter")) {
        exit();
        return true;
      }
      const hit = versusKey(k);
      if (hit) pickAnswer(hit.side, hit.option);
      return hit !== null;
    },
  };
}
