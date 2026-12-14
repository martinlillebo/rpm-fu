import { DISTRO_LABEL, allSchools, distroOutput, getCapture } from "../../content/index.ts";
import type { SchoolsChallenge } from "../../content/types.ts";
import { h } from "../dom.ts";

const SHOWN_LINES = 6;

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

function both(c: SchoolsChallenge): HTMLElement {
  const cmd = getCapture(c.capture)?.command ?? "";
  return h(
    "div",
    { class: "term" },
    h("div", { class: "term-cmd" }, h("span", { class: "ps1", text: "# " }), cmd),
    ...(["fedora", "alma"] as const).flatMap((d) => [
      h("div", { class: "term-label", text: DISTRO_LABEL[d] }),
      h("pre", { class: "term-out", attrs: { tabindex: "0" }, text: distroOutput(c.capture, d) || "(no output)" }),
      h("div", { class: "term-exit", text: `exit ${getCapture(c.capture)![d].exitCode}` }),
    ]),
  );
}

/** Two schools (二つの流派 futatsu no ryūha): where Fedora and AlmaLinux differ (ADR 0006). Never part of a Run. */
export function buildSchools(onBack: () => void): HTMLElement {
  const root = h("section", { class: "screen collection schools", attrs: { "aria-label": "Two schools" } });
  const deck = shuffled(allSchools());
  let i = 0;
  let correct = 0;

  const show = () => {
    const c = deck[i];
    const header = h("h1", { class: "haiboku" }, h("span", { class: "kanji", text: "二つの流派" }), h("small", { text: "futatsu no ryūha · TWO SCHOOLS" }));
    const back = h("button", { class: "btn retry back", attrs: { type: "button" }, on: { click: onBack } }, "BACK ", h("small", { text: "ESC" }));
    if (!c) {
      root.replaceChildren(
        header,
        h("p", { class: "mode-result", text: `${correct} / ${deck.length} 正解 seikai` }),
        h("p", { class: "collection-sum", text: "Normal Runs only teach what holds on both schools." }),
        h("div", { class: "actions" }, back),
      );
      return;
    }
    const cmd = getCapture(c.capture)?.command ?? "";
    const shown = c.shown
      ? h(
          "div",
          { class: "term" },
          h("div", { class: "term-cmd" }, h("span", { class: "ps1", text: "# " }), cmd),
          h("pre", { class: "term-out", attrs: { tabindex: "0" }, text: distroOutput(c.capture, c.shown).split("\n").slice(0, SHOWN_LINES).join("\n") }),
        )
      : null;
    const result = h("div", { class: "mode-log" });
    const options = shuffled([c.answer, ...c.decoys]);
    const buttons = options.map((o) =>
      h(
        "button",
        {
          class: "title-btn",
          attrs: { type: "button" },
          on: {
            click: () => {
              const ok = o === c.answer;
              if (ok) correct++;
              for (const b of buttons) {
                b.disabled = true;
                if (b.textContent === c.answer) b.classList.add("right");
              }
              if (!ok) buttons[options.indexOf(o)]!.classList.add("wrong");
              result.replaceChildren(
                h("p", { class: `mode-finding${ok ? "" : " wrong"}`, text: `${ok ? "✔ 正解 seikai" : "✘ 不正解 fuseikai"} · ${c.explanation}` }),
                both(c),
                h("button", { class: "btn retry", attrs: { type: "button" }, on: { click: () => (i++, show()) } }, "NEXT"),
              );
            },
          },
        },
        o,
      ),
    );
    root.replaceChildren(
      header,
      h("p", { class: "collection-sum", text: `${i + 1} / ${deck.length} · Fedora (dnf5 · rpm 6) vs AlmaLinux (dnf4 · rpm 4)` }),
      ...(shown ? [shown] : []),
      h("p", { class: "mode-prompt", text: c.prompt }),
      h("div", { class: "mode-options" }, ...buttons),
      result,
      h("div", { class: "actions" }, back),
    );
    root.scrollTop = 0;
  };

  show();
  return root;
}
