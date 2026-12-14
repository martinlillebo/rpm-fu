import type { Topic } from "../../content/types.ts";
import { sandal } from "./feet.ts";
import { pose } from "./pose.ts";
import { propAt, propInHand } from "./props.ts";
import { CAP, dir, last, limb, skeleton, skinHead, type Build, type Skeleton } from "./skeleton.ts";

// ---------- Sensei (faces right) ----------

/** How worn the Sensei is over a Run: one step per Boss cleared, capped. Cosmetic. */
export const MAX_AGE = 3;

/**
 * Hachimaki tails trailing back from the knot at (x, y); classed so the stance can flutter them.
 * With `age` they grow longer and fray at the ends.
 */
const hachimakiTails = (x: number, y: number, r: number, age: number) => {
  const k = 1 + age * 0.3;
  const fray = age === 0 ? "" : `<path d="${[
    [-1.2, 0.2, -0.35, -0.12], [-1.25, 0.32, -0.4, 0.1], [-0.95, 1.2, -0.12, 0.38], [-0.82, 1.28, 0.05, 0.4],
  ].slice(0, age + 1).map(([a, b, c, d]) => `M${x + r * a!} ${y + r * b!} l${r * c!} ${r * d!}`).join(" ")}" stroke="var(--accent)" stroke-width="1" stroke-linecap="round"/>`;
  const notch = age < 2 ? "" : `<path d="M${x - r * 0.7} ${y + r * 0.05} l${r * 0.12} ${r * 0.18} M${x - r * 0.55} ${y + r * 0.55} l${r * 0.16} ${r * 0.05}" stroke="var(--ink)" stroke-width="1.1" stroke-linecap="round"/>`;
  return `<g transform="translate(${x} ${y}) scale(${k} ${1 + age * 0.12}) translate(${-x} ${-y})"><g class="tails">
  <path d="M${x} ${y} c-${r * 0.4} -${r * 0.1} -${r * 0.7} ${r * 0.35} -${r * 1.2} ${r * 0.2} c-${r * 0.2} ${r * 0.2} -${r * 0.15} ${r * 0.45} -${r * 0.05} ${r * 0.5} c${r * 0.35} -${r * 0.2} ${r * 0.8} -${r * 0.3} ${r * 1.25} -${r * 0.55} Z M${x} ${y} c-${r * 0.5} ${r * 0.25} -${r * 0.75} ${r * 0.8} -${r * 0.95} ${r * 1.2} l${r * 0.35} ${r * 0.1} c${r * 0.15} -${r * 0.45} ${r * 0.35} -${r * 0.85} ${r * 0.6} -${r * 1.25} Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/>
  ${fray}${notch}</g></g>`;
};

/** Eyes for every expression; CSS shows one (open, narrowed on wind-up, wincing when hit) plus the Combo smirk. */
const senseiFace = (x: number, y: number, r: number) => `
  <path class="eye-open" d="M${x + r * 0.42} ${y - r * 0.08} h${r * 0.5}" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
  <path class="eye-narrow" d="M${x + r * 0.4} ${y - r * 0.16} L${x + r * 0.95} ${y - r * 0.02}" stroke="var(--ink)" stroke-width="1.4" stroke-linecap="round"/>
  <path class="eye-wince" d="M${x + r * 0.5} ${y - r * 0.32} L${x + r * 0.78} ${y - r * 0.1} L${x + r * 0.5} ${y + r * 0.1}" fill="none" stroke="var(--ink)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  <path class="smirk" d="M${x + r * 0.97} ${y + r * 0.42} q${r * 0.2} -${r * 0.04} ${r * 0.24} -${r * 0.32}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round"/>`;

