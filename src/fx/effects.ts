import { FlashLimiter } from "./flashLimiter.ts";
import { reducedMotion } from "./motion.ts";

const MAX_PARTICLES = 320;
const MAX_DPR = 2;

interface Particle {
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  /** Streaks are drawn as lines along their velocity; the rest as squares. */
  streak: boolean;
}

interface Streak {
  x0: number;
  x1: number;
  y: number;
  t: number;
  dur: number;
  /** Fixed random offsets so lines don't flicker. */
  lines: { dy: number; a: number; b: number; w: number }[];
}

interface Ring {
  x: number;
  y: number;
  t: number;
  dur: number;
  color: string;
  maxR: number;
}

/**
 * The single full-screen effects canvas: particles, focus lines, rings, flashes and screen shake.
 * The loop only runs while something is animating.
 */
export class Effects {
  readonly #canvas: HTMLCanvasElement;
  readonly #ctx: CanvasRenderingContext2D;
  readonly #shakeTarget: HTMLElement;
  readonly #limiter = new FlashLimiter();
  readonly #particles: Particle[] = [];
  readonly #rings: Ring[] = [];
  readonly #streaks: Streak[] = [];
  #w = 0;
  #h = 0;
  #dpr = 1;
  #raf = 0;
  #last = 0;
  #flash = { alpha: 0, color: "#fff", decay: 0 };
  #lines = { t: 0, dur: 0, color: "#fff", cx: 0, cy: 0 };
  #ambient = 0;
  #shake = { t: 0, dur: 0, power: 0 };

  constructor(canvas: HTMLCanvasElement, shakeTarget: HTMLElement) {
    this.#canvas = canvas;
    this.#ctx = canvas.getContext("2d")!;
    this.#shakeTarget = shakeTarget;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.#particles.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 1, color: "#fff", streak: false });
    }
    this.#resize();
    addEventListener("resize", () => this.#resize());
  }

  /** Particle burst at viewport coordinates. */
  burst(x: number, y: number, count: number, palette: readonly string[], speed = 1): void {
    let spawned = 0;
    for (const p of this.#particles) {
      if (spawned >= count) break;
      if (p.alive) continue;
      const a = Math.random() * Math.PI * 2;
      const v = (180 + Math.random() * 620) * speed;
      p.alive = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v - 120;
      p.maxLife = p.life = 0.35 + Math.random() * 0.55;
      p.size = 2 + Math.random() * 5;
      p.color = palette[spawned % palette.length]!;
      p.streak = Math.random() < 0.55;
      spawned++;
    }
    this.#rings.push({ x, y, t: 0, dur: 0.45, color: palette[0]!, maxR: Math.max(this.#w, this.#h) * 0.45 });
    this.#kick();
  }

  /** Manga focus lines converging on a point. */
  speedLines(durationMs: number, color = "#ffffff", cx = this.#w / 2, cy = this.#h * 0.4): void {
    if (reducedMotion()) return;
    this.#lines = { t: 0, dur: durationMs / 1000, color, cx, cy };
    this.#kick();
  }

  /** Horizontal motion streaks behind a dashing fighter, from x0 towards x1 around height y. */
  streaks(x0: number, x1: number, y: number, durationMs = 260): void {
    if (reducedMotion()) return;
    const lines = Array.from({ length: 9 }, () => ({
      dy: (Math.random() * 2 - 1) * 60,
      a: Math.random() * 0.4,
      b: 0.6 + Math.random() * 0.4,
      w: 1 + Math.random() * 3,
    }));
    this.#streaks.push({ x0, x1, y, t: 0, dur: durationMs / 1000, lines });
    this.#kick();
  }

  /** Subtle, continuous focus lines (e.g. during a Boss). 0 turns them off. */
  setAmbient(level: number): void {
    this.#ambient = reducedMotion() ? 0 : level;
    this.#kick();
  }

