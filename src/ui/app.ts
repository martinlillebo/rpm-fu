import { createMusic, type Music, type TrackName } from "../audio/music.ts";
import { intensityForCombo } from "../audio/sequence.ts";
import { Sfx } from "../audio/sfx.ts";
import { allChallenges } from "../content/index.ts";
import { Effects } from "../fx/effects.ts";
import { attackName } from "../game/attackName.ts";
import { Run, type ActiveChallenge, type Outcome, type PlayerAnswer } from "../game/run.ts";
import { comboMultiplier } from "../game/scoring.ts";
import { h, wait } from "./dom.ts";
import { buildOver } from "./screens/over.ts";
import { FightView } from "./screens/fight.ts";
import { buildTitle } from "./screens/title.ts";
import { gameUrl, share, shareText } from "./share.ts";
import { MOVES, type ImpactKind, type Move } from "./choreo.ts";
import { Splash } from "./splash.ts";
import { loadBool, loadHighScore, saveBool, submitHighScore } from "./storage.ts";

type Screen = "title" | "fight" | "over";

const TIMING = {
  hajimeMs: 1000,
  bossIntroMs: 1300,
  /** Minimum hold after a correct answer; the defeat animation usually takes longer. */
  ipponMs: 700,
  bossIpponMs: 1200,
  /** The correct answer stays highlighted this long after a Hit. */
  hitMs: 1300,
  haibokuMs: 1800,
} as const;

const SPARKS = ["#ffcc33", "#ffffff", "#ff2e4d", "#3be8ff"] as const;
const BLOOD = ["#ff2e4d", "#8a0f22", "#ffffff"] as const;
const MUSIC_KEY = "rpm-fu:music";

export class App {
  readonly #root: HTMLElement;
  readonly #sfx = new Sfx();
  readonly #fx: Effects;
  readonly #splash: Splash;
  readonly #toast: HTMLElement;
  readonly #mute: HTMLButtonElement;
  readonly #musicBtn: HTMLButtonElement;
  #music: Music | null = null;
  #musicOn = loadBool(MUSIC_KEY, true);
  readonly #view: FightView;
  #screen: Screen = "title";
  #run: Run | null = null;
  /** Bumped on every new Run so stale async steps can bail out. */
  #gen = 0;
  #inputOpen = false;
  #raf = 0;
  #lastTick = 0;
  #hiddenPaused = false;
  #lastAnswer: PlayerAnswer | null = null;
  #toastTimer = 0;
  #lastMove: Move | null = null;

