// Shared drawing parts for the inline SVG fighters. Action poses are drawn from a simple skeleton so
// they stay consistent. Colours come from CSS custom properties on the fighter: --ink (outline),
// --skin/--skin-shade, --top/--top-shade (gi), --bottom/--bottom-shade (hakama, trousers),
// --hair, and --accent for the glowing details. Cel shading is a narrower shade stroke offset
// down-right inside each limb (light from the upper left).

export const CAP = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;

export type P = readonly [number, number];

export interface Skeleton {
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

export interface Build {
  torso: number;
  arm: number;
  leg: number;
  headR: number;
  belt: string;
  /** Fill for hands; feet use --ink. */
  hand: string;
  /** Arm colours [base, shade], front and back; default is the top (sleeves). */
  armF?: readonly [string, string];
  armB?: readonly [string, string];
  /** Details drawn behind the body (scarf, cape). */
  behind?: (s: Skeleton) => string;
  /** The head (drawn over the body). */
  head: (s: Skeleton, r: number) => string;
  /** Details drawn on top (weapon). */
  front?: (s: Skeleton) => string;
  /** Feet drawn at the end of each leg (default: an ink dot on the front foot). */
  foot?: (ankle: P, legDir: P, back: boolean) => string;
  /** False for a legless figure (the Changelog Ghost). */
  legs?: boolean;
}

const pts = (ps: readonly P[]) => ps.map((p) => p.join(",")).join(" ");

/** One cel-shaded limb: ink outline, base colour, offset shade band. */
export function limb(ps: readonly P[], w: number, base: string, shade: string): string {
  const o = (w * 0.2).toFixed(1);
  return `<polyline points="${pts(ps)}" stroke="var(--ink)" stroke-width="${w + 3}"/>
    <polyline points="${pts(ps)}" stroke="${base}" stroke-width="${w}"/>
    <polyline points="${pts(ps)}" stroke="${shade}" stroke-width="${(w * 0.42).toFixed(1)}" transform="translate(${o} ${o})"/>`;
}

export const dot = ([x, y]: P, r: number, fill: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="var(--ink)" stroke-width="1.5"/>`;

export const last = (ps: readonly P[]) => ps[ps.length - 1]!;
export const dir = (ps: readonly P[]): P => {
  const a = ps[ps.length - 2]!;
  const b = last(ps);
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

export function skeleton(s: Skeleton, b: Build): string {
  const [nx, ny] = s.neck;
  const [hx, hy] = s.hip;
  // Belt: a short bar across the torso near the hip.
  const bx = nx + (hx - nx) * 0.82;
  const by = ny + (hy - ny) * 0.82;
  const len = Math.hypot(hx - nx, hy - ny) || 1;
  const px = (-(hy - ny) / len) * (b.torso / 2 + 2);
  const py = ((hx - nx) / len) * (b.torso / 2 + 2);
  const torso: P[] = [s.neck, s.hip];
  const legs = b.legs !== false;
  return `${b.behind?.(s) ?? ""}
  <g ${CAP}>
    ${legs ? limb(s.legB, b.leg, "var(--bottom-shade)", "var(--ink)") : ""}
    ${limb(s.armB, b.arm, ...(b.armB ?? ["var(--top-shade)", "var(--ink)"]))}
    ${limb(torso, b.torso, "var(--top)", "var(--top-shade)")}
    ${legs ? limb(s.legF, b.leg, "var(--bottom)", "var(--bottom-shade)") : ""}
    ${limb(s.armF, b.arm, ...(b.armF ?? ["var(--top)", "var(--top-shade)"]))}
  </g>
  ${dot(last(s.armB), b.arm * 0.5, "var(--skin-shade)")}
  ${dot(last(s.armF), b.arm * 0.55, b.hand)}
  ${!legs ? "" : b.foot ? b.foot(last(s.legB), dir(s.legB), true) + b.foot(last(s.legF), dir(s.legF), false) : dot(last(s.legF), b.leg * 0.45, "var(--ink)")}
  <line x1="${bx - px}" y1="${by - py}" x2="${bx + px}" y2="${by + py}" stroke="var(--ink)" stroke-width="7.5" stroke-linecap="round"/>
  <line x1="${bx - px}" y1="${by - py}" x2="${bx + px}" y2="${by + py}" stroke="${b.belt}" stroke-width="4.5" stroke-linecap="round"/>
  ${b.head(s, b.headR)}
  ${b.front?.(s) ?? ""}`;
}

/** A cel-shaded round head: skin with a shade crescent on the lower right. */
export const skinHead = (x: number, y: number, r: number) => `
  <circle cx="${x}" cy="${y}" r="${r}" fill="var(--skin)" stroke="var(--ink)" stroke-width="2"/>
  <path d="M${x + r * 0.2} ${y + r * 0.95} A${r} ${r} 0 0 0 ${x + r * 0.95} ${y + r * 0.2} A${r * 1.1} ${r * 1.1} 0 0 1 ${x + r * 0.2} ${y + r * 0.95} Z" fill="var(--skin-shade)"/>`;

/** Enemy reaction and attack poses (drawn facing right, mirrored to face left); the Boss scales them up. */
export const ENEMY_POSES: Record<"hurt" | "launched" | "attack", Skeleton> = {
  hurt: {
    head: [38, 50], neck: [46, 60], hip: [62, 98],
    armF: [[48, 62], [66, 50], [80, 54]], armB: [[46, 62], [56, 42], [66, 32]],
    legF: [[64, 98], [80, 124], [90, 150]], legB: [[60, 98], [52, 126], [42, 150]],
  },
  // Second reaction frame: thrown off the feet, limbs trailing.
  launched: {
    head: [24, 70], neck: [36, 74], hip: [70, 92],
    armF: [[38, 76], [56, 58], [74, 48]], armB: [[36, 74], [44, 54], [58, 40]],
    legF: [[72, 92], [96, 84], [116, 94]], legB: [[68, 94], [88, 106], [108, 116]],
  },
  attack: {
    head: [74, 46], neck: [68, 58], hip: [50, 96],
    armF: [[68, 60], [92, 58], [112, 56]], armB: [[66, 60], [50, 72], [42, 86]],
    legF: [[54, 96], [78, 118], [88, 154]], legB: [[48, 96], [28, 126], [8, 154]],
  },
};
