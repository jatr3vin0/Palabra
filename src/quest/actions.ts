import { sharp, watchSpeed } from "./speed";
import { objectCell } from "./handActions";
import { drawArt } from "./art";
import { paintHero, POSES, running, type HeroLook, type HeroPose } from "./hero";
import { actionFor, type Action, type original } from "./actionWords";
import { paintScene } from "./paintedActions";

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
    return {
      p: j < 0.38 ? POSES.rise : j < 0.6 ? POSES.top : POSES.fall,
      x: 0,
      y: -4 * 92 * j * (1 - j),
      face: 1,
    };
  },
  corre: (t) => ({ p: running(t), x: Math.sin(t * 1.2) * 14, y: 0, face: 1 }),
  agáchate: (t) => (S2(t, 1.6) < 0.35 ? idle : { ...idle, p: POSES.crouch }),
  saluda: (t) => ({ ...idle, p: { ...POSES.wave, wave: S2(t, 1.8) * 1.8 } }),
  empuja: (t) => {
    const k = S2(t, 2) * 90 - 60;
    return {
      p: POSES.push,
      x: k - 40,
      y: 0,
      face: 1,
      thing: ["crate", k + 54, 0, 104],
    };
  },
  jala: (t) => {
    const k = 40 - S2(t, 2) * 90;
    return {
      p: POSES.pull,
      x: k - 40,
      y: 0,
      face: 1,
      thing: ["crate", k + 31, 0, 99],
    };
  },
  cava: (t) => (S2(t, 0.9) < 0.5 ? { ...idle, p: POSES.dig } : { ...idle, p: POSES.lift }),
  lanza: (t) => {
    const k = S2(t, 1.5);
    return k < 0.35
      ? { ...idle, x: -54, p: POSES.lift, thing: ["rock", -21, -52, 34] }
      : {
          ...idle,
          p: POSES.throw,
          x: -54,
          thing: ["rock", (k - 0.35) * 226, -85 - 4 * 206 * (k - 0.35) * (1 - k), 34],
        };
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
    p: [POSES.idle, { view: "front", f: 1 } as HeroPose, POSES.idle, { view: "rear", f: 8 } as HeroPose][Math.floor(t * 9) % 4],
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
  if (!look) return false;
  const { who, skin } = look();
  // The unarmoured robe keeps the hands free and the face visible.
  const player = { who, skin, stage: 1, gear: {} };
  g.translate(50, 86);
  const k = 100 / 290;
  g.scale(k, k);
  if (!(word in ACT)) return paintScene(g, word as Exclude<Action, keyof typeof ACT>, player, t);
  const a = ACT[word as keyof typeof ACT](t);
  if (word === "derecha" || word === "izquierda") {
    const arrow = objectCell("la_flecha");
    if (!arrow) return false;
    g.save();
    g.translate(0, -195);
    g.scale(a.face, 1);
    g.rotate(Math.PI / 4);
    g.drawImage(arrow, -44, -44, 88, 88);
    g.restore();
  }
  if (word === "cava") {
    if (!drawArt(g, "r-holeground", 42, -4, 42)) return false;
    if (!drawArt(g, "dustpile", -39, -12, 30)) return false;
    const v = S2(t, 0.9);
    if (!drawArt(g, "rock", 22 - 55 * v, -30 - 30 * Math.sin(v * Math.PI), 21, { alpha: 1 - v })) return false;
  }
  const ready =
    !a.thing ||
    drawArt(g, a.thing[0], a.thing[1], a.thing[2], a.thing[3], {
      at: a.thing[0] === "rock" ? 0.5 : 1,
    });
  g.translate(a.x, a.y);
  g.scale(a.face, 1);
  return paintHero(g, a.p, player, t, true) && ready;
}

// Bound both the raster area and the number of cached frames. Repeated
// copies of a cue in the same game reuse one drawing per 30 Hz tick.
type Frame = { ctx: G; at: number; ready: boolean };
const frames = new Map<string, Frame>();
export function drawAction(g: G, word: Action, x: number, y: number, size: number, now = performance.now(), large = false) {
  const tick = Math.floor(now * 0.03);
  // A large lesson must never replace a road tile. Road and game picture
  // cells stay at 192px and keep their identity throughout an animated loop.
  const key = large ? word + ":large" : word;
  let f = frames.get(key);
  if (!f) {
    if (frames.size >= 10) frames.delete(frames.keys().next().value!);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = large ? 492 : 192;
    const ctx = canvas.getContext("2d");
    if (!ctx) return false;
    ctx.scale(canvas.width / 100, canvas.height / 100);
    f = { ctx, at: -1, ready: false };
    frames.set(key, f);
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

export function showingAction(picture: string) {
  const word = animated(picture);
  return word && (frames.get(word)?.ready || frames.get(word + ":large")?.ready);
}
type Tile = {
  g: G;
  word: Action;
  resize: () => void;
  visible: boolean;
  show: (ready: boolean) => void;
  ready: boolean;
};
const tiles = new Map<HTMLCanvasElement, Tile>();
let stopWatching: (() => void) | undefined;
function resizeAll() {
  for (const tile of tiles.values()) tile.resize();
}
function stopSpeed() {
  stopWatching?.();
  stopWatching = undefined;
}
let observer: IntersectionObserver | undefined,
  raf = 0,
  last = -1;
function step(now: number) {
  const tick = Math.floor(now * 0.03);
  let active = false;
  for (const tile of tiles.values()) {
    const { g, word, visible } = tile;
    if (!visible) continue;
    active = true;
    if (tick === last) continue;
    const n = g.canvas.width;
    g.clearRect(0, 0, n, n);
    const ready = drawAction(g, word, n / 2, n / 2, n, now, n > 192);
    if (ready !== tile.ready) {
      tile.ready = ready;
      tile.show(ready);
    }
  }
  last = tick;
  if (active) stopWatching ??= watchSpeed(resizeAll);
  else stopSpeed();
  raf = active ? requestAnimationFrame(step) : 0;
}
export function watchAction(canvas: HTMLCanvasElement, word: Action, px: number, show: (ready: boolean) => void) {
  function resize() {
    const n = Math.max(1, Math.min(px > 140 ? 492 : 192, Math.round(px * sharp())));
    if (canvas.width === n && canvas.height === n) return;
    canvas.width = canvas.height = n;
    // A resolution change clears the backing store even between two ticks.
    // Keep the current pose visible until the animator paints its next one.
    const tile = tiles.get(canvas);
    if (tile?.visible && tile.ready) drawAction(tile.g, word, n / 2, n / 2, n, performance.now(), n > 192);
  }
  resize();
  const g = canvas.getContext("2d");
  if (!g) return;
  tiles.set(canvas, { g, word, resize, visible: true, show, ready: false });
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

  if (!raf) raf = requestAnimationFrame(step);
  return () => {
    observer?.unobserve(canvas);
    tiles.delete(canvas);
    if (!tiles.size) {
      stopSpeed();
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
