// Procedural music: a lookahead scheduler driving small synth voices. No audio files.
import { compileTrack, eventsAt, MAX_INTENSITY, midiToHz, type CompiledTrack, type NoteEvent, type Voice } from "./sequence.ts";
import { TrackPicker, TRACKS, type TrackName } from "./tracks.ts";

export type { TrackName };

/** How far ahead of the audio clock notes are scheduled. */
const LOOKAHEAD_S = 0.15;
const TICK_MS = 30;
/** Music bus level; the SFX master runs at 0.8 on the same compressor, so music sits underneath. */
const LEVEL = 0.32;
/** Music level while a loud effect plays. */
const DUCK_TO = 0.45;
const START_DELAY_S = 0.06;
const CROSSFADE_S = 0.6;
/** A one-shot rings this long after its last step before the next track takes over. */
const TAIL_S = 1.2;
const TREMOLO_S = 0.055;

/** Peak gain per voice at full velocity. */
const VOICE_GAIN: Record<Voice, number> = {
  kick: 0.7,
  taiko: 0.6,
  tom: 0.45,
  snare: 0.7,
  hat: 0.2,
  ohat: 0.14,
  crash: 0.14,
  swell: 0.2,
  gong: 0.2,
  block: 0.18,
  kiai: 0.9,
  bass: 0.28,
  pluck: 0.3,
  flute: 0.28,
  orch: 0.11,
};

/** Most simultaneous notes per voice; the oldest note is cut when another starts. */
const POLY: Record<Voice, number> = {
  kick: 2,
  taiko: 3,
  tom: 3,
  snare: 2,
  hat: 3,
  ohat: 1,
  crash: 2,
  swell: 1,
  gong: 2,
  block: 2,
  kiai: 1,
  bass: 2,
  pluck: 8,
  flute: 2,
  orch: 2,
};

/** Echo send per voice. */
const SEND: Partial<Record<Voice, number>> = { pluck: 0.28, flute: 0.38, gong: 0.3, orch: 0.12, kiai: 0.3, block: 0.2 };

/** Inharmonic gong partials: frequency ratio, amplitude, attack (bloom) and decay in seconds. */
const GONG_PARTIALS = [
  [1, 1, 0.008, 4],
  [1.48, 0.6, 0.02, 3.2],
  [2.03, 0.45, 0.05, 2.6],
  [2.76, 0.32, 0.12, 2],
  [3.41, 0.22, 0.2, 1.6],
  [4.13, 0.16, 0.25, 1.2],
] as const;

const semis = (n: number): number => 2 ** (n / 12);

export interface Music {
  /** Crossfades to a track; no-op if it is already playing. */
  play(track: TrackName): void;
  stop(fadeMs?: number): void;
  /** 0..3; higher levels add layers. */
  setIntensity(level: number): void;
  setEnabled(on: boolean): void;
  /** Dips the music under a loud sound effect. */
  duck(seconds?: number): void;
  readonly track: TrackName | null;
}

export function createMusic(ctx: BaseAudioContext, destination: AudioNode): Music {
  return new Engine(ctx, destination);
}

/**
 * Renders the first `seconds` of a track into an OfflineAudioContext for previews and tests. Notes are scheduled
 * in small windows while rendering, like the live scheduler, so the node count stays realistic.
 */
export function renderTrack(ctx: OfflineAudioContext, destination: AudioNode, name: TrackName, seconds: number, intensity = 0): void {
  const level = gainNode(ctx, LEVEL);
  level.connect(destination);
  const track = compileTrack(TRACKS[name]);
  const player = new Player(name, track, new Rig(ctx, new Kit(ctx), level, track.stepSec), 0.05, false);
  const chunk = 0.1;
  const step = (t: number): void => {
    player.scheduleUntil(Math.min(seconds, t + LOOKAHEAD_S), intensity);
    const next = t + chunk;
    if (next < seconds && !player.finished) {
      void ctx.suspend(next).then(() => {
        step(next);
        void ctx.resume();
      });
    }
  };
  step(0);
}

class Engine implements Music {
  readonly #ctx: BaseAudioContext;
  readonly #kit: Kit;
  readonly #level: GainNode;
  readonly #duck: GainNode;
  readonly #gate: GainNode;
  readonly #compiled = new Map<TrackName, CompiledTrack>();
  #player: Player | null = null;
  /** The track the game asked for (a slot such as "fight"). */
  #want: TrackName | null = null;
  /** The track actually chosen for #want. */
  #wantTrack: TrackName | null = null;
  readonly #picker = new TrackPicker();
  #intensity = 0;
  #enabled = true;
  #hidden = typeof document !== "undefined" && document.hidden;
  #timer = 0;