  constructor(root: HTMLElement, canvas: HTMLCanvasElement, splashRoot: HTMLElement, toast: HTMLElement) {
    this.#root = root;
    this.#fx = new Effects(canvas, root);
    this.#splash = new Splash(splashRoot);
    this.#toast = toast;
    this.#view = new FightView({
      onOption: (i) => this.#answer(i),
      onSwipe: (t) => this.#answer(t),
      onImpact: (x, y, kind) => this.#impact(x, y, kind),
      onDash: (x0, x1, y) => this.#fx.streaks(x0, x1, y),
    });
    this.#mute = h("button", {
      class: "mute",
      attrs: { type: "button" },
      on: {
        click: (e) => {
          e.stopPropagation();
          this.#toggleMute();
        },
      },
    });
    this.#renderMute();
    this.#musicBtn = h("button", {
      class: "mute music",
      attrs: { type: "button" },
      on: {
        click: (e) => {
          e.stopPropagation();
          this.#toggleMusic();
        },
      },
    });
    this.#renderMusic();
    document.addEventListener("keydown", (e) => this.#onKey(e));
    document.addEventListener("visibilitychange", () => this.#onVisibility());
    this.#showTitle();
  }

  #setScreen(screen: Screen, el: HTMLElement): void {
    this.#screen = screen;
    this.#root.dataset.screen = screen;
    this.#root.replaceChildren(el, this.#mute, this.#musicBtn);
  }

  #showTitle(): void {
    this.#setScreen("title", buildTitle(loadHighScore(), () => this.#startRun()));
  }

  #startRun(): void {
    this.#sfx.unlock();
    const gen = ++this.#gen;
    this.#view.reset();
    this.#setScreen("fight", this.#view.el);
    this.#fx.setAmbient(0);
    this.#run = new Run(allChallenges());
    const first = this.#run.start();
    this.#run.pause();
    void this.#present(first, gen, true);
  }

  async #present(a: ActiveChallenge, gen: number, intro = false): Promise<void> {
    const run = this.#run!;
    this.#inputOpen = false;
    this.#lastAnswer = null;
    this.#view.present(a);
    this.#fx.setAmbient(a.isBoss ? 1 : 0);
    this.#syncMusic(a.isBoss ? "boss" : "fight");
    this.#music?.setIntensity(intensityForCombo(run.combo));

    if (intro) {
      this.#sfx.hajime();
      this.#fx.speedLines(600, "#ffffff");
      this.#splash.show({ kind: "hajime", kanji: "始め!", romaji: "hajime!", durationMs: TIMING.hajimeMs });
      await Promise.all([wait(TIMING.hajimeMs - 100), this.#view.entrance(false)]);
    } else if (a.isBoss) {
      run.pause();
      this.#sfx.gong();
      this.#fx.flash("#ff2e4d", 0.45, 260);
      this.#fx.shake(14, 600);
      this.#fx.speedLines(900, "#ff2e4d");
      this.#splash.show({ kind: "boss", kanji: "強敵", romaji: "kyōteki!", note: "A BOSS APPROACHES · READ THE SCROLL", durationMs: TIMING.bossIntroMs });
      await Promise.all([wait(TIMING.bossIntroMs - 100), this.#view.entrance(true)]);
    } else {
      // The countdown waits until the new Enemy has landed.
      run.pause();
      this.#sfx.whoosh();
      await this.#view.entrance(false);
    }
    if (gen !== this.#gen) return;

    if (document.hidden) {
      run.pause();
      this.#hiddenPaused = true;
    } else {
      run.resume();
    }
    this.#inputOpen = true;
    this.#view.enableInput(true);
    this.#lastTick = 0;
    this.#loop(gen);
  }

  #loop(gen: number): void {
    cancelAnimationFrame(this.#raf);
    const step = () => {
      const run = this.#run;
      if (gen !== this.#gen || !run || run.phase !== "challenge" || !this.#inputOpen) return;
      const cur = run.current!;
      const remaining = run.remainingMs();
      this.#view.setTimer(remaining / cur.timeLimitMs, remaining);
      const sec = Math.ceil(remaining / 1000);
      if (sec <= 3 && sec > 0 && sec !== this.#lastTick && !run.paused) {
        this.#lastTick = sec;
        this.#sfx.tick();
      }
      const timeout = run.checkTimeout();
      if (timeout) {
        void this.#resolve(timeout, gen);
        return;
      }
      this.#raf = requestAnimationFrame(step);
    };
    this.#raf = requestAnimationFrame(step);
  }

  #answer(answer: PlayerAnswer): void {
    const run = this.#run;
    if (!this.#inputOpen || !run || run.phase !== "challenge" || run.paused) return;
    this.#lastAnswer = answer;
    void this.#resolve(run.answer(answer), this.#gen);
  }

  async #resolve(o: Outcome, gen: number): Promise<void> {
    const run = this.#run!;
    const active = run.current!;
    this.#inputOpen = false;
    cancelAnimationFrame(this.#raf);
    this.#view.enableInput(false);
    this.#view.showResult(o.timedOut ? null : this.#lastAnswer, o.correctAnswer, o.correct);
    if (!o.correct) this.#view.setTimer(o.timedOut ? 0 : run.remainingMs() / active.timeLimitMs, o.timedOut ? 0 : run.remainingMs());

    if (o.correct) await this.#ippon(o, active);
    else await this.#hit(o);
    if (gen !== this.#gen) return;

    if (o.runOver) await this.#haiboku(gen);
    else void this.#present(run.next(), gen);
  }

  async #ippon(o: Outcome, a: ActiveChallenge): Promise<void> {
    const c = a.challenge;
    // Impact effects and the punch sound fire from the choreography when blows land.
    const moves = MOVES.filter((m) => m !== this.#lastMove);
    const move = moves[Math.floor(Math.random() * moves.length)]!;
    this.#lastMove = move;
    const fight = this.#view.defeatEnemy(move, a.isBoss);
    this.#sfx.ippon();
    if (o.combo >= 2) this.#sfx.comboSting(o.combo);
    this.#view.setScore(o.score);
    this.#view.setCombo(o.combo, comboMultiplier(o.combo));
    if (o.breakdown) this.#view.popPoints(o.breakdown.points);

    const name = attackName(c.technique, c.topic, Math.random, a.isBoss);
    const ms = a.isBoss ? TIMING.bossIpponMs : TIMING.ipponMs;
    const note = `${name.romaji} · ${name.en}`;
    if (a.isBoss) {
      this.#splash.show({ kind: "gekiha", kanji: "強敵撃破!", romaji: "kyōteki gekiha!", shout: name.shout, note, durationMs: 1400 });
    } else {
      this.#splash.show({ kind: "ippon", kanji: "一本!", romaji: "ippon!", shout: name.shout, note, durationMs: 950 });
    }
    await Promise.all([fight, wait(ms)]);
  }

  async #hit(o: Outcome): Promise<void> {
    // The hit sound and effects fire when the Enemy's blow lands.
    const strike = this.#view.enemyStrikes();
    this.#view.setHits(o.hits);
    this.#view.setCombo(0, 1);
    // Let the blow land on screen before the splash covers the stage.
    const landMs = 260;
    await wait(landMs);
    this.#splash.show({
      kind: "hit",
      kanji: "未熟者!",
      romaji: "mijukumono!",
      note: o.timedOut ? "時間切れ · jikangire · TIME'S UP!" : undefined,
      durationMs: TIMING.hitMs - landMs,
    });
    await Promise.all([strike, wait(TIMING.hitMs - landMs)]);
  }

  #impact(x: number, y: number, kind: ImpactKind): void {
    const fx = this.#fx;
    switch (kind) {
      case "light":
        this.#sfx.punch();
        fx.burst(x, y, 24, SPARKS, 0.6);
        fx.shake(5, 120);
        break;
      case "strike":
        this.#sfx.punch();
        fx.burst(x, y, 70, SPARKS);
        fx.speedLines(450, "#ffffff", x, y);
        fx.flash("#ffffff", 0.45, 160);
        fx.shake(9, 260);
        break;
      case "finisher":
        this.#sfx.punch();
        this.#sfx.hit();
        fx.burst(x, y, 160, SPARKS, 1.4);
        fx.speedLines(650, "#ffcc33", x, y);
        fx.flash("#ffffff", 0.7, 200);
        fx.shake(18, 500);
        break;
      case "hurt":
        this.#sfx.hit();
        fx.burst(x, y, 40, BLOOD, 0.7);
        fx.flash("#ff2e4d", 0.5, 240);
        fx.shake(16, 420);
        break;
    }
  }

  async #haiboku(gen: number): Promise<void> {
    this.#fx.setAmbient(0);
    this.#sfx.ko();
    this.#syncMusic("over");
    this.#view.defeat();
    this.#splash.show({ kind: "haiboku", kanji: "敗北", romaji: "haiboku", durationMs: TIMING.haibokuMs });
    await wait(TIMING.haibokuMs);
    if (gen !== this.#gen) return;
    this.#showOver();
  }

  #showOver(): void {
    const result = this.#run!.result();
    const newRecord = submitHighScore(result.score);
    const el = buildOver(result, loadHighScore(), newRecord, {
      onShare: () => void this.#share(),
      onRetry: () => this.#startRun(),
    });
    this.#setScreen("over", el);
    el.scrollTop = 0;
    if (newRecord) this.#syncMusic("victory");
  }

  async #share(): Promise<void> {
    if (!this.#run) return;
    const outcome = await share(shareText(this.#run.result(), gameUrl()));
    if (outcome === "copied") this.#showToast("COPIED TO CLIPBOARD!");
    else if (outcome === "failed") this.#showToast("COULD NOT SHARE");
  }

  #showToast(text: string): void {
    clearTimeout(this.#toastTimer);
    this.#toast.textContent = text;
    this.#toast.classList.add("show");
    this.#toastTimer = window.setTimeout(() => this.#toast.classList.remove("show"), 2200);
  }

  #toggleMute(): void {
    this.#sfx.unlock();
    this.#sfx.setMuted(!this.#sfx.muted);
    this.#renderMute();
    this.#syncMusic(this.#screen === "title" ? "title" : undefined);
  }

  #renderMute(): void {
    const muted = this.#sfx.muted;
    this.#mute.setAttribute("aria-label", muted ? "Unmute sound (M)" : "Mute sound (M)");
    this.#mute.setAttribute("aria-pressed", String(muted));
    this.#mute.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${
      muted
        ? '<path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
        : '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    }</svg>`;
  }

  #toggleMusic(): void {
    this.#sfx.unlock();
    this.#musicOn = !this.#musicOn;
    saveBool(MUSIC_KEY, this.#musicOn);
    this.#renderMusic();
    this.#syncMusic(this.#screen === "title" ? "title" : undefined);
  }

  #renderMusic(): void {
    const on = this.#musicOn;
    this.#musicBtn.setAttribute("aria-label", on ? "Music off (B)" : "Music on (B)");
    this.#musicBtn.setAttribute("aria-pressed", String(!on));
    this.#musicBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17V6l10-2v11" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="17" r="2.5" fill="currentColor"/><circle cx="16.5" cy="15" r="2.5" fill="currentColor"/>${
      on ? "" : '<path d="M4 4l16 16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
    }</svg>`;
  }

  /** Creates the music once audio is unlocked, keeps it in line with mute and the music toggle, and switches track. */
  #syncMusic(track?: TrackName): void {
    const mixer = this.#sfx.mixer;
    if (!mixer) return;
    if (!this.#music) {
      this.#music = createMusic(mixer.ctx, mixer.input);
      this.#sfx.onLoud = (s) => this.#music?.duck(s);
    }
    this.#music.setEnabled(this.#musicOn && !this.#sfx.muted);
    if (track) this.#music.play(track);
  }

  #onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key;
    if (k === "m" || k === "M") {
      this.#toggleMute();
      return;
    }
    if (k === "b" || k === "B") {
      this.#toggleMusic();
      return;
    }
    const onButton = e.target instanceof HTMLButtonElement;
    const confirm = k === "Enter" || k === " ";

    if (this.#screen === "title" && confirm) {
      e.preventDefault();
      this.#startRun();
    } else if (this.#screen === "over" && confirm && !onButton) {
      e.preventDefault();
      this.#startRun();
    } else if (this.#screen === "fight") {
      if (k >= "1" && k <= "4") this.#view.pressOption(Number(k) - 1);
      else if (k === "ArrowLeft" || k === "ArrowRight") {
        e.preventDefault();
        this.#view.pressSwipe(k === "ArrowRight");
      } else if (k === " ") e.preventDefault();
    }
  }

  #onVisibility(): void {
    const run = this.#run;
    if (!run || this.#screen !== "fight") return;
    if (document.hidden) {
      if (!run.paused) {
        run.pause();
        this.#hiddenPaused = true;
      }
    } else if (this.#hiddenPaused) {
      this.#hiddenPaused = false;
      run.resume();
    }
  }
}
