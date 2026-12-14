// Pure sequencing for the procedural music: scales, pattern parsing and step lookup. No Web Audio here.

/** Five-note scales as semitone offsets from the root. */
export const SCALES = {
  /** Minor pentatonic, which is also the Chinese yu mode. */
  minorPentatonic: [0, 3, 5, 7, 10],
  /** Major pentatonic, the Chinese gong mode. */
  majorPentatonic: [0, 2, 4, 7, 9],
  /** Japanese in (miyako-bushi) scale. */
  in: [0, 1, 5, 7, 8],
  /** Japanese iwato scale, the darkest of the lot. */
  iwato: [0, 1, 5, 6, 10],
  /** Japanese yo scale (folk, min'yō): bright but without a third. */
  yo: [0, 2, 5, 7, 9],
} as const satisfies Record<string, readonly number[]>;

export const STEPS_PER_BAR = 16;

export const DRUM_VOICES = ["kick", "taiko", "tom", "snare", "hat", "ohat", "crash", "swell", "gong", "block", "kiai"] as const;
export const TONAL_VOICES = ["bass", "pluck", "flute", "orch"] as const;
export type DrumVoice = (typeof DRUM_VOICES)[number];
export type TonalVoice = (typeof TONAL_VOICES)[number];
export type Voice = DrumVoice | TonalVoice;

/**
 * One instrument line in a Section.
 *
 * Drum patterns use one character per 16th step: `X` accent, `x` hit, `o` ghost, `.` rest, `-` hold.
 * Tonal patterns use one space-separated token per step: a scale degree (0-based) with `'` per octave up
 * or `,` per octave down, chords joined with `+`, `.` rest, `-` hold. Flags after a note: `!` accent,
 * `^` scoop up into the note, `v` fall off at the end, `~` tremolo. `|` (bar line) is ignored in both.
 * A pattern shorter than its Section repeats.
 */
export interface Lane {
  v: Voice;
  p: string;
  /** Octave offset from the track root (tonal lanes). */
  o?: number;
  /** Gain multiplier. */
  g?: number;
  /** Tuning in Hz (drums). */
  hz?: number;
  /** Lowest intensity level that plays this lane. */
  min?: number;
  /** Highest intensity level that plays this lane. */
  max?: number;
}

export interface Section {
  bars: number;
  lanes: readonly Lane[];
}

export interface TrackDef {
  bpm: number;
  /** MIDI note of degree 0 at octave offset 0. */
  root: number;
  scale: readonly number[];
  sections: Readonly<Record<string, Section>>;
  /** Played once, in order. */
  intro: readonly string[];
  /** Repeated after the intro; empty for one-shot stings. */
  loop: readonly string[];
  /** One-shots: the track that follows once this one has rung out. */
  then?: string;
}

export interface NoteEvent {
  voice: Voice;
  /** MIDI notes; empty for drums. */
  notes: readonly number[];
  /** 0..1 */
  vel: number;
  /** Length in steps, holds included. */
  steps: number;
  scoop: boolean;
  fall: boolean;
  trem: boolean;
  gain: number;
  hz: number | undefined;
  min: number;
  max: number;
}

export interface CompiledSection {
  name: string;
  steps: number;
  /** Events starting at each step. */
  events: readonly (readonly NoteEvent[])[];
}

export interface CompiledTrack {
  bpm: number;
  stepSec: number;
  intro: readonly CompiledSection[];
  loop: readonly CompiledSection[];
  introSteps: number;
  loopSteps: number;
  then: string | undefined;
}

export const MAX_INTENSITY = 3;

export function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Length of one 16th step. */
export function stepSeconds(bpm: number): number {
  return 60 / bpm / 4;
}

/** MIDI note for a scale degree; degrees past the end of the scale continue into higher octaves. */
export function degreeToMidi(root: number, scale: readonly number[], degree: number, octave = 0): number {
  const n = scale.length;
  const oct = Math.floor(degree / n);
  return root + scale[degree - oct * n]! + 12 * (oct + octave);
}

/** Music intensity for a Combo: layers are added at 3, 6 and 10. */
export function intensityForCombo(combo: number): number {
  if (combo >= 10) return 3;
  if (combo >= 6) return 2;
  if (combo >= 3) return 1;
  return 0;
}

export interface PatternHit {
  at: number;
  steps: number;
  vel: number;
  notes: number[];
  flags: string;
}

export interface Pattern {
  length: number;
  hits: PatternHit[];
}

const DRUM_VEL: Record<string, number> = { X: 1, x: 0.75, o: 0.4 };

