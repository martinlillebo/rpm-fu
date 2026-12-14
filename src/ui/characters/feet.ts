import { CAP, type P } from "./skeleton.ts";

/** A bare foot on a straw zōri at `ankle`; `d` is the leg direction, the toe points 90° from it (forward). */
export function sandal([ax, ay]: P, [dx, dy]: P, back: boolean): string {
  const fx = dy, fy = -dx;
  const at = (t: number, n: number) => `${(ax + fx * t + dx * n).toFixed(1)} ${(ay + fy * t + dy * n).toFixed(1)}`;
  const skin = back ? "var(--skin-shade)" : "var(--skin)";
  const sole = back ? "var(--straw-shade)" : "var(--straw)";
  return `<g ${CAP}>
    <path d="M${at(-3, -0.5)} L${at(11, -0.5)}" stroke="var(--ink)" stroke-width="4.6"/>
    <path d="M${at(-3, -0.5)} L${at(11, -0.5)}" stroke="${sole}" stroke-width="2.2"/>
    <path d="M${at(-1, -4)} L${at(8, -3)}" stroke="var(--ink)" stroke-width="7"/>
    <path d="M${at(-1, -4)} L${at(8, -3)}" stroke="${skin}" stroke-width="4.4"/>
    <path d="M${at(0, -1.5)} L${at(5, -4.5)} L${at(7, -1.5)}" stroke="var(--strap)" stroke-width="1.8"/>
  </g>`;
}
