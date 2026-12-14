import { h } from "./dom.ts";

export type SplashKind = "hajime" | "ippon" | "gekiha" | "hit" | "boss" | "haiboku";

export interface SplashOptions {
  kind: SplashKind;
  kanji: string;
  romaji: string;
  /** Optional big shout under the kanji (attack name). */
  shout?: string;
  /** Optional small line under the shout. */
  note?: string;
  durationMs: number;
}

/** Big kanji slams. One at a time; a new splash replaces the current one. */
export class Splash {
  readonly #root: HTMLElement;
  #timer = 0;

  constructor(root: HTMLElement) {
    this.#root = root;
  }

  show(o: SplashOptions): void {
    clearTimeout(this.#timer);
    this.#root.dataset.kind = o.kind;
    this.#root.replaceChildren(
      h(
        "div",
        { class: `splash splash-${o.kind}`, attrs: { style: `--dur:${o.durationMs}ms` } },
        h("div", { class: "splash-kanji", text: o.kanji }),
        h("div", { class: "splash-romaji", text: o.romaji }),
        o.shout ? h("div", { class: "splash-shout", text: o.shout }) : null,
        o.note ? h("div", { class: "splash-note", text: o.note }) : null,
      ),
    );
    this.#root.setAttribute("aria-label", `${o.kanji} ${o.romaji}${o.shout ? ` ${o.shout}` : ""}`);
    this.#timer = window.setTimeout(() => this.clear(), o.durationMs);
  }

  clear(): void {
    clearTimeout(this.#timer);
    this.#root.replaceChildren();
  }
}
