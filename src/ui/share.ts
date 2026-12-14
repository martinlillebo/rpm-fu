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

export type ShareOutcome = "shared" | "downloaded" | "copied" | "failed" | "cancelled";

export const CARD_SIZE = 1080;
export const CARD_FILENAME = "rpm-fu-score.png";

const DISPLAY = `"Dela Gothic One", "Hiragino Sans", "Noto Sans JP", "Arial Black", sans-serif`;
const MONO = `"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`;

export interface CardLine {
  text: string;
  /** Canvas font shorthand. */
  font: string;
  color: string;
  /** Baseline, centred horizontally. */
  y: number;
}

type CardResult = Pick<RunResult, "rank" | "maxCombo" | "score" | "bossesDefeated">;

/** Everything drawn on the Share card, top to bottom. */
export function cardLines(result: CardResult, url: string): CardLine[] {
  const { rank } = result;
  const [name, sub] = GAME_TITLE.split(" ");
  return [
    { text: name!, font: `96px ${DISPLAY}`, color: "#ff2e4d", y: 150 },
    { text: sub ?? "", font: `44px ${DISPLAY}`, color: "#ffcc33", y: 215 },
    { text: rank.letter, font: `300px ${DISPLAY}`, color: "#ffcc33", y: 530 },
    { text: rank.title, font: `64px ${DISPLAY}`, color: "#f7f1e3", y: 625 },
    { text: rank.romaji, font: `32px ${MONO}`, color: "#b9adc9", y: 672 },
    { text: `${result.score} pts`, font: `bold 72px ${MONO}`, color: "#f7f1e3", y: 790 },
    { text: `MAX 連撃 ${result.maxCombo}  ·  強敵 ${result.bossesDefeated}`, font: `40px ${MONO}`, color: "#3be8ff", y: 860 },
    { text: url.replace(/^https?:\/\//, ""), font: `30px ${MONO}`, color: "#b9adc9", y: 1000 },
  ];
}

/** Draws the 1080×1080 Share card once fonts are ready; null if canvas is unavailable. */
export async function renderCard(result: CardResult, url: string): Promise<Blob | null> {
  const lines = cardLines(result, url);
  try {
    await Promise.all([document.fonts.load(`40px ${DISPLAY}`, GAME_TITLE), document.fonts.load(`40px ${MONO}`, "0")]);
  } catch {
    // Fall back to whatever is available.
  }
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = CARD_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const bg = ctx.createRadialGradient(540, 420, 40, 540, 420, 760);
  bg.addColorStop(0, "#2a0f2e");
  bg.addColorStop(1, "#0d0814");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);
  ctx.strokeStyle = "#ff2e4d";
  ctx.lineWidth = 12;
  ctx.strokeRect(24, 24, CARD_SIZE - 48, CARD_SIZE - 48);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, CARD_SIZE / 2, line.y, CARD_SIZE - 120);
  }
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

/** Share card as a file, then a download, then the text share. */
export async function shareRun(result: CardResult, url: string): Promise<ShareOutcome> {
  const text = shareText(result, url);
  let blob: Blob | null = null;
  try {
    blob = await renderCard(result, url);
  } catch {
    blob = null;
  }
  if (blob) {
    const file = new File([blob], CARD_FILENAME, { type: "image/png" });
    if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], text });
        return "shared";
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      }
    }
    if (download(blob)) return "downloaded";
  }
  return share(text);
}

function download(blob: Blob): boolean {
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = CARD_FILENAME;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  } catch {
    return false;
  }
}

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
