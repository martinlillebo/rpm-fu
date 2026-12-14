import { NINJA_COLOURS, ninjaSvg, senseiSvg } from "../characters.ts";
import { h } from "../dom.ts";
import { tuxSvg } from "../tux.ts";

export interface TitleHandlers {
  onStart(): void;
  onPractice(weakOnly: boolean): void;
  onCollection(): void;
  onCredits(): void;
  /** Diagnosis (診断 shindan) mode, ADR 0005. */
  onDiagnosis(): void;
  /** Two schools (二つの流派 futatsu no ryūha) mode, ADR 0006. */
  onSchools(): void;
  /** Versus (対戦 taisen): two players on one device. */
  onVersus?(): void;
  /** A swipe on the title screen (Konami code on touch screens). */
  onSwipe(dir: "up" | "down" | "left" | "right"): void;
  /** A tap on the title screen; returns true if the Konami code consumed it as B or A. */
  onTap(): boolean;
  /** Tux mode: draw the Sensei as a penguin. */
  tux: boolean;
}

export function buildTitle(highScore: number, weakSpotCount: number, handlers: TitleHandlers): HTMLElement {
  let swipedAt = 0;
  let start: { x: number; y: number } | null = null;
  const onStart = () => {
    // A swipe can end in a click; never start a Run from it.
    if (performance.now() - swipedAt < 400 || handlers.onTap()) return;
    handlers.onStart();
  };
  const onDown = (e: PointerEvent) => (start = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
    swipedAt = performance.now();
    handlers.onSwipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };
  const side = (label: string, kanji: string, fn: () => void, disabled = false) =>
    h(
      "button",
      {
        class: "title-btn",
        attrs: disabled ? { type: "button", disabled: "" } : { type: "button" },
        on: {
          click: (e) => {
            e.stopPropagation();
            fn();
          },
        },
      },
      h("span", { class: "kanji", text: kanji }),
      ` ${label}`,
    );
  const enemy = h("div", { class: "fighter enemy" }, h("div", { class: "body", html: ninjaSvg() }));
  enemy.style.setProperty("--accent", NINJA_COLOURS[0]);
  return h(
    "section",
    { class: "screen title", attrs: { "aria-label": "Title" }, on: { click: onStart, pointerdown: onDown, pointerup: onUp } },
    h(
      "div",
      { class: "logo" },
      h("h1", { class: "logo-main", text: "RPM-FU!!" }),
      h("p", { class: "logo-sub", text: "依存地獄の拳" }),
      h("p", { class: "logo-romaji", text: "\u00a0" }),
    ),
    h(
      "div",
      { class: "title-stage" },
      h("div", { class: "sun" }),
      h("div", { class: "mountains" }),
      h("div", { class: "ground" }),
      h("div", { class: `fighter sensei${handlers.tux ? " tux-look" : ""}` }, h("div", { class: "body", html: handlers.tux ? tuxSvg() : senseiSvg() })),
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
    h(
      "div",
      { class: "title-menu" },
      side("PRACTICE · ALL", "稽古", () => handlers.onPractice(false)),
      side(`PRACTICE · WEAK SPOTS (${weakSpotCount})`, "稽古", () => handlers.onPractice(true), weakSpotCount === 0),
      side("COLLECTION", "目録", () => handlers.onCollection()),
      handlers.onVersus ? side("2P VERSUS", "対戦", () => handlers.onVersus?.()) : null,
      side("DIAGNOSIS", "診断", () => handlers.onDiagnosis()),
      side("TWO SCHOOLS · FEDORA VS ALMA", "二つの流派", () => handlers.onSchools()),
      side("CREDITS", "謝辞", () => handlers.onCredits()),
    ),
    h("p", { class: "keys", text: "TAP · SWIPE · KEYS 1–4 · ← →" }),
    highScore > 0 ? h("p", { class: "hiscore" }, "HIGH SCORE ", h("span", { class: "num", text: String(highScore) })) : null,
  );
}
