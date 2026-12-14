import type { RunResult } from "../game/run.ts";

export const GAME_TITLE = "RPM-FU!! 依存地獄の拳";

export function shareText(result: Pick<RunResult, "rank" | "maxCombo" | "score">, url: string): string {
  const { rank } = result;
  return `${rank.letter}-RANK: ${rank.title}!! ${result.maxCombo} 連撃 | ${result.score} pts — ${GAME_TITLE} ${url}`;
}

/** The page URL without query or hash. */
export function gameUrl(): string {
  return location.origin + location.pathname;
}

export type ShareOutcome = "shared" | "copied" | "failed" | "cancelled";

/** Web Share API, then clipboard, then a legacy copy. */
export async function share(text: string): Promise<ShareOutcome> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return legacyCopy(text) ? "copied" : "failed";
  }
}

function legacyCopy(text: string): boolean {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.append(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
