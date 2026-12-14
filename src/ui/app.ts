import { intensityForCombo } from "../audio/sequence.ts";
import { Sfx } from "../audio/sfx.ts";
import { allChallenges, allIncidents } from "../content/index.ts";
import { recordAnswer, weakSpots } from "../game/collection.ts";
import { Effects } from "../fx/effects.ts";
import { attackName } from "../game/attackName.ts";
import { RULES } from "../game/rules.ts";
import { Run, type ActiveChallenge, type Outcome, type PlayerAnswer } from "../game/run.ts";
import { comboMultiplier } from "../game/scoring.ts";
import { wait } from "./dom.ts";
import { buildOver } from "./screens/over.ts";
import { FightView } from "./screens/fight.ts";
import { buildTitle } from "./screens/title.ts";
import { buildCollection } from "./screens/collection.ts";
import { gameUrl, shareRun } from "./share.ts";
import { MOVES, type Move } from "./choreo.ts";
import { Splash } from "./splash.ts";
import { BOSS_NAMES, VsCard, bossName } from "./vs.ts";
import { loadCollection, loadHighScore, loadHighScores, saveCollection, saveHighScores } from "./storage.ts";
import { canContinue, pickContinueChallenge } from "../game/continue.ts";
import { hardestSolved, insertScore, qualifies } from "../game/highScores.ts";
import { quizCard, quizPool } from "../game/quiz.ts";
import { startAttract } from "./screens/attract.ts";
import { buildContinue } from "./screens/continue.ts";
import { buildHighScoreTable, buildNameEntry } from "./screens/highScores.ts";
import { startVersus } from "./screens/versus.ts";
import { buildCredits } from "./screens/credits.ts";
import { buildDiagnosis } from "./screens/diagnosis.ts";
import { buildSchools } from "./screens/schools.ts";
import { PROVERBS, konamiKey, mentorHint, mentorVisits, type KonamiInput } from "./tributes.ts";
import { pick } from "../game/rng.ts";
import { playImpact } from "./app/impact.ts";
import { SoundControls } from "./app/soundControls.ts";
import { TIMING } from "./app/timing.ts";
import { Toast } from "./app/toast.ts";
import { TuxMode } from "./app/tuxMode.ts";
import { vsIntro } from "./app/vsIntro.ts";

type Screen = "title" | "fight" | "over" | "collection" | "credits" | "diagnosis" | "schools" | "attract" | "continue" | "names" | "versus";
/** Practice mode (稽古 keiko) focus, or null for a normal Run. */
type PracticeFocus = "all" | "weak" | null;

export class App {
  readonly #root: HTMLElement;
  readonly #sfx = new Sfx();
  readonly #fx: Effects;
  readonly #splash: Splash;
  readonly #vs: VsCard;
  /** Boss intros this Run, for the VS card name. */
  #bossIntros = 0;
  #bossNameOffset = 0;
  readonly #toast: Toast;
  readonly #sound: SoundControls;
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
  #lastMove: Move | null = null;
  #collection = loadCollection();
  #practice: PracticeFocus = null;
  /** Practice mode: advances after the explanation (NEXT). */
  #practiceNext: (() => void) | null = null;
  #collectionBack: () => void = () => this.#showTitle();
  readonly #tux = new TuxMode();
  #bossesCleared = 0;
  /** Key handler of the side screen on show (Continue, Name entry, Versus). */
  #modalKey: ((e: KeyboardEvent) => boolean) | null = null;
  /** Cleanup of the side screen on show (timers, loops). */
  #modalStop: (() => void) | null = null;
  #idleTimer = 0;
  /** Name entry result, so the Run over screen can highlight it. */
  #lastEntry = -1;
  #lastInitials = "AAA";
  #recordedRun: Run | null = null;

