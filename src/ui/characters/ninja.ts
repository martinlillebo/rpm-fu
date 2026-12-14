import { CLASSIC_LOOK, defeatReaction, idleRates, type Headgear, type NinjaLook, type Pack, type Sash } from "./ninjaLook.ts";
import { pose } from "./pose.ts";
import { CAP, ENEMY_POSES, dir, dot, last, limb, skeleton, skinHead, type Build, type P, type Skeleton } from "./skeleton.ts";

// ---------- Dependency Hell Clan ninja (drawn facing right, mirrored to face left) ----------

/** A kunai held at (x, y) pointing along (dx, dy): ring pommel, wrapped grip, leaf blade with a ridge. */
const kunaiAt = (x: number, y: number, dx: number, dy: number, size: number) => {
  const at = (t: number, w: number): string => `${(x + dx * t - dy * w).toFixed(1)} ${(y + dy * t + dx * w).toFixed(1)}`;
  const k = size / 10;
  return `<circle cx="${(x - dx * 9 * k).toFixed(1)}" cy="${(y - dy * 9 * k).toFixed(1)}" r="${(2.6 * k).toFixed(1)}" fill="none" stroke="var(--ink)" stroke-width="${(2.6 * k).toFixed(1)}"/>
    <circle cx="${(x - dx * 9 * k).toFixed(1)}" cy="${(y - dy * 9 * k).toFixed(1)}" r="${(2.6 * k).toFixed(1)}" fill="none" stroke="var(--steel-shade)" stroke-width="${(1.2 * k).toFixed(1)}"/>
    <path d="M${at(-6.5 * k, 0)} L${at(4 * k, 0)}" stroke="var(--ink)" stroke-width="${(4.2 * k).toFixed(1)}" stroke-linecap="round"/>
    <path d="M${at(-5 * k, 0)} L${at(3.5 * k, 0)}" stroke="var(--accent)" stroke-width="${(2 * k).toFixed(1)}" stroke-dasharray="${(1.4 * k).toFixed(1)} ${(1.2 * k).toFixed(1)}"/>
    <path d="M${at(5 * k, 0)} L${at(8 * k, 3.6 * k)} L${at(22 * k, 0)} L${at(8 * k, -3.6 * k)} Z" fill="var(--steel)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M${at(4 * k, 0)} L${at(7 * k, 3.4 * k)} L${at(17 * k, 0)} Z" fill="var(--steel-shade)"/>`;
};

/**
 * A four-bladed throwing star whose blades each curl like the swooping "e" of the Emacs logo: purple ribbon blades
 * with a white curl and a steel hub (original design, ADR 0002).
 */
const emacsStarAt = (x: number, y: number, size: number) => {
  const k = size / 10;
  const n = (v: number) => v.toFixed(1);
  // One blade pointing up: a ribbon that sweeps out, hooks back round like an "e" and ends in a point.
  const blade = `<path d="M-3 0 C-5 -6 -4 -12 1 -14 C6 -16 9 -11 6 -8 C4 -6 1 -8 2 -10 C0 -9 0 -5 3 -3 Z" fill="#7f5ab6" stroke="var(--ink)" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M-1.5 -2 C-3 -7 -2 -11 1.5 -12.5 C4.5 -13.5 6.5 -11 5 -9.5" fill="none" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`;
  const blades = [0, 90, 180, 270].map((a) => `<g transform="rotate(${a + 20})">${blade}</g>`).join("");
  return `<g class="emacs-star" transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${blades}
    <circle r="3.6" fill="var(--steel)" stroke="var(--ink)" stroke-width="1.3"/>
    <circle r="1.2" fill="var(--ink)"/>
  </g>`;
};

/**
 * Six lambda-shaped blades in the two Nix blues around a steel hub. Adapted from the Nix snowflake logo by
 * Simon Frankau and Tim Cuthbertson (CC BY 4.0); credited on the credits screen.
 */
