// Inline SVG silhouettes. Each character is one <svg> holding every pose as a <g class="pose">;
// `setPose()` shows one at a time. Action poses are drawn from a simple skeleton so they stay
// consistent. Colours come from CSS: `color` is the silhouette, `--accent` the glowing details.

const LIMB = `fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"`;

type P = readonly [number, number];

interface Skeleton {
  head: P;
  neck: P;
  hip: P;
  /** Shoulder → elbow → hand. "F" is the limb nearer the viewer. */
  armF: readonly P[];
  armB: readonly P[];
  /** Hip → knee → foot. */
  legF: readonly P[];
  legB: readonly P[];
}

interface Build {
  torso: number;
  arm: number;
  leg: number;
  headR: number;
  belt: string;
  /** Details drawn behind the body (scarf, cape). */
  behind?: (s: Skeleton) => string;
  /** Details drawn on top (eyes, topknot, weapon). */
  front?: (s: Skeleton) => string;
}

const pts = (ps: readonly P[]) => ps.map((p) => p.join(",")).join(" ");

function skeleton(s: Skeleton, b: Build): string {
  const [nx, ny] = s.neck;
  const [hx, hy] = s.hip;
  // Belt: a short bar across the torso near the hip.
  const bx = nx + (hx - nx) * 0.82;
  const by = ny + (hy - ny) * 0.82;
  const len = Math.hypot(hx - nx, hy - ny) || 1;
  const px = (-(hy - ny) / len) * (b.torso / 2 + 2);
  const py = ((hx - nx) / len) * (b.torso / 2 + 2);
  return `${b.behind?.(s) ?? ""}
  <g ${LIMB} class="back">
    <polyline points="${pts(s.legB)}" stroke-width="${b.leg}"/>
    <polyline points="${pts(s.armB)}" stroke-width="${b.arm}"/>
  </g>
  <g ${LIMB}>
    <line x1="${nx}" y1="${ny}" x2="${hx}" y2="${hy}" stroke-width="${b.torso}"/>
    <polyline points="${pts(s.legF)}" stroke-width="${b.leg}"/>
    <polyline points="${pts(s.armF)}" stroke-width="${b.arm}"/>
  </g>
  <line x1="${bx - px}" y1="${by - py}" x2="${bx + px}" y2="${by + py}" stroke="${b.belt}" stroke-width="5" stroke-linecap="round"/>
  <circle cx="${s.head[0]}" cy="${s.head[1]}" r="${b.headR}" fill="currentColor"/>
  ${b.front?.(s) ?? ""}`;
}

function pose(name: string, body: string, visible = false, mirrorWidth = 0): string {
  const flip = mirrorWidth ? ` transform="translate(${mirrorWidth} 0) scale(-1 1)"` : "";
  return `<g class="pose" data-pose="${name}"${visible ? "" : ` style="display:none"`}${flip}>${body}</g>`;
}

