import { pose } from "./pose.ts";
import { CAP, ENEMY_POSES, dir, dot, last, limb, skeleton, skinHead, type Build, type P, type Skeleton } from "./skeleton.ts";

/** One original outline per named Boss (see BOSS_NAMES in vs.ts). */
export type BossKind = "shogun" | "oni" | "ghost" | "dragon" | "daimyo" | "tengu";
export const BOSS_KINDS: readonly BossKind[] = ["shogun", "oni", "ghost", "dragon", "daimyo", "tengu"];

type Head = (x: number, y: number, r: number) => string;
/** Drawn at a hand (x, y), pointing along (dx, dy). */
type Weapon = (x: number, y: number, dx: number, dy: number) => string;
/** Drawn behind the body; `b` is the x direction of the back (+1 in the left-facing stance, -1 in action poses). */
type Back = (neck: P, hip: P, b: number) => string;

interface Design {
  head: Head;
  weapon: Weapon;
  back: Back;
  /** Drawn over the torso (shoulder wings). */
  over?: (neck: P, hip: P) => string;
  legs: boolean;
}

const INK = `stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"`;
const f1 = (n: number) => n.toFixed(1);

// ---------- Heads (facing right) ----------

/** Kabuto helmet with a tall gold crescent crest (maedate) and a menpō face mask. */
const shogunHead: Head = (x, y, r) => `
  ${skinHead(x, y, r)}
  <path d="M${x - r * 1.5} ${y - r * 2.6} Q${x - r * 0.2} ${y - r * 0.6} ${x + r * 1.5} ${y - r * 2.6} Q${x} ${y - r * 1.3} ${x - r * 1.5} ${y - r * 2.6} Z" fill="var(--gold)" ${INK}/>
  <path d="M${x - r * 1.15} ${y + 2} q${r * 1.15} -${r * 1.9} ${r * 2.3} 0 z" fill="var(--armour)" ${INK}/>
  <path d="M${x - r * 1.15} ${y + 2} h${r * 2.3}" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M${x - r * 1.5} ${y + 2} l-${r * 0.3} ${r * 0.7} h${r * 1.1} z" fill="var(--armour)" ${INK}/>
  <path d="M${x - r * 0.2} ${y + r * 0.35} h${r * 1.15} l-${r * 0.3} ${r * 0.6} h-${r * 0.7} z" fill="var(--armour)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <rect x="${x + 1}" y="${y - 3}" width="${r * 0.9}" height="5" rx="2" fill="var(--accent)" class="eyes"/>`;

/** Wild mane, two long curved horns, fangs. */
const oniHead: Head = (x, y, r) => `
  <path d="M${x - r * 0.6} ${y - r * 0.6} C${x - r * 1.4} ${y - r * 1.6} ${x - r * 1.6} ${y - r * 2.6} ${x - r * 1.1} ${y - r * 3} C${x - r * 1.1} ${y - r * 2.2} ${x - r * 0.6} ${y - r * 1.5} ${x - r * 0.05} ${y - r * 0.95} Z" fill="var(--horn)" ${INK}/>
  <path d="M${x + r * 0.2} ${y - r * 0.8} C${x + r * 0.6} ${y - r * 1.8} ${x + r * 1.4} ${y - r * 2.2} ${x + r * 1.7} ${y - r * 2.7} C${x + r * 1.8} ${y - r * 1.9} ${x + r * 1.2} ${y - r * 1.2} ${x + r * 0.75} ${y - r * 0.55} Z" fill="var(--horn)" ${INK}/>
  <path d="M${x - r * 0.4} ${y - r} L${x - r * 1.9} ${y - r * 0.5} L${x - r * 1.3} ${y - r * 0.1} L${x - r * 2.1} ${y + r * 0.5} L${x - r * 1.2} ${y + r * 0.5} L${x - r * 1.7} ${y + r * 1.3} L${x - r * 0.4} ${y + r * 0.6} Z" fill="var(--hair)" ${INK}/>
  ${skinHead(x, y, r)}
  <path d="M${x - r * 0.2} ${y - r * 0.55} l${r * 1.1} ${r * 0.35}" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>
  <rect x="${x + r * 0.2}" y="${y - r * 0.3}" width="${r * 0.7}" height="${r * 0.3}" rx="1.5" fill="var(--accent)" class="eyes"/>
  <path d="M${x + r * 0.15} ${y + r * 0.45} h${r * 0.8} M${x + r * 0.3} ${y + r * 0.45} l${r * 0.08} ${r * 0.3} l${r * 0.1} -${r * 0.3} M${x + r * 0.7} ${y + r * 0.45} l${r * 0.08} ${r * 0.3} l${r * 0.1} -${r * 0.3}" fill="#f4f1ea" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round"/>`;