const nixStarAt = (x: number, y: number, size: number) => {
  const k = size / 10;
  const n = (v: number) => v.toFixed(1);
  // One lambda pointing outwards (up): a long slanted leg with a short spur branching off it.
  const lambda = (fill: string) =>
    `<path d="M-3.2 -3 L1.6 -3 L6.2 -15.5 L1.6 -15.5 Z M1 -8.6 L-4.4 -12.6 L-2.4 -14.8 L2.6 -11 Z" fill="${fill}" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/>`;
  const blades = [0, 60, 120, 180, 240, 300].map((a, i) => `<g transform="rotate(${a + 10})">${lambda(i % 2 ? "#5277C3" : "#7EBAE4")}</g>`).join("");
  return `<g class="nix-star" transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${blades}
    <path d="M3.4 0 L1.7 2.9 L-1.7 2.9 L-3.4 0 L-1.7 -2.9 L1.7 -2.9 Z" fill="var(--steel)" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/>
    <circle r="1.1" fill="var(--ink)"/>
  </g>`;
};

/** Draws `body` (local space, pointing along +x from the hand at the origin) at (x, y) turned to (dx, dy). */
const held = (cls: string, x: number, y: number, dx: number, dy: number, size: number, body: string) =>
  `<g class="${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1)}) scale(${(size / 10).toFixed(2)})">${body}</g>`;

const GRIP = `<path d="M-9 0 H1" stroke="var(--ink)" stroke-width="4.4" stroke-linecap="round"/>
  <path d="M-8 0 H0" stroke="#3a2a40" stroke-width="2.4" stroke-dasharray="1.4 1.1"/>`;

/**
 * Vim sai: the blade is the Vim diamond stretched into a faceted green rhombus with a white "V" engraved along it,
 * and the side prongs open forward like the arms of the V (original design, ADR 0002).
 */
const VIM_SAI = `${GRIP}
  <path d="M0 -3 Q5 -3.5 8 -9 M0 3 Q5 3.5 8 9" fill="none" stroke="var(--ink)" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M0 -3 Q5 -3.5 8 -9 M0 3 Q5 3.5 8 9" fill="none" stroke="#019733" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M1 0 L11 -4.6 L25 0 L11 4.6 Z" fill="#019733"/>
  <path d="M1 0 L25 0 L11 4.6 Z" fill="#00702a"/>
  <path d="M1 0 L11 -4.6 L25 0 L11 4.6 Z" fill="none" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M6 -2.6 L11.5 2.2 L17 -2.6" fill="none" stroke="var(--ink)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M6 -2.6 L11.5 2.2 L17 -2.6" fill="none" stroke="#f2f2f2" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M0 -4.5 V4.5" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>`;

/** Blade split into blue and green slanted segments that read as an N: evokes the Neovim logo (original design, ADR 0002). */
const NEOVIM_BLADE = `${GRIP}
  <path d="M1 -3.5 H15 L23 0 L15 3.5 H1 Z" fill="#57a143" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M1 -3.5 H6 L11 3.5 H1 Z" fill="#2b8ed8"/>
  <path d="M6 -3.5 H9 L14 3.5 H11 Z" fill="#1d5a8a"/>
  <path d="M1 -3.5 H15 L23 0 L15 3.5 H1 Z" fill="none" stroke="var(--ink)" stroke-width="1.4" stroke-linejoin="round"/>
  <path d="M0 -4.5 V4.5" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>`;

/** An open war fan (tessen) in purple with steel ribs and a white swirl: the Emacs-swirl star's sibling (original design, ADR 0002). */
const EMACS_FAN = (() => {
  const r = 17;
  const pt = (deg: number, rr = r) => `${(Math.cos((deg * Math.PI) / 180) * rr).toFixed(1)} ${(Math.sin((deg * Math.PI) / 180) * rr).toFixed(1)}`;
  const ribs = [-50, -25, 0, 25, 50].map((a) => `M0 0 L${pt(a)}`).join(" ");
  return `${GRIP}
  <path d="M0 0 L${pt(-60)} A${r} ${r} 0 0 1 ${pt(60)} Z" fill="#7f5ab6" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="${ribs}" stroke="#4b3070" stroke-width=".9"/>
  <path d="M${pt(-60, r * 0.55)} A${r * 0.55} ${r * 0.55} 0 0 1 ${pt(60, r * 0.55)}" fill="none" stroke="#4b3070" stroke-width=".9"/>
  <path d="M13 -5 C9 -6.5 6.5 -3.5 10 -1.5 C13 0 8 1.5 10.5 3.5 C12 4.6 14 4 15 3" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
  <circle r="1.6" fill="var(--steel)" stroke="var(--ink)" stroke-width="1"/>`;
})();

