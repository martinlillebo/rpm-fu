import { h } from "../../dom.ts";
import { tuxSvg } from "../../tux.ts";

/** The stage backdrop: sun, mountains and the courtyard floor. */
export function backdrop(): HTMLElement[] {
  return [h("div", { class: "sun" }), h("div", { class: "mountains" }), h("div", { class: "ground" })];
}

/** The kernel temple behind Incidents: two lantern racks and the penguin statue. Shown by the stage's `temple` class. */
export function temple(): HTMLElement {
  return h(
    "div",
    { class: "temple-props", attrs: { "aria-hidden": "true" } },
    h("div", { class: "lantern rack" }),
    h("div", { class: "statue", html: tuxSvg() }),
    h("div", { class: "lantern rack" }),
  );
}