/** Pale face, long hair hanging down the back, white triangle headband (tenkan). */
const ghostHead: Head = (x, y, r) => `
  <path d="M${x - r * 0.9} ${y - r * 0.6} Q${x - r * 1.8} ${y + r} ${x - r * 1.5} ${y + r * 2.8} L${x - r * 0.4} ${y + r * 1.6} Q${x - r * 0.4} ${y + r * 0.4} ${x - r * 0.1} ${y - r * 0.2} Z" fill="var(--hair)" ${INK}/>
  ${skinHead(x, y, r)}
  <path d="M${x - r} ${y + r * 0.1} A${r} ${r} 0 0 1 ${x + r * 0.9} ${y - r * 0.5} Q${x + r * 0.2} ${y - r * 0.4} ${x + r * 0.05} ${y + r * 0.9} Z" fill="var(--hair)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M${x + r * 0.15} ${y - r * 0.72} l${r * 0.35} -${r * 0.55} l${r * 0.25} ${r * 0.6} z" fill="#f4f1ea" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round"/>
  <rect x="${x + r * 0.3}" y="${y - r * 0.15}" width="${r * 0.6}" height="${r * 0.22}" rx="1.2" fill="var(--accent)" class="eyes"/>`;

/** Long snout, swept-back horns and whiskers. */
const dragonHead: Head = (x, y, r) => `
  <path d="M${x - r * 0.4} ${y - r * 0.7} L${x - r * 1.9} ${y - r * 1.5} L${x - r * 0.8} ${y - r * 0.25} Z M${x - r * 0.1} ${y - r * 0.85} L${x - r * 1.3} ${y - r * 2} L${x - r * 0.4} ${y - r * 0.4} Z" fill="var(--horn)" ${INK}/>
  <path d="M${x - r} ${y} A${r} ${r} 0 0 1 ${x + r * 0.4} ${y - r * 0.9} L${x + r * 2} ${y - r * 0.35} Q${x + r * 2.3} ${y + r * 0.1} ${x + r * 1.9} ${y + r * 0.35} L${x + r * 0.6} ${y + r * 0.55} L${x + r * 1.7} ${y + r * 0.75} L${x + r * 0.3} ${y + r} A${r} ${r} 0 0 1 ${x - r} ${y} Z" fill="var(--scale)" ${INK}/>
  <path d="M${x + r * 0.7} ${y + r * 0.55} l${r * 0.15} ${r * 0.2} l${r * 0.15} -${r * 0.2} l${r * 0.15} ${r * 0.2} l${r * 0.15} -${r * 0.2}" fill="#f4f1ea" stroke="var(--ink)" stroke-width="1" stroke-linejoin="round"/>
  <path d="M${x + r * 1.8} ${y - r * 0.1} q${r} ${r * 0.2} ${r * 1.4} ${r * 1.2} M${x + r * 1.6} ${y + r * 0.6} q${r * 0.4} ${r * 0.6} ${r * 1.1} ${r * 0.9}" fill="none" stroke="var(--gold)" stroke-width="1.6" stroke-linecap="round"/>
  <rect x="${x + r * 0.2}" y="${y - r * 0.5}" width="${r * 0.6}" height="${r * 0.3}" rx="1.5" fill="var(--accent)" class="eyes"/>`;

