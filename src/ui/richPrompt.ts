import { h } from "./dom.ts";
import { tokenizePrompt } from "./promptTokens.ts";

/**
 * Prompt text with command fragments in the mono face, "____" as a highlighted slot,
 * and digits in the mono face too (Dela Gothic's 0 reads as O).
 */
export function richPrompt(text: string): HTMLElement {
  const el = h("span", { class: "rich" });
  for (const t of tokenizePrompt(text)) {
    if (t.kind === "blank") {
      el.append(h("span", { class: "blank", text: "?", attrs: { "aria-label": "blank" } }));
    } else if (t.kind === "code") {
      // Keep surrounding spaces outside the highlighted box.
      const [, lead = "", core = "", trail = ""] = t.text.match(/^(\s*)(.*?)(\s*)$/s) ?? [];
      el.append(lead, h("code", { class: "cmd", text: core }), trail);
    } else {
      for (const part of t.text.split(/(\d+)/)) {
        if (/^\d+$/.test(part)) el.append(h("span", { class: "num", text: part }));
        else if (part) el.append(part);
      }
    }
  }
  return el;
}
