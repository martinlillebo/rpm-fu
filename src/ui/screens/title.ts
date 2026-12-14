import { NINJA_COLOURS, ninjaSvg, senseiSvg } from "../characters.ts";
import { h } from "../dom.ts";

export function buildTitle(highScore: number, onStart: () => void): HTMLElement {
  const enemy = h("div", { class: "fighter enemy" }, h("div", { class: "body", html: ninjaSvg() }));
  enemy.style.setProperty("--accent", NINJA_COLOURS[0]);
  return h(
    "section",
    { class: "screen title", attrs: { "aria-label": "Title" }, on: { click: onStart } },
    h(
      "div",
      { class: "logo" },
      h("h1", { class: "logo-main", text: "RPM-FU!!" }),
      h("p", { class: "logo-sub", text: "依存地獄の拳" }),
      h("p", { class: "logo-romaji", text: "izon jigoku no ken · FIST OF DEPENDENCY HELL" }),
    ),
    h(
      "div",
      { class: "title-stage" },
      h("div", { class: "sun" }),
      h("div", { class: "mountains" }),
      h("div", { class: "ground" }),
      h("div", { class: "fighter sensei" }, h("div", { class: "body", html: senseiSvg() })),
      enemy,
    ),
    h("button", { class: "press-start", text: "PRESS START", attrs: { type: "button" } }),
    h(
      "p",
      { class: "how" },
      "Pick the right 技 ",
      h("i", { text: "waza" }),
      " to inspect packages with rpm & dnf. 3 Hits and the 試合 ",
      h("i", { text: "shiai" }),
      " is over.",
    ),
    h("p", { class: "keys", text: "TAP · SWIPE · KEYS 1–4 · ← →" }),
    highScore > 0 ? h("p", { class: "hiscore" }, "HIGH SCORE ", h("span", { class: "num", text: String(highScore) })) : null,
  );
}
