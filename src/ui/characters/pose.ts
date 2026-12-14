// Pose contract: a character is one <svg> holding every pose as a <g class="pose" data-pose>, drawn once.
// `setPose()` shows one at a time (hard cut) by hiding the previous group and showing the next.

/** Wrap a pose body; hidden unless `visible`, optionally mirrored to face left. */
export function pose(name: string, body: string, visible = false, mirrorWidth = 0): string {
  const flip = mirrorWidth ? ` transform="translate(${mirrorWidth} 0) scale(-1 1)"` : "";
  return `<g class="pose" data-pose="${name}"${visible ? "" : ` style="display:none"`}${flip}>${body}</g>`;
}

interface Poses {
  groups: Map<string, SVGGElement>;
  shown: SVGGElement | undefined;
}

// Keyed by the <svg>, so replacing a fighter's art starts a fresh index.
const indexed = new WeakMap<Element, Poses>();

function posesOf(fighter: Element): Poses | null {
  const svg = fighter.querySelector("svg") ?? fighter;
  let p = indexed.get(svg);
  if (!p) {
    const groups = new Map<string, SVGGElement>();
    let shown: SVGGElement | undefined;
    for (const g of fighter.querySelectorAll<SVGGElement>(".pose")) {
      groups.set(g.dataset.pose!, g);
      if (g.style.display !== "none") shown = g;
    }
    if (groups.size === 0) return null;
    p = { groups, shown };
    indexed.set(svg, p);
  }
  return p;
}

/** Show one pose of a character; falls back to "stance" if it has no such pose. */
export function setPose(fighter: Element, name: string): void {
  const p = posesOf(fighter);
  if (!p) return;
  const next = p.groups.get(name) ?? p.groups.get("stance");
  if (next === p.shown) return;
  if (p.shown) p.shown.style.display = "none";
  if (next) next.style.display = "";
  p.shown = next;
}
