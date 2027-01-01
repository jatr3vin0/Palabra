import { drawArt } from "./art";
import { hasHeroPose, paintHero, POSES, running, type HeroLook, type HeroPose } from "./hero";
import { actionFor, type Action, type original } from "./actionWords";
import { standIn, scene, ball, arrow, ease } from "./actionScenes";

type G = CanvasRenderingContext2D;
let look: (() => HeroLook) | undefined;
export function actionPlayer(current: () => HeroLook) {
  look = current;
}

type Pose = {
  p: HeroPose;
  x: number;
  y: number;
  face: number;
  /** a thing beside him */ thing?: [name: string, x: number, y: number, size: number];
};
const S2 = (t: number, len: number) => (t % len) / len,
  idle: Pose = { p: POSES.idle, x: 0, y: 0, face: 1 };
/** What an order looks like when his own hero does it (seconds → pose; he is 150 units tall). */
const ACT: Record<(typeof original)[number], (t: number) => Pose> = {
  derecha: (t) => {
    const k = S2(t, 1.9);
    return k < 0.82 ? { p: running(t), x: -95 + (k / 0.82) * 190, y: 0, face: 1 } : { ...idle, x: 95 };
  },
  izquierda: (t) => {
    const k = S2(t, 1.9);
    return k < 0.82 ? { p: running(t), x: 95 - (k / 0.82) * 190, y: 0, face: -1 } : { ...idle, x: -95, face: -1 };
  },
  salta: (t) => {
    const k = S2(t, 1.5);
    if (k < 0.2) return idle;
    if (k < 0.3) return { ...idle, p: POSES.crouch };
    if (k > 0.86) return { ...idle, p: POSES.land };
    const j = (k - 0.3) / 0.56;
    return { p: j < 0.38 ? POSES.rise : j < 0.6 ? POSES.top : POSES.fall, x: 0, y: -4 * 92 * j * (1 - j), face: 1 };
  },
  corre: (t) => ({ p: running(t), x: Math.sin(t * 1.2) * 14, y: 0, face: 1 }),
  agáchate: (t) => (S2(t, 1.6) < 0.35 ? idle : { ...idle, p: POSES.crouch }),
  saluda: (t) => ({ ...idle, p: { ...POSES.wave, wave: S2(t, 1.8) * 1.8 } }),
  empuja: (t) => {
    const k = S2(t, 2) * 90 - 60;
    return { p: POSES.push, x: k - 40, y: 0, face: 1, thing: ["crate", k + 42, 0, 84] };
  },
  jala: (t) => {
    const k = 40 - S2(t, 2) * 90;
    return { p: POSES.pull, x: k - 40, y: 0, face: 1, thing: ["crate", k + 44, 0, 84] };
  },
  cava: (t) => (S2(t, 0.9) < 0.5 ? { ...idle, p: POSES.dig } : { ...idle, p: POSES.lift }),
  lanza: (t) => {
    const k = S2(t, 1.5);
    return k < 0.35
      ? { ...idle, p: POSES.lift }
      : { ...idle, p: POSES.throw, thing: ["rock", 30 + (k - 0.35) * 260, -70 - 4 * 60 * (k - 0.35) * (1 - k), 34] };
  },
  sube: (t) => {
    const k = S2(t, 1.8);
    return {
      p: Math.floor(t * 5) % 2 ? POSES.climbA : POSES.climbB,
      x: 0,
      y: -k * 84,
      face: 1,
      thing: ["ladder", 6, 14, 250],
    };
  },
  baja: (t) => {
    const k = 1 - S2(t, 1.8);
    return {
      p: Math.floor(t * 5) % 2 ? POSES.climbA : POSES.climbB,
      x: 0,
      y: -k * 84,
      face: 1,
      thing: ["ladder", 6, 14, 250],
    };
  },
  gira: (t) => ({
    ...idle,
    p: [POSES.idle, { view: "front", f: 1 } as HeroPose, POSES.idle, { view: "rear", f: 8 } as HeroPose][
      Math.floor(t * 9) % 4
    ],
    face: Math.floor(t * 9) % 4 === 2 ? -1 : 1,
  }),
};

let motion: MediaQueryList | undefined;
export function animated(e: string) {
  const word = actionFor(e);
  if (!word || typeof matchMedia === "undefined") return;
  motion ??= matchMedia("(prefers-reduced-motion: reduce)");
  return motion.matches ? undefined : word;
}