/** A huge flat lacquered kasa (jingasa) with a gold crest, shadowing a stern face. */
const daimyoHead: Head = (x, y, r) => `
  ${skinHead(x, y, r)}
  <path d="M${x - r * 0.1} ${y + r * 0.4} q${r * 0.5} ${r * 0.9} ${r * 1} 0" fill="var(--hair)" stroke="var(--ink)" stroke-width="1.4"/>
  <rect x="${x + r * 0.25}" y="${y - r * 0.15}" width="${r * 0.65}" height="${r * 0.25}" rx="1.2" fill="var(--accent)" class="eyes"/>
  <path d="M${x - r * 3.2} ${y - r * 0.35} Q${x} ${y - r * 1.9} ${x + r * 3.2} ${y - r * 0.35} Q${x} ${y - r * 0.8} ${x - r * 3.2} ${y - r * 0.35} Z" fill="var(--armour)" ${INK}/>
  <path d="M${x - r * 3.1} ${y - r * 0.4} Q${x} ${y - r * 0.85} ${x + r * 3.1} ${y - r * 0.4}" fill="none" stroke="var(--gold)" stroke-width="1.6"/>
  <circle cx="${x}" cy="${y - r * 1.05}" r="${r * 0.28}" fill="var(--gold)" stroke="var(--ink)" stroke-width="1.2"/>`;

/** Red face, very long nose, a small black tokin cap and bushy white brows. */
const tenguHead: Head = (x, y, r) => `
  <path d="M${x - r * 0.9} ${y - r * 0.2} Q${x - r * 1.6} ${y + r * 0.6} ${x - r * 1.1} ${y + r * 1.4} L${x - r * 0.5} ${y + r * 0.6} Z" fill="#f4f1ea" ${INK}/>
  ${skinHead(x, y, r)}
  <path d="M${x + r * 0.6} ${y - r * 0.1} Q${x + r * 2.4} ${y - r * 0.4} ${x + r * 2.8} ${y - r * 0.1} Q${x + r * 2.3} ${y + r * 0.2} ${x + r * 0.7} ${y + r * 0.45} Z" fill="var(--skin)" ${INK}/>
  <path d="M${x + r * 0.1} ${y - r * 0.5} l${r * 0.9} -${r * 0.15} l-${r * 0.2} ${r * 0.3} z" fill="#f4f1ea" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/>
  <rect x="${x + r * 0.2}" y="${y - r * 0.3}" width="${r * 0.55}" height="${r * 0.24}" rx="1.2" fill="var(--accent)" class="eyes"/>
  <path d="M${x - r * 0.1} ${y + r * 0.6} q${r * 0.5} ${r * 0.9} ${r} ${r * 0.1}" fill="#f4f1ea" stroke="var(--ink)" stroke-width="1.4"/>
  <path d="M${x - r * 0.05} ${y - r * 0.85} l${r * 0.35} -${r * 0.65} l${r * 0.45} ${r * 0.55} z" fill="var(--hair)" ${INK}/>`;

// ---------- Weapons ----------

const at = (x: number, y: number, dx: number, dy: number) => (t: number, w = 0) => `${f1(x + dx * t - dy * w)} ${f1(y + dy * t + dx * w)}`;

const katana: Weapon = (x, y, dx, dy) => `
  <path d="M${x} ${y} L${f1(x + dx * 56)} ${f1(y + dy * 56)}" stroke="var(--ink)" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M${x} ${y} L${f1(x + dx * 56)} ${f1(y + dy * 56)}" stroke="var(--steel)" stroke-width="4" stroke-linecap="round"/>
  <path d="M${f1(x - dy * 7)} ${f1(y + dx * 7)} L${f1(x + dy * 7)} ${f1(y - dx * 7)}" stroke="var(--gold)" stroke-width="4" stroke-linecap="round"/>`;

/** Kanabō: an iron-studded club. */
const kanabo: Weapon = (x, y, dx, dy) => {
  const p = at(x, y, dx, dy);
  return `<path d="M${p(-6, 2.5)} L${p(16, 3.5)} L${p(54, 7)} Q${p(60, 0)} ${p(54, -7)} L${p(16, -3.5)} L${p(-6, -2.5)} Z" fill="var(--armour)" ${INK}/>
  <path d="${[22, 32, 42, 50].map((t, i) => `M${p(t, i % 2 ? 3 : -3)} h0.01`).join(" ")}" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
  <path d="${[22, 32, 42, 50].map((t, i) => `M${p(t, i % 2 ? 3 : -3)} h0.01`).join(" ")}" stroke="var(--steel)" stroke-width="3" stroke-linecap="round"/>`;
};