/** What a katana-less Enemy holds at (x, y), pointing along (dx, dy). */
const weaponAt = (v: NinjaLook, x: number, y: number, dx: number, dy: number, size: number) => {
  switch (v.weapon) {
    case "emacs-star":
      return emacsStarAt(x + dx * 6, y + dy * 6, size);
    case "nix-star":
      return nixStarAt(x + dx * 6, y + dy * 6, size);
    case "vim-sai":
      return held("vim-sai", x, y, dx, dy, size * 1.2, VIM_SAI);
    case "neovim-blade":
      return held("neovim-blade", x, y, dx, dy, size * 1.2, NEOVIM_BLADE);
    case "emacs-fan":
      return held("emacs-fan", x, y, dx, dy, size, EMACS_FAN);
    case "kunai":
      return kunaiAt(x, y, dx, dy, size);
  }
};

const kunai = (v: NinjaLook, s: Skeleton, size: number) => {
  const [x, y] = last(s.armF);
  const [dx, dy] = dir(s.armF);
  return weaponAt(v, x, y, dx, dy, size);
};

const glowEyes = (x: number, y: number, r: number) =>
  `<rect x="${x + 1}" y="${y - r * 0.3}" width="${r * 0.85}" height="${r * 0.32}" rx="1.5" fill="var(--accent)" class="eyes"/>`;

/** Two separate glowing eyes under a brim; a single bar would read as a headband. */
const shadowEyes = (x: number, top: number, r: number) => {
  const w = r * 0.28;
  const h = r * 0.2;
  return `<g class="eyes" fill="var(--accent)"><rect x="${(x + r * 0.08).toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}"/><rect x="${(x + r * 0.5).toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}"/></g>`;
};

const shadeCrescent = (x: number, y: number, r: number, fill: string) =>
  `<path d="M${x + r * 0.2} ${y + r * 0.95} A${r} ${r} 0 0 0 ${x + r * 0.95} ${y + r * 0.2} A${r * 1.1} ${r * 1.1} 0 0 1 ${x + r * 0.2} ${y + r * 0.95} Z" fill="${fill}"/>`;

/** Hooded ninja head facing right: hood, skin eye-slit, glowing eyes. */
const hoodHead = (x: number, y: number, r: number) => `
  <circle cx="${x}" cy="${y}" r="${r}" fill="var(--top)" stroke="var(--ink)" stroke-width="2"/>
  ${shadeCrescent(x, y, r, "var(--top-shade)")}
  <path d="M${x - r * 0.3} ${y - r * 0.4} h${r * 1.25} v${r * 0.55} h-${r * 1.25} z" fill="var(--skin)"/>
  ${glowEyes(x, y, r)}
  <path d="M${x - r * 0.95} ${y - r * 0.35} L${x + r * 0.2} ${y - r * 0.7}" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>`;

/** Conical straw hat (kasa) over a shadowed face: only the eyes glow under the brim. */
const kasaFace = (x: number, y: number, r: number) => {
  const by = y - r * 0.05;
  return `
  <circle cx="${x}" cy="${y}" r="${r}" fill="var(--face-shadow)" stroke="var(--ink)" stroke-width="2"/>
  <path d="M${x - r * 0.75} ${by + 1} L${x + r * 0.25} ${y + r * 0.95} L${x + r * 0.8} ${by + 1}" fill="none" stroke="var(--straw-shade)" stroke-width="1.3"/>
  ${shadowEyes(x, y + r * 0.12, r)}`;
};

const kasaHat = (x: number, y: number, r: number) => {
  const by = y - r * 0.05;
  const w = r * 2.3;
  const ax = x + r * 0.1;
  const ay = y - r * 1.35;
  const stripes = [-0.8, -0.55, -0.3, -0.05, 0.2, 0.45, 0.7]
    .map((t) => `M${ax} ${ay} L${(x + w * t).toFixed(1)} ${(by + 0.5).toFixed(1)}`)
    .join(" ");
  return `
  <path d="M${x - w} ${by} L${ax} ${ay} L${x + w} ${by} Z" fill="var(--straw)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>
  <path d="M${ax} ${ay} L${x + w} ${by} L${x + w * 0.3} ${by} Z" fill="var(--straw-shade)" opacity=".55"/>
  <path d="${stripes}" stroke="var(--straw-shade)" stroke-width="1"/>
  <path d="M${x - w} ${by} L${x + w} ${by}" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>
  <path d="M${x - w + 1} ${by - 0.4} L${x + w - 1} ${by - 0.4}" stroke="var(--straw-shade)" stroke-width="1.2" stroke-linecap="round"/>`;
};