/** Sensei head facing right: topknot, hair cap, hachimaki with a knot and tails, moustache and a tapered beard. */
const senseiHead = (x: number, y: number, r: number, age: number) => {
  const kx = x - r * 0.92;
  const ky = y - r * 0.42;
  return `
  ${hachimakiTails(kx, ky, r, age)}
  ${skinHead(x, y, r)}
  <path d="M${x - r} ${y + r * 0.1} A${r} ${r} 0 0 1 ${x + r * 0.75} ${y - r * 0.68} L${x + r * 0.05} ${y - r * 0.3} L${x - r * 0.45} ${y + r * 0.35} Z" fill="var(--hair)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <ellipse cx="${x - r * 0.35}" cy="${y - r * 1.2}" rx="${r * 0.38}" ry="${r * 0.32}" fill="var(--hair)" stroke="var(--ink)" stroke-width="1.5"/>
  <path d="M${x - r * 1.02} ${y - r * 0.35} Q${x} ${y - r * 0.75} ${x + r * 0.98} ${y - r * 0.5}" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
  <path d="M${x - r * 1.02} ${y - r * 0.35} Q${x} ${y - r * 0.75} ${x + r * 0.98} ${y - r * 0.5}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>
  <circle cx="${x + r * 0.35}" cy="${y - r * 0.6}" r="${r * 0.13}" fill="#c4202f"/>
  <ellipse cx="${kx}" cy="${ky}" rx="${r * 0.22}" ry="${r * 0.28}" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.2"/>
  <path d="M${x - r * 0.05} ${y + r * 0.3} Q${x + r * 0.05} ${y + r * 1.15} ${x + r * 0.45} ${y + r * 1.75} Q${x + r * 0.7} ${y + r * 1.15} ${x + r * 0.97} ${y + r * 0.3} Q${x + r * 0.5} ${y + r * 0.7} ${x - r * 0.05} ${y + r * 0.3} Z" fill="var(--beard)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M${x + r * 0.3} ${y + r * 0.85} Q${x + r * 0.45} ${y + r * 1.2} ${x + r * 0.45} ${y + r * 1.5}" fill="none" stroke="var(--beard-shade)" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M${x + r * 0.3} ${y + r * 0.4} Q${x + r * 0.65} ${y + r * 0.2} ${x + r * 1} ${y + r * 0.45}" fill="none" stroke="var(--ink)" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M${x + r * 0.3} ${y + r * 0.4} Q${x + r * 0.65} ${y + r * 0.2} ${x + r * 1} ${y + r * 0.45}" fill="none" stroke="var(--beard)" stroke-width="1.8" stroke-linecap="round"/>
  ${senseiFace(x, y, r)}
  <path d="M${x + r * 0.38} ${y - r * 0.28} l${r * 0.55} -${r * 0.06}" stroke="var(--beard)" stroke-width="1.6" stroke-linecap="round"/>`;
};

const senseiBuild = (o: SenseiLook): Build => ({
  torso: 22,
  arm: 9,
  leg: 14,
  headR: 11,
  belt: "var(--belt)",
  hand: "var(--skin)",
  behind: (s) => (o.topic ? propInHand(o.topic, ...last(s.armB), ...dir(s.armB)) : ""),
  head: ({ head: [x, y] }, r) => senseiHead(x, y, r, o.age ?? 0),
  foot: sandal,
});

const STRIKES = new Set(["flykick", "roundhouse", "palm"]);

/**
 * Sleeves and hakama trailing behind a strike (the Sensei attacks to the right, so cloth trails left).
 * Shown for one frame by `.trailing` on the fighter.
 */
function trail(s: Skeleton): string {
  const flap = ([sx, sy]: readonly [number, number], [ex, ey]: readonly [number, number], fill: string) =>
    `<path d="M${(sx + ex) / 2} ${(sy + ey) / 2} L${ex - 16} ${ey + 3} L${ex - 9} ${ey + 9} L${ex} ${ey + 4} Z" fill="${fill}" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>`;
  const [hx, hy] = s.hip;
  const [kx, ky] = s.legB[1]!;
  return `<g class="trail">
    ${flap(s.armB[0]!, s.armB[1]!, "var(--top-shade)")}
    ${flap(s.armF[0]!, s.armF[1]!, "var(--top)")}
    <path d="M${hx} ${hy - 4} L${kx - 18} ${ky - 6} L${kx - 12} ${ky + 6} L${kx} ${ky + 2} Z" fill="var(--bottom-shade)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M${hx - 10} ${hy - 12} h-14 M${kx - 20} ${ky + 10} h-12" stroke="var(--top)" stroke-width="1.5" stroke-linecap="round" opacity=".8"/>
  </g>`;
}

const SENSEI_POSES: Record<string, Skeleton> = {
  dash: {
    head: [66, 44], neck: [60, 56], hip: [44, 94],
    armF: [[60, 58], [74, 70], [88, 64]], armB: [[58, 58], [42, 66], [30, 58]],
    legF: [[46, 94], [66, 114], [74, 150]], legB: [[42, 94], [28, 120], [8, 132]],
  },
  flykick: {
    head: [26, 58], neck: [36, 64], hip: [60, 86],
    armF: [[38, 66], [28, 80], [18, 76]], armB: [[36, 64], [24, 54], [12, 58]],
    legF: [[62, 86], [88, 84], [114, 80]], legB: [[58, 88], [50, 108], [66, 116]],
  },
  roundhouse: {
    head: [32, 42], neck: [38, 54], hip: [48, 94],
    armF: [[40, 56], [28, 68], [22, 82]], armB: [[38, 56], [26, 46], [16, 52]],
    legF: [[52, 92], [80, 76], [110, 68]], legB: [[46, 94], [44, 126], [40, 156]],
  },
  palm: {
    head: [64, 52], neck: [58, 62], hip: [40, 100],
    armF: [[60, 64], [82, 64], [104, 60]], armB: [[56, 64], [40, 78], [34, 94]],
    legF: [[44, 100], [70, 120], [78, 156]], legB: [[38, 100], [20, 128], [4, 156]],
  },
  // Wind-ups: the held stance before each strike (spec section 1, two-frame attacks).
  "flykick-windup": {
    head: [44, 40], neck: [44, 52], hip: [46, 90],
    armF: [[46, 54], [36, 68], [28, 60]], armB: [[42, 54], [30, 64], [20, 56]],
    legF: [[48, 90], [70, 86], [62, 110]], legB: [[44, 90], [36, 122], [30, 156]],
  },
  "roundhouse-windup": {
    head: [56, 40], neck: [52, 52], hip: [46, 92],
    armF: [[52, 54], [64, 66], [56, 78]], armB: [[50, 54], [36, 62], [30, 74]],
    legF: [[48, 92], [64, 100], [56, 124]], legB: [[44, 92], [40, 124], [36, 156]],
  },
  "palm-windup": {
    head: [44, 50], neck: [44, 62], hip: [48, 100],
    armF: [[44, 64], [28, 76], [24, 92]], armB: [[42, 64], [56, 74], [50, 88]],
    legF: [[50, 100], [70, 124], [76, 156]], legB: [[46, 100], [28, 128], [14, 156]],
  },
  land: {
    head: [52, 80], neck: [50, 92], hip: [44, 120],
    armF: [[52, 94], [66, 104], [78, 98]], armB: [[48, 94], [34, 106], [26, 118]],
    legF: [[48, 120], [66, 134], [68, 156]], legB: [[42, 120], [28, 138], [22, 156]],
  },
  recoil: {
    head: [32, 42], neck: [40, 54], hip: [54, 94],
    armF: [[42, 56], [60, 42], [68, 28]], armB: [[40, 56], [26, 48], [14, 52]],
    legF: [[56, 94], [68, 126], [72, 156]], legB: [[52, 94], [42, 126], [32, 156]],
  },
};

