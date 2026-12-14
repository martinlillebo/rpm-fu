import { describe, expect, it } from "vitest";
import {
  compileTrack,
  degreeToMidi,
  eventsAt,
  intensityForCombo,
  locate,
  midiToHz,
  parseDrums,
  parseTonal,
  SCALES,
  stepSeconds,
  type TrackDef,
} from "./sequence.ts";

describe("note math", () => {
  it("converts MIDI notes to Hz", () => {
    expect(midiToHz(69)).toBe(440);
    expect(midiToHz(57)).toBeCloseTo(220);
    expect(midiToHz(60)).toBeCloseTo(261.626, 2);
  });

  it("maps scale degrees, wrapping into higher and lower octaves", () => {
    const pent = SCALES.minorPentatonic;
    expect(degreeToMidi(57, pent, 0)).toBe(57);
    expect(degreeToMidi(57, pent, 4)).toBe(67);
    expect(degreeToMidi(57, pent, 5)).toBe(69);
    expect(degreeToMidi(57, pent, 7)).toBe(74);
    expect(degreeToMidi(57, pent, 0, -1)).toBe(45);
    expect(degreeToMidi(57, pent, -1)).toBe(55);
    expect(degreeToMidi(50, SCALES.in, 1)).toBe(51);
  });

  it("times 16th steps from the tempo", () => {
    expect(stepSeconds(150)).toBeCloseTo(0.1);
    expect(stepSeconds(120)).toBeCloseTo(0.125);
  });

  it("raises intensity with the Combo", () => {
    expect([0, 2, 3, 5, 6, 9, 10, 40].map(intensityForCombo)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });
});

describe("pattern parsing", () => {
  it("reads drum hits, velocities and holds", () => {
    const p = parseDrums("X.x-|o...");
    expect(p.length).toBe(8);
    expect(p.hits.map((h) => [h.at, h.vel, h.steps])).toEqual([
      [0, 1, 1],
      [2, 0.75, 2],
      [4, 0.4, 1],
    ]);
  });

  it("rejects a hold after a rest", () => {
    expect(() => parseDrums("x.-")).toThrow(/hold/);
  });

  it("reads tonal notes with octave marks, chords, holds and flags", () => {
    const p = parseTonal("0! - . 1' | 0+3+0'^ 4,v 2~ -", 57, SCALES.minorPentatonic);
    expect(p.length).toBe(8);
    expect(p.hits).toEqual([
      { at: 0, steps: 2, vel: 1, notes: [57], flags: "!" },
      { at: 3, steps: 1, vel: 0.8, notes: [72], flags: "" },
      { at: 4, steps: 1, vel: 0.8, notes: [57, 64, 69], flags: "^" },
      { at: 5, steps: 1, vel: 0.8, notes: [55], flags: "v" },
      { at: 6, steps: 2, vel: 0.8, notes: [62], flags: "~" },
    ]);
  });

  it("applies the lane octave", () => {
    expect(parseTonal("0", 57, SCALES.minorPentatonic, -2).hits[0]!.notes).toEqual([33]);
  });

  it("rejects bad tokens", () => {
    expect(() => parseTonal("0 x", 57, SCALES.minorPentatonic)).toThrow(/bad token/);
    expect(() => parseTonal("- 0", 57, SCALES.minorPentatonic)).toThrow(/hold/);
  });
});

const DEMO: TrackDef = {
  bpm: 120,
  root: 57,
  scale: SCALES.minorPentatonic,
  intro: ["in"],
  loop: ["a", "b"],
  sections: {
    in: { bars: 1, lanes: [{ v: "gong", p: "X..............." }] },
    a: {
      bars: 1,
      lanes: [
        { v: "kick", p: "X...", g: 0.5 },
        { v: "hat", p: "x.x.", max: 0 },
        { v: "hat", p: "xxxx", min: 1 },
      ],
    },
    b: { bars: 2, lanes: [{ v: "bass", o: -2, p: "0 - - - 0' . . ." }] },
  },
};

describe("compiled tracks", () => {
  const track = compileTrack(DEMO);

  it("repeats short patterns across a Section", () => {
    const a = track.loop[0]!;
    expect(a.steps).toBe(16);
    const kicks = a.events.flatMap((evs, i) => evs.filter((e) => e.voice === "kick").map(() => i));
    expect(kicks).toEqual([0, 4, 8, 12]);
    expect(a.events[0]!.find((e) => e.voice === "kick")!.gain).toBe(0.5);
  });

  it("rejects patterns that do not divide the Section", () => {
    expect(() => compileTrack({ ...DEMO, sections: { ...DEMO.sections, a: { bars: 1, lanes: [{ v: "kick", p: "X.." }] } } })).toThrow(/divide/);
  });

  it("plays the intro once, then loops", () => {
    expect(track.introSteps).toBe(16);
    expect(track.loopSteps).toBe(48);
    expect(locate(track, 0)).toMatchObject({ section: { name: "in" }, offset: 0 });
    expect(locate(track, 16)).toMatchObject({ section: { name: "a" }, offset: 0 });
    expect(locate(track, 32)).toMatchObject({ section: { name: "b" }, offset: 0 });
    expect(locate(track, 16 + 48 + 5)).toMatchObject({ section: { name: "a" }, offset: 5 });
    expect(locate(track, 16 + 48 * 100 + 20)).toMatchObject({ section: { name: "b" }, offset: 4 });
  });

  it("ends one-shots", () => {
    const sting = compileTrack({ ...DEMO, loop: [] });
    expect(eventsAt(sting, 0)).not.toBeNull();
    expect(eventsAt(sting, 15)).toEqual([]);
    expect(eventsAt(sting, 16)).toBeNull();
  });

  it("filters lanes by intensity", () => {
    const hats = (level: number) =>
      Array.from({ length: 4 }, (_, i) => eventsAt(track, 16 + i, level)!.filter((e) => e.voice === "hat").length);
    expect(hats(0)).toEqual([1, 0, 1, 0]);
    expect(hats(1)).toEqual([1, 1, 1, 1]);
  });

  it("converts the tempo to step length", () => {
    expect(track.stepSec).toBeCloseTo(0.125);
  });
});
