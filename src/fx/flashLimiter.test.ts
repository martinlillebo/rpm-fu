import { describe, expect, it } from "vitest";
import { FlashLimiter } from "./flashLimiter.ts";

describe("FlashLimiter", () => {
  it("allows at most 3 flashes in any one-second window", () => {
    const l = new FlashLimiter();
    expect(l.tryFlash(0)).toBe(true);
    expect(l.tryFlash(100)).toBe(true);
    expect(l.tryFlash(200)).toBe(true);
    expect(l.tryFlash(300)).toBe(false);
    expect(l.tryFlash(999)).toBe(false);
    expect(l.tryFlash(1000)).toBe(true);
    expect(l.tryFlash(1050)).toBe(false);
    expect(l.tryFlash(1100)).toBe(true);
  });

  it("never exceeds the budget under a flood of requests", () => {
    const l = new FlashLimiter();
    const allowed: number[] = [];
    for (let t = 0; t < 10_000; t += 16) if (l.tryFlash(t)) allowed.push(t);
    for (const start of allowed) {
      expect(allowed.filter((t) => t >= start && t < start + 1000).length).toBeLessThanOrEqual(3);
    }
  });
});