const kasaHead = (x: number, y: number, r: number) => kasaFace(x, y, r) + kasaHat(x, y, r);

/** Red fedora with a wide, sloping straw-hat brim (an original kasa/fedora hybrid) over a shadowed face. */
const fedoraFace = (x: number, y: number, r: number) => `
  <circle cx="${x}" cy="${y}" r="${r}" fill="var(--face-shadow)" stroke="var(--ink)" stroke-width="2"/>
  ${shadowEyes(x, y + r * 0.1, r)}`;

const fedoraHat = (x: number, y: number, r: number) => {
  const by = y - r * 0.1;
  const w = r * 2.1;
  const cb = by - r * 0.38;
  const weave = [-0.7, -0.35, 0.35, 0.7]
    .map((t) => `M${(x + w * t * 0.55).toFixed(1)} ${(cb + 1).toFixed(1)} L${(x + w * t).toFixed(1)} ${(by - 0.5).toFixed(1)}`)
    .join(" ");
  return `
  <path d="M${x - w} ${by + 1} Q${x - w * 0.7} ${cb} ${x - r * 0.6} ${cb} H${x + r * 0.6} Q${x + w * 0.7} ${cb} ${x + w} ${by + 1} Q${x} ${by - 2} ${x - w} ${by + 1} Z" fill="var(--fedora)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>
  <path d="${weave}" stroke="var(--fedora-shade)" stroke-width="1"/>
  <path d="M${x - r * 0.8} ${cb + 0.5} L${x - r * 0.62} ${y - r * 1.3} Q${x - r * 0.3} ${y - r * 1.55} ${x} ${y - r * 1.25} Q${x + r * 0.3} ${y - r * 1.55} ${x + r * 0.62} ${y - r * 1.3} L${x + r * 0.8} ${cb + 0.5} Z" fill="var(--fedora)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>
  <path d="M${x} ${y - r * 1.25} L${x + r * 0.15} ${cb} H${x + r * 0.8} L${x + r * 0.62} ${y - r * 1.3} Q${x + r * 0.3} ${y - r * 1.55} ${x} ${y - r * 1.25} Z" fill="var(--fedora-shade)" opacity=".7"/>
  <path d="M${x - r * 0.77} ${cb - r * 0.18} H${x + r * 0.77}" stroke="var(--ink)" stroke-width="${(r * 0.32).toFixed(1)}"/>
  <path d="M${x - r * 0.74} ${cb - r * 0.18} H${x + r * 0.74}" stroke="var(--hatband)" stroke-width="${(r * 0.18).toFixed(1)}"/>`;
};

const fedoraHead = (x: number, y: number, r: number) => fedoraFace(x, y, r) + fedoraHat(x, y, r);

/** Bare head with spiky hair, a headband with trailing tails and a lower-face cloth. */
const bandHead = (x: number, y: number, r: number) => `
  <path d="M${x - r * 1.05} ${y + r * 0.2} L${x - r * 1.7} ${y - r * 0.2} L${x - r * 1.05} ${y - r * 0.55} L${x - r * 1.5} ${y - r * 1.15} L${x - r * 0.6} ${y - r * 0.95} L${x - r * 0.55} ${y - r * 1.65} L${x - r * 0.05} ${y - r * 1.05} L${x + r * 0.35} ${y - r * 1.6} L${x + r * 0.5} ${y - r * 0.9} L${x + r * 1.05} ${y - r * 1.15} L${x + r * 0.9} ${y - r * 0.4} Z" fill="var(--hair)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  ${skinHead(x, y, r)}
  <path d="M${x - r} ${y - r * 0.05} A${r} ${r} 0 0 1 ${x + r * 0.9} ${y - r * 0.5} L${x + r * 0.2} ${y - r * 0.55} L${x - r * 0.45} ${y + r * 0.35} Z" fill="var(--hair)"/>
  <path d="M${x - r * 0.15} ${y + r * 0.25} L${x + r} ${y + r * 0.1} A${r} ${r} 0 0 1 ${x - r * 0.15} ${y + r} Z" fill="var(--top)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M${x - r * 1.02} ${y - r * 0.2} L${x + r * 0.98} ${y - r * 0.5}" stroke="var(--ink)" stroke-width="5.5" stroke-linecap="round"/>
  <path d="M${x - r * 1.02} ${y - r * 0.2} L${x + r * 0.98} ${y - r * 0.5}" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M${x - r} ${y - r * 0.2} q-${r * 0.6} ${r * 0.1} -${r * 1.1} ${r * 0.7} M${x - r} ${y - r * 0.2} q-${r * 0.7} -${r * 0.1} -${r * 1.2} ${r * 0.2}" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" fill="none"/>
  ${glowEyes(x, y - r * 0.05, r * 0.9)}`;

