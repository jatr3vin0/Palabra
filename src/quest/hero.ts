/**
 * THE HERO, once, for every screen, game and road (bible §12, step 2). A painted pose + the six armor pieces, each in its own tier:
 * any of the 262,144 mixes works in all 56 poses. Chest, belt, boots and helmet are layers baked onto each pose (scripts/hero-art/bake.py, from the
 * owner's sheets in src-art/); sword and shield hang on the hands (or on the back when the hands are busy). hero-anchors.json: head, neck, lean, hands.
 * Feet at (0,0), 150 units tall.
 */
import { heroImage, heroSource } from "./heroSheets";
import anchorsJson from "./data/hero-anchors.json";
import { skinTint } from "./skin";

export type HeroView = "side" | "act" | "rear" | "front";
export type HeroLook = { who: "boy" | "girl"; skin: string; stage: number; gear: Record<string, number> };
export type HeroPose = { view: HeroView; f: number; /** seconds since he raised his hand to greet: the open hand swings */ wave?: number; listen?:number };
type Anchor = { h: [number, number]; t: number; n: [number, number]; a: number; H: [number, number][] };
const ANCHORS = anchorsJson as unknown as Record<HeroView, Anchor[]>;
const C = 320, MID = 160, FOOT = 311, K = 150 / 290;
const TOP = 64, CH = C + TOP; // every drawing has room above it in the dressed sheet: crests, wings and the halo rise over the frame he was painted in

// ---------------------------------------------------------------- pictures
const pics = new Map<string, Promise<HTMLImageElement | null>>();
function pic(path: string): Promise<HTMLImageElement | null> {
  let p = pics.get(path);
  if (!p) {
    p = heroImage(path).then(im => { if (!im) setTimeout(() => pics.delete(path), 700); return im; });
    pics.set(path, p);
  }
  return p;
}
const items = new Map<string, HTMLImageElement | null>();
export function item(name: string): HTMLImageElement | null {
  if (!items.has(name)) { items.set(name, null); void pic(`items/${name}.webp`).then((im) => { if (im) items.set(name, im); else items.delete(name); }); }
  return items.get(name) ?? null;
}

// ---------------------------------------------------------------- one dressed sheet per view, kept until the outfit changes
type Sheet = { key: string; cv: HTMLCanvasElement | null };
const sheets = new Map<string, Sheet>();   // slot (who + view) → the newest outfit asked for; the old one stays on screen until the new one is ready
const shown = new Map<string, HTMLCanvasElement>();
const LAYERS = [["shoes", "boots"], ["breastplate", "chest"], ["belt", "belt"], ["helmet", "helmet"]] as const;

