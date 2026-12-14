import { createMusic, type Music, type TrackName } from "../../audio/music.ts";
import type { Sfx } from "../../audio/sfx.ts";
import { h } from "../dom.ts";
import { loadBool, saveBool } from "../storage.ts";

const MUSIC_KEY = "rpm-fu:music";

/** The mute and music buttons, and the music itself, kept in line with both. */
export class SoundControls {
  readonly mute: HTMLButtonElement;
  readonly music: HTMLButtonElement;
  readonly #sfx: Sfx;
  /** The track to restart when a toggle runs, if any (the title theme on the title screen). */
  readonly #toggleTrack: () => TrackName | undefined;
  #player: Music | null = null;
  #musicOn = loadBool(MUSIC_KEY, true);

  constructor(sfx: Sfx, toggleTrack: () => TrackName | undefined) {
    this.#sfx = sfx;
    this.#toggleTrack = toggleTrack;
    this.mute = h("button", {
      class: "mute",
      attrs: { type: "button" },
      on: {
        click: (e) => {
          e.stopPropagation();
          this.toggleMute();
        },
      },
    });
    this.#renderMute();
    this.music = h("button", {
      class: "mute music",
      attrs: { type: "button" },
      on: {
        click: (e) => {
          e.stopPropagation();
          this.toggleMusic();
        },
      },
    });
    this.#renderMusic();
  }

  toggleMute(): void {
    this.#sfx.unlock();
    this.#sfx.setMuted(!this.#sfx.muted);
    this.#renderMute();
    this.sync(this.#toggleTrack());
  }

  toggleMusic(): void {
    this.#sfx.unlock();
    this.#musicOn = !this.#musicOn;
    saveBool(MUSIC_KEY, this.#musicOn);
    this.#renderMusic();
    this.sync(this.#toggleTrack());
  }

  /** Creates the music once audio is unlocked, keeps it in line with mute and the music toggle, and switches track. */
  sync(track?: TrackName): void {
    const mixer = this.#sfx.mixer;
    if (!mixer) return;
    if (!this.#player) {
      this.#player = createMusic(mixer.ctx, mixer.input);
      this.#sfx.onLoud = (s) => this.#player?.duck(s);
    }
    this.#player.setEnabled(this.#musicOn && !this.#sfx.muted);
    if (track) this.#player.play(track);
  }

  setIntensity(level: number): void {
    this.#player?.setIntensity(level);
  }

  #renderMute(): void {
    const muted = this.#sfx.muted;
    this.mute.setAttribute("aria-label", muted ? "Unmute sound (M)" : "Mute sound (M)");
    this.mute.setAttribute("aria-pressed", String(muted));
    this.mute.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${
      muted
        ? '<path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
        : '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    }</svg>`;
  }

  #renderMusic(): void {
    const on = this.#musicOn;
    this.music.setAttribute("aria-label", on ? "Music off (B)" : "Music on (B)");
    this.music.setAttribute("aria-pressed", String(!on));
    this.music.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V6l10-2v11" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="17" r="2.5" fill="currentColor"/><circle cx="16.5" cy="15" r="2.5" fill="currentColor"/>${
      on ? "" : '<path d="M4 4l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    }</svg>`;
  }
}