/** Gunbai: a lacquered commander's war fan. */
const gunbai: Weapon = (x, y, dx, dy) => {
  const p = at(x, y, dx, dy);
  const [cx, cy] = p(32).split(" ");
  return `<path d="M${p(-4)} L${p(20)}" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
  <path d="M${p(-4)} L${p(20)}" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="${cx}" cy="${cy}" r="13" fill="var(--armour)" ${INK}/>
  <circle cx="${cx}" cy="${cy}" r="5" fill="none" stroke="var(--gold)" stroke-width="2"/>`;
};

/** Hauchiwa: a feather fan. */
const featherFan: Weapon = (x, y, dx, dy) => {
  const p = at(x, y, dx, dy);
  return `<path d="M${p(-3)} L${p(16)}" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
  <path d="M${p(-3)} L${p(16)}" stroke="var(--wood)" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M${p(14)} Q${p(22, 16)} ${p(40, 8)} L${p(44, 0)} L${p(40, -8)} Q${p(22, -16)} ${p(14)} Z" fill="#f4f1ea" ${INK}/>
  <path d="M${p(16)} L${p(42)} M${p(18)} L${p(36, 9)} M${p(18)} L${p(36, -9)}" stroke="var(--feather-shade)" stroke-width="1.2"/>`;
};

/** An unrolled changelog scroll fluttering from the hand. */
const scrollRibbon: Weapon = (x, y, dx, dy) => {
  const p = at(x, y, dx, dy);
  return `<path d="M${p(0, -4)} Q${p(16, -14)} ${p(30, -2)} T${p(58, -4)} L${p(58, 6)} Q${p(44, 12)} ${p(30, 8)} T${p(0, 6)} Z" fill="#f4f1ea" ${INK}/>
  <path d="M${p(8, -2)} L${p(22, -4)} M${p(34, 1)} L${p(48, 1)} M${p(10, 3)} L${p(24, 2)}" stroke="var(--ink)" stroke-width="1.2" stroke-linecap="round"/>`;
};

// ---------- What hangs behind ----------

const cape: Back = ([x, y], [hx, hy], b) =>
  `<path d="M${x + b * 4} ${y - 4} C${x + b * 30} ${y + 10} ${hx + b * 44} ${hy + 10} ${hx + b * 54} ${hy + 50} L${hx + b * 14} ${hy + 40} Z" fill="var(--accent)" ${INK}/>`;

/** Sashimono: a tall war banner on the back. */
const banner: Back = ([x, y], hip, b) => {
  const px = x + b * 12;
  return `${cape([x, y], hip, b)}
  <path d="M${px} ${y + 34} L${px + b * 4} ${y - 62}" stroke="var(--ink)" stroke-width="4.5" stroke-linecap="round"/>
  <path d="M${px} ${y + 34} L${px + b * 4} ${y - 62}" stroke="var(--wood)" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M${px + b * 4} ${y - 58} L${px + b * 24} ${y - 58} L${px + b * 23} ${y - 16} L${px + b * 2} ${y - 16} Z" fill="var(--top)" ${INK}/>
  <circle cx="${px + b * 13}" cy="${y - 37}" r="6" fill="var(--gold)" stroke="var(--ink)" stroke-width="1.5"/>`;
};

/** Mane down the back and a tiger-stripe pelt at the waist. */
const mane: Back = ([x, y], [hx, hy], b) =>
  `<path d="M${x} ${y - 8} L${x + b * 26} ${y + 2} L${x + b * 14} ${y + 8} L${x + b * 30} ${y + 20} L${x + b * 12} ${y + 22} L${x + b * 22} ${y + 36} L${x} ${y + 24} Z" fill="var(--hair)" ${INK}/>
  <path d="M${hx - 16} ${hy - 4} L${hx + 16} ${hy - 4} L${hx + b * 20} ${hy + 22} L${hx} ${hy + 14} L${hx - b * 10} ${hy + 24} Z" fill="var(--pelt)" ${INK}/>
  <path d="M${hx + b * 6} ${hy} l${b * 4} 10 M${hx - b * 4} ${hy} l${b * 2} 12 M${hx + b * 14} ${hy + 4} l${b * 2} 8" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>`;

