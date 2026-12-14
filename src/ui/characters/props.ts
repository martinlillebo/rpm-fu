import type { Topic } from "../../content/types.ts";

// The Sensei's prop (道具 dōgu) for the current Challenge topic. Each is drawn in local space:
// the pole runs from (0, 0) down to (0, POLE) and the prop's head sits around the origin. Original designs.

const POLE = 54;

const pole = (from = 0, to = POLE, colour = "var(--wood)") =>
  `<path d="M0 ${from} V${to}" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
  <path d="M0 ${from} V${to}" stroke="${colour}" stroke-width="2.6" stroke-linecap="round"/>`;

const INK = `stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"`;

const PROP_ART: Record<Topic, string> = {
  // Furoshiki bundle tied to a bō: what is inside the package. Green karakusa cloth, the classic
  // "traveller's bundle" look: knot ears on top, hanging from the pole tip.
  contents: `${pole(-6)}
    <path d="M0 -6 L4 -10" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M-8 -6 Q-14 6 -2 10 Q12 12 16 2 Q18 -8 8 -11 Q-4 -14 -8 -6 Z" fill="#2f8a5e" ${INK}/>
    <path d="M-4 0 q2 -4 5 -1 q2 3 -1 4 M6 -6 q3 -3 5 0 q1 3 -2 3 M4 5 q3 -2 5 1" fill="none" stroke="#e8e2d2" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M2 -12 l-7 -7 l6 1 l3 -4 l3 4 l6 -1 l-7 7 z" fill="#2f8a5e" ${INK}/>
    <path d="M1 -12 q3 -2 5 0" fill="none" stroke="var(--ink)" stroke-width="1.5"/>`,
  // A wooden name plate (nafuda) on a stick: the header names the package.
  header: `${pole(-2)}
    <rect x="-8" y="-26" width="16" height="24" rx="1.5" fill="#d9b98a" ${INK}/>
    <path d="M-3 -22 h6 M0 -22 v6 M-4 -14 h8 M-3 -10 l3 4 l3 -4" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linecap="round"/>`,
  // A giant calligraphy brush (fude): history is written down.
  changelog: `${pole(0, POLE - 6, "#8b3a2a")}
    <circle cx="0" cy="-3" r="3" fill="none" stroke="var(--ink)" stroke-width="1.5"/>
    <path d="M-4 ${POLE - 8} h8 l-1 4 h-6 z" fill="var(--gold)" ${INK}/>
    <path d="M-4 ${POLE - 4} Q-5 ${POLE + 6} 0 ${POLE + 14} Q5 ${POLE + 6} 4 ${POLE - 4} Z" fill="#16101c" ${INK}/>`,
  // Kusari-fundō: a chain of linked weights, one link holding the next.
  dependencies: `${pole(4)}
    <g fill="none" stroke="var(--ink)" stroke-width="3.4">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${-2 - i * 4}" cy="${2 - i * 4}" rx="3" ry="2" transform="rotate(45 ${-2 - i * 4} ${2 - i * 4})"/>`).join("")}</g>
    <g fill="none" stroke="var(--steel)" stroke-width="1.4">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${-2 - i * 4}" cy="${2 - i * 4}" rx="3" ry="2" transform="rotate(45 ${-2 - i * 4} ${2 - i * 4})"/>`).join("")}</g>
    <path d="M-24 -18 l6 -6 l6 6 l-6 6 z" fill="var(--steel-shade)" ${INK}/>`,
  // A soroban (abacus) on a staff: counting every transaction.
  "transaction-history": `${pole(6)}
    <rect x="-11" y="-14" width="22" height="20" rx="1.5" fill="#6b3f22" ${INK}/>
    <path d="M-9 -6 h18" stroke="#e8d3a8" stroke-width="1.2"/>
    <g fill="#e8d3a8" stroke="var(--ink)" stroke-width=".8">${[-6, -2, 2, 6].map((x, i) => `<ellipse cx="${x}" cy="-10" rx="1.6" ry="1.3"/><ellipse cx="${x}" cy="${i % 2 ? -2 : 2}" rx="1.6" ry="1.3"/>`).join("")}</g>`,
  // A storehouse key (kura no kagi): repository metadata unlocks the warehouse.
  "repository-metadata": `${pole(4, POLE, "var(--gold)")}
    <circle cx="0" cy="-3" r="7" fill="none" stroke="var(--ink)" stroke-width="5.5"/>
    <circle cx="0" cy="-3" r="7" fill="none" stroke="var(--gold)" stroke-width="2.6"/>
    <path d="M0 ${POLE - 14} h8 M0 ${POLE - 6} h11 M8 ${POLE - 14} v4 M11 ${POLE - 6} v4" stroke="var(--ink)" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M0 ${POLE - 14} h8 M0 ${POLE - 6} h11 M8 ${POLE - 14} v4 M11 ${POLE - 6} v4" stroke="var(--gold)" stroke-width="2" stroke-linecap="round"/>`,
  // A gohei wand with zigzag paper streamers: scriptlets are little incantations.
  scriptlets: `${pole(-4)}
    <path d="M0 -6 l7 0 l-3 6 l6 0 l-3 7 l6 0 l-3 8 h-4 l2 -5 h-6 l3 -6 h-6 l2 -5 z" fill="#f4f1ea" ${INK}/>
    <path d="M0 -6 l-7 0 l3 6 l-6 0 l3 7 l-6 0 l3 8 h4 l-2 -5 h6 l-3 -6 h6 l-2 -5 z" fill="#f4f1ea" ${INK}/>
    <circle cx="0" cy="-7" r="2" fill="var(--gold)" ${INK}/>`,
  // A paper lantern (chōchin) on a pole: shine a light and verify.
  verification: `${pole(0)}
    <path d="M0 0 q10 0 10 6" fill="none" stroke="var(--ink)" stroke-width="1.6"/>
    <rect x="5" y="6" width="10" height="3" fill="#16101c"/>
    <ellipse cx="10" cy="17" rx="8" ry="9" fill="#ffcf6a" ${INK} class="prop-glow"/>
    <path d="M2.5 13 h15 M2 17 h16 M2.5 21 h15" stroke="#c4202f" stroke-width="1"/>
    <rect x="5" y="25" width="10" height="3" fill="#16101c"/>`,
  // A scroll staff: a rolled makimono with a red seal cord, the signature that proves the package.
  signatures: `${pole(0)}
    <rect x="-11" y="-12" width="22" height="9" rx="4.5" fill="#f4f1ea" ${INK}/>
    <path d="M-11 -7.5 h22" stroke="#d8c89a" stroke-width="1"/>
    <rect x="-13" y="-12.5" width="3" height="10" rx="1" fill="#6b3f22" ${INK}/>
    <rect x="10" y="-12.5" width="3" height="10" rx="1" fill="#6b3f22" ${INK}/>
    <path d="M-2 -3 l-3 10 M2 -3 l3 9" stroke="#c4202f" stroke-width="2" stroke-linecap="round"/>
    <rect x="-3" y="-11" width="6" height="7" rx="1" fill="#c4202f" ${INK}/>`,
};

/** The prop for `topic` with its head at (x, y) and its pole running along (dx, dy). */
export function propAt(topic: Topic, x: number, y: number, dx: number, dy: number): string {
  const a = (Math.atan2(dy, dx) * 180) / Math.PI - 90;
  return `<g class="prop" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(1)})">${PROP_ART[topic]}</g>`;
}

/** The prop held in a hand at (x, y): the grip sits a third of the way down the pole. */
export function propInHand(topic: Topic, x: number, y: number, dx: number, dy: number): string {
  return propAt(topic, x - dx * POLE * 0.35, y - dy * POLE * 0.35, dx, dy);
}
