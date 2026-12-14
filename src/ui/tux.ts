// An original anime-style penguin inspired by Tux (Larry Ewing and The GIMP; see ADR 0002).
// Same pose contract as the Sensei (characters/pose.ts): one <svg>, one <g class="pose"> per pose.
// Colours come from CSS variables so the kernel temple can reuse it as a stone statue.

interface PenguinPose {
  /** Body lean in degrees (positive leans forward, to the right). */
  lean: number;
  /** Front and back flipper angles in degrees from hanging down (positive swings forward). */
  flipF: number;
  flipB: number;
  /** Front foot raised and pushed forward (kick), 0–1. */
  kick: number;
  /** Lift of the whole body in viewBox units. */
  lift: number;
  /** Eyes squeezed shut (hurt, bow). */
  shut?: boolean;
}

const POSES: Record<string, PenguinPose> = {
  stance: { lean: 0, flipF: 20, flipB: -15, kick: 0, lift: 0 },
  dash: { lean: 22, flipF: -60, flipB: -70, kick: 0, lift: 0 },
  flykick: { lean: -18, flipF: -40, flipB: -80, kick: 1, lift: 14 },
  roundhouse: { lean: -10, flipF: 70, flipB: -40, kick: 0.8, lift: 4 },
  palm: { lean: 14, flipF: 95, flipB: -30, kick: 0, lift: 0 },
  land: { lean: 8, flipF: 40, flipB: -50, kick: 0, lift: -2 },
  recoil: { lean: -24, flipF: -50, flipB: -20, kick: 0, lift: 0, shut: true },
  bow: { lean: 40, flipF: 5, flipB: 5, kick: 0, lift: 0, shut: true },
};

function flipper(x: number, y: number, angle: number, fill: string): string {
  return `<path transform="rotate(${angle} ${x} ${y})" d="M${x - 4} ${y} q-5 22 2 34 q6 -4 8 -16 q1 -12 -2 -18 z" fill="${fill}" stroke="var(--tux-ink)" stroke-width="2" stroke-linejoin="round"/>`;
}

function foot(x: number, y: number, kick: number): string {
  const fx = x + kick * 18;
  const fy = y - kick * 26;
  return `<path d="M${fx - 9} ${fy} q2 -7 10 -6 q9 1 12 6 q-11 3 -22 0 z" fill="var(--tux-beak)" stroke="var(--tux-ink)" stroke-width="2" stroke-linejoin="round"/>`;
}

function penguin(p: PenguinPose): string {
  const eye = (cx: number) =>
    p.shut
      ? `<path d="M${cx - 4} 47 q4 3 8 0" fill="none" stroke="var(--tux-ink)" stroke-width="2.2" stroke-linecap="round"/>`
      : `<ellipse cx="${cx}" cy="46" rx="4.6" ry="6" fill="var(--tux-white)" stroke="var(--tux-ink)" stroke-width="1.6"/><ellipse cx="${cx + 1.4}" cy="47" rx="2.2" ry="3.2" fill="var(--tux-ink)"/><circle cx="${cx + 2}" cy="45.4" r="0.9" fill="#fff"/>`;
  return `<g transform="translate(0 ${-p.lift})">
  ${foot(38, 154, 0)}${foot(60, 154, p.kick)}
  <g transform="rotate(${p.lean} 50 150)">
    ${flipper(34, 80, -p.flipB, "var(--tux-black)")}
    <path d="M50 30 c-22 0 -30 22 -30 50 c0 34 6 72 30 72 c24 0 30 -38 30 -72 c0 -28 -8 -50 -30 -50 z" fill="var(--tux-black)" stroke="var(--tux-ink)" stroke-width="2.4"/>
    <path d="M50 62 c-14 0 -20 16 -20 38 c0 28 6 46 20 46 c14 0 20 -18 20 -46 c0 -22 -6 -38 -20 -38 z" fill="var(--tux-white)"/>
    <path d="M24 38 q26 -10 52 0" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round"/>
    <path d="M24 38 l-10 -4 m10 4 l-9 6" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>
    ${eye(44)}${eye(57)}
    <path d="M44 56 q8 -6 18 -1 q-4 8 -10 8 q-6 0 -8 -7 z" fill="var(--tux-beak)" stroke="var(--tux-ink)" stroke-width="1.8" stroke-linejoin="round"/>
    ${flipper(66, 80, p.flipF, "var(--tux-black)")}
  </g>
</g>`;
}

/** The Sensei drawn as a penguin (Tux mode); also the Tux Mentor (bow pose) and the temple statue. */
export function tuxSvg(): string {
  const groups = Object.entries(POSES)
    .map(([name, p]) => `<g class="pose" data-pose="${name}"${name === "stance" ? "" : ` style="display:none"`}>${penguin(p)}</g>`)
    .join("");
  return `<svg class="sil tux" viewBox="0 0 100 160" aria-hidden="true">${groups}</svg>`;
}

/** The GNU elder (ヌー仙人 Nū-sennin): an original hermit gnu with a long beard and a staff. */
export function gnuElderSvg(): string {
  return `<svg class="sil gnu" viewBox="0 0 100 160" aria-hidden="true">
  <path d="M78 40 L84 156" stroke="#7a4f2a" stroke-width="4" stroke-linecap="round"/>
  <path d="M30 70 q-6 50 -4 84 h46 q2 -40 -6 -84 z" fill="#5b4a7a" stroke="#0d0814" stroke-width="2.4"/>
  <path d="M30 22 q-14 -10 -22 2 q10 0 16 8 M70 22 q14 -10 22 2 q-10 0 -16 8" fill="none" stroke="#e9e1cf" stroke-width="4" stroke-linecap="round"/>
  <path d="M34 26 q16 -10 32 0 q6 20 -2 40 q-6 10 -14 10 q-8 0 -14 -10 q-8 -20 -2 -40 z" fill="#8a6a4a" stroke="#0d0814" stroke-width="2.4"/>
  <path d="M38 22 q12 -10 24 0" fill="none" stroke="#3a2a20" stroke-width="5" stroke-linecap="round"/>
  <path d="M40 66 q10 46 20 0 q-4 6 -10 6 q-6 0 -10 -6 z" fill="#e9e1cf" stroke="#0d0814" stroke-width="1.8"/>
  <path d="M42 42 q3 2 6 0 M52 42 q3 2 6 0" stroke="#0d0814" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <ellipse cx="50" cy="58" rx="7" ry="4" fill="#5a3f2c"/>
  <path d="M68 84 q10 -4 12 -10" stroke="#8a6a4a" stroke-width="7" stroke-linecap="round" fill="none"/>
</svg>`;
}
