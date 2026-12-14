/**
 * WCAG 2.3.1: no more than three flashes in any one-second period.
 * Every full-screen flash must ask this first.
 */
export class FlashLimiter {
  readonly #max: number;
  readonly #windowMs: number;
  #times: number[] = [];

  constructor(maxFlashes = 3, windowMs = 1000) {
    this.#max = maxFlashes;
    this.#windowMs = windowMs;
  }

  /** Records and allows the flash if the budget permits; otherwise returns false. */
  tryFlash(now: number): boolean {
    this.#times = this.#times.filter((t) => now - t < this.#windowMs);
    if (this.#times.length >= this.#max) return false;
    this.#times.push(now);
    return true;
  }
}
