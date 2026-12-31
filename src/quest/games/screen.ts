import { observeSize } from "../observeSize";
import { drawCaption, tickCaption } from "./caption";
import type { Scene } from "../engine";
import { onStage, plainStage, rows, stage } from "../stage";
type G = CanvasRenderingContext2D;

// Positions and pointer coordinates stay in the engine's 720 × 1000 space.
// Rasterize at the actual viewport resolution. Adapt the glyphs independently
// from the board so a wider letter key never stretches its letter.
export function drawingSurface(g: G) {
  const bound = new Map<PropertyKey, unknown>();
  function proportion() {
    const m = g.getTransform();
    return Math.hypot(m.a, m.c) / Math.max(0.0001, Math.hypot(m.b, m.d));
  }
  // Sideways the world is wider than the 720 board. Whatever a game draws from edge to edge (sky, sea, road, floor, a painted backdrop)
  // is continued to the edges of the glass here, so no game needs its own code for it.
  let path: number[][] = [], lo = Infinity, hi = -Infinity, low = Infinity, high = -Infinity, now: DOMMatrix | undefined;
  const place = () => (now ??= g.getTransform());
  const unit = () => g.canvas.width / (stage.r - stage.l);
  const world = (x: number) => { const m = place(); return stage.l + (m.a * x + m.e) / unit(); };
  const flat = () => { const m = place(); return Math.abs(m.b) + Math.abs(m.c) < 1e-6 && Math.abs(m.a) > 1e-6; };
  /** Local x, moved out by the hidden part of the stage when it lies on an edge of the board. */
  const out = (x: number) => {
    const w = world(x), m = place();
    return w <= 1.5 ? x + (stage.l * unit()) / m.a : w >= 718.5 ? x + ((stage.r - 720) * unit()) / m.a : x;
  };
  const point = (x: number, y: number) => { if (stage.wide && flat()) { const w = world(x); if (w < lo) lo = w; if (w > hi) hi = w; if (y < low) low = y; if (y > high) high = y; } };
  const XS: Record<string, number[]> = { moveTo: [0], lineTo: [0], quadraticCurveTo: [0, 2], bezierCurveTo: [0, 2, 4], arcTo: [0, 2], arc: [], ellipse: [], closePath: [], rect: [] };
  const names = Object.keys(XS);
  const calls = names.map((n) => (g[n as "lineTo"] as (...a: number[]) => void).bind(g));
  function step(k: number) {
    const xs = XS[names[k]];
    return (...a: number[]) => {
      if (stage.wide) {
        path.push([k, ...a]);
        if (names[k] === "rect") { point(a[0], a[1]); point(a[0] + a[2], a[1] + a[3]); } else for (const i of xs) point(a[i], a[i + 1]);
      }
      calls[k](...a);
    };
  }
  function paint(kind: "fill" | "stroke" | "clip") {
    const go = g[kind].bind(g) as (...a: unknown[]) => void;
    return (...a: unknown[]) => {
      if (!a.length && stage.wide && lo <= 1.5 && hi >= 718.5 && path.length < 4000 && flat()) {
        g.beginPath();
        for (const [k, ...p] of path) {
          if (names[k] === "rect") { const x = out(p[0]), X = out(p[0] + p[2]); calls[k](x, p[1], X - x, p[3]); }
          else { for (const i of XS[names[k]]) p[i] = out(p[i]); calls[k](...p); }
        }
      }
      go(...a);
    };
  }
  const steps: Record<string, unknown> = Object.fromEntries(names.map((n, k) => [n, step(k)]));
  for (const k of ["fill", "stroke", "clip"] as const) steps[k] = paint(k);
  steps.beginPath = () => { path = []; lo = low = Infinity; hi = high = -Infinity; g.beginPath(); };
  for (const k of ["save", "restore", "translate", "scale", "rotate", "transform", "setTransform", "resetTransform"]) {
    const f = (g[k as "translate"] as (...a: unknown[]) => void).bind(g);
    steps[k] = (...a: unknown[]) => { now = undefined; f(...a); };
  }
  steps.fillRect = (x: number, y: number, w: number, h: number) => {
    if (stage.wide && flat() && world(Math.min(x, x + w)) <= 1.5 && world(Math.max(x, x + w)) >= 718.5) {
      const X = out(x + w); x = out(x); w = X - x;
      if (y <= 1 && stage.t < 0) { h -= stage.t; y += stage.t; }
    } else if (!stage.wide && stage.t < 0 && y <= 1 && h > 0 && x <= 1 && x + w >= 719 && upper(y) <= 1.5) { h -= stage.t; y += stage.t; }
    g.fillRect(x, y, w, h);
  };
  /** A painted backdrop goes on as its own mirror image: sharp, and without a seam. */
  function mirror(a: [CanvasImageSource, number, number, number?, number?]) {
    const [img, x, y] = a, size = img as HTMLCanvasElement, w = a[3] ?? size.width, h = a[4] ?? size.height;
    if (!flat() || place().a <= 0 || world(x) > 1.5 || world(x + w) < 718.5) return;
    const k = size.width / w, u = unit() / place().a;
    const left = (world(x) - stage.l) * u, right = (stage.r - world(x + w)) * u;
    if (left > 0.5) { g.save(); g.translate(x + 0.6 / place().a, 0); g.scale(-1, 1); g.drawImage(img, 0, 0, Math.min(size.width, left * k), size.height, 0, y, Math.min(w, left), h); g.restore(); }
    if (right > 0.5) { const v = Math.min(w, right); g.save(); g.translate(x + w - 0.6 / place().a, 0); g.scale(-1, 1); g.drawImage(img, size.width - v * k, 0, v * k, size.height, -v, y, v, h); g.restore(); }
  }
  /** Upright the board begins a little under the top of the glass: the sky of a backdrop goes on up there, as its own mirror image. */
  const upper = (y: number) => { const m = place(); return stage.t + ((m.d * y + m.f) * (stage.b - stage.t)) / g.canvas.height; };
  function above(a: [CanvasImageSource, number, number, number?, number?]) {
    const [img, x, y] = a, size = img as HTMLCanvasElement, w = a[3] ?? size.width, h = a[4] ?? size.height, m = place();
    if (!flat() || m.a <= 0 || m.d <= 0 || upper(y) > 1.5 || upper(y) < stage.t || world(x) > 1.5 || world(x + w) < 718.5) return;
    const need = Math.min(h, ((upper(y) - stage.t) * g.canvas.height) / (stage.b - stage.t) / m.d), k = size.height / h;
    if (need > 0.5) { g.save(); g.translate(0, y + 0.6 / m.d); g.scale(1, -1); g.drawImage(img, 0, 0, size.width, Math.max(1, need * k), x, 0, w, need); g.restore(); }
  }
  const text = (kind: "fillText" | "strokeText") => (t: string, x: number, y: number, max?: number) => {
    const q = proportion();
    if (q > 0.92 && q < 1.1) {
      if (max === undefined) g[kind](t, x, y);
      else g[kind](t, x, y, max);
      return;
    }
    const fit = q > 1 ? Math.min(1.25, Math.sqrt(q)) : Math.max(0.74, q);
    g.save();
    g.translate(x, y);
    g.scale(fit / q, fit);
    if (max === undefined) g[kind](t, 0, 0);
    else g[kind](t, 0, 0, (max * q) / fit);
    g.restore();
  };
  const write = text("fillText"), outline = text("strokeText");
  function image(...args: Parameters<G["drawImage"]>) {
    if ((args.length as number) === 9) {
      const [im, u, v, uw, vh, x, y, w, h] = args as unknown as [CanvasImageSource, number, number, number, number, number, number, number, number], q = proportion();
      if (im instanceof HTMLImageElement && w < 410 && (q > 1.1 || q < 0.92)) { // tiles stamped from a canvas must fill their cell
        const f = q > 1 ? Math.min(1.32, Math.sqrt(q)) : Math.max(0.83, q), W = (w * f) / q, H = h * f;
        g.drawImage(im, u, v, uw, vh, x + (w - W) / 2, y + (h - H) / 2, W, H);
        return;
      }
    }
    const a = args as unknown as [CanvasImageSource, number, number, number, number];
    if ((args.length as number) === 5 && a[3] < 410) {
      const q = proportion();
      if (q > 1.1 || q < 0.92) {
        const m = g.getTransform(),
          x = a[1] + a[3] / 2,
          y = a[2] + a[4] / 2;
        const f = q > 1 ? Math.min(1.32, Math.sqrt(q)) : Math.max(0.83, q);
        g.save();
        g.translate(x, y);
        const n = g.getTransform();
        g.setTransform((m.a * f) / q, m.b * f, (m.c * f) / q, m.d * f, n.e, n.f);
        g.drawImage(a[0], -a[3] / 2, -a[4] / 2, a[3], a[4]);
        g.restore();
        return;
      }
    }
    if (stage.wide && (args.length as number) <= 5) mirror(a);
    else if (!stage.wide && stage.t < 0 && (args.length as number) <= 5) above(a);
    g.drawImage(...args);
  }
  function arc(x: number, y: number, r: number, a: number, b: number, ccw = false) {
    // Preserve the silhouette of circular pickups and score rings.
    const q = proportion();
    if (r <= 95 && q > 1.3) {
      if (stage.wide) path.push([names.indexOf("ellipse"), x, y, (r * 1.25) / q, r * 1.25, 0, a, b, +ccw]);
      g.ellipse(x, y, (r * 1.25) / q, r * 1.25, 0, a, b, ccw);
    } else if (r <= 160 && q < 0.92 && Math.abs(b - a) > 6.2) g.ellipse(x, y, r, r * q, 0, a, b, ccw); // upright the board is stretched tall: a ball is not an egg
    else {
      if (stage.wide) path.push([names.indexOf("arc"), x, y, r, a, b, +ccw]);
      g.arc(x, y, r, a, b, ccw);
    }
  }
  /** A full circle drawn with two equal radii (suns, planets, balls) stays a circle sideways. */
  function ellipse(x: number, y: number, a: number, b: number, turn: number, from: number, to: number, ccw = false) {
    if (a === b && a < 160) { const q = proportion(); if (q > 1.3) { b *= 1.12; a = b / q; } else if (q < 0.92) b = a * q; }
    (steps.ellipse as (...v: number[]) => void)(x, y, a, b, turn, from, to, +ccw);
  }
  // Correct labels and sprite stamps. Paths, platforms and hit regions
  // share the same projection, including when a game has its own scrolling camera.
  return new Proxy(g, {
    get(target, k) {
      if (k === "arc") return arc;
      if (k === "ellipse") return ellipse;
      if (k === "fillText") return write;
      if (k === "strokeText") return outline;
      if (k === "drawImage") return image;
      if (k in steps && typeof k === "string") return steps[k];
      if (bound.has(k)) return bound.get(k);
      const v = Reflect.get(target, k, target);
      if (typeof v !== "function") return v;
      const method = v.bind(target);
      bound.set(k, method);
      return method;
    },
    set: (target, k, value) => Reflect.set(target, k, value, target),
  });
}