// The family's walk sheets came on white paper. Key only the connected
// background once on decode, preserving the cream robe and the eyes.
function keyPaper(d: Uint8ClampedArray, width: number) {
  const stack = new Int32Array(d.length / 4);
  let n = 0;
  function visit(i: number) {
    if (d[i + 3] !== 255) return;
    const light = Math.min(d[i], d[i + 1], d[i + 2]);
    if (light < 210 || Math.max(d[i], d[i + 1], d[i + 2]) - light > 22) {
      // Fade the paper's antialiased edge on dark boards.
      if (light > 85) d[i + 3] = Math.max(0, (210 - light) * 2);
      return;
    }
    d[i + 3] = 0;
    stack[n++] = i;
  }
  // Each cell is separated from the next by white margins.
  visit(0);
  while (n) {
    const i = stack[--n];
    visit(i - 4);
    visit(i + 4);
    visit(i - width * 4);
    visit(i + width * 4);
  }
}
// These sheets already carry alpha, including holes between props and fingers.
const cutouts = ["pastime", "craft", "friends", "voice", "nature", "change"] as const;
export type ActivitySheet = (typeof cutouts)[number] | "express" | "meal" | "wash" | "ride" | "school" | "daily" | "care" | "sport" | "kitchen" | "hobby" | "garden" | "hand" | "feel" | "kind" | "work" | "teach";
type SheetView = HeroView | "walk" | ActivitySheet;
/** The white robe becomes rags, the skin takes the player's colour. */
function repaint(cv: HTMLCanvasElement, L: HeroLook, view: SheetView): void {
  const g = cv.getContext("2d", { willReadFrequently: true })!, im = g.getImageData(0, 0, cv.width, cv.height), d = im.data;
  if (cutouts.some((name) => name === view)) {
    if (view === "nature") return;
    if (view === "change") {
      // Keep the barrel and puppy in their painted colours. The fur
      // touches the cheek in the second pose and can fool skin detection.
      const row = CH * cv.width * 4;
      skinTint(d.subarray(0, row), cv.width, CH, L.skin, { core: 2, near: 4 });
      const feet = TOP + 240, hands = TOP + 203;
      skinTint(d.subarray(3 * row, 3 * row + hands * cv.width * 4), cv.width, hands, L.skin, { core: 3 });
      skinTint(d.subarray(3 * row + feet * cv.width * 4), cv.width, CH - feet, L.skin, { min: 142, core: 2 });
      for (const frame of [0, 1]) {
        const x = frame * C, y = 2 * CH + TOP;
        const width = frame ? 165 : 178;
        const child = g.getImageData(x, y, width, C);
        skinTint(child.data, width, C, L.skin, { core: 2, near: 4 });
        for (let line = 0; line < C; line++) {
          // Below the hands the puppy's raised paw extends towards the child.
          const start = line * width * 4;
          const end = start + (line < 217 ? width : line < 229 ? 145 : 65) * 4;
          d.set(child.data.subarray(start, end), ((y + line) * cv.width + x) * 4);
        }
      }
    } else {
      skinTint(d, cv.width, cv.height, L.skin, { core: 2, near: 4 });
    }
    g.putImageData(im, 0, 0);
    return;
  }
  if (L.who === "boy" && (view === "meal" || view === "wash" || view === "feel" || view === "kind" || view === "work" || view === "teach")) {
    // The family's second pair of sheets is chroma keyed. Fade the green
    // backing once when decoding, including gaps between arms and sleeves.
    for (let i = 0; i < d.length; i += 4) {
      const green = d[i+1] - Math.max(d[i], d[i+2]);
      if (green <= 8) continue;
      // The green check inside the answer balloon and the leaves inside
      // the easel are part of the painting. Preserve those interior areas.
      const x = (i >> 2) % cv.width, y = Math.floor((i >> 2) / cv.width) - TOP;
      if (view === "kind" && x >= 415 && x <= 446 && y >= 2*CH + 52 && y <= 2*CH + 80) continue;
      if (view === "teach" && x%C >= 194 && x%C <= 255 && y >= CH + 129 && y <= CH + 197) continue;
      d[i+3] = Math.max(0, 255 - (green - 8) * 4);
    }
  } else if (!(view in ANCHORS)) {
    for (let row = 0; row < cv.height; row += CH)
      keyPaper(d.subarray((row + TOP) * cv.width * 4, (row + CH) * cv.width * 4), cv.width);
  }
  // The question marks, flower and answer balloons share skin hues.
  // Save their keyed pixels once per sheet, before tinting skin and robes.
  const props: [number, Uint8ClampedArray][] = [];
  function preserve(row: number, x: number, y: number, w: number, h: number) {
    for (let line = 0; line < h; line++) {
      const start = ((row * CH + TOP + y + line) * cv.width + x) * 4;
      props.push([start, d.slice(start, start + w * 4)]);
    }
  }
  for (const left of [0, C]) {
    if (view === "teach") {
      preserve(0, left + 196, 7, 86, 89);
      preserve(1, left + 184, 103, 78, 93);
    } else if (view === "kind") {
      preserve(2, left + 40, 8, 102, 89);
    }
  }
  const cols = cv.width / C, heads = view in ANCHORS ? ANCHORS[view as HeroView].map((A) => A.h) : [];
  if (L.stage < 1) for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    const r = d[i], gr = d[i + 1], b = d[i + 2], mx = Math.max(r, gr, b), sat = (mx - Math.min(r, gr, b)) / (mx || 1);
    if (sat < 0.3 && mx > 105 && !(r > 165 && sat > 0.27 && r - gr > 22)) { const x = (i >> 2) % cv.width, y = ((i >> 2) / cv.width) | 0, H = heads[((y / CH) | 0) * cols + ((x / C) | 0)]; if (H && (x % C - H[0]) ** 2 + (y % CH - TOP - H[1]) ** 2 < 1300) continue; /* his teeth and the white of his eyes are not cloth */
      // Keep the same cloth texture at each pose's original four-column coordinates.
      const row = Math.floor(y / CH), u = x + (row % 2) * cv.width, v = Math.floor(row / 2) * CH + y % CH;
      const n = Math.sin(u * 0.19 + Math.sin(v * 0.11) * 2) * Math.sin(v * 0.16) > 0.55 ? 0.8 : 1; d[i] = r * 0.64 * n; d[i + 1] = gr * 0.52 * n; d[i + 2] = b * 0.4 * n; }
  }
  skinTint(d, cv.width, cv.height, L.skin);
  for (const [start, pixels] of props) d.set(pixels, start);
  g.putImageData(im, 0, 0);
}
function sheet(L: HeroLook, view: SheetView, exact = false): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const slot = `${L.who}|${view}`, key = `${L.skin}|${L.stage < 1 ? 0 : 1}|${LAYERS.map(([g]) => L.gear[g] ?? 0).join()}`;
  // One sheet per look, not per view: two pictures of him in different clothes on one screen (a story card over the map) used to cancel each other's loading for ever, and he stayed in his old rags.
  const id = `${slot}|${key}`, s = sheets.get(id);
  if (s) { sheets.delete(id); sheets.set(id, s); if (s.cv) return s.cv; }
  else {
    const same = [...sheets.keys()].filter((k) => k.startsWith(slot + "|")); for (const k of same.slice(0, -1)) sheets.delete(k); // the last two looks stay in memory
    const mine: Sheet = { key, cv: null }, helm = L.gear.helmet ?? 0; // under an open helmet (1-3) the face shows, under a closed one (4-8) nothing of the head does
    // Four cards may need four different activities. Bound the extra
    // canvases on older iPhones even when the entire deck is visited.
    if (!(view in ANCHORS) && view !== "walk") {
      const activities = [...sheets.keys()].filter(k => {
        const v = k.split("|")[1];
        return v !== "walk" && !(v in ANCHORS);
      });
      for (const k of activities.slice(0, -7)) {
        const old = sheets.get(k)?.cv;
        if (old) for (const [key, value] of shown) if (value === old) shown.delete(key);
        sheets.delete(k);
      }
    }
    sheets.set(id, mine);
    const want = [`pose/${L.who}${helm > 3 ? "c" : helm ? "h" : ""}-${view}.webp`, ...LAYERS.filter(([g]) => (L.gear[g] ?? 0) > 0).map(([g, f]) => `pose/${f}-${L.gear[g]}-${view}.webp`)];
    void Promise.all(want.map(pic)).then((ims) => {
      if (sheets.get(id) !== mine) return;
      if (!ims[0] || ims.includes(null)) { sheets.delete(id); return; } // no network yet: asked again at the next frame
      const cv = document.createElement("canvas"); const w = ims[0].naturalWidth, rows = ims[0].naturalHeight / C; cv.width = w; cv.height = rows * CH;
      const g = cv.getContext("2d", { willReadFrequently: true })!;
      const lay = (im: HTMLImageElement | HTMLCanvasElement) => { const h = ("naturalHeight" in im ? im.naturalHeight : im.height) / rows; for (let q = 0; q < rows; q++) g.drawImage(im, 0, q * h, w, h, 0, (q + 1) * CH - h, w, h); }; // helmets come with the room above them, the rest without
      lay(ims[0]); repaint(cv, L, view);
      for (const [i, im] of ims.slice(1).entries()) if (im) {
        if (helm < 6 || i < ims.length - 2 || view === "front" || view === "rear") { lay(im); continue; }
        const own = document.createElement("canvas"); own.width = im.naturalWidth; own.height = im.naturalHeight; const o = own.getContext("2d", { willReadFrequently: true })!; o.drawImage(im, 0, 0); // in the last three helmets his face is part of the painting: it takes his colour too
        const d = o.getImageData(0, 0, own.width, own.height); skinTint(d.data, own.width, own.height, L.skin, { pure: true, near: 2 }); o.putImageData(d, 0, 0); lay(own); own.width = 0;
      }
      // A sentinel in the unused top padding detects a purged backing store.
      // Sprite crops always start at least one pixel inside the cell.
      g.fillStyle = "#fff";
      g.fillRect(0, 0, 1, 1);
      cv.addEventListener("contextlost", () => {
        if (sheets.get(id) === mine) sheets.delete(id);
        if (shown.get(slot) === cv) shown.delete(slot);
      }, { once: true });
      mine.cv = cv; shown.set(slot, cv);
      for (const w of want) pics.delete(w); // the decoded pictures are big: only the dressed sheet stays in memory
    });
  }
  return exact ? null : shown.get(slot) ?? null;
}
// WebKit can keep the canvas object and its dimensions after discarding every
// pixel. Check only at scene changes. A normal draw never reads pixels back.
export function checkHeroSheets(): void {
  for (const [id, sheet] of sheets) {
    const cv = sheet.cv;
    if (!cv) continue;
    const g = cv.getContext("2d");
    if (g && cv.width && cv.height && g.getImageData(0, 0, 1, 1).data[3]) continue;
    sheets.delete(id);
    for (const [slot, cached] of shown) if (cached === cv) shown.delete(slot);
    cv.width = 0;
  }
}
/** Is he still being dressed? (No picture of him in this view on the phone yet.) */
export const heroComing = (): boolean => [...sheets].some(([id, s]) => !s.cv && !shown.has(id.split("|").slice(0, 2).join("|")));
/** Dress the hero before he is needed. */
/** The files of a look are fetched as soon as he is first seen in it, all four views: when a game turns him round, the drawing is already on the phone. */
const fetched = new Set<string>();
function ahead(L: HeroLook): void {
  const id = `${L.who}|${LAYERS.map(([g]) => L.gear[g] ?? 0).join()}`; if (fetched.has(id) || typeof Image === "undefined") return; fetched.add(id);
  const helm = L.gear.helmet ?? 0;
  for (const v of ["side", "act", "rear", "front"] as const) for (const f of [`${L.who}${helm > 3 ? "c" : helm ? "h" : ""}`, ...LAYERS.filter(([g]) => (L.gear[g] ?? 0) > 0).map(([g, n]) => `${n}-${L.gear[g]}`)]) if (!fetched.has(f + v)) { fetched.add(f + v); new Image().src = heroSource(`pose/${f}-${v}.webp`); }
}
export function warmHero(L: HeroLook, views: HeroView[] = ["side", "act", "rear", "front"]): void { for (const v of views) sheet(L, v); for (const p of ["sword", "shield"]) if (L.gear[p]) item(`${p}-${L.gear[p]}`); }