/** No legs: the robe fades into a curling wisp, with two hitodama flames floating behind. */
const wisp: Back = ([x, y], [hx, hy], b) => `
  <path d="M${hx - 14} ${hy - 6} Q${hx - 16} ${hy + 30} ${hx + b * 10} ${hy + 50} Q${hx + b * 40} ${hy + 62} ${hx + b * 50} ${hy + 40} Q${hx + b * 30} ${hy + 48} ${hx + b * 22} ${hy + 30} Q${hx + 18} ${hy + 10} ${hx + 14} ${hy - 6} Z" fill="var(--top)" ${INK}/>
  <path d="M${hx - 6} ${hy + 10} Q${hx + b * 4} ${hy + 34} ${hx + b * 26} ${hy + 44}" fill="none" stroke="var(--top-shade)" stroke-width="2"/>
  <g class="hitodama">${[[x + b * 34, y - 6, 1], [x + b * 46, y + 26, 0.75]].map(([fx, fy, k]) => `<path d="M${fx} ${fy! + 7 * k!} a${6 * k!} ${6 * k!} 0 1 1 0.1 0 Q${fx! + b * 10 * k!} ${fy! - 2 * k!} ${fx! + b * 4 * k!} ${fy! - 14 * k!} Z" fill="var(--wisp)" stroke="var(--ink)" stroke-width="1.2"/>`).join("")}</g>`;

/** A long lizard tail and a row of spines down the back. */
const tail: Back = ([x, y], [hx, hy], b) => {
  const spines = [0.15, 0.4, 0.65, 0.9].map((t) => {
    const sx = x + (hx - x) * t + b * 6;
    const sy = y + (hy - y) * t;
    return `M${sx} ${sy - 6} L${sx + b * 12} ${sy} L${sx} ${sy + 6}`;
  });
  return `<path d="${spines.join(" ")}" fill="var(--scale-shade)" ${INK}/>
  <path d="M${hx} ${hy - 10} C${hx + b * 30} ${hy - 6} ${hx + b * 46} ${hy + 46} ${hx + b * 78} ${hy + 30} C${hx + b * 70} ${hy + 40} ${hx + b * 50} ${hy + 60} ${hx + b * 30} ${hy + 40} C${hx + b * 18} ${hy + 28} ${hx + b * 8} ${hy + 14} ${hx} ${hy + 10} Z" fill="var(--scale)" ${INK}/>
  <path d="M${hx + b * 10} ${hy + 4} C${hx + b * 30} ${hy + 14} ${hx + b * 46} ${hy + 40} ${hx + b * 70} ${hy + 33}" fill="none" stroke="var(--scale-shade)" stroke-width="2"/>`;
};

/** Kataginu: the stiff winged shoulders of formal kamishimo, plus a wide lacquered sash. */
const kataginu = ([x, y]: P) =>
  `<path d="M${x - 26} ${y - 2} L${x + 26} ${y - 2} L${x + 18} ${y + 14} L${x - 18} ${y + 14} Z" fill="var(--top)" ${INK}/>
  <circle cx="${x - 12}" cy="${y + 5}" r="3" fill="var(--gold)"/><circle cx="${x + 12}" cy="${y + 5}" r="3" fill="var(--gold)"/>`;

/** Feathered crow wings. */
const wings: Back = ([x, y], _hip, b) => {
  const wing = (k: number) =>
    `<path d="M${x} ${y + 4} C${x + b * 20 * k} ${y - 30 * k} ${x + b * 46 * k} ${y - 40 * k} ${x + b * 60 * k} ${y - 30 * k} L${x + b * 50 * k} ${y - 14 * k} L${x + b * 56 * k} ${y - 4 * k} L${x + b * 44 * k} ${y + 4 * k} L${x + b * 48 * k} ${y + 16 * k} L${x + b * 32 * k} ${y + 16 * k} L${x + b * 30 * k} ${y + 28 * k} Z" fill="var(--feather)" ${INK}/>`;
  return `${wing(0.8)}${wing(1)}
  <path d="M${x + b * 14} ${y - 6} L${x + b * 46} ${y - 24} M${x + b * 16} ${y + 6} L${x + b * 42} ${y + 2}" stroke="var(--feather-shade)" stroke-width="1.5"/>`;
};

