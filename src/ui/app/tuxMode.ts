import { loadBool, saveBool } from "../storage.ts";
import { KonamiDetector, type KonamiInput } from "../tributes.ts";

const TUX_KEY = "rpm-fu:tux-mode";

/** Tux mode (cosmetic only), toggled by the Konami code and remembered across visits. */
export class TuxMode {
  on = loadBool(TUX_KEY, false);
  readonly #konami = new KonamiDetector();
  #taps = 0;

  /** The arrows are done and B, A are next. */
  get awaitingButtons(): boolean {
    return this.#konami.awaitingButtons;
  }

  reset(): void {
    this.#konami.reset();
  }

  /** Touch screens: the first tap after the arrows is B, the second A. Null when no button is expected. */
  tapInput(): KonamiInput | null {
    if (!this.#konami.awaitingButtons) return null;
    return this.#taps++ === 0 ? "b" : "a";
  }

  /** Feed one input. True when the code completed and the mode flipped. */
  input(input: KonamiInput): boolean {
    if (!this.#konami.awaitingButtons) this.#taps = 0;
    if (!this.#konami.push(input)) return false;
    this.#taps = 0;
    this.on = !this.on;
    saveBool(TUX_KEY, this.on);
    return true;
  }
}
