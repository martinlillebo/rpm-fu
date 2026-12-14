import { INITIALS_ALPHABET, cycleLetter, type HighScoreEntry } from "../../game/highScores.ts";
import { RULES } from "../../game/rules.ts";
import { h } from "../dom.ts";

/**
 * Name entry (名前入力 namae nyūryoku): arcade-style initials. Tap ▲/▼ or swipe up/down on a letter to cycle it,
 * tap a letter to select it; on a keyboard type letters, ↑/↓ cycle, ←/→ move, Backspace goes back, Enter confirms.
 */
export function buildNameEntry(score: number, position: number, initial: string, onDone: (initials: string) => void): { el: HTMLElement; key(e: KeyboardEvent): boolean } {
  const letters = [...initial.padEnd(RULES.highScores.initials, "A").slice(0, RULES.highScores.initials)];
  let cursor = 0;
  let done = false;
  const slots = letters.map((_, i) => {
    let y0: number | null = null;
    const glyph = h("span", { class: "name-letter" });
    const slot = h(
      "div",
      {
        class: "name-slot",
        on: {
          pointerdown: (e) => (y0 = e.clientY),
          pointerup: (e) => {
            if (y0 === null) return;
            const dy = e.clientY - y0;
            y0 = null;
            if (Math.abs(dy) >= 24) cycle(i, dy < 0 ? 1 : -1);
            else select(i);
          },
        },
      },
      h("button", { class: "name-arrow", text: "▲", attrs: { type: "button", "aria-label": "next letter" }, on: { pointerup: (e) => e.stopPropagation(), click: () => cycle(i, 1) } }),
      glyph,
      h("button", { class: "name-arrow", text: "▼", attrs: { type: "button", "aria-label": "previous letter" }, on: { pointerup: (e) => e.stopPropagation(), click: () => cycle(i, -1) } }),
    );
    slot.style.touchAction = "none";
    return { slot, glyph };
  });
  const render = () =>
    slots.forEach((s, i) => {
      s.glyph.textContent = letters[i]!;
      s.slot.classList.toggle("active", i === cursor);
    });
  const select = (i: number) => {
    cursor = i;
    render();
  };
  const cycle = (i: number, d: number) => {
    cursor = i;
    letters[i] = cycleLetter(letters[i]!, d);
    render();
  };
  const confirm = () => {
    if (done) return;
    done = true;
    onDone(letters.join(""));
  };
  render();
  const el = h(
    "section",
    { class: "screen name-entry", attrs: { "aria-label": "Name entry" } },
    h("h1", { class: "name-title" }, h("span", { class: "kanji", text: "新記録!" }), h("small", { text: "shinkiroku! · ENTER YOUR NAME" })),
    h("p", { class: "name-score" }, `No.${position + 1} · `, h("span", { class: "num", text: String(score) })),
    h("div", { class: "name-slots" }, ...slots.map((s) => s.slot)),
    h("button", { class: "btn retry", attrs: { type: "button" }, on: { click: confirm } }, "OK ", h("small", { text: "ENTER" })),
    h("p", { class: "keys", text: "SWIPE ↑↓ · TAP ▲▼ · TYPE A–Z" }),
  );
  return {
    el,
    key(e) {
      const k = e.key;
      if (k === "Enter") confirm();
      else if (k === "ArrowUp") cycle(cursor, 1);
      else if (k === "ArrowDown") cycle(cursor, -1);
      else if (k === "ArrowLeft" || k === "Backspace") select(Math.max(0, cursor - 1));
      else if (k === "ArrowRight") select(Math.min(letters.length - 1, cursor + 1));
      else if (k.length === 1 && INITIALS_ALPHABET.includes(k.toUpperCase())) {
        letters[cursor] = k.toUpperCase();
        select(Math.min(letters.length - 1, cursor + 1));
      } else return false;
      return true;
    },
  };
}

/** The local top 10 (番付 banzuke). */
export function buildHighScoreTable(table: readonly HighScoreEntry[], highlight = -1): HTMLElement {
  return h(
    "section",
    { class: "banzuke" },
    h("h2", {}, h("span", { class: "kanji", text: "番付" }), h("small", { text: "banzuke · HIGH SCORES" })),
    table.length === 0
      ? h("p", { class: "banzuke-empty", text: "No records yet." })
      : h(
          "ol",
          {},
          ...table.map((e, i) =>
            h(
              "li",
              { class: i === highlight ? "you" : "" },
              h("span", { class: "bz-pos num", text: String(i + 1) }),
              h("span", { class: "bz-name", text: e.initials }),
              h("span", { class: "bz-score num", text: String(e.score) }),
              h("span", { class: `bz-rank rank-${e.rank}`, text: e.rank }),
              h("span", { class: "bz-date num", text: e.date }),
              e.technique ? h("code", { class: "bz-tech", text: e.technique }) : h("span", { class: "bz-tech" }),
            ),
          ),
        ),
  );
}