export function parseDrums(p: string): Pattern {
  const hits: PatternHit[] = [];
  let at = 0;
  let open: PatternHit | null = null;
  for (const ch of p) {
    if (ch === " " || ch === "|") continue;
    if (ch === "-") {
      if (!open) throw new Error(`hold without a hit in "${p}"`);
      open.steps++;
    } else if (ch === ".") {
      open = null;
    } else {
      const vel = DRUM_VEL[ch];
      if (vel === undefined) throw new Error(`bad drum step "${ch}" in "${p}"`);
      open = { at, steps: 1, vel, notes: [], flags: "" };
      hits.push(open);
    }
    at++;
  }
  return { length: at, hits };
}

const NOTE = /^\d[',]*$/;
const TOKEN = /^([\d',+]+?)([!^v~]*)$/;

export function parseTonal(p: string, root: number, scale: readonly number[], octave = 0): Pattern {
  const hits: PatternHit[] = [];
  let at = 0;
  let open: PatternHit | null = null;
  for (const tok of p.split(/\s+/)) {
    if (tok === "" || tok === "|") continue;
    if (tok === "-") {
      if (!open) throw new Error(`hold without a note in "${p}"`);
      open.steps++;
    } else if (tok === ".") {
      open = null;
    } else {
      const m = TOKEN.exec(tok);
      if (!m) throw new Error(`bad token "${tok}" in "${p}"`);
      const notes = m[1]!.split("+").map((part) => {
        if (!NOTE.test(part)) throw new Error(`bad note "${part}" in "${p}"`);
        const degree = Number(part[0]);
        let shift = 0;
        for (const c of part.slice(1)) shift += c === "'" ? 1 : -1;
        return degreeToMidi(root, scale, degree, octave + shift);
      });
      const flags = m[2]!;
      open = { at, steps: 1, vel: flags.includes("!") ? 1 : 0.8, notes, flags };
      hits.push(open);
    }
    at++;
  }
  return { length: at, hits };
}

export function isDrum(v: Voice): v is DrumVoice {
  return (DRUM_VOICES as readonly string[]).includes(v);
}

export function compileSection(name: string, sec: Section, def: Pick<TrackDef, "root" | "scale">): CompiledSection {
  const steps = sec.bars * STEPS_PER_BAR;
  const events: NoteEvent[][] = Array.from({ length: steps }, () => []);
  for (const lane of sec.lanes) {
    const pat = isDrum(lane.v) ? parseDrums(lane.p) : parseTonal(lane.p, def.root, def.scale, lane.o ?? 0);
    if (pat.length === 0 || steps % pat.length !== 0) {
      throw new Error(`section ${name}: ${lane.v} pattern has ${pat.length} steps, which does not divide ${steps}`);
    }
    for (let rep = 0; rep < steps; rep += pat.length) {
      for (const hit of pat.hits) {
        events[rep + hit.at]!.push({
          voice: lane.v,
          notes: hit.notes,
          vel: hit.vel,
          steps: hit.steps,
          scoop: hit.flags.includes("^"),
          fall: hit.flags.includes("v"),
          trem: hit.flags.includes("~"),
          gain: lane.g ?? 1,
          hz: lane.hz,
          min: lane.min ?? 0,
          max: lane.max ?? MAX_INTENSITY,
        });
      }
    }
  }
  return { name, steps, events };
}

export function compileTrack(def: TrackDef): CompiledTrack {
  const get = (name: string): CompiledSection => {
    const sec = def.sections[name];
    if (!sec) throw new Error(`unknown section ${name}`);
    return compileSection(name, sec, def);
  };
  const intro = def.intro.map(get);
  const loop = def.loop.map(get);
  return {
    bpm: def.bpm,
    stepSec: stepSeconds(def.bpm),
    intro,
    loop,
    introSteps: intro.reduce((n, s) => n + s.steps, 0),
    loopSteps: loop.reduce((n, s) => n + s.steps, 0),
    then: def.then,
  };
}

/** The Section and offset playing at an absolute step, or null once a one-shot has ended. */
export function locate(track: CompiledTrack, step: number): { section: CompiledSection; offset: number } | null {
  if (step < 0) return null;
  let s = step;
  for (const section of track.intro) {
    if (s < section.steps) return { section, offset: s };
    s -= section.steps;
  }
  if (track.loopSteps === 0) return null;
  s %= track.loopSteps;
  for (const section of track.loop) {
    if (s < section.steps) return { section, offset: s };
    s -= section.steps;
  }
  return null;
}

/** Events starting at an absolute step for an intensity level, or null once a one-shot has ended. */
export function eventsAt(track: CompiledTrack, step: number, level = 0): NoteEvent[] | null {
  const at = locate(track, step);
  if (!at) return null;
  return at.section.events[at.offset]!.filter((e) => e.min <= level && level <= e.max);
}