/** Bare, close-cropped head with a half mask over nose and mouth. */
const maskHead = (x: number, y: number, r: number) => `
  ${skinHead(x, y, r)}
  <path d="M${x - r} ${y + r * 0.05} A${r} ${r} 0 0 1 ${x + r * 0.85} ${y - r * 0.55} L${x + r * 0.1} ${y - r * 0.55} L${x - r * 0.5} ${y + r * 0.2} Z" fill="var(--hair)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M${x - r * 0.35} ${y + r * 0.05} L${x + r * 1.02} ${y - r * 0.02} L${x + r * 0.85} ${y + r * 0.55} A${r} ${r} 0 0 1 ${x - r * 0.35} ${y + r * 0.95} Z" fill="var(--top)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M${x + r * 0.1} ${y + r * 0.4} h${r * 0.75} M${x + r * 0.1} ${y + r * 0.65} h${r * 0.6}" stroke="var(--top-shade)" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M${x + r * 0.2} ${y - r * 0.55} l${r * 0.7} ${r * 0.15}" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>
  ${glowEyes(x, y - r * 0.05, r * 0.9)}`;

const HEADS: Record<Headgear, (x: number, y: number, r: number) => string> = {
  hood: hoodHead,
  kasa: kasaHead,
  fedora: fedoraHead,
  band: bandHead,
  mask: maskHead,
};

/** A katana in its scabbard slung across the back: hilt over the shoulder at (x, y), pointing along (dx, dy). */
const katanaBack = (x: number, y: number, dx: number, dy: number) => {
  const at = (t: number) => `${(x + dx * t).toFixed(1)} ${(y + dy * t).toFixed(1)}`;
  return `<path d="M${at(0)} L${at(16)}" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>
    <path d="M${at(1)} L${at(15)}" stroke="var(--accent)" stroke-width="3" stroke-dasharray="2 1.6"/>
    <path d="M${at(17)} L${at(70)}" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/>
    <path d="M${at(17)} L${at(69)}" stroke="var(--saya)" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M${(x + dx * 16 - dy * 5).toFixed(1)} ${(y + dy * 16 + dx * 5).toFixed(1)} L${(x + dx * 16 + dy * 5).toFixed(1)} ${(y + dy * 16 - dx * 5).toFixed(1)}" stroke="var(--ink)" stroke-width="3.5" stroke-linecap="round"/>`;
};

const scarfBehind = (x: number, y: number) =>
  `<path class="scarf" d="M${x - 6} ${y - 2} C${x - 22} ${y - 10} ${x - 32} ${y - 2} ${x - 46} ${y - 12} C${x - 38} ${y + 4} ${x - 26} ${y + 4} ${x - 6} ${y + 5} Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.5"/>`;

