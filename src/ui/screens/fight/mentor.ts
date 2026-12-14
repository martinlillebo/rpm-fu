import { setPose } from "../../characters.ts";
import { h, replay } from "../../dom.ts";
import { tuxSvg } from "../../tux.ts";

export interface MentorHint {
  technique?: string;
  text: string;
}

/** The Tux Mentor overlay on the stage: the penguin bows and drops a free hint. */
export class TuxMentor {
  readonly el = h("div", { class: "mentor", attrs: { role: "status" } });

  hide(): void {
    this.el.classList.remove("show");
  }

  /**
   * Resolves after a tap or a reading time: at least `ms`, plus about 70ms per character (about 170 words a minute).
   * Taps in the first moments are ignored, so the tap that answered the Boss cannot dismiss it unread.
   */
  async show(hint: MentorHint, ms: number): Promise<void> {
    const chars = hint.text.length + (hint.technique?.length ?? 0);
    const readMs = Math.max(ms, 1500 + chars * 70);
    const shownAt = performance.now();
    this.el.replaceChildren(
      h("div", { class: "fighter mentor-tux tux-look", attrs: { "aria-hidden": "true" }, html: tuxSvg() }),
      h(
        "div",
        { class: "mentor-bubble" },
        h("p", { class: "mentor-name", text: "ペンギン師匠 Pengin-shishō · 礼 rei" }),
        hint.technique ? h("p", {}, "Weak spot: ", h("code", { text: hint.technique })) : null,
        h("p", { text: hint.text }),
        h("p", { class: "mentor-skip", text: "TAP TO CONTINUE" }),
      ),
    );
    setPose(this.el.firstElementChild!, "bow");
    replay(this.el, "show");
    await new Promise<void>((done) => {
      const el = this.el;
      const t = window.setTimeout(finish, readMs);
      function tap(): void {
        if (performance.now() - shownAt > 700) finish();
      }
      function finish(): void {
        clearTimeout(t);
        el.removeEventListener("pointerdown", tap);
        done();
      }
      el.addEventListener("pointerdown", tap);
    });
    this.hide();
  }
}