const last = (ps: readonly P[]) => ps[ps.length - 1]!;
const dir = (ps: readonly P[]): P => {
  const a = ps[ps.length - 2]!;
  const b = last(ps);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

// ---------- Sensei (faces right) ----------

const SENSEI_BUILD: Build = {
  torso: 22,
  arm: 9,
  leg: 14,
  headR: 11,
  belt: "var(--accent)",
  front: ({ head: [x, y] }) => `
    <circle cx="${x - 4}" cy="${y - 13}" r="5" fill="currentColor"/>
    <path d="M${x + 1} ${y + 6} L${x + 11} ${y + 5} L${x + 4} ${y + 17} Z" fill="currentColor"/>
    <path d="M${x + 4} ${y - 2} h7" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>`,
};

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

const SENSEI_STANCE = `
  <g fill="currentColor">
    <ellipse cx="50" cy="157" rx="34" ry="3" opacity=".35"/>
    <path d="M44 8 q6 -7 12 0 l-2 6 h-8 z"/>
    <circle cx="50" cy="24" r="12"/>
    <path d="M42 30 q8 22 18 0 z"/>
    <path d="M30 42 q20 -8 40 0 l6 46 h-52 z"/>
    <path d="M26 86 h48 l14 70 h-30 l-8 -40 l-8 40 h-30 z"/>
  </g>
  <path d="M28 60 h44" ${LIMB} stroke-width="12"/>
  <rect x="25" y="84" width="50" height="6" rx="2" fill="var(--accent)" opacity=".9"/>
  <path d="M58 22 h6" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>`;

/** The Sensei: hakama, crossed arms, topknot and beard. Faces right. */
export function senseiSvg(): string {
  const action = Object.entries(SENSEI_POSES)
    .map(([name, s]) => pose(name, skeleton(s, SENSEI_BUILD)))
    .join("");
  return `<svg class="sil" viewBox="0 0 100 160" aria-hidden="true">${pose("stance", SENSEI_STANCE, true)}${action}</svg>`;
}

// ---------- Enemies (drawn facing right, mirrored to face left) ----------

const ENEMY_POSES: Record<"hurt" | "attack", Skeleton> = {
  hurt: {
    head: [38, 50], neck: [46, 60], hip: [62, 98],
    armF: [[48, 62], [66, 50], [80, 54]], armB: [[46, 62], [56, 42], [66, 32]],
    legF: [[64, 98], [80, 124], [90, 150]], legB: [[60, 98], [52, 126], [42, 150]],
  },
  attack: {
    head: [74, 46], neck: [68, 58], hip: [50, 96],
    armF: [[68, 60], [92, 58], [112, 56]], armB: [[66, 60], [50, 72], [42, 86]],
    legF: [[54, 96], [78, 118], [88, 154]], legB: [[48, 96], [28, 126], [8, 154]],
  },
};

const kunai = (s: Skeleton, size: number) => {
  const [x, y] = last(s.armF);
  const [dx, dy] = dir(s.armF);
  const tip: P = [x + dx * size * 1.6, y + dy * size * 1.6];
  const side: P = [-dy * size * 0.45, dx * size * 0.45];
  return `<path d="M${x + side[0]} ${y + side[1]} L${tip[0]} ${tip[1]} L${x - side[0]} ${y - side[1]} Z" fill="#d9e2ec"/>`;
};

const NINJA_BUILD: Build = {
  torso: 18,
  arm: 9,
  leg: 11,
  headR: 13,
  belt: "var(--accent)",
  behind: ({ head: [x, y] }) =>
    `<path class="scarf" d="M${x - 6} ${y - 2} C${x - 22} ${y - 10} ${x - 32} ${y - 2} ${x - 46} ${y - 12} C${x - 38} ${y + 4} ${x - 26} ${y + 4} ${x - 6} ${y + 5} Z" fill="var(--accent)"/>`,
  front: (s) => `<rect x="${s.head[0] + 1}" y="${s.head[1] - 3}" width="12" height="4" rx="2" fill="var(--accent)" class="eyes"/>${kunai(s, 10)}`,
};

const NINJA_STANCE = `
  <ellipse cx="62" cy="157" rx="40" ry="3" fill="currentColor" opacity=".35"/>
  <path class="scarf" d="M70 26 C86 18 98 26 114 14 C106 30 94 30 74 34 Z" fill="var(--accent)"/>
  <g ${LIMB}>
    <polyline points="56,92 40,120 30,154" stroke-width="11"/>
    <polyline points="72,92 92,118 104,154" stroke-width="11"/>
    <polyline points="54,52 34,62 16,58" stroke-width="9"/>
    <polyline points="74,52 92,40 100,22" stroke-width="9"/>
  </g>
  <g fill="currentColor">
    <circle cx="62" cy="28" r="14"/>
    <path d="M50 44 h26 l6 48 h-36 z"/>
  </g>
  <rect x="48" y="78" width="34" height="5" fill="var(--accent)"/>
  <rect x="49" y="25" width="14" height="4" rx="2" fill="var(--accent)" class="eyes"/>
  <path d="M16 58 l-14 -6 l2 6 l-2 6 z" fill="#d9e2ec"/>
  <path d="M100 22 l3 -14 l3 10 z" fill="#d9e2ec"/>`;

/** A Dependency Hell Clan ninja. Faces left. */
export function ninjaSvg(): string {
  const action = Object.entries(ENEMY_POSES)
    .map(([name, s]) => pose(name, skeleton(s, NINJA_BUILD), false, 120))
    .join("");
  return `<svg class="sil" viewBox="0 0 120 160" aria-hidden="true">${pose("stance", NINJA_STANCE, true)}${action}</svg>`;
}

const BOSS_BUILD: Build = {
  torso: 26,
  arm: 12,
  leg: 14,
  headR: 16,
  belt: "var(--gold)",
  behind: ({ neck: [x, y], hip: [hx, hy] }) =>
    `<path d="M${x - 4} ${y - 4} C${x - 30} ${y + 10} ${hx - 44} ${hy + 10} ${hx - 54} ${hy + 50} L${hx - 14} ${hy + 40} Z" fill="var(--accent)" opacity=".85"/>`,
  front: (s) => {
    const [x, y] = s.head;
    const [hx, hy] = last(s.armF);
    const [dx, dy] = dir(s.armF);
    return `
    <path d="M${x - 18} ${y - 12} C${x - 22} ${y - 28} ${x - 12} ${y - 32} ${x - 10} ${y - 32} C${x - 14} ${y - 24} ${x - 10} ${y - 16} ${x - 2} ${y - 12} Z M${x + 18} ${y - 12} C${x + 22} ${y - 28} ${x + 12} ${y - 32} ${x + 10} ${y - 32} C${x + 14} ${y - 24} ${x + 10} ${y - 16} ${x + 2} ${y - 12} Z" fill="var(--gold)"/>
    <path d="M${x - 16} ${y} q16 -26 32 0 z" fill="currentColor"/>
    <rect x="${x + 1}" y="${y - 3}" width="15" height="5" rx="2" fill="var(--accent)" class="eyes"/>
    <path d="M${hx} ${hy} L${hx + dx * 56} ${hy + dy * 56}" stroke="#e8eef5" stroke-width="4" stroke-linecap="round"/>
    <path d="M${hx - dy * 7} ${hy + dx * 7} L${hx + dy * 7} ${hy - dx * 7}" stroke="var(--gold)" stroke-width="4" stroke-linecap="round"/>`;
  },
};

const BOSS_STANCE = `
  <ellipse cx="72" cy="167" rx="52" ry="3" fill="currentColor" opacity=".35"/>
  <path d="M78 40 C112 52 128 100 136 150 L96 140 L84 60 Z" fill="var(--accent)" opacity=".85"/>
  <path d="M118 2 L108 70" stroke="#e8eef5" stroke-width="4" stroke-linecap="round"/>
  <path d="M104 62 h14" stroke="var(--gold)" stroke-width="4" stroke-linecap="round"/>
  <g ${LIMB}>
    <polyline points="62,100 42,130 30,164" stroke-width="14"/>
    <polyline points="84,100 106,128 118,164" stroke-width="14"/>
    <polyline points="60,56 38,74 22,66" stroke-width="12"/>
    <polyline points="86,56 104,68 110,68" stroke-width="12"/>
  </g>
  <g fill="currentColor">
    <path d="M52 50 h40 l10 54 h-56 z"/>
    <circle cx="70" cy="36" r="17"/>
    <path d="M48 36 q22 -26 44 0 z"/>
    <path d="M40 104 h68 l4 10 h-76 z"/>
  </g>
  <path d="M50 22 C46 6 56 2 58 2 C54 10 58 18 66 22 Z M90 22 C94 6 84 2 82 2 C86 10 82 18 74 22 Z" fill="var(--gold)"/>
  <rect x="55" y="33" width="17" height="5" rx="2" fill="var(--accent)" class="eyes"/>
  <rect x="50" y="90" width="44" height="6" fill="var(--gold)"/>`;

/** Scale the enemy skeleton up to Boss size inside the Boss viewBox. */
function bossPose(s: Skeleton): Skeleton {
  const f = (p: P): P => [p[0] * 1.1 + 6, p[1] * 1.06 + 2];
  return {
    head: f(s.head), neck: f(s.neck), hip: f(s.hip),
    armF: s.armF.map(f), armB: s.armB.map(f), legF: s.legF.map(f), legB: s.legB.map(f),
  };
}

/** The Boss (強敵): bigger, horned helmet, cape and katana. Faces left. */
export function bossSvg(): string {
  const action = Object.entries(ENEMY_POSES)
    .map(([name, s]) => pose(name, skeleton(bossPose(s), BOSS_BUILD), false, 140))
    .join("");
  return `<svg class="sil" viewBox="0 0 140 170" aria-hidden="true">${pose("stance", BOSS_STANCE, true)}${action}</svg>`;
}

/** Show one pose of a character; falls back to "stance" if it has no such pose. */
export function setPose(fighter: Element, name: string): void {
  const poses = fighter.querySelectorAll<SVGGElement>(".pose");
  const has = [...poses].some((g) => g.dataset.pose === name);
  for (const g of poses) g.style.display = g.dataset.pose === (has ? name : "stance") ? "" : "none";
}

/** Accent colours for regular Enemies. */
export const NINJA_COLOURS = ["#ff3b5c", "#3be8ff", "#a6ff3b", "#c27bff", "#ff9f1c"] as const;
