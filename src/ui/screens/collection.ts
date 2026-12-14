import { TOPIC_LABEL, TOPIC_ORDER, type Challenge, type Topic } from "../../content/index.ts";
import { MASTERY_STREAK, techniqueStatus, type Collection, type TechniqueStatus } from "../../game/collection.ts";
import { h } from "../dom.ts";

const MARK: Record<TechniqueStatus, { mark: string; label: string }> = {
  unseen: { mark: "・", label: "not met yet" },
  missed: { mark: "×", label: "Weak spot" },
  learned: { mark: "○", label: "learned" },
  mastered: { mark: "◎", label: `mastered (${MASTERY_STREAK} in a row)` },
};

/** Technique collection (目録 mokuroku): every Technique, grouped by topic, with its status. */
export function buildCollection(challenges: readonly Challenge[], col: Collection, onBack: () => void): HTMLElement {
  const byTopic = new Map<Topic, string[]>();
  for (const c of challenges) {
    const list = byTopic.get(c.topic) ?? [];
    if (!list.includes(c.technique)) list.push(c.technique);
    byTopic.set(c.topic, list);
  }
  const all = [...new Set(challenges.map((c) => c.technique))];
  const count = (s: TechniqueStatus) => all.filter((t) => statusOf(col, t) === s).length;
  const learned = count("learned") + count("mastered");

  return h(
    "section",
    { class: "screen collection", attrs: { "aria-label": "Technique collection" } },
    h("h1", { class: "haiboku" }, h("span", { class: "kanji", text: "目録" }), h("small", { text: "mokuroku · TECHNIQUE COLLECTION" })),
    h(
      "p",
      { class: "collection-sum" },
      h("span", { class: "num", text: `${learned}/${all.length}` }),
      " learned · ",
      h("span", { class: "num", text: String(count("mastered")) }),
      " ◎ mastered · ",
      h("span", { class: "num", text: String(all.filter((t) => col[t]?.weak).length) }),
      " × Weak spots",
    ),
    ...TOPIC_ORDER.filter((t) => byTopic.has(t)).map((t) =>
      h(
        "section",
        { class: "collection-topic" },
        h("h2", { text: `${TOPIC_LABEL[t].ja} ${TOPIC_LABEL[t].en}` }),
        h(
          "ul",
          {},
          ...byTopic.get(t)!.map((tech) => {
            const st = statusOf(col, tech);
            const weak = col[tech]?.weak === true;
            return h(
              "li",
              { class: `waza waza-${st}${weak ? " weak" : ""}`, attrs: { "aria-label": `${tech}: ${MARK[st].label}` } },
              h("span", { class: "waza-mark", text: MARK[st].mark }),
              h("code", { text: tech }),
            );
          }),
        ),
      ),
    ),
    h("p", { class: "keys", text: "◎ mastered · ○ learned · × Weak spot · ・ not met" }),
    h(
      "div",
      { class: "actions" },
      h("button", { class: "btn retry back", attrs: { type: "button" }, on: { click: onBack } }, "BACK ", h("small", { text: "ESC" })),
    ),
  );
}

function statusOf(col: Collection, technique: string): TechniqueStatus {
  return techniqueStatus(col[technique]);
}
