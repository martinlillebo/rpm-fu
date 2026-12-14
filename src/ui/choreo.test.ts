import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Choreo, type ChoreoSound } from "./choreo.ts";

// Just enough of an element for the choreography: no SVG poses, instant animations, a fixed box.
function fakeEl(left: number): HTMLElement {
  const el = {
    clientWidth: 400,
    clientHeight: 200,
    classList: { add() {}, remove() {} },
    getAnimations: () => [],
    animate: () => ({ finished: Promise.resolve(), cancel() {}, pause() {}, play() {} }),
    getBoundingClientRect: () => ({ left, right: left + 80, top: 0, bottom: 160, width: 80, height: 160 }),
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  return el as unknown as HTMLElement;
}

function setup() {
  const kicks: boolean[] = [];
  const sound: ChoreoSound = { kick: (heavy = false) => void kicks.push(heavy) };
  const impacts: string[] = [];
  const enemy = fakeEl(300);
  const choreo = new Choreo(fakeEl(0), fakeEl(20), () => enemy, { impact: (_x, _y, k) => void impacts.push(k), dash() {} }, sound);
  return { choreo, kicks, impacts };
}

describe("Choreo sound cues", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  async function run(p: Promise<void>): Promise<void> {
    await vi.runAllTimersAsync();
    await p;
  }

  it("a kick sounds once per kicking strike", async () => {
    const { choreo, kicks, impacts } = setup();
    await run(choreo.defeat("flykick", false));
    expect(kicks).toEqual([false]);
    expect(impacts).toEqual(["strike"]);
  });

  it("a palm strike has no kick sound", async () => {
    const { choreo, kicks } = setup();
    await run(choreo.defeat("palm", false));
    expect(kicks).toEqual([]);
  });

  it("a Boss combo kicks on the roundhouse and lands a heavy finisher", async () => {
    const { choreo, kicks, impacts } = setup();
    await run(choreo.defeat("palm", true));
    expect(kicks).toEqual([false, true]);
    expect(impacts).toEqual(["light", "light", "light", "finisher"]);
  });
});