  constructor(root: HTMLElement, canvas: HTMLCanvasElement, splashRoot: HTMLElement, toast: HTMLElement) {
    this.#root = root;
    this.#fx = new Effects(canvas, root);
    this.#splash = new Splash(splashRoot);
    this.#vs = new VsCard(document.body);
    this.#toast = new Toast(toast);
    this.#view = new FightView(
      {
        onOption: (i) => this.#answer(i),
        onSwipe: (t) => this.#answer(t),
        onType: (t) => this.#answer(t),
        onImpact: (x, y, kind) => playImpact(this.#fx, this.#sfx, x, y, kind),
        onDash: (x0, x1, y) => this.#fx.streaks(x0, x1, y),
      },
      this.#sfx,
    );
    this.#sound = new SoundControls(this.#sfx, () => (this.#screen === "title" ? "title" : undefined));
    document.addEventListener("keydown", (e) => this.#onKey(e));
    document.addEventListener("visibilitychange", () => this.#onVisibility());
    for (const ev of ["pointerdown", "keydown"] as const) document.addEventListener(ev, () => this.#armAttract(), { capture: true });
    this.#showTitle();
  }

  #setScreen(screen: Screen, el: HTMLElement): void {
    this.#modalStop?.();
    this.#modalStop = null;
    this.#modalKey = null;
    window.clearTimeout(this.#idleTimer);
    this.#screen = screen;
    this.#root.dataset.screen = screen;
    this.#root.replaceChildren(el, this.#sound.mute, this.#sound.music);
  }

  #showTitle(): void {
    this.#setScreen(
      "title",
      buildTitle(loadHighScore(), this.#weakSpotCount(), {
        onStart: () => this.#startRun(),
        onPractice: (weak) => this.#startRun(weak ? "weak" : "all"),
        onCollection: () => this.#showCollection(() => this.#showTitle()),
        onCredits: () => this.#showCredits(),
        onDiagnosis: () => this.#showMode("diagnosis"),
        onSchools: () => this.#showMode("schools"),
        onVersus: () => this.#showVersus(),
        onSwipe: (dir) => this.#konamiInput(dir),
        onTap: () => {
          const input = this.#tux.tapInput();
          if (!input) return false;
          this.#konamiInput(input);
          return true;
        },
        tux: this.#tux.on,
      }),
    );
    this.#armAttract();
  }

  /** Attract mode starts after RULES.attract.idleMs without input on the title screen. */
  #armAttract(): void {
    window.clearTimeout(this.#idleTimer);
    if (this.#screen !== "title") return;
    this.#idleTimer = window.setTimeout(() => {
      if (this.#screen !== "title" || document.hidden) return this.#armAttract();
      this.#showAttract();
    }, RULES.attract.idleMs);
  }

  #showAttract(): void {
    const pool = quizPool(allChallenges(), 2);
    const demo = startAttract(pool, Math.random, () => this.#showTitle());
    this.#setScreen("attract", demo.el);
    this.#modalStop = demo.stop;
  }

  #showVersus(): void {
    this.#sfx.unlock();
    const vs = startVersus(quizPool(allChallenges(), 3), Math.random, () => this.#showTitle());
    this.#setScreen("versus", vs.el);
    this.#modalStop = vs.stop;
    this.#modalKey = (e) => vs.key(e.key);
  }

