import { reducedMotion } from "../fx/motion.ts";
import { bossSvg, senseiSvg, type BossKind } from "./characters.ts";
import { h } from "./dom.ts";
import { tuxSvg } from "./tux.ts";

export interface VsName {
  en: string;
  ja: string;
  romaji: string;
  /** The Boss outline billed under this name; Incidents have none. */
  boss?: BossKind;
}

/** Boss billing names for the VS card, in English, Japanese and Hepburn romaji. Cosmetic only. */
export const BOSS_NAMES: readonly VsName[] = [
  { boss: "shogun", en: "Header Shōgun", ja: "ヘッダー将軍", romaji: "heddā shōgun" },
  { boss: "oni", en: "Dependency Oni", ja: "依存の鬼", romaji: "izon no oni" },
  { boss: "ghost", en: "Changelog Ghost", ja: "変更履歴の亡霊", romaji: "henkō rireki no bōrei" },
  { boss: "dragon", en: "Ledger Dragon", ja: "台帳の竜", romaji: "daichō no ryū" },
  { boss: "daimyo", en: "Signature Daimyō", ja: "署名大名", romaji: "shomei daimyō" },
  { boss: "tengu", en: "Repository Tengu", ja: "倉庫の天狗", romaji: "sōko no tengu" },
];

/** The name billed for the `n`th Boss of a Run (0-based), starting at `offset` in the roster. */
export function bossName(n: number, offset = 0): VsName {
  const len = BOSS_NAMES.length;
  return BOSS_NAMES[(((n + offset) % len) + len) % len]!;
}

export const VS_MS = 1200;
const CALM_MS = 900;

/** The versus card before a Boss or Incident: Sensei vs Boss. Skippable by tap or key. */
export class VsCard {
  readonly #root: HTMLElement;

  constructor(root: HTMLElement) {
    this.#root = root;
  }

  /** Resolves when the card is gone (timeout or skip). */
  show(opponent: VsName & { tag: string }, tux: boolean): Promise<void> {
    const calm = reducedMotion();
    const card = h(
      "div",
      { class: `vs-card${calm ? " calm" : ""}`, attrs: { role: "status", "aria-label": `Sensei versus ${opponent.en}` } },
      h(
        "div",
        { class: "vs-side vs-left" },
        h("div", { class: `fighter sensei${tux ? " tux-look" : ""}`, attrs: { "aria-hidden": "true" } }, h("div", { class: "body", html: tux ? tuxSvg() : senseiSvg() })),
        h("p", { class: "vs-name" }, h("span", { class: "vs-ja", text: "先生" }), h("span", { class: "vs-en", text: "SENSEI" })),
      ),
      h("div", { class: "vs-mark", attrs: { "aria-hidden": "true" }, text: "VS" }),
      h(
        "div",
        { class: "vs-side vs-right" },
        h("div", { class: "fighter enemy boss", attrs: { "aria-hidden": "true", style: "--accent:#ff2e4d" } }, h("div", { class: "body", html: bossSvg(opponent.boss) })),
        h(
          "p",
          { class: "vs-name" },
          h("span", { class: "vs-tag", text: opponent.tag }),
          h("span", { class: "vs-ja", text: opponent.ja }),
          opponent.romaji ? h("span", { class: "vs-romaji", text: opponent.romaji }) : null,
          h("span", { class: "vs-en", text: opponent.en.toUpperCase() }),
        ),
      ),
      h("p", { class: "vs-skip", text: "TAP TO SKIP" }),
    );
    this.#root.append(card);
    return new Promise<void>((done) => {
      const finish = (): void => {
        clearTimeout(timer);
        card.removeEventListener("pointerdown", finish);
        document.removeEventListener("keydown", onKey, true);
        card.remove();
        done();
      };
      const onKey = (e: KeyboardEvent): void => {
        e.preventDefault();
        e.stopPropagation();
        finish();
      };
      const timer = window.setTimeout(finish, calm ? CALM_MS : VS_MS);
      card.addEventListener("pointerdown", finish);
      document.addEventListener("keydown", onKey, true);
    });
  }
}