/** Thumb buttons, in real pixels: never smaller than a thumb. The same size for every game and, in PathGame, for every path. */
export const padSize = (w: number, h: number) => (h > w ? Math.min(96, Math.max(72, w * 0.205)) : Math.min(96, Math.max(72, h * 0.27)));

/** How big hearts, goal and word are. Sideways the width counts too: on an iPhone SE (667 wide) the "?" lay on the goal, "1/" instead of "1/8". */
const hudSize = (w: number, h: number, upright: boolean) => Math.min(1.35, upright ? w / 393 : Math.min(h / 323, w / 715));

/**
 * The two HUD rows (hearts, word) in real pixels. Upright: one under the other. Sideways: next to each other in one strip, because a second row
 * would cost a fifth of the height. ox/oy = pixels per HUD unit of the stretched layer, z = pixels per unit we want.
 */
function hudRows(shell: HTMLElement, w: number, h: number, ox: number, oy: number, upright: boolean) {
  const x0 = (w - 720 * ox) / 2, k = hudSize(w, h, upright);
  const rows = upright
    ? [{ l: 8, t: 7, r: w - 8, z: 0.84 * k }, { l: 8, t: 7 + 50 * k, r: w - 8, z: 0.74 * k }]
    : [{ l: 8, t: 6, r: w * 0.46, z: 0.84 * k }, { l: w * 0.46 + 8, t: 2, r: w - 8, z: 0.68 * k }];
  rows.forEach((r, i) => {
    const set = (n: string, v: number, u = "") => shell.style.setProperty(`--h${i + 1}-${n}`, v + u);
    if (!i) set("exit", 38 / r.z, "px");
    set("l", (r.l - x0) / ox, "px"); set("t", r.t / oy, "px"); set("w", (r.r - r.l) / r.z, "px"); set("d", 52 / r.z, "px"); set("x", r.z / ox); set("y", r.z / oy);
  });
}

