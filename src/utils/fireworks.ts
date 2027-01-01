
const COLORS = ["#505ED6", "#7F83C4", "#C5CAE9", "#2dd4bf", "#fefefe", "#fcd34d"];
const GRAVITY = 0.045;

type Rocket = { x: number; y: number; vy: number; targetY: number; color: string };
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  color: string;
  size: number;
};

const rand = (min: number, max: number) => Math.random() * (max - min) + min;
const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

interface Options {
  auto?: boolean;
  interval?: [number, number];
}

export class Fireworks {
  private ctx: CanvasRenderingContext2D;
  private rockets: Rocket[] = [];
  private sparks: Spark[] = [];
  private width = 0;
  private height = 0;
  private frame = 0;
  private running = false;
  private visible = true;
  private nextLaunch = 0;
  private auto: boolean;
  private interval: [number, number];

  constructor(
    private canvas: HTMLCanvasElement,
    { auto = true, interval = [450, 1100] }: Options = {},
  ) {
    this.ctx = canvas.getContext("2d")!;
    this.auto = auto;
    this.interval = interval;

    this.resize();
    window.addEventListener("resize", () => {
      this.resize();
      if (this.auto && prefersReducedMotion()) this.drawStatic();
    });

    if (!auto) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", () => this.update());
    document.addEventListener("visibilitychange", () => this.update());
    new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.update();
    }).observe(canvas);
    this.update();
  }

  burst(x: number, y: number, color = pick(COLORS), scale = 1) {
    if (prefersReducedMotion()) return;
    const count = Math.round(rand(60, 110) * scale);
    const speed = rand(2.5, 4.5) * scale;
    const accent = Math.random() < 0.4 ? pick(COLORS) : color;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + rand(-0.05, 0.05);
      const v = speed * rand(0.55, 1);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 1,
        decay: rand(0.008, 0.016),
        color: i % 3 === 0 ? accent : color,
        size: rand(1.2, 2.4),
      });
    }
    this.start();
  }

  launch(x = rand(this.width * 0.1, this.width * 0.9), y = this.height, targetY?: number) {
    if (prefersReducedMotion()) return;
    this.rockets.push({
      x,
      y,
      vy: -rand(8, 11) * Math.min(1, this.height / 800 + 0.3),
      targetY: targetY ?? rand(this.height * 0.12, this.height * 0.45),
      color: pick(COLORS),
    });
    this.start();
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private update() {
    if (prefersReducedMotion()) {
      this.stop();
      this.drawStatic();
    } else if (this.visible && !document.hidden) {
      this.start();
    } else {
      this.stop();
    }
  }

  private start() {
    if (this.running) return;
    this.running = true;
    this.frame = requestAnimationFrame(this.tick);
  }

  private stop() {
    this.running = false;
    cancelAnimationFrame(this.frame);
  }

  private drawStatic() {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);
    for (let b = 0; b < 4; b++) {
      const cx = width * (0.15 + b * 0.23) + rand(-30, 30);
      const cy = rand(height * 0.15, height * 0.4);
      const color = COLORS[b % COLORS.length];
      const count = 48;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count;
        const r = rand(50, 90);
        ctx.globalAlpha = rand(0.3, 0.7);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  private tick = (time: number) => {
    const { ctx, width, height } = this;

    if (this.auto && time > this.nextLaunch) {
      this.launch();
      if (Math.random() < 0.3) this.launch();
      this.nextLaunch = time + rand(...this.interval);
    }

    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    this.rockets = this.rockets.filter((r) => {
      r.y += r.vy;
      r.vy += GRAVITY * 0.6;
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x, r.y - r.vy * 4);
      ctx.stroke();
      if (r.y <= r.targetY || r.vy >= 0) {
        this.burst(r.x, r.y, r.color);
        return false;
      }
      return true;
    });

    this.sparks = this.sparks.filter((s) => {
      s.vx *= 0.985;
      s.vy = s.vy * 0.985 + GRAVITY;
      s.x += s.vx;
      s.y += s.vy;
      s.life -= s.decay;
      if (s.life <= 0) return false;
      ctx.globalAlpha = s.life;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 4, s.y - s.vy * 4);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      return true;
    });

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    if (!this.auto && !this.rockets.length && !this.sparks.length) {
      this.stop();
      return;
    }
    if (this.running) this.frame = requestAnimationFrame(this.tick);
  };
}

let fireworksOverlay: Fireworks | undefined;

export const enableFireworksLinks = () => {
  document.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>(
      "a[data-fireworks-link]",
    );
    if (
      !link ||
      prefersReducedMotion() ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;

    if (!fireworksOverlay) {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.className = "fixed inset-0 w-full h-full pointer-events-none z-50";
      document.body.appendChild(canvas);
      fireworksOverlay = new Fireworks(canvas, { auto: false });
    }

    event.preventDefault();
    const rect = link.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    fireworksOverlay.burst(x, y, undefined, 0.7);
    for (let i = 0; i < 4; i++) {
      fireworksOverlay.launch(
        x + (Math.random() - 0.5) * 80,
        y,
        y - 120 - Math.random() * Math.min(260, y * 0.6),
      );
    }

    setTimeout(() => (window.location.href = link.href), 900);
  });
};
