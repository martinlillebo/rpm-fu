/** A short status message at the bottom of the screen. */
export class Toast {
  readonly #el: HTMLElement;
  #timer = 0;

  constructor(el: HTMLElement) {
    this.#el = el;
  }

  show(text: string): void {
    clearTimeout(this.#timer);
    this.#el.textContent = text;
    this.#el.classList.add("show");
    this.#timer = window.setTimeout(() => this.#el.classList.remove("show"), 2200);
  }
}