function render(g: G, word: Action, t: number) {
  g.lineJoin = g.lineCap = "round";
  if (!(word in ACT) && word !== "esquiva") {
    scene(g, word as Parameters<typeof scene>[1], t);
    return true;
  }
  if (!look) return false;
  const dodge = (t % 2) / 2;
  const side = ease(dodge, 0.18, 0.4) - ease(dodge, 0.7, 0.96);
  const a: Pose =
    word === "esquiva"
      ? {
          ...idle,
          x: -side * 92,
          p: side > 0 && side < 1 ? running(t) : { view: "front", f: 1 },
          face: dodge < 0.5 ? -1 : 1,
        }
      : ACT[word as keyof typeof ACT](t);
  const direction = word === "derecha" || word === "izquierda";
  const wide = direction || !!a.thing || word === "salta" || word === "esquiva";
  const k = wide ? 0.33 : 0.43;
  if (direction) {
    // Directions stay unambiguous even beside "corre".
    arrow(g, 50, 17, word === "derecha" ? 0 : Math.PI, 0.76);
  }
  if (word === "empuja" || word === "jala") arrow(g, 50, 17, word === "jala" ? Math.PI : 0, 0.56);
  if (word === "sube" || word === "baja") arrow(g, 79, 49, word === "sube" ? -Math.PI / 2 : Math.PI / 2, 0.67);
  g.save();
  g.translate(word === "lanza" ? 31 : 50, 87);
  g.scale(k, k);
  g.fillStyle = "rgba(40,60,120,.14)";
  g.beginPath();
  g.ellipse(a.x, 3, 46, 9, 0, 0, 7);
  g.fill();
  if (a.thing) drawArt(g, a.thing[0], a.thing[1], a.thing[2], a.thing[3], { at: a.thing[0] === "rock" ? 0.5 : 1 });
  g.translate(a.x, a.y);
  g.scale(a.face, 1);
  const player = look();
  const fallback = word === "esquiva" && !hasHeroPose(player, a.p.view);
  if (fallback) standIn(g);
  const visible = fallback || paintHero(g, a.p, player, t, true);
  g.restore();
  if (word === "esquiva") {
    const y = -11 + 136 * dodge;
    g.strokeStyle = "#dd4431";
    g.lineWidth = 2;
    for (const x of [45, 50, 55]) {
      g.beginPath();
      g.moveTo(x, y - 9);
      g.lineTo(x, y - 23);
      g.stroke();
    }
    ball(g, 50, y, 10);
  }
  return visible;
}

// Bound both the raster area and the number of cached frames. Repeated
// copies of a cue in the same game reuse one drawing per 30 Hz tick.
type Frame = { ctx: G; at: number; ready: boolean };
const frames = new Map<Action, Frame>();
export function drawAction(g: G, word: Action, x: number, y: number, size: number, now = performance.now()) {
  const tick = Math.floor(now * 0.03);
  let f = frames.get(word);
  if (!f) {
    if (frames.size >= 10) frames.delete(frames.keys().next().value!);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    ctx.scale(1.92, 1.92);
    f = { ctx, at: -1, ready: false };
    frames.set(word, f);
  }
  if (f.at !== tick) {
    f.at = tick;
    f.ctx.clearRect(0, 0, 100, 100);
    f.ctx.save();
    f.ready = render(f.ctx, word, tick / 30);
    f.ctx.restore();
  }
  if (f.ready) g.drawImage(f.ctx.canvas, x - size / 2, y - size / 2, size, size);
  return f.ready;
}

type Tile = { g: G; word: Action; visible: boolean };
const tiles = new Map<HTMLCanvasElement, Tile>();
let observer: IntersectionObserver | undefined,
  raf = 0,
  last = -1;
function step(now: number) {
  const tick = Math.floor(now * 0.03);
  let active = false;
  for (const { g, word, visible } of tiles.values()) {
    if (!visible) continue;
    active = true;
    if (tick === last) continue;
    const n = g.canvas.width;
    g.clearRect(0, 0, n, n);
    drawAction(g, word, n / 2, n / 2, n, now);
  }
  last = tick;
  raf = active ? requestAnimationFrame(step) : 0;
}
export function watchAction(canvas: HTMLCanvasElement, word: Action, px: number) {
  const n = Math.max(1, Math.min(192, Math.round(px * (devicePixelRatio || 1))));
  canvas.width = canvas.height = n;
  const g = canvas.getContext("2d");
  if (!g) return;
  tiles.set(canvas, { g, word, visible: true });
  if (typeof IntersectionObserver !== "undefined") {
    observer ??= new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const item = tiles.get(entry.target as HTMLCanvasElement);
        if (item) item.visible = entry.isIntersecting;
      }
      if (!raf && tiles.size) raf = requestAnimationFrame(step);
    });
    observer.observe(canvas);
  }
  drawAction(g, word, n / 2, n / 2, n);
  if (!raf) raf = requestAnimationFrame(step);
  return () => {
    observer?.unobserve(canvas);
    tiles.delete(canvas);
    if (!tiles.size) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
