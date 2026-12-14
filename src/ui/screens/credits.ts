import { h } from "../dom.ts";
import { gnuElderSvg, tuxSvg } from "../tux.ts";

/** Credits (謝辞 shaji): the FOSS dojo honour roll required by ADR 0002. */
export function buildCredits(onBack: () => void): HTMLElement {
  const row = (title: string, ...body: (string | HTMLElement)[]) => h("li", {}, h("b", { text: title }), h("p", {}, ...body));
  return h(
    "section",
    { class: "screen collection credits", attrs: { "aria-label": "Credits" } },
    h("h1", { class: "haiboku" }, h("span", { class: "kanji", text: "謝辞" }), h("small", { text: "shaji · FOSS DOJO HONOUR ROLL" })),
    h(
      "div",
      { class: "credits-cast" },
      h("div", { class: "fighter sensei tux-look" }, h("div", { class: "body", html: tuxSvg() })),
      h("div", { class: "fighter gnu-elder" }, h("div", { class: "body", html: gnuElderSvg() })),
    ),
    h(
      "ul",
      { class: "credits-list" },
      row(
        "Tux",
        "The original Linux penguin by Larry Ewing <lewing@isc.tamu.edu> and The GIMP. Our Tux Mentor (ペンギン師匠 Pengin-shishō) and Tux mode are original drawings inspired by him.",
      ),
      row("GNU", "Our GNU elder (ヌー仙人 Nū-sennin) is an original drawing in honour of the GNU Project and the Free Software Foundation."),
      row("Emacs", "Some Enemies throw a star with purple, e-shaped blades or wield a purple war fan: original designs in honour of GNU Emacs, not its logo."),
      row(
        "NixOS",
        "Some Enemies throw a six-bladed snowflake shuriken. It is adapted from the Nix snowflake logo by Simon Frankau, revised by Tim Cuthbertson, licensed under CC BY 4.0 (creativecommons.org/licenses/by/4.0). Changes: redrawn as a throwing star with a steel hub. Not endorsed by the NixOS project.",
      ),
      row("Vim · Neovim", "Some Enemies carry a sai with a green diamond blade and an engraved V, or a blade in blue and green segments: original designs in honour of Vim and Neovim, not their logos."),
      row("rpm & dnf", "Every command output is a real Capture from Fedora and AlmaLinux. Project names appear as plain text only."),
      row("Fonts", "Dela Gothic One and JetBrains Mono, under the SIL Open Font License."),
    ),
    h(
      "div",
      { class: "actions" },
      h("button", { class: "btn retry back", attrs: { type: "button" }, on: { click: onBack } }, "BACK ", h("small", { text: "ESC" })),
    ),
  );
}