/** Back pack in torso space: origin at the neck, +y down the spine, -x is the back. */
const PACK_ART: Record<Exclude<Pack, "none">, string> = {
  kago: `<path d="M-7 4 L-14 6 M-7 26 L-14 25" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/>
    <path d="M-12 0 L-34 0 L-30 32 L-15 32 Z" fill="var(--straw)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>
    <path d="M-13 9 H-33 M-14 17 H-32 M-14.5 25 H-31 M-23 0 V32" stroke="var(--straw-shade)" stroke-width="1.2"/>
    <path d="M-11 0 H-35" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>
    <path d="M-12 0 H-34" stroke="var(--straw)" stroke-width="2" stroke-linecap="round"/>
    <path d="M-16 -2 l2 -10 M-23 -2 l-1 -12 M-30 -2 l-4 -8" stroke="var(--straw-shade)" stroke-width="2.2" stroke-linecap="round"/>`,
  bundle: `<rect x="-28" y="-6" width="16" height="32" rx="8" fill="var(--straw)" stroke="var(--ink)" stroke-width="2"/>
    <path d="M-24 0 v20 M-20 -2 v24 M-16 0 v20" stroke="var(--straw-shade)" stroke-width="1"/>
    <path d="M-30 3 h20 M-30 17 h20 M-10 3 L-4 0 M-10 17 L-4 20" stroke="var(--rope)" stroke-width="2.2" stroke-linecap="round"/>`,
};

const packAt = (pack: Pack, s: Skeleton) => {
  if (pack === "none") return "";
  const [nx, ny] = s.neck;
  const [hx, hy] = s.hip;
  const a = (Math.atan2(hy - ny, hx - nx) * 180) / Math.PI - 90;
  return `<g transform="translate(${nx} ${ny}) rotate(${a.toFixed(1)})">${PACK_ART[pack]}</g>`;
};

/** A tekkō forearm guard on the segment a→b (near the hand). */
const guard = (a: P, b: P) => {
  const p = (t: number) => `${(a[0] + (b[0] - a[0]) * t).toFixed(1)} ${(a[1] + (b[1] - a[1]) * t).toFixed(1)}`;
  return `<path d="M${p(0.45)} L${p(0.85)}" stroke="var(--ink)" stroke-width="12" stroke-linecap="butt"/>
    <path d="M${p(0.47)} L${p(0.83)}" stroke="var(--guard)" stroke-width="9" stroke-linecap="butt"/>
    <path d="M${p(0.6)} L${p(0.7)}" stroke="var(--steel-shade)" stroke-width="9" stroke-linecap="butt"/>`;
};

/** Heads with the hat knocked off, for the "hat" defeat reaction. */
const HATLESS: Partial<Record<Headgear, (x: number, y: number, r: number) => string>> = { kasa: kasaFace, fedora: fedoraFace };
const HATS: Partial<Record<Headgear, (x: number, y: number, r: number) => string>> = { kasa: kasaHat, fedora: fedoraHat };

/** What flies loose from the launched Enemy, drawn around its head at (x, y) in the right-facing pose. */
function lostGear(v: NinjaLook, x: number, y: number, r: number): string {
  switch (defeatReaction(v)) {
    case "hat":
      return `<g class="lost" transform="translate(${-r * 0.6} ${-r * 2.4}) rotate(-38 ${x} ${y})">${HATS[v.headgear]!(x, y, r)}</g>`;
    case "headband": {
      const bx = x - r * 1.8;
      const b = y - r * 1.9;
      return `<path class="lost" d="M${bx} ${b} q${r * 0.6} -${r * 0.5} ${r * 1.2} 0 t${r * 1.2} 0 M${bx} ${b} q-${r * 0.5} ${r * 0.2} -${r * 0.9} ${r * 0.7} M${bx} ${b} q-${r * 0.6} -${r * 0.1} -${r} ${r * 0.1}" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/>
      <path class="lost" d="M${bx} ${b} q${r * 0.6} -${r * 0.5} ${r * 1.2} 0 t${r * 1.2} 0 M${bx} ${b} q-${r * 0.5} ${r * 0.2} -${r * 0.9} ${r * 0.7} M${bx} ${b} q-${r * 0.6} -${r * 0.1} -${r} ${r * 0.1}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round"/>`;
    }
    case "mask":
      return `<path class="lost" d="M${x + r * 0.9} ${y - r * 1.4} l${r * 1.2} -${r * 0.3} l${r * 0.1} ${r * 0.6} q-${r * 0.5} ${r * 0.6} -${r * 1.2} ${r * 0.5} z" fill="var(--top)" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round"/>`;
    default:
      return "";
  }
}