// ---------------------------------------------------------------- poses
const RUN = [0, 2, 3, 6, 5, 7], BACK = [0, 6, 3, 1], FRONT = [0, 1, 3, 4, 5, 6];
export const POSES = { idle: { view: "side", f: 8 }, crouch: { view: "side", f: 9 }, rise: { view: "side", f: 10 }, top: { view: "side", f: 11 }, fall: { view: "side", f: 12 }, land: { view: "side", f: 13 }, slide: { view: "side", f: 14 }, win: { view: "side", f: 15 }, wave: { view: "side", f: 15, wave: 0 },
  dig: { view: "act", f: 0 }, lift: { view: "act", f: 1 }, carry: { view: "act", f: 2 }, throw: { view: "act", f: 5 }, push: { view: "act", f: 6 }, pull: { view: "act", f: 7 }, climbA: { view: "act", f: 8 }, climbB: { view: "act", f: 9 }, cheer: { view: "act", f: 10 }, point: { view: "act", f: 12 }, hurt: { view: "act", f: 13 }, sit: { view: "act", f: 14 }, kneel: { view: "act", f: 15 } } as const satisfies Record<string, HeroPose>;
export const running = (t: number, view: HeroView = "side"): HeroPose => { const r = view === "rear" ? BACK : view === "front" ? FRONT : RUN; return { view, f: r[((Math.floor(t * r.length * 1.65) % r.length) + r.length) % r.length] }; };
/** Up and down a ladder or a wall: hand over hand as his height changes. */
export const climbing = (y: number): HeroPose => (Math.floor(Math.abs(y) / 26) % 2 ? POSES.climbA : POSES.climbB);
export const flying = (vy: number): HeroPose => (vy < -160 ? POSES.rise : vy < 130 ? POSES.top : POSES.fall);