  constructor(ctx: BaseAudioContext, destination: AudioNode) {
    this.#ctx = ctx;
    this.#kit = new Kit(ctx);
    this.#level = gainNode(ctx, LEVEL);
    this.#duck = gainNode(ctx, 1);
    this.#gate = gainNode(ctx, 1);
    this.#level.connect(this.#duck).connect(this.#gate).connect(destination);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", () => {
        this.#hidden = document.hidden;
        this.#applyActive();
      });
    }
  }

  get track(): TrackName | null {
    return this.#want;
  }

  get #active(): boolean {
    return this.#enabled && !this.#hidden;
  }

  play(name: TrackName): void {
    if (name === this.#want && (this.#player?.name === this.#wantTrack || !this.#active)) return;
    this.#want = name;
    const track = (this.#wantTrack = this.#picker.pick(name));
    if (this.#active) this.#start(track, false, CROSSFADE_S);
    else if (this.#player && this.#player.name !== track) this.#retire(0.1);
  }

  stop(fadeMs = 600): void {
    this.#want = this.#wantTrack = null;
    this.#retire(fadeMs / 1000);
    this.#syncTimer();
  }

  setIntensity(level: number): void {
    this.#intensity = Math.max(0, Math.min(MAX_INTENSITY, Math.round(level) || 0));
  }

  setEnabled(on: boolean): void {
    if (on === this.#enabled) return;
    this.#enabled = on;
    this.#applyActive();
  }

  duck(seconds = 0.35): void {
    if (!this.#player) return;
    const p = this.#duck.gain;
    const now = this.#ctx.currentTime;
    p.cancelScheduledValues(now);
    p.setValueAtTime(p.value, now);
    p.setTargetAtTime(DUCK_TO, now, 0.012);
    p.setTargetAtTime(1, now + seconds, 0.15);
  }

  #applyActive(): void {
    const now = this.#ctx.currentTime;
    const gate = this.#gate.gain;
    gate.cancelScheduledValues(now);
    gate.setValueAtTime(gate.value, now);
    if (this.#active) {
      gate.setTargetAtTime(1, now, 0.05);
      if (this.#player) {
        this.#player.reanchor(now + START_DELAY_S);
      } else if (this.#wantTrack) {
        const def = TRACKS[this.#wantTrack];
        // A loop picks up after its intro; a sting that was missed is skipped.
        if (def.loop.length > 0) this.#start(this.#wantTrack, true, 0);
        else if (def.then) this.#start((this.#want = this.#wantTrack = def.then as TrackName), false, 0);
        else this.#want = this.#wantTrack = null;
      }
    } else {
      gate.setTargetAtTime(0, now, 0.04);
      if (!this.#enabled) this.#retire(0.2);
    }
    this.#syncTimer();
  }

  #start(name: TrackName, skipIntro: boolean, fadeS: number): void {
    this.#retire(fadeS);
    let track = this.#compiled.get(name);
    if (!track) {
      track = compileTrack(TRACKS[name]);
      this.#compiled.set(name, track);
    }
    const rig = new Rig(this.#ctx, this.#kit, this.#level, track.stepSec);
    this.#player = new Player(name, track, rig, this.#ctx.currentTime + START_DELAY_S, skipIntro && track.loopSteps > 0);
    this.#syncTimer();
    this.#tick();
  }

  #retire(fadeS: number): void {
    const p = this.#player;
    if (!p) return;
    this.#player = null;
    const now = this.#ctx.currentTime;
    const g = p.rig.bus.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.setTargetAtTime(0, now, Math.max(0.01, fadeS / 4));
    setTimeout(() => p.rig.dispose(), fadeS * 1000 + 400);
  }

  #syncTimer(): void {
    const run = this.#player !== null && this.#active;
    if (run && !this.#timer) this.#timer = window.setInterval(() => this.#tick(), TICK_MS);
    else if (!run && this.#timer) {
      clearInterval(this.#timer);
      this.#timer = 0;
    }
  }

  #tick(): void {
    const p = this.#player;
    if (!p || !this.#active) return;
    try {
      const now = this.#ctx.currentTime;
      // A starved timer (long task, throttled tab) skips ahead rather than firing a burst of late notes.
      if (p.nextTime < now - 0.3) p.reanchor(now + 0.02);
      p.scheduleUntil(now + LOOKAHEAD_S, this.#intensity);
      if (p.finished && now > p.endTime + TAIL_S) {
        const next = p.track.then as TrackName | undefined;
        if (next && this.#wantTrack === p.name) this.#start((this.#want = this.#wantTrack = next), false, 1.5);
        else {
          if (this.#wantTrack === p.name) this.#want = this.#wantTrack = null;
          this.#retire(1.5);
          this.#syncTimer();
        }
      }
    } catch {
      // Never let music break the game.
      this.#retire(0.1);
      this.#syncTimer();
    }
  }
}

class Player {
  readonly name: TrackName;
  readonly track: CompiledTrack;
  readonly rig: Rig;
  finished = false;
  endTime = Infinity;
  #step: number;
  #anchorStep: number;
  #anchorTime: number;

  constructor(name: TrackName, track: CompiledTrack, rig: Rig, start: number, skipIntro: boolean) {
    this.name = name;
    this.track = track;
    this.rig = rig;
    this.#step = this.#anchorStep = skipIntro ? track.introSteps : 0;
    this.#anchorTime = start;
  }

  get nextTime(): number {
    return this.#anchorTime + (this.#step - this.#anchorStep) * this.track.stepSec;
  }

  reanchor(t: number): void {
    this.#anchorStep = this.#step;
    this.#anchorTime = t;
  }

  scheduleUntil(until: number, intensity: number): void {
    while (!this.finished && this.nextTime < until) {
      const t = this.nextTime;
      const events = eventsAt(this.track, this.#step, intensity);
      if (!events) {
        this.finished = true;
        this.endTime = t;
        return;
      }
      for (const ev of events) this.rig.play(ev, t, this.track.stepSec);
      this.#step++;
    }
  }
}

/** Assets shared by every track: a noise buffer and the custom waveforms. */
class Kit {
  readonly noise: AudioBuffer;
  readonly pluck: PeriodicWave;
  readonly flute: PeriodicWave;

  constructor(ctx: BaseAudioContext) {
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // A string plucked near its end: harmonics fall off as sin(n*pi*p)/n.
    const n = 40;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) imag[k] = Math.abs(Math.sin(k * Math.PI * 0.13)) / k ** 1.1;
    this.pluck = ctx.createPeriodicWave(real, imag);
    this.flute = ctx.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, 0.35, 0.12, 0.06, 0.03]));
  }
}

interface Sounding {
  end: number;
  out: GainNode;
}

/** One track's mixer: a fader, shared filters, an echo and the voices. */
class Rig {
  readonly bus: GainNode;
  readonly #ctx: BaseAudioContext;
  readonly #kit: Kit;
  readonly #echoIn: GainNode;
  readonly #feedback: GainNode;
  readonly #cymbal: BiquadFilterNode;
  readonly #thump: BiquadFilterNode;
  readonly #breath: BiquadFilterNode;
  /** One running noise source feeds gates for the monophonic noise parts, so those cost no nodes per note. */
  readonly #noiseBed: AudioBufferSourceNode;
  readonly #hatGate: GainNode;
  readonly #snareGate: GainNode;
  readonly #skinGate: GainNode;
  readonly #breathGate: GainNode;
  readonly #pluckPan: StereoPannerNode;
  readonly #flutePan: StereoPannerNode;
  readonly #blockPan: StereoPannerNode;
  readonly #sends = new Map<Voice, GainNode>();
  readonly #sounding = new Map<Voice, Sounding[]>();

  constructor(ctx: BaseAudioContext, kit: Kit, out: AudioNode, stepSec: number) {
    this.#ctx = ctx;
    this.#kit = kit;
    this.bus = gainNode(ctx, 1);
    this.bus.connect(out);

    this.#echoIn = gainNode(ctx, 1);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = Math.min(0.9, stepSec * 3);
    const damp = filterNode(ctx, "lowpass", 2600);
    this.#feedback = gainNode(ctx, 0.33);
    this.#echoIn.connect(delay).connect(damp).connect(this.#feedback).connect(delay);
    damp.connect(panNode(ctx, -0.35)).connect(this.bus);

    this.#cymbal = filterNode(ctx, "highpass", 3800);
    this.#cymbal.connect(panNode(ctx, -0.2)).connect(this.bus);
    this.#thump = filterNode(ctx, "lowpass", 1200);
    this.#thump.connect(this.bus);
    this.#breath = filterNode(ctx, "bandpass", 1500, 1.5);
    this.#pluckPan = panNode(ctx, -0.2);
    this.#pluckPan.connect(this.bus);
    this.#flutePan = panNode(ctx, 0.2);
    this.#flutePan.connect(this.bus);
    this.#breath.connect(this.#flutePan);

    this.#noiseBed = ctx.createBufferSource();
    this.#noiseBed.buffer = kit.noise;
    this.#noiseBed.loop = true;
    this.#noiseBed.start();
    const gate = (dest: AudioNode): GainNode => {
      const g = gainNode(ctx, 0);
      this.#noiseBed.connect(g).connect(dest);
      return g;
    };
    const hats = filterNode(ctx, "highpass", 7000, 0.8);
    hats.connect(panNode(ctx, 0.3)).connect(this.bus);
    this.#hatGate = gate(hats);
    const snare = filterNode(ctx, "bandpass", 2000, 0.6);
    snare.connect(this.bus);
    this.#snareGate = gate(snare);
    this.#skinGate = gate(this.#thump);
    this.#breathGate = gate(this.#breath);
    this.#blockPan = panNode(ctx, 0.4);
    this.#blockPan.connect(this.bus);
  }

  dispose(): void {
    this.#noiseBed.stop();
    this.bus.disconnect();
    this.#feedback.disconnect();
  }

  play(ev: NoteEvent, t: number, stepSec: number): void {
    const v = ev.voice;
    const a = ev.vel * ev.gain * VOICE_GAIN[v];
    const d = ev.steps * stepSec;
    const f = ev.notes.map(midiToHz);
    this.#makeRoom(v, t);
    let s: Sounding | null;
    switch (v) {
      case "kick":
        s = this.#kick(t, a, ev.hz ?? 50);
        break;
      case "taiko":
        s = this.#taiko(t, a, ev.hz ?? 62);
        break;
      case "tom":
        s = this.#tom(t, a, ev.hz ?? 180);
        break;
      case "snare":
        s = this.#snareHit(t, a);
        break;
      case "hat":
      case "ohat":
        strike(this.#hatGate.gain, t, a, 0.001, v === "ohat" ? 0.09 : 0.014);
        s = null;
        break;
      case "crash":
        s = this.#noiseHit(this.#cymbal, t, a, 0.45);
        break;
      case "swell":
        s = this.#swell(t, d, a);
        break;
      case "gong":
        s = this.#gong(t, a, ev.hz ?? 70);
        break;
      case "block":
        s = this.#block(t, a, ev.hz ?? 1000);
        break;
      case "kiai":
        s = this.#kiai(t, a, ev.hz ?? 170);
        break;
      case "bass":
        s = this.#bass(t, d, f[0]!, a);
        break;
      case "pluck":
        s = this.#pluck(t, d, f[0]!, a, ev);
        break;
      case "flute":
        s = this.#flute(t, d, f[0]!, a, ev);
        break;
      case "orch":
        s = this.#orch(t, d, f, a);
        break;
    }
    if (!s) return;
    const send = SEND[v];
    if (send) s.out.connect(this.#send(v, send));
    this.#sounding.get(v)!.push(s);
  }

  /** Caps polyphony: drops finished notes and cuts the oldest one if the voice is full. */
  #makeRoom(v: Voice, t: number): void {
    const list = (this.#sounding.get(v) ?? []).filter((s) => s.end > t);
    while (list.length >= POLY[v]) {
      const old = list.shift()!;
      old.out.gain.cancelScheduledValues(t);
      old.out.gain.setTargetAtTime(0, t, 0.006);
    }
    this.#sounding.set(v, list);
  }

  #send(v: Voice, level: number): GainNode {
    let g = this.#sends.get(v);
    if (!g) {
      g = gainNode(this.#ctx, level);
      g.connect(this.#echoIn);
      this.#sends.set(v, g);
    }
    return g;
  }

  #noise(t: number, dur: number): AudioBufferSourceNode {
    const src = this.#ctx.createBufferSource();
    src.buffer = this.#kit.noise;
    src.loop = true;
    src.start(t, Math.random() * 1.9);
    src.stop(t + dur);
    return src;
  }

  #osc(type: OscillatorType | PeriodicWave, freq: number): OscillatorNode {
    const o = this.#ctx.createOscillator();
    if (type instanceof PeriodicWave) o.setPeriodicWave(type);
    else o.type = type;
    o.frequency.value = freq;
    return o;
  }

  #kick(t: number, a: number, hz: number): Sounding {
    const o = this.#osc("sine", hz * 3.2);
    o.frequency.setValueAtTime(hz * 3.2, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.07);
    const g = gainNode(this.#ctx, 0);
    strike(g.gain, t, a, 0.002, 0.075);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + 0.45);
    return { end: t + 0.45, out: g };
  }

  #taiko(t: number, a: number, hz: number): Sounding {
    const o = this.#osc("sine", hz * 1.7);
    o.frequency.setValueAtTime(hz * 1.7, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.045);
    o.frequency.exponentialRampToValueAtTime(hz * 0.88, t + 0.8);
    const g = gainNode(this.#ctx, 0);
    strike(g.gain, t, a, 0.003, 0.17);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + 1);
    // A short overtone so the drum still reads on phone speakers that cannot reproduce the fundamental.
    const over = this.#osc("sine", hz * 2.6);
    over.frequency.setValueAtTime(hz * 3.2, t);
    over.frequency.exponentialRampToValueAtTime(hz * 2.6, t + 0.03);
    const og = gainNode(this.#ctx, 0);
    strike(og.gain, t, a * 0.45, 0.002, 0.05);
    over.connect(og).connect(this.bus);
    over.start(t);
    over.stop(t + 0.35);
    strike(this.#skinGate.gain, t, a * 0.6, 0.001, 0.02);
    return { end: t + 1, out: g };
  }

  #tom(t: number, a: number, hz: number): Sounding {
    const o = this.#osc("triangle", hz * 1.5);
    o.frequency.setValueAtTime(hz * 1.5, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.06);
    const g = gainNode(this.#ctx, 0);
    strike(g.gain, t, a, 0.002, 0.08);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + 0.5);
    return { end: t + 0.5, out: g };
  }

  #snareHit(t: number, a: number): Sounding {
    strike(this.#snareGate.gain, t, a, 0.001, 0.05);
    const o = this.#osc("triangle", 210);
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.04);
    const body = gainNode(this.#ctx, 0);
    strike(body.gain, t, a * 0.5, 0.001, 0.03);
    o.connect(body).connect(this.bus);
    o.start(t);
    o.stop(t + 0.25);
    return { end: t + 0.25, out: body };
  }

  #noiseHit(dest: AudioNode, t: number, a: number, tau: number): Sounding {
    const end = t + tau * 6 + 0.02;
    const g = gainNode(this.#ctx, 0);
    strike(g.gain, t, a, 0.001, tau);
    this.#noise(t, end - t).connect(g).connect(dest);
    return { end, out: g };
  }

  /** Reverse-cymbal rise into the next downbeat. */
  #swell(t: number, d: number, a: number): Sounding {
    const end = t + d;
    const bp = filterNode(this.#ctx, "bandpass", 500, 0.9);
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.exponentialRampToValueAtTime(9000, end);
    const g = gainNode(this.#ctx, 0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(a, end);
    g.gain.linearRampToValueAtTime(0, end + 0.03);
    this.#noise(t, d + 0.05).connect(bp).connect(g).connect(this.bus);
    return { end: end + 0.05, out: g };
  }

  #gong(t: number, a: number, hz: number): Sounding {
    const sum = gainNode(this.#ctx, 1);
    sum.connect(this.bus);
    let end = t;
    for (const [ratio, amp, attack, decay] of GONG_PARTIALS) {
      const o = this.#osc("sine", hz * ratio);
      o.frequency.setValueAtTime(hz * ratio * 1.012, t);
      o.frequency.exponentialRampToValueAtTime(hz * ratio, t + 0.6);
      const g = gainNode(this.#ctx, 0);
      strike(g.gain, t, a * amp, attack, decay / 5);
      o.connect(g).connect(sum);
      o.start(t);
      o.stop(t + attack + decay + 0.1);
      end = Math.max(end, t + attack + decay + 0.1);
    }
    strike(this.#skinGate.gain, t, a * 0.8, 0.001, 0.05);
    return { end, out: sum };
  }

  #block(t: number, a: number, hz: number): Sounding {
    const o = this.#osc("sine", hz * 1.08);
    o.frequency.setValueAtTime(hz * 1.08, t);
    o.frequency.exponentialRampToValueAtTime(hz, t + 0.012);
    const g = gainNode(this.#ctx, 0);
    strike(g.gain, t, a, 0.001, 0.02);
    o.connect(g).connect(this.#blockPan);
    o.start(t);
    o.stop(t + 0.2);
    return { end: t + 0.2, out: g };
  }

  /** A short synthetic shout: an "h" of breath, then a buzzy vowel gliding from "y" to "ah". */
  #kiai(t: number, a: number, hz: number): Sounding {
    const ctx = this.#ctx;
    const v = t + 0.035;
    const o = this.#osc("sawtooth", hz);
    o.frequency.setValueAtTime(hz * 0.85, v);
    o.frequency.linearRampToValueAtTime(hz * 1.3, v + 0.06);
    o.frequency.exponentialRampToValueAtTime(hz * 0.75, v + 0.36);
    const f1 = filterNode(ctx, "bandpass", 400, 5);
    f1.frequency.setValueAtTime(400, v);
    f1.frequency.linearRampToValueAtTime(800, v + 0.07);
    const f2 = filterNode(ctx, "bandpass", 2200, 7);
    f2.frequency.setValueAtTime(2200, v);
    f2.frequency.linearRampToValueAtTime(1250, v + 0.09);
    const g = gainNode(ctx, 0);
    g.gain.setValueAtTime(0, v);
    g.gain.linearRampToValueAtTime(a, v + 0.03);
    g.gain.setValueAtTime(a, v + 0.2);
    g.gain.setTargetAtTime(0, v + 0.2, 0.05);
    o.connect(f1).connect(g);
    o.connect(f2).connect(g);
    g.connect(this.bus);
    o.start(v);
    o.stop(v + 0.55);
    const hp = filterNode(ctx, "highpass", 1200);
    const h = gainNode(ctx, 0);
    strike(h.gain, t, a * 0.12, 0.01, 0.015);
    this.#noise(t, 0.12).connect(hp).connect(h).connect(this.bus);
    return { end: v + 0.55, out: g };
  }

  #bass(t: number, d: number, f: number, a: number): Sounding {
    const end = t + d * 0.85;
    const o = this.#osc("sawtooth", f);
    const lp = filterNode(this.#ctx, "lowpass", 3000, 6);
    lp.frequency.setValueAtTime(Math.min(f * 24, 3200), t);
    lp.frequency.setTargetAtTime(f * 3 + 120, t + 0.005, 0.06);
    const g = gainNode(this.#ctx, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(a, t + 0.004);
    g.gain.setTargetAtTime(a * 0.6, t + 0.004, 0.12);
    g.gain.setTargetAtTime(0, end, 0.02);
    o.connect(lp).connect(g).connect(this.bus);
    o.start(t);
    o.stop(end + 0.15);
    return { end: end + 0.15, out: g };
  }

  /** Guzheng/koto-ish pluck: bright attack that darkens, optional scoop, fall and tremolo picking. */
  #pluck(t: number, d: number, f: number, a: number, ev: NoteEvent): Sounding {
    const end = ev.trem ? t + d : t + Math.min(d + 0.45, 1.4);
    const o = this.#osc(this.#kit.pluck, f);
    o.frequency.setValueAtTime(ev.scoop ? f * semis(-2) : f, t);
    if (ev.scoop) o.frequency.exponentialRampToValueAtTime(f, t + 0.09);
    if (ev.fall) {
      o.frequency.setValueAtTime(f, end - 0.15);
      o.frequency.exponentialRampToValueAtTime(f * semis(-4), end);
    }
    const lp = filterNode(this.#ctx, "lowpass", f * 8, 1.2);
    const g = gainNode(this.#ctx, 0);
    g.gain.setValueAtTime(0, t);
    const picks = ev.trem ? Math.max(1, Math.floor(d / TREMOLO_S)) : 1;
    for (let k = 0; k < picks; k++) {
      const tk = t + k * TREMOLO_S;
      const ak = k === 0 ? a : a * 0.6;
      g.gain.setTargetAtTime(ak, tk, 0.002);
      g.gain.setTargetAtTime(picks > 1 ? ak * 0.35 : 0, tk + 0.008, picks > 1 ? 0.025 : 0.22);
      lp.frequency.setTargetAtTime(Math.min(f * 8, 12000), tk, 0.002);
      lp.frequency.setTargetAtTime(f * 2.2, tk + 0.008, 0.07);
    }
    g.gain.setTargetAtTime(0, Math.max(t + 0.05, end - 0.06), 0.015);
    o.connect(lp).connect(g).connect(this.#pluckPan);
    o.start(t);
    o.stop(end + 0.05);
    return { end: end + 0.05, out: g };
  }

  /** Bamboo flute: soft attack with a puff of breath, delayed vibrato, optional scoop and fall. */
  #flute(t: number, d: number, f: number, a: number, ev: NoteEvent): Sounding {
    const ctx = this.#ctx;
    const end = t + d * 0.95;
    const o = this.#osc(this.#kit.flute, f);
    if (ev.scoop) {
      o.detune.setValueAtTime(-130, t);
      o.detune.linearRampToValueAtTime(0, t + 0.12);
    }
    if (ev.fall) {
      o.frequency.setValueAtTime(f, end - 0.15);
      o.frequency.exponentialRampToValueAtTime(f * semis(-5), end + 0.08);
    }
    const stopAt = end + 0.35;
    if (d > 0.35) {
      const lfo = this.#osc("sine", 5.2);
      const depth = gainNode(ctx, 0);
      depth.gain.setValueAtTime(0, t + 0.2);
      depth.gain.linearRampToValueAtTime(22, t + 0.7);
      lfo.connect(depth).connect(o.detune);
      lfo.start(t);
      lfo.stop(stopAt);
    }
    const g = gainNode(ctx, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(a, t + 0.04);
    g.gain.setTargetAtTime(a * 0.75, t + 0.04, 0.15);
    g.gain.setTargetAtTime(0, end, 0.05);
    o.connect(g).connect(this.#flutePan);
    o.start(t);
    o.stop(stopAt);
    this.#breath.frequency.setValueAtTime(Math.min(f * 2, 6000), t);
    const b = this.#breathGate.gain;
    b.setValueAtTime(0, t);
    b.linearRampToValueAtTime(a * 0.7, t + 0.015);
    b.setTargetAtTime(a * 0.12, t + 0.02, 0.05);
    b.setTargetAtTime(0, end, 0.04);
    return { end: stopAt, out: g };
  }

  /** Orchestra hit: detuned saw chord plus a sub octave and a noise smack, through a closing filter. */
  #orch(t: number, d: number, f: number[], a: number): Sounding {
    const ctx = this.#ctx;
    const end = t + Math.max(0.35, Math.min(d, 1.5));
    const stopAt = end + 0.6;
    const lp = filterNode(ctx, "lowpass", 7000, 1.5);
    lp.frequency.setValueAtTime(7000, t);
    lp.frequency.setTargetAtTime(1600, t + 0.01, 0.12);
    const g = gainNode(ctx, 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(a, t + 0.005);
    g.gain.setTargetAtTime(a * 0.45, t + 0.005, 0.08);
    g.gain.setTargetAtTime(0, end, 0.12);
    f.forEach((hz, i) => {
      const o = this.#osc("sawtooth", hz);
      o.detune.value = i % 2 ? 7 : -7;
      o.connect(lp);
      o.start(t);
      o.stop(stopAt);
    });
    const sub = this.#osc("square", f[0]! / 2);
    const subGain = gainNode(ctx, 0.5);
    sub.connect(subGain).connect(lp);
    sub.start(t);
    sub.stop(stopAt);
    const smack = gainNode(ctx, 0);
    strike(smack.gain, t, 0.9, 0.001, 0.03);
    this.#noise(t, 0.25).connect(smack).connect(lp);
    lp.connect(g).connect(this.bus);
    return { end: stopAt, out: g };
  }
}

function gainNode(ctx: BaseAudioContext, value: number): GainNode {
  const g = ctx.createGain();
  g.gain.value = value;
  return g;
}

function filterNode(ctx: BaseAudioContext, type: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  // Per-block filter coefficients: much cheaper than per-sample when the cutoff is automated.
  f.frequency.automationRate = "k-rate";
  return f;
}

function panNode(ctx: BaseAudioContext, pan: number): StereoPannerNode {
  const p = ctx.createStereoPanner();
  p.pan.value = pan;
  return p;
}

/** Percussive envelope: linear attack, then exponential decay with time constant `tau`. */
function strike(p: AudioParam, t: number, peak: number, attack: number, tau: number): void {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + attack);
  p.setTargetAtTime(0, t + attack, tau);
}
