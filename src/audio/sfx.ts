import { loadBool, saveBool } from "../ui/storage.ts";

const MUTE_KEY = "rpm-fu:muted";

/** Pentatonic steps (semitones) for the rising Combo sting. */
const PENTATONIC = [0, 2, 4, 7, 9];

/** All sound effects, synthesized with Web Audio. Nothing plays until `unlock()` runs inside a user gesture. */
export class Sfx {
  #ctx: AudioContext | null = null;
  #master: GainNode | null = null;
  #bus: AudioNode | null = null;
  #noise: AudioBuffer | null = null;
  #muted = loadBool(MUTE_KEY, false);
  /** Called with a duration when a loud effect starts, so music can duck under it. */
  onLoud: ((seconds: number) => void) | null = null;

  get muted(): boolean {
    return this.#muted;
  }

  /** The AudioContext and the shared compressor input other sources (music) can feed, once unlocked. */
  get mixer(): { ctx: AudioContext; input: AudioNode } | null {
    return this.#ctx && this.#bus ? { ctx: this.#ctx, input: this.#bus } : null;
  }

  setMuted(muted: boolean): void {
    this.#muted = muted;
    saveBool(MUTE_KEY, muted);
    if (this.#master && this.#ctx) this.#master.gain.setTargetAtTime(muted ? 0 : 0.8, this.#ctx.currentTime, 0.02);
  }

  /** Call from the PRESS START gesture: creates or resumes the AudioContext. */
  unlock(): void {
    try {
      if (!this.#ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.#ctx = new Ctor();
        const comp = this.#ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 4;
        comp.connect(this.#ctx.destination);
        this.#bus = comp;
        this.#master = this.#ctx.createGain();
        this.#master.gain.value = this.#muted ? 0 : 0.8;
        this.#master.connect(comp);
        this.#noise = this.#makeNoise(this.#ctx);
      }
      if (this.#ctx.state === "suspended") void this.#ctx.resume();
    } catch {
      this.#ctx = null;
    }
  }

  whoosh(): void {
    this.#play((ctx, out, t) => {
      const src = this.#noiseSource(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(500, t);
      bp.frequency.exponentialRampToValueAtTime(3500, t + 0.12);
      bp.frequency.exponentialRampToValueAtTime(800, t + 0.28);
      const g = env(ctx, t, 0.5, 0.02, 0.28);
      src.connect(bp).connect(g).connect(out);
      src.start(t);
      src.stop(t + 0.32);
    });
  }

  punch(): void {
    this.#play((ctx, out, t) => {
      this.#drum(ctx, out, t, 180, 45, 0.9, 0.18);
      this.#noiseHit(ctx, out, t, 2500, 0.6, 0.06);
    }, 0.25);
  }

  /** Kick: a fast swish, then a deep body thump with a slap on top. Lower and longer than `punch()`; variants keep repeats fresh. */
  kick(heavy = false): void {
    const v = 0.85 + Math.random() * 0.3;
    this.#play((ctx, out, t) => {
      const src = this.#noiseSource(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 2.5;
      bp.frequency.setValueAtTime(900 * v, t);
      bp.frequency.exponentialRampToValueAtTime(5000 * v, t + 0.07);
      const g = env(ctx, t, 0.45, 0.04, 0.05);
      src.connect(bp).connect(g).connect(out);
      src.start(t, Math.random() * 0.5);
      src.stop(t + 0.12);
      const hit = t + 0.075;
      this.#drum(ctx, out, hit, (heavy ? 120 : 150) * v, heavy ? 32 : 42, 1, heavy ? 0.4 : 0.26);
      this.#noiseHit(ctx, out, hit, 4200 * v, 0.55, 0.035);
      this.#noiseHit(ctx, out, hit, 350, 0.5, heavy ? 0.2 : 0.12);
    }, heavy ? 0.45 : 0.3);
  }

  /** Correct answer: bright bell arpeggio. */
  ippon(): void {
    this.#play((ctx, out, t) => {
      [880, 1108.73, 1318.51, 1760].forEach((f, i) => this.#bell(ctx, out, t + 0.06 + i * 0.055, f, 0.22, 0.9));
    });
  }

  /** Rises in pitch with the Combo. */
  comboSting(combo: number): void {
    this.#play((ctx, out, t) => {
      const step = Math.min(combo, 20);
      const octave = Math.floor(step / PENTATONIC.length);
      const semis = PENTATONIC[step % PENTATONIC.length]! + 12 * octave;
      const f = 440 * 2 ** (semis / 12);
      for (const [dt, mul] of [
        [0, 1],
        [0.07, 1.5],
      ] as const) {
        const o = ctx.createOscillator();
        o.type = "square";
        o.frequency.value = f * mul;
        const g = env(ctx, t + 0.12 + dt, 0.12, 0.005, 0.12);
        o.connect(g).connect(out);
        o.start(t + 0.12 + dt);
        o.stop(t + 0.3 + dt);
      }
    });
  }

  /** Hit: dull thud plus a sour buzz. */
  hit(): void {
    this.#play((ctx, out, t) => {
      this.#drum(ctx, out, t, 110, 40, 1, 0.3);
      this.#noiseHit(ctx, out, t, 600, 0.7, 0.18);
      for (const f of [98, 104]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(f, t);
        o.frequency.linearRampToValueAtTime(f * 0.8, t + 0.4);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 900;
        const g = env(ctx, t, 0.18, 0.01, 0.4);
        o.connect(lp).connect(g).connect(out);
        o.start(t);
        o.stop(t + 0.45);
      }
    }, 0.5);
  }

  /** Boss entrance. */
  gong(): void {
    this.#play((ctx, out, t) => {
      const base = 98;
      for (const [ratio, amp, dur] of [
        [1, 0.5, 3.2],
        [1.48, 0.3, 2.6],
        [2.03, 0.22, 2.2],
        [2.76, 0.16, 1.8],
        [3.41, 0.1, 1.4],
        [4.13, 0.08, 1.1],
      ] as const) {
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(base * ratio * 1.01, t);
        o.frequency.exponentialRampToValueAtTime(base * ratio, t + 0.4);
        const g = env(ctx, t, amp, 0.01, dur);
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
      this.#noiseHit(ctx, out, t, 1200, 0.4, 0.12);
    }, 1.2);
  }

  /** Start of a Run: "don, DON!" */
  hajime(): void {
    this.#play((ctx, out, t) => {
      this.#drum(ctx, out, t, 140, 60, 0.8, 0.35);
      this.#drum(ctx, out, t + 0.22, 150, 55, 1, 0.6);
      this.#noiseHit(ctx, out, t + 0.22, 1800, 0.35, 0.05);
    }, 0.6);
  }

  /** Run over (敗北): slow, low taiko rolls. */
  ko(): void {
    this.#play((ctx, out, t) => {
      [0, 0.38, 0.9].forEach((dt, i) => this.#drum(ctx, out, t + dt, 90 - i * 10, 32, 1, 0.9 + i * 0.3));
      this.#noiseHit(ctx, out, t, 400, 0.5, 0.4);
    });
  }

  /** Last seconds of the countdown. */
  tick(): void {
    this.#play((ctx, out, t) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = 1500;
      const g = env(ctx, t, 0.12, 0.002, 0.05);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + 0.07);
    });
  }

  #play(fn: (ctx: AudioContext, out: AudioNode, t: number) => void, duckSeconds = 0): void {
    if (!this.#ctx || !this.#master || this.#muted) return;
    try {
      if (duckSeconds > 0) this.onLoud?.(duckSeconds);
      fn(this.#ctx, this.#master, this.#ctx.currentTime + 0.005);
    } catch {
      // Never let audio break the game.
    }
  }

  #drum(ctx: AudioContext, out: AudioNode, t: number, from: number, to: number, amp: number, dur: number): void {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
    const g = env(ctx, t, amp, 0.004, dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  #bell(ctx: AudioContext, out: AudioNode, t: number, f: number, amp: number, dur: number): void {
    for (const [ratio, a] of [
      [1, 1],
      [2.76, 0.3],
      [5.4, 0.12],
    ] as const) {
      const o = ctx.createOscillator();
      o.frequency.value = f * ratio;
      const g = env(ctx, t, amp * a, 0.003, dur / ratio);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  #noiseHit(ctx: AudioContext, out: AudioNode, t: number, cutoff: number, amp: number, dur: number): void {
    const src = this.#noiseSource(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff;
    const g = env(ctx, t, amp, 0.002, dur);
    src.connect(lp).connect(g).connect(out);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  #noiseSource(ctx: AudioContext): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.#noise;
    return src;
  }

  #makeNoise(ctx: AudioContext): AudioBuffer {
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
}

/** Attack/decay envelope gain node. */
function env(ctx: AudioContext, t: number, peak: number, attack: number, decay: number): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  return g;
}