/** Straw spilling out of a basket or a burst bundle (torso space, like PACK_ART). */
const SPILL: Record<Exclude<Pack, "none">, string> = {
  kago: `<g class="spill" stroke="var(--straw)" stroke-width="2.2" stroke-linecap="round">
    <path d="M-15 -6 l3 -9 M-21 -8 l-2 -12 M-27 -7 l-6 -9 M-33 -4 l-9 -4 M-19 -24 l4 -5 M-30 -22 l-3 -6 M-38 -14 l-6 -2"/>
    <path d="M-24 -30 l2 -4 M-12 -20 l5 -3" stroke="var(--straw-shade)"/></g>`,
  bundle: `<g class="spill" stroke="var(--straw)" stroke-width="2" stroke-linecap="round">
    <path d="M-20 -6 l-2 -14 M-16 -6 l4 -12 M-24 -6 l-8 -10 M-14 -4 l9 -6 M-27 -3 l-12 -3 M-22 -24 l-2 -6 M-10 -18 l5 -4"/>
    <path d="M-30 3 l-6 -4 M-10 3 l5 -5" stroke="var(--rope)" stroke-width="2.2"/></g>`,
};

/** A polite exit: the launched Enemy folds into a bow (お辞儀 ojigi). Right-facing, like ENEMY_POSES. */
const BOW: Skeleton = {
  head: [92, 84], neck: [80, 76], hip: [56, 96],
  armF: [[80, 78], [82, 96], [84, 112]], armB: [[78, 78], [78, 96], [78, 110]],
  legF: [[58, 96], [62, 126], [64, 154]], legB: [[54, 96], [50, 126], [46, 154]],
};

const SASH_FILL: Record<Sash, string> = { accent: "var(--accent)", white: "#e8e2d2", straw: "var(--straw)" };

/** The launched frame: the look's defeat reaction (hat flies, straw spills, cloth tears loose, or a bow). */
function launchedBuild(v: NinjaLook): Build {
  const base = baseBuild(v);
  const reaction = defeatReaction(v);
  return {
    ...base,
    behind: (s) => `${base.behind!(s)}${reaction === "spill" && v.pack !== "none" ? spillAt(v.pack, s) : ""}`,
    head: (s, r) => {
      const [x, y] = s.head;
      const head = reaction === "hat" ? HATLESS[v.headgear]!(x, y, r) : base.head(s, r);
      return head + lostGear(v, x, y, r);
    },
  };
}

const spillAt = (pack: Exclude<Pack, "none">, s: Skeleton) => {
  const [nx, ny] = s.neck;
  const [hx, hy] = s.hip;
  const a = (Math.atan2(hy - ny, hx - nx) * 180) / Math.PI - 90;
  return `<g transform="translate(${nx} ${ny}) rotate(${a.toFixed(1)})">${SPILL[pack]}</g>`;
};

function baseBuild(v: NinjaLook): Build {
  return {
    torso: 18,
    arm: 9,
    leg: 11,
    headR: 13,
    belt: SASH_FILL[v.sash],
    hand: v.sleeveless ? "var(--skin)" : "var(--top-shade)",
    armF: v.sleeveless ? ["var(--skin)", "var(--skin-shade)"] : undefined,
    armB: v.sleeveless ? ["var(--skin-shade)", "var(--ink)"] : undefined,
    behind: (s) => {
      const [x, y] = s.head;
      const [nx, ny] = s.neck;
      const [hx, hy] = s.hip;
      const l = Math.hypot(hx - nx, hy - ny) || 1;
      // Hilt sticks up behind the head; the scabbard runs down the back past the hip.
      const ax = (hx - nx) / l;
      const ay = (hy - ny) / l;
      const sx = nx - ay * 19 - ax * 18;
      const sy = ny + ax * 19 - ay * 18;
      const ex = hx - ay * 6 + ax * 10;
      const ey = hy + ax * 6 + ay * 10;
      const kl = Math.hypot(ex - sx, ey - sy) || 1;
      const katana = v.katana ? katanaBack(sx, sy, (ex - sx) / kl, (ey - sy) / kl) : "";
      return `${katana}${v.katana ? "" : packAt(v.pack, s)}${v.scarf ? scarfBehind(x, y) : ""}`;
    },
    head: ({ head: [x, y] }, r) => HEADS[v.headgear](x, y, r),
    front: (s) => {
      const f = s.armF;
      const g = v.guards ? guard(f[f.length - 2]!, last(f)) : "";
      return `${g}${v.katana ? "" : kunai(v, s, 10)}`;
    },
  };
}

