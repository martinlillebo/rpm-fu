import { getExample } from "../content/index.ts";
import { h } from "./dom.ts";

/** The Example for a Technique as a small terminal transcript. Never throws. */
export function renderExample(technique: string): HTMLElement {
  let view;
  try {
    view = getExample(technique);
  } catch {
    view = undefined;
  }
  if (!view) return h("div", { class: "example" }, h("p", { class: "example-note", text: "Example unavailable." }));

  return h(
    "div",
    { class: "example" },
    h("p", { class: "example-note", text: view.note }),
    ...view.runs.map((run) =>
      h(
        "div",
        { class: "term" },
        h("div", { class: "term-cmd" }, h("span", { class: "ps1", text: "$ " }), run.command),
        ...run.outputs.flatMap((o) => [
          o.label ? h("div", { class: "term-label", text: o.label }) : null,
          h("pre", { class: `term-out${o.text ? "" : " empty"}`, attrs: { tabindex: "0" }, text: o.text || "(no output)" }),
          o.exitCode !== 0 ? h("div", { class: "term-exit", text: `exit ${o.exitCode}` }) : null,
        ]),
      ),
    ),
  );
}