// ---------------------------------------------------------------- the painter
const BUSY = new Set([0, 1, 2, 3, 6, 7, 8, 9, 14, 15]); // action poses that need both hands: sword and shield go on the back
/** For scripts/inspect/avatars.cjs: how often the painted hero, a flat drawn figure or a plain rider was drawn (it counts only when the inspector asks). */
export function count(what: "hero" | "flat" | "rider" | "waiting" | "nopose" | "cast") { const n = (globalThis as { __people?: Record<string, number> }).__people; if (n) n[what] = (n[what] ?? 0) + 1; }
/** While a drawing is still on its way he stands in for himself in another view that is already there. The old drawn figure is never shown again (it used to step in after 4-5 seconds on a slow phone). */
const STAND: [HeroView, number][] = [["side", 8], ["act", 10], ["rear", 8], ["front", 1]];
/**
 * WHERE HE LOOKS (owner, 26 Dec: "just flip it so the player looks like he's run the opposite way with the armor and with everything"). One rule for all games: the same drawings, mirrored, when the thumb sends him to the
 * left or when he moves to the left on the glass. A game that turns him itself (`face`, or a mirrored canvas) keeps its own rule. `key` tells one figure from another.
 */
export const steer: { x: () => number; /** the game waits for the first touch: he stands, he is not frozen in the middle of a step */ rest: boolean } = { x: () => 0, rest: false }; // set by the engine: -1 left, 1 right, 0 nothing held
type Way = { x: number; y: number; at: number; dx: number; dy: number; face: number };
const ways = new Map<string, Way>();
export function heading(g: CanvasRenderingContext2D, x: number, y: number, key: string): Way {
  const m = g.getTransform(), k = 720 / Math.max(1, g.canvas.width), X = (m.a * x + m.c * y + m.e) * k, Y = (m.b * x + m.d * y + m.f) * k, now = performance.now() / 1000, w = ways.get(key) ?? { x: X, y: Y, at: -1, dx: 0, dy: 0, face: 1 }, dx = X - w.x, dy = Y - w.y, d = Math.abs(dx) + Math.abs(dy), held = steer.x();
  if (d > 90) { w.x = X; w.y = Y; w.dx = w.dy = 0; } else if (d > 0.6) { w.x = X; w.y = Y; w.dx = dx; w.dy = dy; w.at = now; if (!held && Math.abs(dx) > 0.5) w.face = dx < 0 ? -1 : 1; }
  if (held) w.face = held; ways.set(key, w); return w;
}
/** For scripts/inspect/avatars.cjs: he runs one way and looks the other ("back"), measured on the glass whenever he is drawn from the side. */
const seen = { x: 0, y: 0, face: 1, sum: 0, n: 0 };
function watch(g: CanvasRenderingContext2D, p: HeroPose, girl: boolean): void {
  const n = (globalThis as unknown as { __people?: Record<string, number> }).__people; if (!n || (n.girl !== undefined && !!n.girl !== girl)) return; // (not his companion)
  const m = g.getTransform(), k = 720 / Math.max(1, g.canvas.width), x = m.e * k, dx = x - seen.x, face = m.a < 0 ? -1 : 1; seen.x = x; n.face = face; n.pose = p.view === "side" ? p.f : p.view === "act" ? 100 + p.f : p.view === "rear" ? 200 + p.f : 300 + p.f;
  if (Math.abs(dx) > 90 || p.view === "rear" || p.view === "front" || Math.abs(m.b) > Math.abs(m.a) * 0.3) { seen.sum = 0; if (p.view !== "side") seen.x = 1e6; return; }
  seen.sum = Math.sign(dx) === Math.sign(seen.sum) || !dx ? seen.sum + dx : dx; if (Math.abs(seen.sum) < 14 || Math.abs(dx) < 0.4) return; // (standing still is no way of running)
  n.moved = (n.moved ?? 0) + 1; if (Math.sign(seen.sum) !== face) n.back = (n.back ?? 0) + 1;
}
// The eight painted expressions are four pairs. Keep each pair on its
// own baseline. Sleeping poses lie across the middle of their source cell.
export function paintActivity(g: CanvasRenderingContext2D, L: HeroLook, view: ActivitySheet, frame: number) {
  const cv = sheet(L, view, true);
  if (!cv) return false;
  const sleep = view === "express" && (frame === 4 || frame === 5);
  const baseline = sleep ? 250 : 310;
  g.drawImage(cv, (frame%2)*C, Math.floor(frame/2)*CH+TOP, C, C,
    -MID*K, -baseline*K, C*K, C*K);
  return true;
}