const senseiStance = (o: SenseiLook) => `
  <ellipse cx="50" cy="157" rx="34" ry="3" fill="var(--ink)" opacity=".45"/>
  ${o.topic ? propAt(o.topic, 14, 18, 0.26, 0.97) : ""}
  <g stroke="var(--ink)" stroke-width="2" stroke-linejoin="round">
    <path d="M26 86 h48 l14 70 h-30 l-8 -40 l-8 40 h-30 z" fill="var(--bottom)"/>
    <path d="M50 116 l8 40 h30 l-14 -70 h-12 z" fill="var(--bottom-shade)" stroke="none"/>
    <path d="M30 42 q20 -8 40 0 l6 46 h-52 z" fill="var(--top)"/>
    <path d="M52 39 q10 0 18 3 l6 46 h-24 z" fill="var(--top-shade)" stroke="none"/>
    <path d="M38 40 l12 22 l12 -22" fill="none" stroke-width="2.5"/>
  </g>
  ${sandal([22, 156], [0, 1], true)}${sandal([74, 156], [0, 1], false)}
  <g ${CAP}>
    ${limb([[31, 46], [24, 70]], 10, "var(--top)", "var(--top-shade)")}
    ${limb([[69, 46], [76, 70]], 10, "var(--top-shade)", "var(--ink)")}
  </g>
  <ellipse cx="68" cy="61" rx="4.2" ry="3.4" fill="var(--skin-shade)" stroke="var(--ink)" stroke-width="1.5"/>
  <g ${CAP}>${limb([[25, 68], [63, 62]], 10, "var(--top)", "var(--top-shade)")}</g>
  <g ${CAP}>${limb([[76, 70], [38, 72]], 10, "var(--top)", "var(--top-shade)")}</g>
  <ellipse cx="33" cy="71" rx="4.4" ry="3.6" fill="var(--skin)" stroke="var(--ink)" stroke-width="1.5"/>
  <rect x="24" y="83" width="52" height="7" rx="2" fill="var(--belt)" stroke="var(--ink)" stroke-width="2"/>
  <path d="M44 90 l-4 14 m8 -14 l2 14" stroke="var(--belt)" stroke-width="3" stroke-linecap="round"/>
  ${senseiHead(50, 24, 12, o.age ?? 0)}`;

/** What changes on the Sensei during a Run: the topic prop and how worn the headband is. */
export interface SenseiLook {
  /** The current Challenge topic; its prop is held. None on the title and VS card. */
  topic?: Topic;
  /** Bosses cleared this Run, 0..MAX_AGE. */
  age?: number;
}

const cache = new Map<string, string>();

/** The Sensei: white gi, indigo hakama, crossed arms, topknot, headband and beard. Faces right. */
export function senseiSvg(look: SenseiLook = {}): string {
  const o: SenseiLook = { topic: look.topic, age: Math.max(0, Math.min(MAX_AGE, Math.floor(look.age ?? 0))) };
  const key = `${o.topic ?? ""}/${o.age}`;
  let svg = cache.get(key);
  if (svg === undefined) {
    const build = senseiBuild(o);
    svg = `<svg class="sil" viewBox="0 0 100 160" aria-hidden="true">${pose("stance", senseiStance(o), true)}${Object.entries(SENSEI_POSES)
      .map(([name, s]) => pose(name, (STRIKES.has(name) ? trail(s) : "") + skeleton(s, build)))
      .join("")}</svg>`;
    cache.set(key, svg);
  }
  return svg;
}
