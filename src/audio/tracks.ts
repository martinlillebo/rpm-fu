// The game's music, written as step patterns (notation in sequence.ts). Melodies are original pentatonic
// lines; the stock "Oriental riff" is deliberately avoided (tracks.test.ts checks for its contour).
import { SCALES, type Lane, type TrackDef } from "./sequence.ts";

export const TRACK_NAMES = ["title", "fight", "boss", "over", "victory"] as const;
export type TrackName = (typeof TRACK_NAMES)[number];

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
  boss: BOSS,
  over: OVER,
  victory: VICTORY,
};