  /** Full-screen flash. Skipped with reduced motion or when it would exceed 3 flashes per second. */
  flash(color = "#ffffff", strength = 0.7, durationMs = 180): boolean {
    if (reducedMotion()) return false;
    if (!this.#limiter.tryFlash(performance.now())) return false;
    this.#flash = { alpha: strength, color, decay: strength / (durationMs / 1000) };
    this.#kick();
    return true;
  }

  shake(power = 10, durationMs = 300): void {
    if (reducedMotion()) return;
    this.#shake = { t: 0, dur: durationMs / 1000, power };
    this.#kick();
  }

  #resize(): void {
    this.#dpr = Math.min(MAX_DPR, devicePixelRatio || 1);
    this.#w = innerWidth;
    this.#h = innerHeight;
    this.#canvas.width = Math.round(this.#w * this.#dpr);
    this.#canvas.height = Math.round(this.#h * this.#dpr);
    this.#ctx.setTransform(this.#dpr, 0, 0, this.#dpr, 0, 0);
  }

  #kick(): void {
    if (this.#raf) return;
    this.#last = performance.now();
    this.#raf = requestAnimationFrame((t) => this.#frame(t));
  }

  #frame(now: number): void {
    // rAF timestamps can precede the performance.now() taken in #kick, so clamp at 0.
    const dt = Math.max(0, Math.min(0.05, (now - this.#last) / 1000));
    this.#last = now;
    const ctx = this.#ctx;
    ctx.clearRect(0, 0, this.#w, this.#h);
    let busy = false;

    if (this.#ambient > 0) {
      this.#drawLines(this.#w / 2, this.#h * 0.35, "rgba(255,255,255,1)", this.#ambient * 0.12, 26);
      busy = true;
    }

    if (this.#lines.t < this.#lines.dur) {
      this.#lines.t += dt;
      const k = 1 - this.#lines.t / this.#lines.dur;
      this.#drawLines(this.#lines.cx, this.#lines.cy, this.#lines.color, 0.85 * k, 60);
      busy = true;
    }

    for (let i = this.#streaks.length - 1; i >= 0; i--) {
      const st = this.#streaks[i]!;
      st.t += dt;
      const k = st.t / st.dur;
      if (k >= 1) {
        this.#streaks.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = "#ffffff";
      for (const l of st.lines) {
        ctx.globalAlpha = 0.55 * (1 - k);
        ctx.lineWidth = l.w;
        ctx.beginPath();
        ctx.moveTo(st.x0 + (st.x1 - st.x0) * l.a, st.y + l.dy);
        ctx.lineTo(st.x0 + (st.x1 - st.x0) * l.b, st.y + l.dy);
        ctx.stroke();
      }
      busy = true;
    }

    for (let i = this.#rings.length - 1; i >= 0; i--) {
      const r = this.#rings[i]!;
      r.t += dt;
      const k = r.t / r.dur;
      if (k >= 1) {
        this.#rings.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 10 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(0, r.maxR * (1 - (1 - k) ** 3)), 0, Math.PI * 2);
      ctx.stroke();
      busy = true;
    }

    for (const p of this.#particles) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        continue;
      }
      p.vx *= 1 - 2.2 * dt;
      p.vy = p.vy * (1 - 2.2 * dt) + 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.6);
      if (p.streak) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      busy = true;
    }

    if (this.#flash.alpha > 0) {
      ctx.globalAlpha = this.#flash.alpha;
      ctx.fillStyle = this.#flash.color;
      ctx.fillRect(0, 0, this.#w, this.#h);
      this.#flash.alpha = Math.max(0, this.#flash.alpha - this.#flash.decay * dt);
      busy = true;
    }
    ctx.globalAlpha = 1;

    if (this.#shake.t < this.#shake.dur) {
      this.#shake.t += dt;
      const k = Math.max(0, 1 - this.#shake.t / this.#shake.dur);
      const p = this.#shake.power * k * k;
      this.#shakeTarget.style.transform = `translate(${(Math.random() * 2 - 1) * p}px, ${(Math.random() * 2 - 1) * p}px)`;
      busy = true;
    } else if (this.#shakeTarget.style.transform) {
      this.#shakeTarget.style.transform = "";
    }

    this.#raf = busy ? requestAnimationFrame((t) => this.#frame(t)) : 0;
  }

  #drawLines(cx: number, cy: number, color: string, alpha: number, count: number): void {
    const ctx = this.#ctx;
    const far = Math.hypot(this.#w, this.#h);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spread = 0.004 + Math.random() * 0.014;
      const inner = far * (0.16 + Math.random() * 0.2);
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a - spread) * far, cy + Math.sin(a - spread) * far);
      ctx.lineTo(cx + Math.cos(a + spread) * far, cy + Math.sin(a + spread) * far);
      ctx.closePath();
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}