function ninjaStance(v: NinjaLook): string {
  const [armF, armFShade] = v.sleeveless ? ["var(--skin)", "var(--skin-shade)"] : ["var(--top)", "var(--top-shade)"];
  const armB = v.sleeveless ? "var(--skin-shade)" : "var(--top-shade)";
  const hand = v.sleeveless ? "var(--skin)" : "var(--top-shade)";
  return `
  <ellipse cx="62" cy="157" rx="40" ry="3" fill="var(--ink)" opacity=".45"/>
  ${v.katana ? katanaBack(92, 8, -0.45, 0.89) : ""}
  ${v.katana || v.pack === "none" ? "" : `<g transform="translate(64 44) scale(-1 1)">${PACK_ART[v.pack]}</g>`}
  ${v.scarf ? `<path class="scarf" d="M70 26 C86 18 98 26 114 14 C106 30 94 30 74 34 Z" fill="var(--accent)" stroke="var(--ink)" stroke-width="1.5"/>` : ""}
  <g ${CAP}>
    ${limb([[56, 92], [40, 120], [30, 154]], 11, "var(--bottom-shade)", "var(--ink)")}
    ${limb([[54, 52], [34, 62], [16, 58]], 9, armB, "var(--ink)")}
  </g>
  <path d="M50 44 h26 l6 48 h-36 z" fill="var(--top)" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>
  <path d="M64 44 h12 l6 48 h-18 z" fill="var(--top-shade)"/>
  <path d="M52 46 l14 16 l10 -16" fill="none" stroke="var(--ink)" stroke-width="2"/>
  <g ${CAP}>
    ${limb([[72, 92], [92, 118], [104, 154]], 11, "var(--bottom)", "var(--bottom-shade)")}
    ${limb([[74, 52], [92, 40], [100, 22]], 9, armF, armFShade)}
  </g>
  <rect x="47" y="77" width="36" height="6" rx="1.5" fill="${SASH_FILL[v.sash]}" stroke="var(--ink)" stroke-width="1.5"/>
  <path d="M52 83 l-3 10 m6 -10 l1 9" stroke="${SASH_FILL[v.sash]}" stroke-width="2.6" stroke-linecap="round"/>
  ${v.guards ? guard([92, 40], [100, 22]) + guard([34, 62], [16, 58]) : ""}
  ${dot([30, 155], 5, "var(--ink)")}${dot([104, 155], 5, "var(--ink)")}
  ${dot([16, 58], 4.5, hand)}${dot([100, 22], 4.5, hand)}
  ${v.katana ? "" : `${weaponAt(v, 16, 58, -0.97, -0.22, 9)}${weaponAt(v, 100, 22, 0.22, -0.97, 9)}`}
  <g transform="translate(124 0) scale(-1 1)">${HEADS[v.headgear](62, 28, 14)}</g>`;
}

// Every pose of a look is drawn once; later Enemies with the same look reuse the markup.
const cache = new Map<string, string>();

/** A Dependency Hell Clan ninja. Faces left. Without a look it is the classic hooded ninja. */
export function ninjaSvg(look: NinjaLook = CLASSIC_LOOK): string {
  const key = JSON.stringify(look);
  let svg = cache.get(key);
  if (svg === undefined) {
    const build = baseBuild(look);
    const reaction = defeatReaction(look);
    const action = Object.entries(ENEMY_POSES)
      .map(([name, s]) =>
        name === "launched"
          ? pose(name, skeleton(reaction === "bow" ? BOW : s, launchedBuild(look)), false, 120)
          : pose(name, skeleton(s, build), false, 120),
      )
      .join("");
    const idle = idleRates(look);
    svg = `<svg class="sil ninja pal-${look.palette}" data-defeat="${reaction}" style="--breathe:${idle.breathe.toFixed(2)}s;--blink:${idle.blink.toFixed(2)}s" viewBox="0 0 120 160" aria-hidden="true">${pose("stance", ninjaStance(look), true)}${action}</svg>`;
    cache.set(key, svg);
  }
  return svg;
}
