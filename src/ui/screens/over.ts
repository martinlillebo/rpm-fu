import { TOPIC_LABEL } from "../../content/index.ts";
import type { ReviewEntry, RunResult } from "../../game/run.ts";
import { h } from "../dom.ts";
import { renderExample } from "../example.ts";
import { richPrompt } from "../richPrompt.ts";

export interface OverHandlers {
  onShare(): void;
  onRetry(): void;
  onCollection?(): void;
}

export function buildOver(result: RunResult, highScore: number, newRecord: boolean, handlers: OverHandlers): HTMLElement {
  const { rank } = result;
  return h(
    "section",
    { class: "screen over", attrs: { "aria-label": "Run over" } },
    h("h1", { class: "haiboku" }, h("span", { class: "kanji", text: "敗北" }), h("small", { text: "haiboku" })),
    h(
      "div",
      { class: `rank rank-${rank.letter}` },
      h("span", { class: "rank-letter", text: rank.letter }),
      h("span", { class: "rank-title" }, rank.title, h("small", { text: rank.romaji })),
    ),
    h(
      "dl",
      { class: "stats" },
      stat("SCORE", String(result.score)),
      stat("HIGH SCORE", String(highScore), newRecord ? h("span", { class: "record", text: "新記録! shinkiroku!" }) : null),
      stat("MAX 連撃", String(result.maxCombo)),
      stat("強敵 DEFEATED", String(result.bossesDefeated)),
    ),
    h(
      "div",
      { class: "actions" },
      h("button", { class: "btn share", attrs: { type: "button" }, on: { click: handlers.onShare } }, "SHARE"),
      h("button", { class: "btn retry", attrs: { type: "button" }, on: { click: handlers.onRetry } }, "RETRY ", h("small", { text: "ENTER" })),
      handlers.onCollection
        ? h("button", { class: "btn collection-btn", attrs: { type: "button" }, on: { click: handlers.onCollection } }, "目録 ", h("small", { text: "COLLECTION" }))
        : null,
    ),
    h(
      "section",
      { class: "review" },
      h("h2", {}, h("span", { class: "kanji", text: "巻物" }), h("small", { text: "makimono · REVIEW SCROLL" })),
      h("ol", {}, ...result.review.map(reviewItem)),
    ),
  );
}

function stat(label: string, value: string, extra?: HTMLElement | null): HTMLElement {
  return h("div", { class: "stat" }, h("dt", { text: label }), h("dd", {}, h("span", { class: "num", text: value }), extra ?? null));
}

let exampleSeq = 0;

/** A Review scroll card. Tapping it (or Enter/Space) opens an Example of the Technique; one open at a time. */
function reviewItem(e: ReviewEntry): HTMLElement {
  const topic = TOPIC_LABEL[e.topic];
  const panelId = `example-${++exampleSeq}`;
  const panel = h("div", { class: "review-example", attrs: { id: panelId, hidden: "" } });
  const card = h(
    "button",
    { class: "review-card", attrs: { type: "button", "aria-expanded": "false", "aria-controls": panelId } },
    h(
      "span",
      { class: "review-head" },
      h("span", { class: "review-mark", text: e.correct ? "○" : "×" }),
      h("span", { class: "review-num" }, h("span", { class: "num", text: String(e.number) }), e.incident ? " 事件" : e.isBoss ? " 強敵" : e.typing ? " 書道" : ""),
      h("span", { class: "review-topic", text: `${topic.ja} ${topic.en}` }),
      h("code", { class: "review-tech", text: e.technique }),
      e.points > 0 ? h("span", { class: "review-points num", text: `+${e.points}` }) : null,
    ),
    h("span", { class: "line review-prompt" }, richPrompt(e.prompt)),
    e.correct
      ? null
      : h("span", { class: "line review-yours" }, "You: ", e.playerAnswer === null ? h("em", { text: "時間切れ (time's up)" }) : h("code", { text: e.playerAnswer })),
    h("span", { class: "line review-answer" }, "Answer: ", h("code", { text: e.correctAnswer })),
    h("span", { class: "line review-expl", text: e.explanation }),
    h("span", { class: "line review-more" }, h("span", { class: "kanji", text: "例" }), " EXAMPLE ", h("span", { class: "chev", text: "▸" })),
  );
  card.addEventListener("click", () => toggle(card, panel, e.technique));
  return h("li", { class: `review-item ${e.correct ? "ok" : "ng"}` }, card, panel);
}

function toggle(card: HTMLButtonElement, panel: HTMLElement, technique: string): void {
  const open = card.getAttribute("aria-expanded") !== "true";
  if (open) {
    for (const other of card.closest("ol")?.querySelectorAll<HTMLButtonElement>('.review-card[aria-expanded="true"]') ?? []) {
      other.setAttribute("aria-expanded", "false");
      document.getElementById(other.getAttribute("aria-controls")!)?.setAttribute("hidden", "");
    }
    if (!panel.firstChild) panel.append(renderExample(technique));
    panel.removeAttribute("hidden");
  } else {
    panel.setAttribute("hidden", "");
  }
  card.setAttribute("aria-expanded", String(open));
}
