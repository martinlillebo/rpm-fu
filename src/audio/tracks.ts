// The game's music, written as step patterns (notation in sequence.ts). Melodies are original pentatonic
// lines; the stock "Oriental riff" is deliberately avoided (tracks.test.ts checks for its contour).
import { SCALES, type Lane, type TrackDef } from "./sequence.ts";

export const TRACK_NAMES = ["title", "fight", "fight2", "fight3", "fight4", "boss", "over", "victory"] as const;
export type TrackName = (typeof TRACK_NAMES)[number];

/** Tracks that take turns whenever the game asks for "fight": each new Run and each return from a Boss moves on one. */
export const FIGHT_ROTATION = ["fight", "fight2", "fight3", "fight4"] as const satisfies readonly TrackName[];

/** The track to play for the n-th (0-based) entry into the fight slot. */
export const fightTrack = (n: number): TrackName => FIGHT_ROTATION[((n % FIGHT_ROTATION.length) + FIGHT_ROTATION.length) % FIGHT_ROTATION.length]!;

/**
 * Maps requested tracks to the one to play: "fight" rotates through FIGHT_ROTATION on each fresh entry,
 * starting at a random track so a page reload does not always open with the same song.
 */
export class TrackPicker {
  #entries: number;
  constructor(start = Math.floor(Math.random() * FIGHT_ROTATION.length)) {
    this.#entries = start;
  }
  pick(requested: TrackName): TrackName {
    return requested === "fight" ? fightTrack(this.#entries++) : requested;
  }
}

/** Joins bars of a tonal pattern. */
const bars = (...b: string[]): string => b.join(" | ");
/** Tonal rest of n steps. */
const rest = (n: number): string => Array<string>(n).fill(".").join(" ");
/** A tonal note held for n steps. */
const held = (note: string, n: number): string => [note, ...Array<string>(n - 1).fill("-")].join(" ");
/** Drum rest of n bars. */
const R = (n: number): string => ".".repeat(16 * n);
/** One drum hit at the top of n bars. */
const once = (ch: string, n: number): string => ch + ".".repeat(16 * n - 1);

/** Octave-jumping 8ths, the arcade staple. */
const octaves = (lo: string, hi: string): string => `${lo}! . ${hi} . ${lo} . ${hi} . ${lo} . ${hi} . ${lo} . ${hi} .`;
/** Octaves with a 16th push into the next bar. */
const octavesPush = (lo: string, hi: string): string => `${lo}! . ${hi} . ${lo} . ${hi} . ${lo} . ${hi} . ${lo} ${hi} ${lo} ${hi}`;
/** Half a bar of octaves on each of two roots. */
const octavesSplit = (a: string, aHi: string, b: string, bHi: string): string =>
  `${a}! . ${aHi} . ${a} . ${aHi} . ${b}! . ${bHi} . ${b} . ${bHi} .`;

// ---------- FIGHT: A minor pentatonic (Chinese yu mode), 156 BPM ----------
// Degrees: 0 A, 1 C, 2 D, 3 E, 4 G. Bass at o -2 (A1), leads at o 1 (A4).

const FIGHT_GROOVE: Lane[] = [
  { v: "kick", p: "X.....x.X.....x." },
  { v: "snare", p: "....X.......X..." },
  { v: "snare", p: ".......o.......o", min: 2, g: 0.7 },
  { v: "hat", p: "x.x.x.x.x.x.x.x.", max: 0 },
  { v: "hat", p: "xoxoxoxoXoxoxoxo", min: 1 },
  { v: "block", p: "..x...x...x..x.x", min: 2, hz: 1150 },
];

const FIGHT_A_BASS = bars(octaves("0", "0'"), octavesPush("0", "0'"), octavesSplit("1", "1'", "2", "2'"), octavesSplit("3", "3'", "4,", "4"));
const FIGHT_A_TAIKO = "X...............|................|X...............|........X...X.X.";
const FIGHT_A_COUNTER = bars(rest(16), rest(16), "3~ - - - - - - - 0'~ - - - - - - -", "4~ - - - - - - - 2'~ - - - - - - -");
const FIGHT_A_ORCH = bars(`0+3+0'! ${rest(15)}`, rest(16), `1+4+1'! ${rest(7)} 2+0'+2'! ${rest(7)}`, `3+4+3'! ${rest(7)} 4,+2+4! ${rest(7)}`);

const CALL_1 = "0! . 0 1 2 . 3^ - 2 1 0 . 4, . 0 -";
const CALL_2 = "1 . 2 . 3 4 3 2 3~ - - - . . . .";
const CALL_2B = "1 . 2 . 3 4 0' 4 3 . 0'^ - - - . .";
const ANSWER_1 = "4^ - - - 3 - 2 - 3 - - - 2 - 1 -";
const ANSWER_2 = "0^ - - - - - - - . . 1 2 3 - 4 -";
const ANSWER_3 = "0'^ - - - 4 - 3 - 4 - 3 - 2 - 3 -";
const ANSWER_4 = "0v - - - - - - - - - - - . . . .";

const FIGHT_B_MELODY = bars(
  "3 - - - - - 2 - 1 - - - 2 - 3 -",
  "4^ - - - - - - - 3 - 2 - 3 - - -",
  "2 - - - - - - - 3 - 4 - 0' - - -",
  "4 - - - 3 - - - 2 - - - - - - -",
  "1 - - - - - 2 - 3 - - - 0'^ - - -",
  "4 - 3 - - - 2 - 1 - - - - - - -",
  "3^v - - - - - - - - - - - - - - -",
  "- - - - - - - - . . . . . . . .",
);
const ARP_C = "1 . 3 . 4 . 1' . 4 . 3 . 1 . 3 .";
const ARP_G = "4, . 2 . 4 . 2' . 4 . 2 . 4, . 2 .";
const ARP_A = "0 . 3 . 0' . 1' . 0' . 3 . 0 . 3 .";
const ARP_E = "3, . 0 . 3 . 4 . 3 . 0 . 3, . 0 .";

const FIGHT: TrackDef = {
  bpm: 156,
  root: 57,
  scale: SCALES.minorPentatonic,
  intro: ["intro"],
  loop: ["a1", "a2", "fill", "b", "break"],
  sections: {
    intro: {
      bars: 2,
      lanes: [
        { v: "orch", p: bars(`0+3+0'! - - - ${rest(12)}`, rest(16)) },
        { v: "crash", p: "X-------........" + R(1) },
        { v: "taiko", hz: 64, p: "X.......X.....x.|X...X...X.x.X.x." },
        { v: "tom", hz: 200, p: R(1) + "........x.x.XxXX" },
        { v: "swell", p: R(1) + "X---------------" },
        { v: "bass", o: -2, p: bars("0! - - - - - - - . . . . . . . .", ". . . . . . . . 0 . 0' . 0 0' 0 0'") },
      ],
    },
    a1: {
      bars: 4,
      lanes: [
        ...FIGHT_GROOVE,
        { v: "crash", p: once("X", 4) },
        { v: "taiko", hz: 64, p: FIGHT_A_TAIKO },
        { v: "bass", o: -2, p: FIGHT_A_BASS },
        { v: "pluck", o: 1, p: bars(CALL_1, CALL_2, rest(16), rest(16)) },
        { v: "flute", o: 1, p: bars(rest(16), rest(16), ANSWER_1, ANSWER_2) },
        { v: "pluck", o: 0, g: 0.6, min: 2, p: FIGHT_A_COUNTER },
        { v: "orch", min: 3, p: FIGHT_A_ORCH },
      ],
    },
    a2: {
      bars: 4,
      lanes: [
        ...FIGHT_GROOVE,
        { v: "crash", g: 0.6, p: once("X", 4) },
        { v: "taiko", hz: 64, p: FIGHT_A_TAIKO },
        { v: "bass", o: -2, p: FIGHT_A_BASS },
        { v: "pluck", o: 1, p: bars(CALL_1, CALL_2B, rest(16), rest(16)) },
        { v: "flute", o: 1, p: bars(rest(16), rest(16), ANSWER_3, ANSWER_4) },
        { v: "pluck", o: 0, g: 0.6, min: 2, p: FIGHT_A_COUNTER },
        { v: "orch", min: 3, p: FIGHT_A_ORCH },
      ],
    },
    fill: {
      bars: 1,
      lanes: [
        { v: "kick", p: "X.......X......." },
        { v: "snare", p: "o.o.x.x.xxxxXXXX" },
        { v: "taiko", hz: 64, p: "X.......X...X..." },
        { v: "swell", p: "........X-------" },
        { v: "bass", o: -2, p: "0! . 0' . 0 . 0' . 3 . 3' . 4, 4 4, 4" },
        { v: "pluck", o: 1, p: ". . . . . . . . 0 1 2 3 4 0' 1' 2'" },
      ],
    },
    b: {
      bars: 8,
      lanes: [
        { v: "taiko", hz: 60, p: "X.........x.....|X.........x.x..." },
        { v: "snare", p: "........X......." },
        { v: "hat", p: "x.x.x.x.x.x.x.x.", max: 0 },
        { v: "hat", p: "xoxoxoxoXoxoxoxo", min: 1 },
        { v: "block", p: "x..x..x...x..x..", min: 2, hz: 1000 },
        { v: "crash", p: once("X", 8) },
        { v: "swell", p: R(7) + "........X-------" },
        {
          v: "bass",
          o: -2,
          p: bars(
            octaves("1", "1'"),
            octavesPush("1", "1'"),
            octaves("4,", "4"),
            octavesPush("4,", "4"),
            octaves("0", "0'"),
            octavesPush("0", "0'"),
            octaves("3", "3'"),
            octavesPush("3", "3'"),
          ),
        },
        { v: "pluck", o: 0, p: bars(ARP_C, ARP_C, ARP_G, ARP_G, ARP_A, ARP_A, ARP_E, ARP_E) },
        { v: "flute", o: 1, p: FIGHT_B_MELODY },
        { v: "pluck", o: 0, g: 0.7, min: 2, p: FIGHT_B_MELODY },
        {
          v: "orch",
          min: 3,
          p: bars(`1+4+1'! ${rest(15)}`, rest(16), `4,+2+4! ${rest(15)}`, rest(16), `0+3+0'! ${rest(15)}`, rest(16), `3+4+3'! ${rest(15)}`, rest(16)),
        },
      ],
    },
    break: {
      bars: 4,
      lanes: [
        { v: "crash", p: once("X", 4) },
        { v: "orch", p: bars("0+3+0'! . . 0+3+0' . . 0+3+0'! - . . . . . . . .", "1+4+1'! . . 1+4+1' . . 2+0'+2'! - - - . . . . . .", rest(16), rest(16)) },
        { v: "taiko", hz: 62, p: "X..X..X.........|X..X..X.........|X.......X.......|X...X...XxXxXXXX" },
        { v: "pluck", o: 1, p: bars(". . . . . . . . . . 0' 4 3 2 1 0", ". . . . . . . . . . 0 1 2 3 4 0'", rest(16), rest(16)) },
        {
          v: "bass",
          o: -2,
          p: bars("0! . . 0 . . 0! - . . . . . . . .", "1! . . 1 . . 2! - - - . . . . . .", octaves("0", "0'"), octavesPush("0", "0'")),
        },
        { v: "kiai", min: 1, p: R(2) + once("X", 2) },
        { v: "kick", p: R(2) + "X.....x.X.....x.|X.....x.X......." },
        { v: "snare", p: R(2) + "....X.......X...|....X...X.x.XxXX" },
        { v: "hat", p: R(2) + "x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.", max: 0 },
        { v: "hat", p: R(2) + "xoxoxoxoXoxoxoxo|xoxoxoxoXoxoxoxo", min: 1 },
        { v: "block", min: 1, hz: 1150, p: R(2) + "..x...x...x..x.x|..x...x........." },
        { v: "flute", o: 1, p: bars(rest(16), rest(16), held("0'^", 16), "- - - - - - - - 4 - 3 - 2 - 3 -") },
        { v: "swell", p: R(3) + "X---------------" },
      ],
    },
  },
};

// ---------- FIGHT2 (hayate): D major pentatonic (gong mode), 152 BPM, galloping bass ----------
// Alternates with FIGHT (see music.ts). Degrees: 0 D, 1 E, 2 F#, 3 A, 4 B. Bass at o -1 (D2), leads at o 1 (D4).

/** Gallop: 8th then two 16ths, twice per half bar. */
const gallop = (a: string, aHi: string, b: string, bHi: string): string => `${a}! . ${a} ${a} ${aHi} . ${a} ${a} ${b}! . ${b} ${b} ${bHi} . ${b} ${b}`;

const FIGHT2_GROOVE: Lane[] = [
  { v: "kick", p: "X.......X.x....." },
  { v: "snare", p: "....X.......X..x" },
  { v: "hat", p: "x..xx..xx..xx..x", max: 0 },
  { v: "hat", p: "x.xXx.xXx.xXx.xX", min: 1 },
  { v: "ohat", p: "..x...x...x...x.", min: 2 },
  { v: "block", p: "x..x..x...x..x..", min: 2, hz: 900 },
];

const FIGHT2_A_BASS = bars(gallop("0", "0'", "0", "0'"), gallop("4,", "4", "4,", "4"), gallop("2,", "2", "2,", "2"), gallop("3,", "3", "1", "1'"));
const FIGHT2_A_TAIKO = "X.....X.........|X.....X.........|X.....X.........|X...X...X.X.XXXX";
const FIGHT2_A_ORCH = bars(`0+2+3! ${rest(15)}`, `4,+2+4! ${rest(15)}`, `2,+0+2! ${rest(15)}`, `3,+1+3! ${rest(7)} 1+4+1'! ${rest(7)}`);
const FIGHT2_A_COUNTER = bars("0' . 4 . 3 . 0' . 4 . 3 . 0' . 4 .", "4 . 3 . 2 . 4 . 3 . 2 . 4 . 3 .", "2 . 0 . 4, . 2 . 0 . 4, . 2 . 0 .", "3 . 1 . 3 . 1' . 4 . 1' . 4 . 1 .");

const HERO_1 = "3! - 4 - 0'^ - - - 4 - 3 - 2 - 3 -";
const HERO_2 = "1' - 0' - 4 - 3 - 4^ - - - . . . .";
const HERO_3 = "2 - 3 - 4 - 1' - 0' - 4 - 3 - 2 -";
const HERO_4 = "3^ - - - - - - - 1 - 2 - 3 - 4 -";
const HERO_3B = "2 - 3 - 4 - 1' - 2'^ - - - 1' - 0' -";
const HERO_4B = "0'^v - - - - - - - - - - - . . . .";

const FIGHT2_B_MELODY = bars(
  "0'^ - - - - - - - 4 - - - 3 - - -",
  "4 - 3 - 2 - - - 0 - - - - - - -",
  "1^ - - - 0 - 2 - 3 - - - 4 - - -",
  "3 - - - - - - - 2 - 1 - 0 - - -",
  "2 - - - - - 3 - 4 - - - 1' - - -",
  "0' - - - - - 4 - 3 - - - - - - -",
  "1'^ - - - - - - - - - - - 0' - 4 -",
  "0'v - - - - - - - . . . . . . . .",
);

const FIGHT2: TrackDef = {
  bpm: 152,
  root: 50,
  scale: SCALES.majorPentatonic,
  intro: ["intro"],
  loop: ["a1", "a2", "b", "fill", "a2", "break"],
  sections: {
    intro: {
      bars: 2,
      lanes: [
        { v: "gong", hz: 66, p: once("X", 2) },
        { v: "taiko", hz: 66, p: "X.....X.....X...|X.X.X.X.XXXXXXXX" },
        { v: "orch", p: bars(`0+2+3! ${rest(15)}`, `. . . . . . . . 3,+1+3! . 3,+1+3 . 4,+2+4! . . .`) },
        { v: "bass", o: -1, p: bars(held("0!", 16), ". . . . . . . . 3,! . 3, . 4,! . 4, 4,") },
        { v: "swell", p: R(1) + "X---------------" },
      ],
    },
    a1: {
      bars: 4,
      lanes: [
        ...FIGHT2_GROOVE,
        { v: "crash", p: once("X", 4) },
        { v: "taiko", hz: 66, p: FIGHT2_A_TAIKO },
        { v: "bass", o: -1, p: FIGHT2_A_BASS },
        { v: "flute", o: 1, p: bars(HERO_1, HERO_2, HERO_3, HERO_4) },
        { v: "pluck", o: 0, g: 0.55, min: 1, p: FIGHT2_A_COUNTER },
        { v: "orch", min: 3, p: FIGHT2_A_ORCH },
      ],
    },
    a2: {
      bars: 4,
      lanes: [
        ...FIGHT2_GROOVE,
        { v: "crash", g: 0.6, p: once("X", 4) },
        { v: "taiko", hz: 66, p: FIGHT2_A_TAIKO },
        { v: "bass", o: -1, p: FIGHT2_A_BASS },
        { v: "pluck", o: 1, p: bars(HERO_1, HERO_2, HERO_3B, HERO_4B) },
        { v: "flute", o: 1, g: 0.6, min: 2, p: bars(rest(16), held("4", 8) + " " + rest(8), rest(16), held("3", 8) + " " + rest(8)) },
        { v: "pluck", o: 0, g: 0.55, min: 1, p: FIGHT2_A_COUNTER },
        { v: "orch", min: 3, p: FIGHT2_A_ORCH },
      ],
    },
    b: {
      bars: 8,
      lanes: [
        { v: "kick", p: "X.......X......." },
        { v: "snare", p: "........X......." },
        { v: "taiko", hz: 62, p: "X..x..x.X.......|X..x..x.X...x.x." },
        { v: "hat", p: "x...x...x...x...", max: 0 },
        { v: "hat", p: "x.x.x.x.x.x.x.x.", min: 1 },
        { v: "tom", hz: 190, min: 2, p: R(1) + "..........x.x.xx" },
        { v: "crash", p: once("X", 8) },
        { v: "swell", p: R(7) + "........X-------" },
        {
          v: "bass",
          o: -1,
          p: bars(
            gallop("4,", "4", "4,", "4"),
            gallop("4,", "4", "4,", "4"),
            gallop("2,", "2", "2,", "2"),
            gallop("3,", "3", "3,", "3"),
            gallop("0", "0'", "0", "0'"),
            gallop("4,", "4", "4,", "4"),
            gallop("1", "1'", "1", "1'"),
            gallop("3,", "3", "3,", "3"),
          ),
        },
        { v: "flute", o: 1, p: FIGHT2_B_MELODY },
        { v: "pluck", o: 1, g: 0.6, min: 2, p: FIGHT2_B_MELODY },
        { v: "pluck", o: 0, g: 0.5, min: 1, p: bars(...Array<string>(8).fill("0 . 3 . 0' . 3 . 4 . 3 . 0' . 3 .")) },
        {
          v: "orch",
          min: 3,
          p: bars(`4,+2+4! ${rest(15)}`, rest(16), `2,+0+2! ${rest(15)}`, `3,+1+3! ${rest(15)}`, `0+2+3! ${rest(15)}`, rest(16), `1+4+1'! ${rest(15)}`, `3,+1+3! ${rest(15)}`),
        },
      ],
    },
    fill: {
      bars: 1,
      lanes: [
        { v: "taiko", hz: 66, p: "X.X.X.X.XXXXXXXX" },
        { v: "snare", p: "........o.o.xXXX" },
        { v: "bass", o: -1, p: "3,! . 3, 3, 3 . 3, 3, 4,! . 4, 4, 4 . 4, 4," },
        { v: "pluck", o: 1, p: "4, 0 1 2 3 4 0' 1' 2' 1' 0' 4 3 4 0' 1'" },
        { v: "kiai", min: 2, p: "........X......." },
      ],
    },
    break: {
      bars: 2,
      lanes: [
        { v: "gong", hz: 66, p: once("X", 2) },
        { v: "orch", p: bars("0+2+3! . . 0+2+3 . . 0+2+3! - - - . . . . . .", "4,+2+4! . . 4,+2+4 . . 3,+1+3! - - - . . . . . .") },
        { v: "taiko", hz: 62, p: "X..X..X.........|X..X..X.X.X.XXXX" },
        { v: "bass", o: -1, p: bars("0! . . 0 . . 0! - . . . . . . . .", "4,! . . 4, . . 3,! - . . . . 3, 4, 3, 4,") },
        { v: "flute", o: 1, p: bars(". . . . . . . . . . 0' 4 3 2 3 4", held("0'^", 8) + " " + rest(8)) },
        { v: "swell", p: R(1) + "X---------------" },
      ],
    },
  },
};

// ---------- FIGHT3 (raijin): G in scale (miyako-bushi), 158 BPM, driving 16th bass ----------
// Degrees: 0 G, 1 Ab, 2 C, 3 D, 4 Eb. Bass at o -1 (G2), leads at o 1 (G4).

/** Driving 16ths: root on the beat, octave on the off-16th. */
const drive = (a: string, aHi: string, b: string, bHi: string): string =>
  `${a}! ${a} ${aHi} ${a} ${a} ${a} ${aHi} ${a} ${b}! ${b} ${bHi} ${b} ${b} ${b} ${bHi} ${b}`;

const FIGHT3_GROOVE: Lane[] = [
  { v: "kick", p: "X...x...X...x.x." },
  { v: "snare", p: "....X.......X..." },
  { v: "snare", p: "..o.......o....o", min: 2, g: 0.6 },
  { v: "hat", p: "x.x.x.x.x.x.x.x.", max: 0 },
  { v: "hat", p: "xxXxxxXxxxXxxxXx", min: 1 },
  { v: "tom", hz: 210, p: "..............xx", min: 2 },
];

const FIGHT3_A_BASS = bars(drive("0", "0'", "0", "0'"), drive("1", "1'", "1", "1'"), drive("4,", "4", "4,", "4"), drive("3,", "3", "2,", "2"));
const FIGHT3_A_TAIKO = "X.......X.......|X.......X...x...|X.......X.......|X...X...XxXxXXXX";
const FIGHT3_A_ORCH = bars(`0+3+0'! ${rest(15)}`, `1+4+1'! ${rest(15)}`, `4,+2+4! ${rest(15)}`, `3,+0+3! ${rest(7)} 2,+4,+2! ${rest(7)}`);
const FIGHT3_A_COUNTER = bars(held("3~", 16), held("4~", 16), held("2~", 16), held("3~", 8) + " " + held("2~", 8));

const BOLT_1 = "0'! - 3 - 4 - 0' - 1'^ - - - 0' - 4 -";
const BOLT_2 = "3 - 2 - 3 - 4 - 3~ - - - - - . .";
const BOLT_3 = "2 - 3 - 4 - 0' - 2'^ - - - 1' - 0' -";
const BOLT_4 = "4 - 3 - 1 - 0 - 0v - - - . . . .";
const BOLT_4B = "1'^ - - - 0' - 4 - 3 - - - 0'^ - - -";

const FIGHT3_B_MELODY = bars(
  "3^ - - - - - - - 4 - 3 - 2 - - -",
  "1 - - - 2 - 3 - 4^ - - - - - - -",
  "0'^ - - - - - - - 4 - - - 3 - - -",
  "2 - - - - - 3 - 1 - - - - - - -",
  "4^ - - - - - 0' - 1' - - - 0' - 4 -",
  "3 - - - - - - - 2 - 3 - 4 - - -",
  "0'^ - - - - - - - - - - - 1' - 0' -",
  "3v - - - - - - - . . . . . . . .",
);

const FIGHT3: TrackDef = {
  bpm: 158,
  root: 55,
  scale: SCALES.in,
  intro: ["intro"],
  loop: ["a1", "a2", "b", "fill", "break"],
  sections: {
    intro: {
      bars: 2,
      lanes: [
        { v: "crash", p: once("X", 2) },
        { v: "taiko", hz: 60, p: "X.....X.....X...|X.X.X.X.XxXxXXXX" },
        { v: "orch", p: bars(`0+3+0'! - - - ${rest(12)}`, `. . . . . . . . 1+4+1'! . 1+4+1' . 0+3+0'! . . .`) },
        { v: "bass", o: -1, p: bars(held("0!", 16), drive("1", "1'", "0", "0'")) },
        { v: "swell", p: R(1) + "X---------------" },
      ],
    },
    a1: {
      bars: 4,
      lanes: [
        ...FIGHT3_GROOVE,
        { v: "crash", p: once("X", 4) },
        { v: "taiko", hz: 60, p: FIGHT3_A_TAIKO },
        { v: "bass", o: -1, p: FIGHT3_A_BASS },
        { v: "pluck", o: 1, p: bars(BOLT_1, BOLT_2, BOLT_3, BOLT_4) },
        { v: "flute", o: 1, g: 0.5, min: 1, p: FIGHT3_A_COUNTER },
        { v: "orch", min: 3, p: FIGHT3_A_ORCH },
      ],
    },
    a2: {
      bars: 4,
      lanes: [
        ...FIGHT3_GROOVE,
        { v: "crash", g: 0.6, p: once("X", 4) },
        { v: "taiko", hz: 60, p: FIGHT3_A_TAIKO },
        { v: "bass", o: -1, p: FIGHT3_A_BASS },
        { v: "flute", o: 1, p: bars(BOLT_1, BOLT_2, BOLT_3, BOLT_4B) },
        { v: "pluck", o: 0, g: 0.55, min: 2, p: bars(BOLT_1, BOLT_2, BOLT_3, BOLT_4B) },
        { v: "orch", min: 3, p: FIGHT3_A_ORCH },
      ],
    },
    b: {
      bars: 8,
      lanes: [
        { v: "kick", p: "X.......X......." },
        { v: "snare", p: "........X......." },
        { v: "taiko", hz: 58, p: "X...x...X.......|X...x...X...x.x." },
        { v: "hat", p: "x...x...x...x...", max: 0 },
        { v: "hat", p: "x.x.x.x.x.x.x.x.", min: 1 },
        { v: "block", hz: 1250, min: 2, p: "x..x..x.x..x..x." },
        { v: "crash", p: once("X", 8) },
        { v: "swell", p: R(7) + "........X-------" },
        {
          v: "bass",
          o: -1,
          p: bars(octaves("3,", "3"), octaves("1", "1'"), octaves("0", "0'"), octaves("2,", "2"), octaves("4,", "4"), octaves("3,", "3"), octaves("0", "0'"), octavesPush("3,", "3")),
        },
        { v: "flute", o: 1, p: FIGHT3_B_MELODY },
        { v: "pluck", o: 0, g: 0.5, min: 1, p: bars(...Array<string>(8).fill("0 . 2 . 3 . 0' . 3 . 2 . 0 . 3 .")) },
        { v: "pluck", o: 1, g: 0.6, min: 2, p: FIGHT3_B_MELODY },
        {
          v: "orch",
          min: 3,
          p: bars(`3,+0+3! ${rest(15)}`, rest(16), `0+3+0'! ${rest(15)}`, rest(16), `4,+2+4! ${rest(15)}`, rest(16), `0+3+0'! ${rest(15)}`, rest(16)),
        },
      ],
    },
    fill: {
      bars: 1,
      lanes: [
        { v: "taiko", hz: 60, p: "X...X...X.X.XXXX" },
        { v: "tom", hz: 210, p: "........x.x.xXXX" },
        { v: "bass", o: -1, p: drive("1", "1'", "3,", "3") },
        { v: "pluck", o: 1, p: "0' 4 3 2 1 0 1 2 3 4 0' 1' 2' 3' 2' 1'" },
        { v: "kiai", min: 1, p: "............X..." },
      ],
    },
    break: {
      bars: 4,
      lanes: [
        { v: "gong", hz: 60, p: once("X", 4) },
        { v: "orch", p: bars("0+3+0'! . . 0+3+0' . . 1+4+1'! - - - . . . . . .", "4,+2+4! . . 4,+2+4 . . 3,+0+3! - - - . . . . . .", rest(16), rest(16)) },
        { v: "taiko", hz: 58, p: "X..X..X.........|X..X..X.........|X.......X.......|X...X...XxXxXXXX" },
        { v: "bass", o: -1, p: bars("0! . . 0 . . 1! - . . . . . . . .", "4,! . . 4, . . 3,! - . . . . . . . .", drive("0", "0'", "0", "0'"), drive("1", "1'", "3,", "3")) },
        { v: "kick", p: R(2) + "X...x...X...x.x.|X...x...X...xXXX" },
        { v: "hat", p: R(2) + "xxXxxxXxxxXxxxXx|xxXxxxXxxxXxxxXx", min: 1 },
        { v: "hat", p: R(2) + "x.x.x.x.x.x.x.x.|x.x.x.x.x.x.x.x.", max: 0 },
        { v: "flute", o: 1, p: bars(rest(16), rest(16), held("0'^", 16), "- - - - - - - - 3 - 4 - 0' - 1' -") },
        { v: "swell", p: R(3) + "X---------------" },
      ],
    },
  },
};

// ---------- FIGHT4 (kaze): F yo scale (min'yō), 150 BPM, festival swing and shakuhachi-like flute ----------
// Degrees: 0 F, 1 G, 2 Bb, 3 C, 4 D. Bass at o -1 (F2), leads at o 1 (F4).

/** Root-fifth bounce, matsuri style. */
const bounce = (a: string, five: string): string => `${a}! . ${five} . ${a}' . ${five} ${a} ${a}! . ${five} . ${a}' . ${five} .`;

const FIGHT4_GROOVE: Lane[] = [
  { v: "kick", p: "X..x....X..x...." },
  { v: "snare", p: "....X.......X.o." },
  { v: "taiko", hz: 70, p: "X.....x.X.....x." },
  { v: "hat", p: "x.x.x.x.x.x.x.x.", max: 0 },
  { v: "ohat", p: "..x...x...x...x.", min: 1 },
  { v: "block", hz: 1300, p: "x.xx.x.xx.xx.x.x", min: 1, g: 0.6 },
  { v: "hat", p: "xoxoxoxoxoxoxoxo", min: 2 },
];

const FIGHT4_A_BASS = bars(bounce("0", "3"), bounce("2", "0'"), bounce("4,", "1"), bounce("3,", "0"));
const FIGHT4_A_ORCH = bars(`0+3+0'! ${rest(15)}`, `2+0'+2'! ${rest(15)}`, `4,+1+4! ${rest(15)}`, `3,+0+3! ${rest(15)}`);

const WIND_1 = "3^ - - - 4 - 3 - 2 - 1 - 2 - - -";
const WIND_2 = "0 - - - 1 - 2 - 3~ - - - - - - -";
const WIND_3 = "4^ - - - 0' - 1' - 0' - 4 - 3 - - -";
const WIND_4 = "2 - 3 - 1 - - - 0v - - - . . . .";
const WIND_4B = "1' - 0' - 4 - 3 - 0'^ - - - - - . .";
const FIGHT4_A_COUNTER = bars(". . 0' . . 4 . . 0' . . 4 . . 3 .", ". . 2' . . 0' . . 2' . . 0' . . 4 .", ". . 4 . . 1' . . 4 . . 1' . . 0' .", ". . 3 . . 0' . . 3 . . 0' . . 4 .");

const FIGHT4_B_MELODY = bars(
  "0'^ - - - - - - - 1' - 0' - 4 - - -",
  "3 - - - 2 - 3 - 4~ - - - - - - -",
  "2'^ - - - 1' - 0' - 4 - - - 0' - - -",
  "1' - - - - - - - 0' - 4 - 3 - - -",
  "4^ - - - - - 3 - 2 - - - 3 - 4 -",
  "0' - - - 4 - 3 - 4^ - - - - - - -",
  "3^ - - - - - - - 2 - - - 1 - 2 -",
  "0v - - - - - - - . . . . . . . .",
);

const FIGHT4: TrackDef = {
  bpm: 150,
  root: 53,
  scale: SCALES.yo,
  intro: ["intro"],
  loop: ["a1", "a2", "b", "a2", "fill", "break"],
  sections: {
    intro: {
      bars: 2,
      lanes: [
        { v: "taiko", hz: 70, p: "X.......X.....x.|X...X...X.X.XXXX" },
        { v: "block", hz: 1300, p: "x.x.x.x.x.x.x.x.|xxxxxxxxXXXXXXXX" },
        { v: "flute", o: 1, p: bars(held("3^", 12) + " 4 - 3 -", held("0'^", 12) + " . . . .") },
        { v: "bass", o: -1, p: bars(held("0!", 16), ". . . . . . . . 3,! . 3, . 4,! . 4, .") },
        { v: "crash", p: R(1) + "..............X." },
      ],
    },
    a1: {
      bars: 4,
      lanes: [
        ...FIGHT4_GROOVE,
        { v: "crash", p: once("X", 4) },
        { v: "bass", o: -1, p: FIGHT4_A_BASS },
        { v: "flute", o: 1, p: bars(WIND_1, WIND_2, WIND_3, WIND_4) },
        { v: "pluck", o: 0, g: 0.55, min: 1, p: FIGHT4_A_COUNTER },
        { v: "orch", min: 3, p: FIGHT4_A_ORCH },
      ],
    },
    a2: {
      bars: 4,
      lanes: [
        ...FIGHT4_GROOVE,
        { v: "crash", g: 0.6, p: once("X", 4) },
        { v: "bass", o: -1, p: FIGHT4_A_BASS },
        { v: "pluck", o: 1, p: bars(WIND_1, WIND_2, WIND_3, WIND_4B) },
        { v: "flute", o: 1, g: 0.6, min: 2, p: bars(rest(16), held("3", 8) + " " + rest(8), rest(16), held("4", 8) + " " + rest(8)) },
        { v: "pluck", o: 0, g: 0.55, min: 1, p: FIGHT4_A_COUNTER },
        { v: "orch", min: 3, p: FIGHT4_A_ORCH },
      ],
    },
    b: {
      bars: 8,
      lanes: [
        { v: "kick", p: "X.......X......." },
        { v: "taiko", hz: 66, p: "X.....x.X.......|X.....x.X...x.x." },
        { v: "snare", p: "........X......." },
        { v: "hat", p: "x...x...x...x...", max: 0 },
        { v: "ohat", p: "..x...x...x...x.", min: 1 },
        { v: "block", hz: 1300, min: 2, p: "x.xx.x.xx.xx.x.x" },
        { v: "crash", p: once("X", 8) },
        { v: "swell", p: R(7) + "........X-------" },
        { v: "bass", o: -1, p: bars(bounce("2", "0'"), bounce("2", "0'"), bounce("0", "3"), bounce("0", "3"), bounce("4,", "1"), bounce("4,", "1"), bounce("3,", "0"), bounce("3,", "0")) },
        { v: "flute", o: 1, p: FIGHT4_B_MELODY },
        { v: "pluck", o: 1, g: 0.6, min: 2, p: FIGHT4_B_MELODY },
        { v: "pluck", o: 0, g: 0.5, min: 1, p: bars(...Array<string>(8).fill("0 . 3 . 0' . 3 . 4 . 3 . 0' . 2 .")) },
        {
          v: "orch",
          min: 3,
          p: bars(`2+0'+2'! ${rest(15)}`, rest(16), `0+3+0'! ${rest(15)}`, rest(16), `4,+1+4! ${rest(15)}`, rest(16), `3,+0+3! ${rest(15)}`, rest(16)),
        },
      ],
    },
    fill: {
      bars: 1,
      lanes: [
        { v: "taiko", hz: 70, p: "X.x.X.x.XxXxXXXX" },
        { v: "block", hz: 1300, p: "x.x.x.x.xxxxxxxx" },
        { v: "bass", o: -1, p: "3,! . 3, . 4,! . 4, . 0! . 0 . 1 . 2 ." },
        { v: "flute", o: 1, p: ". . . . . . . . 0 1 2 3 4 0' 1' 2'" },
        { v: "kiai", min: 2, p: "X..............." },
      ],
    },
    break: {
      bars: 2,
      lanes: [
        { v: "gong", hz: 70, p: once("X", 2) },
        { v: "orch", p: bars("0+3+0'! . . 0+3+0' . . 0+3+0'! - - - . . . . . .", "2+0'+2'! . . 2+0'+2' . . 3,+0+3! - - - . . . . . .") },
        { v: "taiko", hz: 66, p: "X..X..X.........|X..X..X.X.X.XXXX" },
        { v: "bass", o: -1, p: bars("0! . . 0 . . 0! - . . . . . . . .", "2! . . 2 . . 3,! - . . . . 3, 4, 3, 4,") },
        { v: "flute", o: 1, p: bars(". . . . . . . . . . 0' 4 3 2 3 4", held("0'^", 8) + " " + rest(8)) },
        { v: "swell", p: R(1) + "X---------------" },
      ],
    },
  },
};

// ---------- BOSS: Boss Challenges, E iwato, 168 BPM ----------
// Degrees: 0 E, 1 F, 2 A, 3 Bb, 4 D. Bass at o -1 (E2).

const BOSS_GROOVE: Lane[] = [
  { v: "kick", p: "X..x..x.X..x..x." },
  { v: "snare", p: "....X.......X..." },
  { v: "taiko", hz: 56, p: "X.......X......." },
  { v: "hat", p: "x.x.x.x.x.x.x.x.", max: 0 },
  { v: "hat", p: "xoXoxoXoxoXoxoXo", min: 1 },
  { v: "tom", hz: 150, p: "..x...x...x...xx", min: 2 },
];
const BOSS_RIFF_1 = "0! . 0 0 0' . 0 0 1! . 0 0 0' . 0 0";
const BOSS_RIFF_2 = "0! . 0 0 0' . 0 0 3! . 3 3 1! . 1 1";
const BOSS_RIFF_4 = "0! . 0 0 0' . 0 0 4,! - - 3,! - - 1! -";
const BOSS_A_BASS = bars(BOSS_RIFF_1, BOSS_RIFF_2, BOSS_RIFF_1, BOSS_RIFF_4);
const BOSS_A_ORCH = bars(`0+3+0'! ${rest(15)}`, rest(16), `0+3+0'! ${rest(15)}`, rest(16));
const BOSS_A_STABS = bars(rest(16), ". . . . . . . . 3+1'+3'! . . 1+2+1'! . . . .", rest(16), ". . . . . . . . 3+1'+3'! . . 1+2+1'! . . . .");

const BOSS: TrackDef = {
  bpm: 168,
  root: 52,
  scale: SCALES.iwato,
  intro: ["intro"],
  loop: ["a1", "a2", "b", "fill"],
  sections: {
    intro: {
      bars: 2,
      lanes: [
        { v: "taiko", hz: 55, p: "X.......X.......|X...X...X.X.XXXX" },
        { v: "tom", hz: 130, p: R(1) + "........x.x.xxXX" },
        { v: "bass", o: -1, p: bars(held("0!", 16), "- - - - - - - - 1! - - - 0 - - -") },
        { v: "swell", p: R(1) + "X---------------" },
        { v: "orch", p: bars(rest(16), ". . . . . . . . 0+3+0'! . . . 1+4+1'! . . .") },
      ],
    },
    a1: {
      bars: 4,
      lanes: [
        ...BOSS_GROOVE,
        { v: "crash", p: once("X", 4) },
        { v: "bass", o: -1, p: BOSS_A_BASS },
        { v: "orch", p: BOSS_A_ORCH },
        { v: "orch", min: 2, p: BOSS_A_STABS },
        {
          v: "pluck",
          o: 1,
          p: bars("0'! . 4 . 3^ - 2 - 1 - 0 - . . . .", "0 . 1 . 3 . 2 1 0 - - - . . . .", "0'! . 4 . 3^ - 2 - 4 - 0'~ - - - - -", "1'^ - - - 0' - - - 3 - - - 1 - 0v -"),
        },
      ],
    },
    a2: {
      bars: 4,
      lanes: [
        ...BOSS_GROOVE,
        { v: "crash", g: 0.6, p: once("X", 4) },
        { v: "bass", o: -1, p: BOSS_A_BASS },
        { v: "orch", p: BOSS_A_ORCH },
        { v: "orch", min: 2, p: BOSS_A_STABS },
        { v: "flute", o: 1, p: bars("0'^ - - - - - - - 4 - 3 - 2 - 1 -", held("0", 8) + " " + rest(8), "3^ - - - - - - - 2 - 3 - 4 - 0' -", "1'^ - - - - - - - 0'v - - - - - - -") },
        { v: "pluck", o: 1, p: bars(rest(16), ". . . . . . . . 0' 4 3 2 1 0 1 0", rest(16), rest(16)) },
      ],
    },
    b: {
      bars: 4,
      lanes: [
        { v: "gong", hz: 58, p: once("X", 4) },
        { v: "kick", p: "X.........x....." },
        { v: "taiko", hz: 55, p: "X.......X..X...." },
        { v: "snare", p: "........X......." },
        { v: "hat", p: "x...x...x...x...", max: 0 },
        { v: "hat", p: "x.x.x.x.x.x.x.x.", min: 1 },
        { v: "ohat", p: "..x...x...x...x.", max: 0 },
        {
          v: "bass",
          o: -1,
          p: bars("0! - - - - - - - 0' - - - 0 - - -", "1! - - - - - - - 1' - - - 1 - - -", "3! - - - - - - - 3' - - - 3 - - -", "2! - - - - - - - 1 - - - 0 - - -"),
        },
        {
          v: "flute",
          o: 1,
          p: bars("0'^ - - - - - - - - - - - 1' - 0' -", "3^ - - - - - - - 2 - 1 - 0 - - -", "4^ - - - - - - - 0' - 1' - 3' - - -", "0'^v - - - - - - - - - - - . . . ."),
        },
        { v: "orch", min: 1, p: bars(`0+3+0'! ${rest(15)}`, `1+2+1'! ${rest(15)}`, `3+1'+3'! ${rest(15)}`, `2+0'+2'! ${rest(15)}`) },
        { v: "swell", p: R(3) + "........X-------" },
      ],
    },
    fill: {
      bars: 1,
      lanes: [
        { v: "tom", hz: 150, p: "x.x.x.x.XxXxXXXX" },
        { v: "taiko", hz: 55, p: "X.......X...X..." },
        { v: "snare", p: "........o.o.x.xX" },
        { v: "bass", o: -1, p: "0! . 0 0 0' . 0 0 1! . 1 1 1' . 1 1" },
        { v: "kiai", min: 1, p: "X..............." },
      ],
    },
  },
};

// ---------- TITLE: D in scale (miyako-bushi), 76 BPM ----------
// Degrees: 0 D, 1 Eb, 2 G, 3 A, 4 Bb.

const TITLE: TrackDef = {
  bpm: 76,
  root: 50,
  scale: SCALES.in,
  intro: ["intro"],
  loop: ["theme"],
  sections: {
    intro: {
      bars: 1,
      lanes: [
        { v: "gong", hz: 62, p: "X..............." },
        { v: "taiko", hz: 58, p: "X.......o...x.x." },
        { v: "bass", o: 0, g: 0.7, p: held("0!", 16) },
      ],
    },
    theme: {
      bars: 8,
      lanes: [
        { v: "taiko", hz: 58, p: "X.......o.......|X.......X...o.o." },
        { v: "tom", hz: 240, g: 0.5, p: "..o...o...o...o." },
        { v: "gong", hz: 62, g: 0.6, p: R(4) + once("X", 4) },
        { v: "swell", g: 0.7, p: R(7) + "........X-------" },
        { v: "bass", o: 0, g: 0.7, p: [held("0!", 16), held("0", 16), held("0", 16), held("0", 16), held("4,!", 16), held("4,", 16), held("3,!", 16), held("3,", 16)].join(" ") },
        {
          v: "flute",
          o: 1,
          p: bars(
            ". . . . . . . . 3^ - - - 4 - 3 -",
            "0'^ - - - - - - - - - - - 4 - 3 -",
            "2 - - - - - 3 - 1 - - - 0 - - -",
            "0v - - - - - - - - - - - . . . .",
            ". . . . 0 - 1 - 2 - - - 4 - - -",
            "3^ - - - - - - - 4 - - - 0' - 1' -",
            "0'^ - - - - - - - 4 - 3 - 2 - 1 -",
            "0v - - - - - - - - - - - . . . .",
          ),
        },
        {
          v: "pluck",
          o: 0,
          p: bars(
            "0 . 2 . 3 . 0' . . . . . . . . .",
            rest(16),
            rest(16),
            ". . . . . . . . 0'' 4' 3' 2' 1' 0' . .",
            "4, . 0 . 2 . 4 . . . . . . . . .",
            rest(16),
            rest(16),
            ". . . . . . . . 0 1 2 3 4 0' 1' 2'",
          ),
        },
      ],
    },
  },
};

// ---------- OVER: Run over (haiboku) sting, A in scale, 80 BPM, one-shot ----------
// Degrees: 0 A, 1 Bb, 2 D, 3 E, 4 F. A, then the Phrygian Bb, then back to A.

const OVER: TrackDef = {
  bpm: 80,
  root: 57,
  scale: SCALES.in,
  intro: ["sting"],
  loop: [],
  then: "title",
  sections: {
    sting: {
      bars: 2,
      lanes: [
        { v: "orch", p: bars("0+3+0'! - - - . . . . 1+4+1'! - - - . . . .", "0,+3,+0! - - - - - - - . . . . . . . .") },
        { v: "crash", p: once("X", 2) },
        { v: "taiko", hz: 55, p: "X.......X.......|X..............." },
        { v: "gong", hz: 55, p: R(1) + once("X", 1) },
        { v: "bass", o: -2, p: bars("0! - - - - - - - 1! - - - - - - -", held("0!", 16)) },
        { v: "flute", o: 1, p: bars(". . . . 3^ - 2 - . . . . 4^ - 3 -", "1^ - - - - - - - 0v - - - - - - -") },
      ],
    },
  },
};

// ---------- VICTORY (new high score): C major pentatonic (gong mode), 160 BPM, one-shot ----------
// Degrees: 0 C, 1 D, 2 E, 3 G, 4 A.

const VICTORY: TrackDef = {
  bpm: 160,
  root: 48,
  scale: SCALES.majorPentatonic,
  intro: ["fanfare"],
  loop: [],
  then: "title",
  sections: {
    fanfare: {
      bars: 2,
      lanes: [
        { v: "pluck", o: 1, p: bars("0 1 2 3 4 0' 1' 2' 3'! - - - . . . .", rest(16)) },
        { v: "orch", p: bars(". . . . . . . . . . . . 0+3+0'! . 0+3+0' .", "0+2+3+0'! - - - - - - - . . . . . . . .") },
        { v: "taiko", hz: 70, p: "X.......X...X.X.|X..............." },
        { v: "snare", p: "........o.x.xXXX" + R(1) },
        { v: "crash", p: R(1) + once("X", 1) },
        { v: "gong", hz: 80, g: 0.7, p: R(1) + once("X", 1) },
        { v: "bass", o: -1, p: bars("0 . 0' . 0 . 0' . 0! . . 0 . 0' 0 0'", held("0!", 8) + " " + rest(8)) },
        { v: "flute", o: 2, p: bars(rest(16), held("0^", 12) + " " + rest(4)) },
      ],
    },
  },
};

export const TRACKS: Readonly<Record<TrackName, TrackDef>> = {
  title: TITLE,
  fight: FIGHT,
  fight2: FIGHT2,
  fight3: FIGHT3,
  fight4: FIGHT4,
  boss: BOSS,
  over: OVER,
  victory: VICTORY,
};