const DESIGNS: Record<BossKind, Design> = {
  shogun: { head: shogunHead, weapon: katana, back: banner, legs: true },
  oni: { head: oniHead, weapon: kanabo, back: mane, legs: true },
  ghost: { head: ghostHead, weapon: scrollRibbon, back: wisp, legs: false },
  dragon: { head: dragonHead, weapon: katana, back: tail, legs: true },
  daimyo: { head: daimyoHead, weapon: gunbai, back: cape, over: kataginu, legs: true },
  tengu: { head: tenguHead, weapon: featherFan, back: wings, legs: true },
};

function bossBuild(d: Design): Build {
  return {
    torso: 26,
    arm: 12,
    leg: 14,
    headR: 16,
    belt: "var(--gold)",
    hand: "var(--armour)",
    legs: d.legs,
    behind: (s) => d.back(s.neck, s.hip, -1),
    head: (s, r) => `${d.over?.(s.neck, s.hip) ?? ""}${d.head(s.head[0], s.head[1], r)}`,
    front: (s) => d.weapon(...last(s.armF), ...dir(s.armF)),
  };
}

function bossStance(d: Design): string {
  return `
  <ellipse cx="72" cy="167" rx="52" ry="3" fill="var(--ink)" opacity=".45"/>
  ${d.back([72, 50], [74, 104], 1)}
  <g ${CAP}>
    ${d.legs ? limb([[62, 100], [42, 130], [30, 164]], 14, "var(--bottom-shade)", "var(--ink)") : ""}
    ${limb([[60, 56], [38, 74], [22, 66]], 12, "var(--top-shade)", "var(--ink)")}
  </g>
  <g stroke="var(--ink)" stroke-width="2" stroke-linejoin="round">
    <path d="M52 50 h40 l10 54 h-56 z" fill="var(--top)"/>
    <path d="M72 50 h20 l10 54 h-30 z" fill="var(--top-shade)" stroke="none"/>
    <path d="M54 62 h40 M55 74 h42 M56 86 h44" stroke="var(--armour)" stroke-width="3"/>
    <path d="M40 104 h68 l4 10 h-76 z" fill="var(--armour)"/>
  </g>
  <g ${CAP}>
    ${d.legs ? limb([[84, 100], [106, 128], [118, 164]], 14, "var(--bottom)", "var(--bottom-shade)") : ""}
    ${limb([[86, 56], [104, 68], [110, 68]], 12, "var(--top)", "var(--top-shade)")}
  </g>
  ${d.legs ? `${dot([30, 165], 6, "var(--ink)")}${dot([118, 165], 6, "var(--ink)")}` : ""}
  ${dot([22, 66], 6, "var(--armour)")}${dot([110, 68], 6.5, "var(--armour)")}
  <rect x="50" y="89" width="46" height="7" rx="1.5" fill="var(--gold)" stroke="var(--ink)" stroke-width="2"/>
  <g transform="translate(140 0) scale(-1 1)">${d.over?.([68, 52], [68, 104]) ?? ""}${d.head(70, 36, 17)}</g>
  ${d.weapon(110, 68, 0.12, -0.99)}`;
}

/** Scale the enemy skeleton up to Boss size inside the Boss viewBox. */
function bossPose(s: Skeleton): Skeleton {
  const f = (p: P): P => [p[0] * 1.1 + 6, p[1] * 1.06 + 2];
  return {
    head: f(s.head), neck: f(s.neck), hip: f(s.hip),
    armF: s.armF.map(f), armB: s.armB.map(f), legF: s.legF.map(f), legB: s.legB.map(f),
  };
}

const cache = new Map<BossKind, string>();

/** The Boss (強敵): bigger than an Enemy, with an outline of its own per `kind`. Faces left. */
export function bossSvg(kind: BossKind = "shogun"): string {
  let svg = cache.get(kind);
  if (svg === undefined) {
    const d = DESIGNS[kind];
    const build = bossBuild(d);
    svg = `<svg class="sil boss-${kind}" viewBox="0 0 140 170" aria-hidden="true">${pose("stance", bossStance(d), true)}${Object.entries(ENEMY_POSES)
      .map(([name, s]) => pose(name, skeleton(bossPose(s), build), false, 140))
      .join("")}</svg>`;
    cache.set(kind, svg);
  }
  return svg;
}
