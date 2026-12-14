import { allDiagnoses, captureRun, getCapture } from "../../content/index.ts";
import type { Diagnosis } from "../../content/types.ts";
import { h } from "../dom.ts";

/** A wrong command costs a Hit and this much time (ADR 0005). */
export const DIAGNOSIS_PENALTY_MS = 15_000;
export const DIAGNOSIS_HITS = 3;

function terminal(captureId: string): HTMLElement {
  const run = captureRun(captureId);
  return h(
    "div",
    { class: "term" },
    h("div", { class: "term-cmd" }, h("span", { class: "ps1", text: "# " }), run.command),
    ...run.outputs.flatMap((o) => [
      o.label ? h("div", { class: "term-label", text: o.label }) : null,
      h("pre", { class: `term-out${o.text ? "" : " empty"}`, attrs: { tabindex: "0" }, text: o.text || "(no output)" }),
      o.exitCode !== 0 ? h("div", { class: "term-exit", text: `exit ${o.exitCode}` }) : null,
    ]),
  );
}

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Diagnosis (診断 shindan): pick a symptom, then the commands that lead to its root cause. */
export function buildDiagnosis(onBack: () => void): HTMLElement {
  const root = h("section", { class: "screen collection diagnosis", attrs: { "aria-label": "Diagnosis" } });
  const header = h("h1", { class: "haiboku" }, h("span", { class: "kanji", text: "診断" }), h("small", { text: "shindan · DIAGNOSIS" }));
  const back = h("button", { class: "btn retry back", attrs: { type: "button" }, on: { click: onBack } }, "BACK ", h("small", { text: "ESC" }));

  const menu = () => {
    root.replaceChildren(
      header,
      h("p", { class: "collection-sum", text: "Start from the symptom. Every output is real; a wrong command costs a Hit and 15 s." }),
      h(
        "div",
        { class: "mode-list" },
        ...allDiagnoses().map((d) =>
          h(
            "button",
            { class: "title-btn", attrs: { type: "button" }, on: { click: () => play(d) } },
            h("span", { class: "kanji", text: d.nameJa }),
            ` ${d.name} · ${d.romaji}`,
            h("small", { class: "mode-symptom", text: d.symptom }),
          ),
        ),
      ),
      h("div", { class: "actions" }, back),
    );
    root.scrollTop = 0;
  };

  const play = (d: Diagnosis) => {
    const started = performance.now();
    let penalty = 0;
    let hits = 0;
    const status = h("p", { class: "collection-sum" });
    const log = h("div", { class: "mode-log" });
    const choices = h("div", { class: "mode-options" });
    const showStatus = () => (status.textContent = `HITS ${"●".repeat(hits)}${"○".repeat(DIAGNOSIS_HITS - hits)} · STEP`);
    root.replaceChildren(
      h("h1", { class: "haiboku" }, h("span", { class: "kanji", text: d.nameJa }), h("small", { text: `${d.romaji} · ${d.name}` })),
      h("p", { class: "mode-prompt", text: `症状 shōjō · SYMPTOM: ${d.symptom}` }),
      status,
      log,
      choices,
      h("div", { class: "actions" }, h("button", { class: "btn retry back", attrs: { type: "button" }, on: { click: menu } }, "QUIT ", h("small", { text: "ESC" }))),
    );

    const finish = (solved: boolean) => {
      const secs = Math.round((performance.now() - started + penalty) / 1000);
      choices.replaceChildren(
        h("p", { class: "mode-result", text: solved ? `解決! kaiketsu! · CASE CLOSED in ${secs} s (${hits} Hit${hits === 1 ? "" : "s"})` : "未解決 mikaiketsu · CASE UNSOLVED" }),
        h("p", { class: "mode-finding", text: d.explanation }),
        h("button", { class: "btn retry", attrs: { type: "button" }, on: { click: menu } }, "NEXT CASE"),
      );
    };

    const rootCause = () => {
      showStatus();
      status.textContent += " ROOT CAUSE";
      const r = d.rootCause;
      choices.replaceChildren(
        h("p", { class: "mode-prompt", text: r.prompt }),
        ...shuffled([r.answer, ...r.decoys]).map((o) =>
          h(
            "button",
            {
              class: "title-btn",
              attrs: { type: "button" },
              on: {
                click: (e) => {
                  const btn = e.currentTarget as HTMLButtonElement;
                  if (o === r.answer) return finish(true);
                  btn.disabled = true;
                  btn.classList.add("wrong");
                  hits++;
                  penalty += DIAGNOSIS_PENALTY_MS;
                  showStatus();
                  if (hits >= DIAGNOSIS_HITS) finish(false);
                },
              },
            },
            o,
          ),
        ),
      );
    };

    const step = (i: number) => {
      const s = d.steps[i];
      if (!s) return rootCause();
      showStatus();
      status.textContent += ` ${i + 1}/${d.steps.length}`;
      choices.replaceChildren(
        h("p", { class: "mode-prompt", text: s.prompt }),
        ...shuffled([s.answer, ...s.decoys]).map((id) =>
          h(
            "button",
            {
              class: "title-btn mono",
              attrs: { type: "button" },
              on: {
                click: (e) => {
                  const btn = e.currentTarget as HTMLButtonElement;
                  log.append(terminal(id));
                  if (id === s.answer) {
                    log.append(h("p", { class: "mode-finding", text: `✔ ${s.finding}` }));
                    step(i + 1);
                  } else {
                    btn.disabled = true;
                    btn.classList.add("wrong");
                    log.append(h("p", { class: "mode-finding wrong", text: "✘ Real output, but it does not lead to the cause. −1 Hit, +15 s" }));
                    hits++;
                    penalty += DIAGNOSIS_PENALTY_MS;
                    showStatus();
                    status.textContent += ` ${i + 1}/${d.steps.length}`;
                    if (hits >= DIAGNOSIS_HITS) finish(false);
                  }
                  choices.scrollIntoView({ block: "nearest" });
                },
              },
            },
            getCapture(id)?.command ?? id,
          ),
        ),
      );
    };
    step(0);
    root.scrollTop = 0;
  };

  menu();
  return root;
}