  /** Continue (コンティニュー) after the final Hit; once per Run (RULES.continue.perRun). */
  #showContinue(gen: number): void {
    const run = this.#run!;
    const weak = weakSpots(this.#collection);
    const challenge = pickContinueChallenge(allChallenges(), weak, Math.random);
    const view = buildContinue(quizCard(challenge, Math.random), weak.has(challenge.technique), {
      onDecline: () => gen === this.#gen && this.#showOver(),
      onResult: (correct) => {
        if (gen !== this.#gen) return;
        this.#collection = recordAnswer(this.#collection, challenge.technique, correct);
        saveCollection(this.#collection);
        if (!correct) return this.#showOver();
        run.continueRun();
        this.#setScreen("fight", this.#view.el);
        this.#view.setHits(run.hits);
        void this.#present(run.next(), gen, true);
      },
    });
    this.#setScreen("continue", view.el);
    this.#modalStop = view.stop;
    this.#modalKey = (e) => view.key(e.key);
  }

  #weakPool() {
    const weak = weakSpots(this.#collection);
    return allChallenges().filter((c) => weak.has(c.technique));
  }

  /** Weak spots that still have a Challenge in the game; stale Techniques are ignored. */
  #weakSpotCount(): number {
    return new Set(this.#weakPool().map((c) => c.technique)).size;
  }

  /** Diagnosis and Two schools: separate modes that never touch a Run. */
  #showMode(mode: "diagnosis" | "schools"): void {
    const el = (mode === "diagnosis" ? buildDiagnosis : buildSchools)(() => this.#showTitle());
    this.#setScreen(mode, el);
    el.scrollTop = 0;
  }

  #showCredits(): void {
    const el = buildCredits(() => this.#showTitle());
    this.#setScreen("credits", el);
    el.scrollTop = 0;
  }

  /** Konami code: toggles Tux mode (cosmetic only), remembered across visits. */
  #konamiInput(input: KonamiInput): void {
    if (!this.#tux.input(input)) return;
    this.#sfx.unlock();
    this.#sfx.gong();
    this.#toast.show(this.#tux.on ? "ペンギン PENGIN · TUX MODE ON" : "TUX MODE OFF");
    if (this.#screen === "title") this.#showTitle();
  }

  #mentorHint(): { technique?: string; text: string } {
    const seen = new Set<string>();
    const weak = this.#weakPool().filter((c) => !seen.has(c.technique) && seen.add(c.technique));
    return mentorHint(weak, Math.random);
  }

  #showCollection(back: () => void): void {
    this.#collectionBack = back;
    const el = buildCollection(allChallenges(), this.#collection, back);
    this.#setScreen("collection", el);
    el.scrollTop = 0;
  }

  #startRun(practice: PracticeFocus = null): void {
    this.#sfx.unlock();
    const gen = ++this.#gen;
    this.#practice = practice;
    this.#practiceNext = null;
    this.#view.reset();
    this.#view.setPractice(practice !== null);
    this.#view.setTux(this.#tux.on);
    this.#view.setProverb(practice !== null ? pick(PROVERBS, Math.random) : null);
    this.#bossesCleared = 0;
    this.#bossIntros = 0;
    this.#bossNameOffset = Math.floor(Math.random() * BOSS_NAMES.length);
    this.#setScreen("fight", this.#view.el);
    this.#fx.setAmbient(0);
    const pool = practice === "weak" ? this.#weakPool() : allChallenges();
    this.#run = new Run(pool.length > 0 ? pool : allChallenges(), {
      incidents: allIncidents(),
      weakSpots: weakSpots(this.#collection),
      typing: matchMedia("(pointer: fine) and (hover: hover)").matches,
      practice: practice !== null,
    });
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
    this.#sound.sync(a.isBoss ? "boss" : "fight");
    this.#sound.setIntensity(intensityForCombo(run.combo));

    if (intro) {
      this.#sfx.hajime();
      this.#fx.speedLines(600, "#ffffff");
      this.#splash.show({ kind: "hajime", kanji: "始め!", romaji: "hajime!", durationMs: TIMING.hajimeMs });
      await Promise.all([wait(TIMING.hajimeMs - 100), this.#view.entrance(false)]);
    } else if (a.incident?.step === 1 || (a.isBoss && !this.#practice)) {
      // The run stays paused through the VS card and the intro, so neither eats into the Boss timer.
      run.pause();
      await vsIntro(
        { sfx: this.#sfx, fx: this.#fx, splash: this.#splash, vs: this.#vs, view: this.#view },
        a,
        () => bossName(this.#bossIntros++, this.#bossNameOffset),
        this.#tux.on,
        () => gen === this.#gen,
      );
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
    if (!run.practice) this.#loop(gen);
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
    this.#collection = recordAnswer(this.#collection, active.challenge.technique, o.correct);
    saveCollection(this.#collection);
    if (run.practice) {
      await (o.correct ? this.#ippon(o, active) : this.#hit(o, active));
      if (gen !== this.#gen) return;
      this.#view.showExplanation(
        o.entry,
        () => this.#advancePractice(gen),
        () => this.#stopPractice(),
      );
      this.#practiceNext = () => this.#advancePractice(gen);
      return;
    }
    if (!o.correct) this.#view.setTimer(o.timedOut ? 0 : run.remainingMs() / active.timeLimitMs, o.timedOut ? 0 : run.remainingMs());

    if (o.correct) await this.#ippon(o, active);
    else await this.#hit(o, active);
    if (gen !== this.#gen) return;
    if (o.correct && active.isBoss && (!active.incident || o.incidentCleared) && !o.runOver) {
      if (mentorVisits(++this.#bossesCleared)) await this.#view.showMentor(this.#mentorHint(), TIMING.mentorMs);
      if (gen !== this.#gen) return;
    }

    if (o.runOver) await this.#haiboku(gen);
    else void this.#present(run.next(), gen);
  }

  #advancePractice(gen: number): void {
    const run = this.#run;
    if (!this.#practiceNext || gen !== this.#gen || !run || run.phase !== "resolved") return;
    this.#practiceNext = null;
    this.#view.setProverb(pick(PROVERBS, Math.random));
    void this.#present(run.next(), gen);
  }

  /** The Practice "stop" button: end the session and show what was learnt. */
  #stopPractice(): void {
    if (!this.#run?.practice) return;
    this.#quitToTitle();
    this.#showCollection(() => this.#showTitle());
  }

  /** Esc during a Run or Practice: abandon it without recording anything and go back to the title. */
  #quitToTitle(): void {
    this.#run?.stop();
    this.#practiceNext = null;
    this.#gen++;
    cancelAnimationFrame(this.#raf);
    this.#fx.setAmbient(0);
    this.#showTitle();
    this.#sound.sync("title");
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
    const note = o.incidentCleared ? `完全解決 kanzen kaiketsu · CASE CLOSED ×${RULES.scoring.incidentClearMultiplier}` : `${name.romaji} · ${name.en}`;
    if (a.isBoss) {
      this.#splash.show({ kind: "gekiha", kanji: "強敵撃破!", romaji: "kyōteki gekiha!", shout: name.shout, note, durationMs: 1400 });
    } else {
      this.#splash.show({ kind: "ippon", kanji: "一本!", romaji: "ippon!", shout: name.shout, note, durationMs: 950 });
    }
    await Promise.all([fight, wait(ms + (a.typing ? TIMING.typingExtraMs : 0))]);
  }

  async #hit(o: Outcome, a: ActiveChallenge): Promise<void> {
    // The hit sound and effects fire when the Enemy's blow lands.
    const strike = this.#view.enemyStrikes();
    if (!this.#run?.practice) this.#view.setHits(o.hits);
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
    if (a.typing) await wait(TIMING.typingHitExtraMs);
  }

  async #haiboku(gen: number): Promise<void> {
    this.#fx.setAmbient(0);
    this.#sfx.ko();
    this.#sound.sync("over");
    this.#view.defeat();
    this.#splash.show({ kind: "haiboku", kanji: "敗北", romaji: "haiboku", durationMs: TIMING.haibokuMs });
    await wait(TIMING.haibokuMs);
    if (gen !== this.#gen) return;
    if (this.#run && canContinue(this.#run.continues, this.#run.practice)) this.#showContinue(gen);
    else this.#showOver();
  }

  #showOver(): void {
    // Practice mode never reaches the Run over screen: no result, share or high score.
    const run = this.#run;
    if (!run || run.practice) return;
    const result = run.result();
    if (this.#recordedRun !== run) {
      this.#recordedRun = run;
      this.#lastEntry = -1;
      const table = loadHighScores();
      if (qualifies(table, result.score)) {
        const position = insertScore(table, { initials: "", score: result.score, rank: result.rank.letter, date: "" }).position;
        const entry = buildNameEntry(result.score, position, this.#lastInitials, (initials) => {
          if (this.#run !== run) return;
          this.#lastInitials = initials;
          const tiers = new Map(allChallenges().map((c) => [c.id, c.tier]));
          const hard = hardestSolved(result.review, (id) => tiers.get(id));
          const res = insertScore(loadHighScores(), {
            initials,
            score: result.score,
            rank: result.rank.letter,
            date: new Date().toISOString().slice(0, 10),
            ...(hard ? { technique: hard.technique, tier: hard.tier } : {}),
          });
          saveHighScores(res.table);
          this.#lastEntry = res.position;
          this.#showOver();
        });
        this.#setScreen("names", entry.el);
        this.#modalKey = entry.key;
        return;
      }
    }
    const newRecord = this.#lastEntry === 0;
    const el = buildOver(result, loadHighScore(), newRecord, {
      onShare: () => void this.#share(),
      onRetry: () => this.#startRun(),
      onCollection: () => this.#showCollection(() => this.#showOver()),
    });
    el.append(buildHighScoreTable(loadHighScores(), this.#lastEntry));
    this.#setScreen("over", el);
    el.scrollTop = 0;
    if (newRecord) this.#sound.sync("victory");
  }


  async #share(): Promise<void> {
    if (!this.#run || this.#run.practice) return;
    const outcome = await shareRun(this.#run.result(), gameUrl());
    if (outcome === "copied") this.#toast.show("COPIED TO CLIPBOARD!");
    else if (outcome === "downloaded") this.#toast.show("SCORE CARD SAVED!");
    else if (outcome === "failed") this.#toast.show("COULD NOT SHARE");
  }

  #onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (this.#modalKey) {
      if (this.#modalKey(e)) e.preventDefault();
      return;
    }
    const k = e.key;
    // Typing Challenge input: letters are the answer, not shortcuts.
    if (e.target instanceof HTMLInputElement && k !== "Escape") return;
    if (this.#screen === "title") {
      const input = konamiKey(k);
      if (input) {
        // B and A finish the code here instead of toggling music.
        const consumes = (input === "b" || input === "a") && this.#tux.awaitingButtons;
        this.#konamiInput(input);
        if (consumes) return;
      } else this.#tux.reset();
    }
    if (k === "m" || k === "M") {
      this.#sound.toggleMute();
      return;
    }
    if (k === "b" || k === "B") {
      this.#sound.toggleMusic();
      return;
    }
    const onButton = e.target instanceof HTMLButtonElement;
    if (this.#screen === "diagnosis" || this.#screen === "schools") {
      if (k === "Escape") {
        e.preventDefault();
        this.#showTitle();
      }
      return;
    }
    if (this.#screen === "credits") {
      if (k === "Escape" || (confirmKey(k) && !onButton)) {
        e.preventDefault();
        this.#showTitle();
      }
      return;
    }
    if (this.#screen === "collection") {
      if (k === "Escape" || (confirmKey(k) && !onButton)) {
        e.preventDefault();
        this.#collectionBack();
      }
      return;
    }
    if ((this.#screen === "fight" || this.#screen === "over") && k === "Escape") {
      e.preventDefault();
      this.#quitToTitle();
      return;
    }
    if (this.#screen === "fight" && this.#run?.practice) {
      if (this.#practiceNext && k === "Enter" && !onButton) {
        e.preventDefault();
        this.#practiceNext();
        return;
      }
    }

    const confirm = confirmKey(k);

    if (this.#screen === "title" && confirm && !onButton) {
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
      // A short grace so the player can find the screen again before the countdown restarts.
      const gen = this.#gen;
      window.setTimeout(() => {
        if (gen !== this.#gen || document.hidden || !this.#hiddenPaused || this.#run !== run) return;
        this.#hiddenPaused = false;
        run.resume();
      }, TIMING.tabReturnGraceMs);
    }
  }
}

function confirmKey(k: string): boolean {
  return k === "Enter" || k === " ";
}
