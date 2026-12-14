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

  /** Resolves after `ms` or a tap. */
  async show(hint: MentorHint, ms: number): Promise<void> {
    this.el.replaceChildren(
      h("div", { class: "fighter mentor-tux tux-look", attrs: { "aria-hidden": "true" }, html: tuxSvg() }),
      h(
        "div",
        { class: "mentor-bubble" },
        h("p", { class: "mentor-name", text: "ペンギン師匠 Pengin-shishō · 礼 rei" }),
        hint.technique ? h("p", {}, "Weak spot: ", h("code", { text: hint.technique })) : null,
        h("p", { text: hint.text }),
      ),
    );
    setPose(this.el.firstElementChild!, "bow");
    replay(this.el, "show");
    await new Promise<void>((done) => {
      const t = window.setTimeout(finish, ms);
      function finish(): void {
        clearTimeout(t);
        done();
      }
      this.el.addEventListener("pointerdown", finish, { once: true });
    });
    this.hide();
  }
}