// The painted profile already includes the girl's bun. Match each pose's
// supporting sole to the same baseline, without the airborne running bounce.
const walkSoles = { boy: [311, 308, 312, 310, 307, 312], girl: [306, 307, 309, 307, 308, 309] };
export function paintWalk(g: CanvasRenderingContext2D, L: HeroLook, frame: number, t: number) {
  const cv = sheet(L, "walk", true);
  if (!cv) return false;
  const k = 150 / (L.who === "girl" ? 282 : 289);
  if (L.who === "girl") braid(g, -31 * k, (92 - walkSoles.girl[frame]) * k, t * 0.58, 0.45);
  g.drawImage(cv, (frame % 2) * C, Math.floor(frame / 2) * CH + TOP, C, C,
    -MID * k, -walkSoles[L.who][frame] * k, C * k, C * k);
  return true;
}

/** Draws the hero, feet at (0,0), facing right. False while the first picture is still loading (the caller then draws its fallback). */
export function paintHero(g: CanvasRenderingContext2D, p: HeroPose, L: HeroLook, t: number, demo = false): boolean {
  if (!demo) ahead(L);
  if (!demo && steer.rest && p.f < 8 && p.view !== "act") p = { ...p, f: p.view === "front" ? 1 : 8 };
  if (!ANCHORS[p.view][p.f]) { count("nopose"); p = { ...p, f: STAND.find(([v]) => v === p.view)![1] }; }
  let cv = sheet(L, p.view, demo);
  if (demo && !cv) return false;
  if (!cv) for (const [view, f] of STAND) { const o = shown.get(`${L.who}|${view}`); if (o) { cv = o; p = { view, f }; break; } }
  if (!cv) { count("waiting"); return false; }
  const A = ANCHORS[p.view][p.f];
  if (!demo) { count("hero"); watch(g, p, L.who === "girl"); }
  const cols = cv.width / C, X = (x: number) => (x - MID) * K, Y = (y: number) => (y - FOOT) * K, sword = L.gear.sword ?? 0, shield = L.gear.shield ?? 0;
  const thing = (name: string, x: number, y: number, size: number, rot: number, py = 0.5) => { const im = item(name); if (!im) return; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -size / 2, -size * py, size, size); g.restore(); };
  const back = p.view === "rear" || p.wave !== undefined || (p.view === "act" && BUSY.has(p.f)) || A.H.length < 2;
  const bx = X(A.n[0]) - (p.view === "rear" || p.view === "front" ? 0 : 13), by = Y(A.n[1]) + 24;
  const byX = [...A.H].sort((a, b) => a[0] - b[0]), left = byX[0], right = byX[byX.length - 1];
  const lead = p.view === "front" ? left : right, trail = p.view === "front" ? right : left; // the sword leads, the shield covers
  if (L.stage < 1 && p.view !== "rear") burden(g, bx - 3, by + 2, t);
  if (back && p.view !== "rear") { if (sword) thing(`sword-${sword}`, bx - 2, by + 4, 88, -0.62); if (shield) thing(`shield-${shield}`, bx - 6, by + 6, 52, A.a * -1); }
  const calm = p.view === "side" && p.f === 8;
  if (calm && sword) thing(`sword-${sword}`, X(lead[0]), Y(lead[1]), 82, 2.72, 0.84); // at rest the point looks at the ground, as in the owner's sheet; behind the hand, so the fingers lie over the grip
  if (!back && sword && !calm) thing(`sword-${sword}`, X(lead[0]), Y(lead[1]), 82, p.view === "front" ? -0.5 : 0.55 + Math.sin(t * 9) * 0.05, 0.84);
  const bun = (L.gear.helmet ? RIM : BUN)[p.view], tie = () => braid(g, X(A.h[0] + bun[0] * Math.cos(A.t) - bun[1] * Math.sin(A.t)), Y(A.h[1] + bun[0] * Math.sin(A.t) + bun[1] * Math.cos(A.t)), t, p.view === "rear" ? 0 : p.view === "front" ? -1.1 : (p.view === "side" ? FLY : FLY_ACT)[p.f] ?? 1.15);
  if (L.who === "girl" && p.view !== "rear") tie();
  if (p.wave !== undefined) greet(g, cv, p.wave,p.listen);
  else g.drawImage(cv, (p.f % cols) * C + 1, Math.floor(p.f / cols) * CH + 1, C - 2, CH - 2, (1 - MID) * K, (1 - TOP - FOOT) * K, (C - 2) * K, (CH - 2) * K); // one pixel inside its cell: the soles of the drawing above it are not his
  if (L.gear.helmet === 8 && (p.view === "side" || p.view === "act")) halo(g, X(A.h[0]), Y(A.h[1]), A.t, t);
  if (!back && shield) thing(`shield-${shield}`, X(trail[0]) + (p.view === "front" ? 2 : -1), Y(trail[1]) - 3, 50, p.view === "front" ? 0 : -0.12);
  if (p.view === "rear") {
    if (L.stage < 1) burden(g, 0, by + 4, t);
    if (sword) thing(`sword-${sword}`, bx, by + 2, 92, 0.7);
    if (shield) thing(`shield-${shield}`, bx, by + 8, 52, 0);
    if (L.who === "girl") tie();
  }
  return true;
}
/**
 * He waves. Made from two of his own drawings, so it wears any armor: the laughing one with one arm up (side 15), whose forearm swings at the elbow,
 * and the open hand of the falling one (side 12) in place of the fist. Both characters are drawn on the same measures, so one cut fits both.
 */
