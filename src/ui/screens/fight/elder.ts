import { h } from "../../dom.ts";
import { gnuElderSvg } from "../../tux.ts";

/** The GNU elder, Practice mode host, with a proverb. */
export class GnuElder {
  readonly el: HTMLElement;
  readonly #proverb: HTMLElement;

  constructor() {
    this.#proverb = h("p", { class: "proverb" });
    this.el = h("div", { class: "gnu-elder" }, h("div", { class: "body", attrs: { "aria-hidden": "true" }, html: gnuElderSvg() }), this.#proverb);
  }

  /** A proverb to show, or null to hide him. */
  setProverb(text: string | null): void {
    this.el.classList.toggle("show", text !== null);
    this.#proverb.textContent = text ? `“${text}”` : "";
  }
}
