import { describe, expect, it } from "vitest";
import { compileTrack, MAX_INTENSITY, TONAL_VOICES, DRUM_VOICES, type CompiledTrack, type NoteEvent } from "./sequence.ts";
import { FIGHT_ROTATION, fightTrack, TRACK_NAMES, TrackPicker, TRACKS, type TrackName } from "./tracks.ts";

const compiled = Object.fromEntries(TRACK_NAMES.map((n) => [n, compileTrack(TRACKS[n])])) as Record<TrackName, CompiledTrack>;

function allEvents(t: CompiledTrack): NoteEvent[] {
  return [...t.intro, ...t.loop].flatMap((s) => s.events.flat());
}

const seconds = (t: CompiledTrack, steps: number): number => steps * t.stepSec;

function hasRiffContour(line: readonly number[]): boolean {
  const riff = [0, -1, -1, -1, 0, 1, 1, -1];
  const contour = line.slice(1).map((m, i) => Math.sign(m - line[i]!));
  for (let i = 0; i + riff.length <= contour.length; i++) {
    if (riff.every((r, j) => contour[i + j] === r)) return true;
  }
  return false;
}

describe("tracks", () => {
  it("all compile", () => {
    for (const n of TRACK_NAMES) expect(compiled[n].introSteps + compiled[n].loopSteps).toBeGreaterThan(0);
  });

  it("fight runs at arcade tempo and the Boss is at least as fast", () => {
    for (const n of FIGHT_ROTATION) {
      expect(TRACKS[n].bpm).toBeGreaterThanOrEqual(150);
      expect(TRACKS[n].bpm).toBeLessThanOrEqual(160);
      expect(TRACKS.boss.bpm).toBeGreaterThanOrEqual(TRACKS[n].bpm);
    }
  });

  it("looping tracks have several Sections and do not repeat too soon", () => {
    for (const n of FIGHT_ROTATION) {
      expect(new Set(TRACKS[n].loop).size).toBeGreaterThanOrEqual(4);
      expect(seconds(compiled[n], compiled[n].loopSteps)).toBeGreaterThan(30);
    }
    expect(new Set(TRACKS.boss.loop).size).toBeGreaterThanOrEqual(3);
    expect(seconds(compiled.fight, compiled.fight.loopSteps)).toBeGreaterThan(30);
    expect(seconds(compiled.boss, compiled.boss.loopSteps)).toBeGreaterThan(15);
  });

  it("stings are short one-shots that hand over to an existing track", () => {
    for (const n of ["over", "victory"] as const) {
      expect(compiled[n].loopSteps).toBe(0);
      expect(seconds(compiled[n], compiled[n].introSteps)).toBeLessThan(8);
      expect(TRACK_NAMES).toContain(compiled[n].then);
    }
  });

  it("keeps every note in the track's scale", () => {
    for (const n of TRACK_NAMES) {
      const { root, scale } = TRACKS[n];
      for (const e of allEvents(compiled[n])) {
        for (const m of e.notes) expect(scale).toContain((((m - root) % 12) + 12) % 12);
      }
    }
  });

  it("keeps each instrument in a sensible register", () => {
    const ranges = { bass: [28, 62], pluck: [45, 96], flute: [60, 96], orch: [40, 84] } as const;
    for (const n of TRACK_NAMES) {
      for (const e of allEvents(compiled[n])) {
        const r = ranges[e.voice as keyof typeof ranges];
        if (!r) continue;
        for (const m of e.notes) {
          expect(m, `${n} ${e.voice}`).toBeGreaterThanOrEqual(r[0]);
          expect(m, `${n} ${e.voice}`).toBeLessThanOrEqual(r[1]);
        }
      }
    }
  });

  it("uses every voice", () => {
    const used = new Set(TRACK_NAMES.flatMap((n) => allEvents(compiled[n]).map((e) => e.voice)));
    expect([...used].sort()).toEqual([...DRUM_VOICES, ...TONAL_VOICES].sort());
  });

  it("adds layers at each intensity level in the fight and Boss tracks", () => {
    for (const n of [...FIGHT_ROTATION, "boss"] as const) {
      const t = compiled[n];
      const count = (level: number) => allEvents(t).filter((e) => e.min <= level && level <= e.max).length;
      for (let l = 1; l <= MAX_INTENSITY; l++) expect(count(l), `${n} level ${l}`).toBeGreaterThanOrEqual(count(l - 1));
      expect(count(MAX_INTENSITY)).toBeGreaterThan(count(0));
    }
  });

  it("caps how many notes start on one step", () => {
    for (const n of TRACK_NAMES) {
      for (const s of [...compiled[n].intro, ...compiled[n].loop]) {
        for (const evs of s.events) expect(evs.length).toBeLessThanOrEqual(12);
      }
    }
  });

  it("never quotes the 'Oriental riff' (same, down, down, down, same, up, up, down)", () => {
    // The riff itself, as a self-check of the detector.
    expect(hasRiffContour([76, 76, 74, 71, 69, 69, 71, 74, 71])).toBe(true);
    for (const n of TRACK_NAMES) {
      for (const s of [...compiled[n].intro, ...compiled[n].loop]) {
        for (const voice of TONAL_VOICES) {
          const line = s.events.flatMap((evs) => evs.filter((e) => e.voice === voice && e.max === MAX_INTENSITY).map((e) => Math.max(...e.notes)));
          expect(hasRiffContour(line), `${n}/${s.name}/${voice}`).toBe(false);
        }
      }
    }
  });

  it("rotates between distinct fight tracks on each entry into the fight slot", () => {
    expect(new Set(FIGHT_ROTATION).size).toBe(4);
    expect([0, 1, 2, 3, 4, -1].map(fightTrack)).toEqual(["fight", "fight2", "fight3", "fight4", "fight", "fight4"]);
    const picker = new TrackPicker(0);
    const picks = (["title", "fight", "boss", "fight", "boss", "fight", "over"] as const).map((t) => picker.pick(t));
    expect(picks).toEqual(["title", "fight", "boss", "fight2", "boss", "fight3", "over"]);
  });

  it("makes every fight track differ in key, scale, tempo and lines", () => {
    const line = (t: CompiledTrack, voice: string) =>
      t.loop.flatMap((s) => s.events.flatMap((evs) => evs.filter((e) => e.voice === voice).map((e) => e.notes[0]))).join(",");
    for (const [i, x] of FIGHT_ROTATION.entries()) {
      for (const y of FIGHT_ROTATION.slice(i + 1)) {
        const [a, b] = [TRACKS[x], TRACKS[y]];
        expect(b.root % 12, `${x}/${y}`).not.toBe(a.root % 12);
        expect(b.scale, `${x}/${y}`).not.toEqual(a.scale);
        expect(b.bpm, `${x}/${y}`).not.toBe(a.bpm);
        for (const v of ["bass", "flute", "pluck"]) expect(line(compiled[y], v)).not.toBe(line(compiled[x], v));
      }
    }
  });
});
