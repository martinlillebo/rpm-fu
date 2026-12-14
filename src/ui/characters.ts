// Inline SVG silhouettes. Limbs are stroked polylines so poses stay easy to tweak.
// Colours come from CSS: `color` is the silhouette, `--accent` the glowing details.

const LIMB = `fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"`;

/** The Sensei: hakama, crossed arms, topknot and beard. Faces right. */
export function senseiSvg(): string {
  return `<svg class="sil" viewBox="0 0 100 160" aria-hidden="true">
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
  <path d="M58 22 h6" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;
}

/** A Dependency Hell Clan ninja in a fighting stance. Faces left. */
export function ninjaSvg(): string {
  return `<svg class="sil" viewBox="0 0 120 160" aria-hidden="true">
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
  <path d="M100 22 l3 -14 l3 10 z" fill="#d9e2ec"/>
</svg>`;
}

/** The Boss (強敵): bigger, horned helmet, cape and a raised katana. Faces left. */
export function bossSvg(): string {
  return `<svg class="sil" viewBox="0 0 140 170" aria-hidden="true">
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
  <rect x="50" y="90" width="44" height="6" fill="var(--gold)"/>
</svg>`;
}

/** Accent colours for regular Enemies. */
export const NINJA_COLOURS = ["#ff3b5c", "#3be8ff", "#a6ff3b", "#c27bff", "#ff9f1c"] as const;