const FOREARM: [number, number][] = [[199, 78], [211, 55], [250, 55], [250, 104], [224, 116]], ELBOW: [number, number] = [212, 98], WRIST: [number, number] = [231, 57];
const ARM: [number, number][] = [[199, 78], [211, 55], [211, -9], [280, -9], [280, 104], [224, 116]]; // what is taken off the drawing: forearm and fist
const PALM: [number, number][] = [[48, 34], [92, 34], [92, 66], [89, 76], [68, 76], [48, 70]], PALM_AT: [number, number] = [78.5, 74];
function greet(g: CanvasRenderingContext2D, cv: HTMLCanvasElement, age: number, listen?:number): void {
  const path = (P: [number, number][]) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const beat = age * 15, up = Math.min(1, age * 7), arm = listen===undefined ? Math.sin(beat) * 0.17 * up : -.48-.57*listen, hand = listen===undefined ? Math.sin(beat - 0.7) * 0.3 * up : .48;
  g.save(); g.scale(K, K); g.translate(-MID, -FOOT);
  const cell = (f: number) => g.drawImage(cv, (f % (cv.width / C)) * C + 1, Math.floor(f / (cv.width / C)) * CH + 1, C - 2, CH - 2, 1, 1 - TOP, C - 2, CH - 2);
  g.save(); g.beginPath(); g.rect(-20, -20 - TOP, 360, 360 + TOP); ARM.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip("evenodd"); cell(15); g.restore();
  g.translate(...ELBOW); g.rotate(arm); g.translate(-ELBOW[0], -ELBOW[1]);
  g.save(); g.translate(...WRIST); g.rotate(hand); g.scale(-1.12, 1.12); g.translate(-PALM_AT[0], -PALM_AT[1]); path(PALM); g.clip(); cell(12); g.restore();
  g.save(); path(FOREARM); g.clip(); cell(15); g.restore();
  g.restore();
}
/** The halo of the last helmet: one clean ring of light in every pose, it breathes and leans with the head (from the front and from behind it is part of the painting). */
function halo(g: CanvasRenderingContext2D, x: number, y: number, tilt: number, t: number): void {
  g.save(); g.translate(x, y); g.rotate(tilt + 0.06); g.translate(1, -45 + Math.sin(t * 2.4) * 1.1);
  const ring = (c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, 15, 4.4, 0, 0, 6.2832); g.stroke(); };
  ring("rgba(255,224,130,.28)", 7.5); ring("#a8701c", 3.4); ring("#ffd65c", 2.2); g.beginPath(); g.ellipse(0, -0.3, 15, 4.4, 0, 0.5, 2.3); g.strokeStyle = "#fff6d0"; g.lineWidth = 1.1; g.stroke(); g.restore();
}
/** The burden of the first miles: a sack that weighs on the back until the Cross. */
export function burden(g: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  g.save(); g.translate(x, y); g.rotate(Math.sin(t * 9) * 0.03);
  const f = g.createRadialGradient(-5, -9, 3, 0, 0, 27); f.addColorStop(0, "#a98358"); f.addColorStop(1, "#5b4027");
  g.fillStyle = f; g.strokeStyle = "#33231a"; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -24); g.bezierCurveTo(-26, -20, -27, 18, -4, 21); g.bezierCurveTo(20, 21, 22, -16, 3, -24); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "#d9b98a"; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-19, -9); g.quadraticCurveTo(0, 1, 17, -8); g.moveTo(-1, -23); g.quadraticCurveTo(-7, 0, -2, 20); g.stroke();
  g.fillStyle = "#7b5b3a"; g.beginPath(); g.ellipse(0, -26, 5, 4, 0, 0, 6.283); g.fill(); g.stroke(); g.restore();
}
/** Where the girl's braid hangs from, seen from the middle of her head (it turns with the head): the bun, or the rim of the helmet. */
const BUN: Record<HeroView, [number, number]> = { side: [-37, 16], act: [-33, 18], rear: [0, 27], front: [24, 24] }, RIM: Record<HeroView, [number, number]> = { side: [-23, 25], act: [-23, 27], rear: [0, 37], front: [24, 34] };
/** The painted braid (scripts/hero-art/braid.py) bent in slices along a curve that swings with the run. `lean`: 0 hangs straight down, more flies out behind her. */
const FLY: Record<number, number> = { 8: 0.42, 9: 0.6, 10: 0.5, 11: 1, 12: 1.7, 13: 0.7, 14: 1.25, 15: 0.42 }, FLY_ACT: Record<number, number> = { 0: 1.2, 1: 0.9, 2: 0.45, 4: 0.5, 7: 0.5, 8: 0.45, 9: 0.45, 10: 0.7, 11: 0.8, 12: 0.42, 13: 1.1, 14: 0.45, 15: 0.42 }; // the run (and every frame not named) 1.15
let braidCut: HTMLCanvasElement[] = []; // its slices, each a small picture of its own: a cut laid slanted costs an old phone 0.3 ms, a whole small picture 0.014 (scripts/speed/cost.js)
function braid(g: CanvasRenderingContext2D, x: number, y: number, t: number, lean: number): void {
  let im = items.get("braid");
  if (im === undefined) { items.set("braid", null); void pic("pose/braid.webp").then((p) => { if (p) items.set("braid", p); else items.delete("braid"); }); im = null; }
  if (!im) return;
  const N = 9, w = im.naturalWidth, h = im.naturalHeight / N, z = 0.37;
  if (!braidCut.length) braidCut = Array.from({ length: N }, (_, i) => { const c = document.createElement("canvas"); c.width = w; c.height = Math.ceil(Math.min(h + 3, im.naturalHeight - i * h)); c.getContext("2d")!.drawImage(im, 0, -i * h); return c; });
  let px = x, py = y, a = lean;
  for (let i = 0; i < N; i++) {
    a += Math.sin(t * 9 - i * 0.45) * 0.07 * (lean ? 1 : 0.6) - (i > 1 ? lean * 0.05 : 0);
    g.save(); g.translate(px, py); g.rotate(a); g.drawImage(braidCut[i], (-w / 2) * z, 0, w * z, braidCut[i].height * z); g.restore();
    px -= Math.sin(a) * h * z; py += Math.cos(a) * h * z;
  }
}