/** Every glass gets the whole picture and the buttons: phone, tablet and computer (a mouse presses them too, the keyboard goes on working).
    Until 28 December a computer got a narrow upright board between two empty blue sides. */
export function mobile() {
  return typeof document !== "undefined";
}
/** Height of the strip with hearts and word, sideways, in real pixels. */
const STRIP = 56; // with two lines (word and meaning) the bar is 3 higher
/** The little strip under the word with the last answer and the streak: its height in real pixels (both ways) and, upright, where the word bar ends when it has two lines. */
const NOTE = 19, BAR = 122;
/** Which rows of the board to show (top, bottom, in game units: empty rows are left out, so everything gets bigger), and px kept free for thumbs. */
const WIDE: Record<string, [number?, number?, number?, number?]> = {
  adivina: [130, 950], ahorcado: [130, 960], arcoiris: [165, 900], aviones: [160, 900], bandejas: [165, 985], barriles: [170, 880],
  bloques: [145, 870], bombas: [170, 800], burbujas: [165, 900], buscaminas: [170, 815], calle: [90, 898], campanas: [160, 960],
  capsulas: [175, 905], carrera: [190, 944], carriles: [160, 900], ciempies: [150, 790], columnas: [165, 870], comando: [200, 900],
  comecocos: [150, 800], conecta: [165, 980], crucigrama: [120, 1000], defensor: [180, 900], deletrea: [185, 985], empuja: [160, 850],
  escalada: [130, 960], escuadron: [180, 900], examen: [188, 646], excava: [172, 910], flipper: [150, 950], frases: [135, 960], gemas: [165, 865],
  hamburguesa: [160, 780], honda: [150, 985], invasores: [150, 950], justa: [180, 920], laberinto: [145, 800], ladrillos: [150, 970],
  meteoros: [155, 860], misiles: [160, 870], modulo: [160, 880], neon: [150, 790], nieve: [165, 880], parejas: [170, 960],
  piedras: [160, 985], pildoras: [165, 875], piramide: [175, 830], pompas: [160, 800], rayo: [160, 900], selva: [165, 900],
  serpiente: [150, 785], simon: [125, 1000], tuberias: [165, 850], tunel: [150, 800], vuelo: [160, 960], zona: [165, 960],
};
// padStart scales these boards around y=160 before screen fitting.
// Share that transform so a short phone does not pay for the pad twice.
export function pilotScale(id: string, height: number) {
  if (id !== "carriles" && id !== "invasores" && id !== "zona") return 1;
  const reserve = id === "carriles" ? 156 : 88;
  return Math.min(1, Math.max(0.48, (0.84 - reserve / height) / (id === "carriles" ? 0.67 : 0.8)));
}
// Last playable edge or gauge in portrait world coordinates. Include the
// bottom tile or the whole pictured / written answer around its center.
const lowerTarget: Partial<Record<string, number>> = {
  serpiente: 784,
  bombas: 831,
  burbujas: 807 + 93,
  selva: 711 + 97,
  modulo: 697 + 87,
  // Also protect the pilot at full travel and the outermost playable
  // tile. The board extends behind the pad only below these positions.
  aviones: 842 + 58,
  calle: 834 + 43,
  rayo: 781 + 55,
  campanas: 802 + 48,
  escuadron: 712 + 52,
  justa: 859 + 40,
  nieve: 65 + .89 * 843,
  pompas: 188 + .68 * 853,
  excava: 804 + 31,
  comecocos: 738 + 20,
  laberinto: 759 + 27,
  ciempies: 205 + (942 - 195) * .729 + 24,
  arcoiris: 756,
  meteoros: 768,
  piramide: 728 + 36 + 40, // five-row diamond and its lower face
  // Include the visible pickup ring at the crest of the terrain, the
  // full flight envelope, and controls outside the walkable grid.
  defensor: 787 + 46 + 17 - 26 + 44 + 3,
  capsulas: 856 + 44,
  empuja: 760 + 90,
  buscaminas: 718 + 53,
  barriles: 786,
  tuberias: 776,
  comando: 930 - 136, // tank tread, after the camera shift
  neon: 691 + 40,
  carriles: 807 + 12 + 75,
  carrera: 930 + 5, // rival bar below the car, including the stroke
  zona: 927 + 67, // exhaust at maximum thrust
  invasores: 887 + 60, // charging ring
  tunel: 815 + 42, // outer docking position and half the hull
};
export function screen<S extends Scene>(scene: S, id = ""): S {
  const tick = scene.update; scene.update = (dt) => { tickCaption(dt); tick(dt); };
  if (!mobile()) return scene; // a test without a page
  const draw = scene.draw,
    dispose = scene.destroy;
  let surface: G | undefined, frame: HTMLElement | undefined, cleanup: (() => void) | undefined;
  let painted = 0;
  let scaleX = 1,
    scaleY = 1;
  // Taken at once: the game before this one is only cleaned up later.
  let mine = rows.now, relayout: (() => void) | undefined;
  rows.now = undefined;
  function attach(canvas: HTMLCanvasElement) {
    const shell = canvas.parentElement;
    if (!shell) return;
    frame = shell;
    const css = document.createElement("style");
    css.textContent = `
 .pal-display{overflow:visible!important;box-shadow:none!important;background:transparent!important}
 .pal-display>canvas{transform:translateY(var(--pal-up,0)) scale(var(--pal-x),var(--pal-y));transform-origin:center;border-radius:0!important}
 .pal-display>canvas+div{transform:translateY(var(--pal-up,0)) scale(var(--pal-hud),var(--pal-y));transform-origin:center}
 body[data-screen]:not([data-screen=play]) .pal-display>canvas+div{transform:none}
 body:has([data-page]) :is(#arcade-controls,#pal-power,#pal-help){display:none!important}
 body.testing:has(.pal-display) #root>div:first-child{top:0!important;bottom:0!important}
 body.testing:has(.pal-display) #toolbar{background:none;pointer-events:none;padding:env(safe-area-inset-top) max(5px,env(safe-area-inset-right)) 0 max(5px,env(safe-area-inset-left))}
 body.testing:has(.pal-display) #toolbar button{pointer-events:auto;background:#07152780;color:#fff;border:1px solid #b6fcff54;border-radius:24px;font-size:13px;min-height:38px;padding:0 12px;text-shadow:0 1px 3px #00152a}
 body.testing:has(.pal-display) #playing{visibility:hidden}
 body[data-screen=play] .pal-display>canvas+div>div:has(>button[aria-label="Salir"]){left:var(--h1-l);top:var(--h1-t);right:auto;height:52px;width:calc((var(--h1-w) - var(--dock,0)*var(--h1-d))/var(--fit,1));transform:translateY(calc(27px*var(--h1-y)*(1 - var(--fit,1)))) scale(calc(var(--h1-x)*var(--fit,1)),calc(var(--h1-y)*var(--fit,1)));transform-origin:0 0}
 
 body[data-screen=play] .pal-display button[aria-label="Salir"]{--target:calc(var(--h1-exit,0px)/var(--fit,1));width:max(70px,var(--target));height:max(50px,var(--target))}
 body[data-screen=play] .pal-display>canvas+div>div:has(>button[aria-label="Escuchar"]){left:var(--h2-l);top:var(--h2-t);right:auto;width:calc(var(--h2-w) - var(--dock,0)*var(--h2-d));transform:scale(var(--h2-x),var(--h2-y));transform-origin:0 0}
 @media(orientation:portrait){
 body.testing:has(.pal-display) #root>div:first-child{top:calc(42px + env(safe-area-inset-top))!important;bottom:max(0px,calc(env(safe-area-inset-bottom) - env(safe-area-inset-top)))!important}
 body.testing:has(.pal-display) #toolbar{min-height:42px;background:#111c34}
 body.testing:has(.pal-display) #playing{visibility:visible}
 }
 `;
    document.head.append(css);
    shell.classList.add("pal-display");
    // What is left around the board is filled with a soft, living copy of the game itself instead of black bars.
    const glow = document.createElement("canvas"), light = glow.getContext("2d");
    glow.id = "pal-glow"; glow.width = 36; glow.height = 24;
    glow.style.cssText = "position:absolute;inset:-6%;width:112%;height:112%;filter:blur(16px) brightness(.62) saturate(1.25);pointer-events:none";
    const around = shell.parentElement?.parentElement;
    around?.prepend(glow);
    // Reading the canvas from inside draw() stalls WebKit until the
    // frame is flushed. Keep the copy deferred. If paint is slow, share
    // its cost across four frames, with a short cap for slow scenes.
    let sampled = -Infinity;
    const lamp = window.setInterval(() => {
      if (!painted || glow.style.display === "none" || !canvas.width || !canvas.height) return;
      const now = performance.now();
      if (painted < 4 && now - sampled < 320) return;
      sampled = now;
      painted = 0;
      light?.drawImage(canvas, 0, canvas.height * 0.2, canvas.width, canvas.height * 0.8, 0, 0, 36, 24);
    }, 90);
    function layout() {
      const viewport = shell!.parentElement?.parentElement;
      const w = viewport?.clientWidth || innerWidth,
        h = viewport?.clientHeight || innerHeight;
      const s = Math.min(w / 720, h / 1000);
      if (!(s > 0)) return;
      // Upright, big thumb buttons get their own strip under the board, so they cover no more of the game than small ones did.
      const pads = document.getElementById("arcade-controls"), upright = h > w;
      let deck = upright && pads ? Number(pads.dataset.rows || 1) * Math.max(0, padSize(w, h) - Math.min(74, Math.max(56, w * 0.15))) + (pads.dataset.rows ? 14 : 0) : 0;
      // Fit the last target above the top key, including its safe-area offset.
      const edge = lowerTarget[id];
      if (upright && edge && pads) {
        const lastTarget = 160 + (edge - 160) * pilotScale(id, innerHeight);
        const up = pads.querySelector<HTMLElement>("[data-dir=up]");
        if (up) {
          // The first layout can run while the play controls are display:none.
          // Use their CSS dimensions even then, never a zero offsetTop.
          const key = getComputedStyle(up), pad = padSize(innerWidth, innerHeight);
          const bottom = parseFloat(key.bottom) || pad + 18;
          // The ready animation grows about the center. Reserve its
          // peak height before the first shot, without moving the board
          // every time the key pulses.
          const pulse = id === "zona" || id === "invasores" || id === "carrera";
          const reach = (parseFloat(key.height) || pad) * (pulse ? 1.06 : 1);
          const limit = innerHeight - bottom - reach - (viewport?.getBoundingClientRect().top ?? 0) - 3;
          const top = WIDE[id][0]!, first = (BAR + NOTE) * hudSize(w, h, true) + 7;
          // Invert the portrait mapping below for both the full stage and
          // the stage shifted down to clear the word strip.
          const height = first + (limit - first) * (1000 - top) / (lastTarget - top);
          if (limit > first) deck = Math.max(deck, h - Math.min(height, limit * 1000 / lastTarget));
        }
      }
      scaleY = (h - deck) / (s * 1000);
      const full = w / (s * 720);
      scaleX = full;
      stage.wide = !upright;
      const small = hudSize(w, h, upright), note = NOTE * small;
      if (upright) {
        // The same rule as sideways: the first row the game uses begins under the word and the strip of the last answer. The sky above it goes on behind the hearts.
        plainStage();
        const top = (window as unknown as { __rows?: boolean }).__rows ? 1000 : (WIDE[id]?.[0] ?? 165), H = h - deck, bar = BAR * small, q = (bar + note + 7) / H;
        stage.t = Math.min(0, (top - 1000 * q) / (1 - q));
        const u = (1000 - stage.t) / H;
        Object.assign(stage, { free: Math.max(top, stage.t + (bar + note + 7) * u), note: stage.t + (bar + 3 + note / 2) * u, noteX: 360, noteK: small * u });
      } else {
        // Sideways: the action between the thumbs, in nearly its real shape; the same world goes on to all four edges.
        const [top, bottom, l, r] = (window as unknown as { __rows?: boolean }).__rows ? [] : [...(mine ?? WIDE[id]?.slice(0, 2) ?? []), ...(WIDE[id]?.slice(2) ?? [])], pad = padSize(w, h);
        const left = l ?? (pads ? 2 * pad + 14 : 0), right = r ?? (pads ? (pads.querySelector("[data-dir=act]") ? 2 : 1) * (pad + 8) + 8 : 0);
        const y0 = top ?? 95, y1 = bottom ?? 1000, ux = (w - left - right) / 720, strip = STRIP * Math.max(1, small) + note, uy = (h - strip) / (y1 - y0);
        Object.assign(stage, { l: -left / ux, r: 720 + right / ux, t: y0 - strip / uy, b: y1, free: y0, note: y0 - (note / 2 + 1) / uy, noteX: (w * 0.73 - left) / ux, noteK: small / uy });
      }
      glow.style.display = deck ? "" : "none";
      shell!.style.setProperty("--pal-up", -deck / 2 / s + "px");
      hudRows(shell!, w, h - deck, s * Math.min(scaleX, 1.45), (h - deck) / 1000, upright);
      shell!.style.setProperty("--pal-x", String(scaleX));
      shell!.style.setProperty("--pal-y", String(scaleY));
      shell!.style.setProperty("--pal-hud", String(Math.min(scaleX, 1.45)));
    }
    const viewport = shell.parentElement?.parentElement;
    const unwatch = viewport && observeSize(viewport, layout);
    layout();
    window.addEventListener("resize", layout);
    relayout = layout;
    cleanup = () => {
      unwatch?.();
      window.clearInterval(lamp);
      glow.remove();
      plainStage();
      window.removeEventListener("resize", layout);
      shell.classList.remove("pal-display");
      for (const k of ["--pal-x", "--pal-y", "--pal-hud", "--pal-up"]) shell.style.removeProperty(k);
      const s = canvas.height / 1000 / scaleY;
      canvas.width = Math.round(s * 720);
      canvas.height = Math.round(s * 1000);
      css.remove();
      frame = undefined;
      cleanup = undefined;
      relayout = undefined;
    };
  }
  scene.draw = (g) => {
    if (!frame) attach(g.canvas);
    if (rows.now) { mine = rows.now; rows.now = undefined; relayout?.(); }
    const m = g.getTransform(),
      w = Math.round(m.a * 720 * scaleX),
      h = Math.round(m.d * 1000 * scaleY);
    if (g.canvas.width !== w) g.canvas.width = w;
    if (g.canvas.height !== h) g.canvas.height = h;
    surface ??= drawingSurface(g);
    onStage(surface);
    const at = g.getTransform();
    draw(surface);
    painted++;
    if (id !== "examen") { g.save(); g.setTransform(at); drawCaption(g, stage.wide ? innerWidth * 0.52 : innerWidth - 16); g.restore(); } // an exam never prints what it asks him to hear
  };
  scene.destroy = () => {
    cleanup?.();
    dispose?.();
  };
  return scene;
}
