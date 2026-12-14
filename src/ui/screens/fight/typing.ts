import { allChallenges, type WhichTechniqueChallenge } from "../../../content/index.ts";
import { explainTypingMiss } from "../../../game/typing.ts";
import { h } from "../../dom.ts";

/** Typing Challenge (書道 shodō) input, and the feedback after an answer. */
export class TypingInput {
  readonly form: HTMLFormElement;
  readonly #input: HTMLInputElement;
  readonly #line: HTMLElement;
  readonly #challenge: WhichTechniqueChallenge;

  constructor(challenge: WhichTechniqueChallenge, onType: (command: string) => void) {
    this.#challenge = challenge;
    const input = h("input", {
      class: "type-input",
      attrs: {
        type: "text",
        disabled: "",
        autocomplete: "off",
        autocapitalize: "off",
        spellcheck: "false",
        "aria-label": "Type the command",
        placeholder: "type the command…",
      },
    });
    this.#input = input;
    this.#line = h("div", { class: "type-line" }, h("span", { class: "ps1", text: "$ " }), input);
    this.form = h(
      "form",
      {
        class: "type-form",
        on: {
          submit: (e) => {
            e.preventDefault();
            if (!input.disabled) onType(input.value);
          },
        },
      },
      this.#line,
      h("p", { class: "type-hint", text: "書道 shodō · TYPE IT · ENTER" }),
    );
  }

  setEnabled(on: boolean): void {
    this.#input.disabled = !on;
    if (on) this.#input.focus();
  }

  /** Mark the typed line; after a Hit, reveal the command and explain the miss. */
  showResult(player: unknown, correct: string, wasCorrect: boolean): void {
    this.#line.classList.add(wasCorrect ? "correct" : "wrong");
    if (wasCorrect) return;
    const reveal = h("div", { class: "type-line reveal" }, h("span", { class: "ps1", text: "$ " }), correct);
    const why = typeof player === "string" ? explainTypingMiss(player, this.#challenge, allChallenges()) : [];
    this.#line.after(reveal, ...(why.length ? [h("ul", { class: "type-why" }, ...why.map((w) => h("li", { text: w })))] : []));
  }
}
