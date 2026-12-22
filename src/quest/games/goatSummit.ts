import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, runner, slab, type G } from "./field";

export const goatOrders = [
  "Steer between ledges and land on the named tool",
  "Save the named ridge, then ride the spring through the crosswind",
  "Avoid falling rock and time the moving summit crest",
] as const;

const ridges = [[0, 109, 221, 335, 458], [0, 113, 227, 344, 529], [0, 119, 243, 361, 548]];
const ground = 853, scale = .78, gravity = 1680;
const bounce = 733, spring = 934;
const gold = "#ffe39f", mint = "#8af7d5", red = "#ff835e";
const bg = ["#293d53", "#243c50", "#332f53"];
const ledge = ["#728993", "#608996", "#807891"];
function clamp(x: number, a: number, b: number) { return Math.max(a, Math.min(b, x)); }
export function goatTop(time: number) {
  const beat = time % 4.4;
  return beat < 2.53 || beat >= 3.65;
}
export function goatRidge(phase: number, row: number, lane: number, time: number) {
  if (!row) return 360;
  if (row === 4) return 360 + (phase === 2 ? 121 : phase === 1 ? 77 : 49) * Math.sin(time * (1.04 + phase * .19));
  const middle = lane ? 516 : 204;
  const spread = row === 2 ? 36 + phase * 8 : 43 + row * 4 + phase * 6;
  return middle + spread * Math.sin(time * (lane ? -1.25 : 1.35) + row * 1.71 + lane);
}
export function goatWarning(time: number) {
  const beat = time % 3.65;
  return beat < .9 || beat >= 3.05 ? 0 : beat < 1.75 ? 1 : 2;
}
function rockX(time: number) { return Math.floor(time / 3.65) % 2 ? 523 : 197; }
function rockH(time: number) { return 582 - Math.max(0, time % 3.65 - 1.75) * 470; }

export function goatSummit(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const icons: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const point: Pt = { x: 360, y: ground }, aim: Pt = { x: 360, y: 750 }, blow: Pt = { x: 360, y: ground };
  let phase = 0, row = 0, lane = 0, named = 0, slots = 2, anchor = 0, anchorLane = 0;
  let time = 0, h = 0, v = bounce, steer = 360, ready = false, version = 0, call = false;
  let gone = false, down = false, start = 0, injury = 0, hintFor = 0, springHits = 0, mark = "", failure = "";
  const height = (r: number) => ridges[phase][r];
  const rowY = (r: number) => ground - scale * height(r);
  const half = (r: number, earned: boolean) => r === 4 ? earned ? 72 : 61 : earned ? 77 : 65;
  const word = () => words[named].es;
  const breeze = (at: number) => phase === 0 ? 0 : Math.sin(at * (phase === 1 ? 1.33 : 1.12)) * (phase === 1 ? 96 : 69);

  function face(w: Word) {
    const saved = art.get(w.id);
    if (saved || typeof document === "undefined") return saved;
    const node = document.createElement("canvas");
    node.width = 120;
    node.height = 78;
    const g = node.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 60, 37, 51);
    art.set(w.id, node);
    return node;
  }

  function announce() {
    version++;
    call = true;
    const request = word();
    mark = "Herramienta   ·   " + request;
    c.setPrompt({ say: request, es: request, en: "Land on the pictured tool you hear" });
  }

  function camp() {
    row = anchor;
    lane = anchorLane;
    h = height(row);
    v = bounce;
    point.x = steer = goatRidge(phase, row, lane, time);
    point.y = rowY(row);
    gone = ready = down = false;
  }

  function reset(stage: number, index: number) {
    phase = stage;
    slots = Math.min(2, vocabulary.deal(words, Math.floor((index - 1) / 2)));
    named = index % slots;
    for (let i = 0; i < slots; i++) icons[i] = face(words[i]);
    time = anchor = anchorLane = injury = springHits = 0;
    failure = "";
    camp();
    announce();
  }

  function called() {
    if (!call) return false;
    call = false;
    return true;
  }
  function move(p: Pt) {
    if (injury) return;
    steer = clamp(p.x, 30, 690);
    ready = true;
  }
  function begin(p: Pt) {
    if (injury) return;
    start = p.x;
    down = true;
    move(p);
  }
  function drag(p: Pt) {
    if (down && Math.abs(p.x - start) >= 5) move(p);
  }
  function cancel() { down = false; }
  function arrow(dir: Dir) {
    if (!injury && (dir === "left" || dir === "right")) {
      steer = clamp(point.x + (dir === "left" ? -110 : 110), 30, 690);
      ready = true;
    }
  }

  function hitRock(x: number, altitude: number, t: number) {
    return phase === 2 && goatWarning(t) === 2 && Math.abs(x - rockX(t)) < 46 && Math.abs(altitude - rockH(t)) < 29;
  }

  function next() {
    if (injury) return;
    let r = Math.min(4, row + 1);
    let i = r === 2 ? named : r === 4 ? 0 : r === 3 && phase ? 1 : lane;
    const root = (at: number) => (v + Math.sqrt(Math.max(0, v * v + 2 * gravity * (h - height(at))))) / gravity;
    let timeTo = root(r);
    if (r === 4 && (timeTo <= 0 || v * v + 2 * gravity * (h - height(r)) < 0 ||
      (phase === 2 && (!goatTop(time + timeTo) || !goatTop(time + timeTo + .13))))) {
      r = 3;
      i = phase ? 1 : lane;
      timeTo = root(r);
    }
    let x = goatRidge(phase, r, i, time + Math.max(.02, timeTo));
    if (phase === 2 && goatWarning(time) &&
      (hitRock(point.x, h, time + .15) || hitRock(x, height(r), time + timeTo) ||
      (Math.abs(rockX(time) - x) < 40 && h < rockH(time) + 15 && h > rockH(time) - 150)))
      x += x > rockX(time) ? 57 : -57;
    aim.x = clamp(x - breeze(time) * .095, 30, 690);
    return aim;
  }

  function fail(reason: string, replay: boolean) {
    blow.x = point.x;
    blow.y = clamp(point.y, 390, 894);
    failure = reason;
    injury = .81;
    down = false;
    ready = false;
    if (replay) announce();
    return replay ? "wrong" : "fall";
  }

  function step(dt: number, earned: boolean) {
    if (injury) {
      injury = Math.max(0, injury - dt);
      if (!injury) camp();
      return "wait";
    }
    if (!ready) return "wait";
    time += dt;
    hintFor = Math.max(0, hintFor - dt);
    const from = h;
    const rate = 830 * dt;
    point.x = clamp(point.x + clamp(steer - point.x, -rate, rate) + breeze(time) * dt, 22, 698);
    h += v * dt - gravity * dt * dt * .5;
    v -= gravity * dt;
    point.y = ground - scale * h;
    if (hitRock(point.x, h, time)) return fail("Rockfall · move out of the marked shaft", false);
    if (v >= 0) return "wait";
    for (let r = 4; r >= 0; r--) {
      if (from < height(r) || h > height(r)) continue;
      if (r === 4 && (!anchor || (phase === 2 && !goatTop(time)))) continue;
      for (let i = 0; i < (r === 0 || r === 4 ? 1 : 2); i++) {
        if ((r === 1 && i === 1 && gone) || (r === 0 && anchor)) continue;
        if (Math.abs(point.x - goatRidge(phase, r, i, time)) > (r ? half(r, earned) : 149)) continue;
        if (r === 2 && !anchor && i !== named) return fail("Wrong ledge · listen for the same tool", true);
        row = r;
        lane = i;
        h = height(r);
        point.y = rowY(r);
        const boosted = r === 3 && phase > 0 && i === 1;
        v = boosted ? spring : bounce;
        if (boosted) springHits++;
        if (r === 1 && i === 1 && !phase) gone = true;
        if (r === 4) return "strike";
        if (r === 2 && !anchor) {
          anchor = r;
          anchorLane = i;
          return "anchor";
        }
        return boosted ? "spring" : "land";
      }
    }
    if (h < -62 || (anchor && h < height(anchor) - 156)) return fail("Lost the ledge · recover at the saved camp", false);
    return "wait";
  }

  function hint() { hintFor = 1.5; }

  function instruction() {
    if (injury) return failure;
    if (phase === 2 && row >= 3 && !goatTop(time)) return "Crest closed · bounce again on the spring";
    if (phase === 2 && goatWarning(time)) return "Watch the rockfall shaft";
    if (!anchor) return mark;
    return phase ? "Ride the green spring to the summit" : "Carry the tool to the summit";
  }

  function paint(g: G, earned: boolean, reduced: boolean, fit: number) {
    slab(g, 27, 392, 666, 500, bg[phase], 21);
    for (let i = 0; i < 16; i++) {
      const x = 45 + (i * 71) % 590, y = 421 + (i * 109) % 416;
      line(g, x, y, x + 31, y + 14, "#7fc8d13e", 4);
    }
    if (phase) {
      for (let i = 0; i < 12; i++) {
        const dx = 77 + (i * 127 + (reduced ? 0 : Math.abs(breeze(time)) * 1.85)) % 540;
        const dy = 461 + i * 47 % 380;
        line(g, dx, dy, dx + breeze(time) * .47, dy - 5, "#a7eaff82", 4);
      }
    }
    if (phase === 2 && goatWarning(time)) {
      const rock = goatWarning(time) === 2, rx = rockX(time);
      line(g, rx, 413, rx, 851, rock ? "#ff73504b" : "#ffdb7f67", rock ? 42 : 17);
      if (rock) {
        const y = ground - scale * rockH(time);
        oval(g, rx, y, 30 * fit, 26, "#915b77");
        line(g, rx - 16 * fit, y + 12, rx + 15 * fit, y - 12, "#ffc097", 7);
      } else ring(g, rx, 450, 30, gold);
    }
    for (let r = 0; r <= 4; r++) for (let i = 0; i < (r === 0 || r === 4 ? 1 : 2); i++) {
      const x = goatRidge(phase, r, i, time), y = rowY(r);
      const open = phase < 2 || r !== 4 || goatTop(time);
      const saved = anchor === r && i === anchorLane && r !== 0;
      const leafy = phase && r === 3 && i === 1;
      const fragile = !phase && r === 1 && i === 1;
      const span = r ? half(r, earned) : 149;
      if (fragile && gone) {
        line(g, x - 43, y, x + 44, y + 8, "#b1968b66", 5);
        continue;
      }
      slab(g, x - span, y - 8, span * 2, 27, open ? "#32405c" : "#693e57", 11);
      slab(g, x - span + 4, y - 11, span * 2 - 8, 15, saved ? "#529989" : leafy ? "#57a982" : ledge[phase], 8);
      line(g, x - span + 10, y - 7, x + span - 10, y - 7, open ? r === 4 ? gold : mint : red, 5);
      if (leafy) for (let j = -1; j <= 1; j++)
        line(g, x + j * 20, y + 6, x + j * 20 + 13, y - 15, mint, 5);
      if (fragile) line(g, x - 16, y + 11, x + 12, y - 10, "#efd2ad", 5);
      if (r === 2) {
        const icon = icons[i];
        if (icon) {
          const w = 123 * Math.max(.67, fit);
          g.drawImage(icon, x - w / 2, y - 51, w, 81);
        }
        if (hintFor && i === named && !anchor) ring(g, x, y, 49, gold);
      }
      if (r === 4) ring(g, x, y - 15, 33, open ? gold : red);
    }
    if (!injury) runner(g, point.x, point.y - 10, reduced ? 0 : time);
  }

  return {
    remember: vocabulary.remember, reset, called, word, version: () => version, down: begin, move: drag,
    up: cancel, cancel, arrow, next, hint, instruction, step, paint,
    position: () => point, splash: () => blow, row: () => row, time: () => time, anchor: () => anchor,
    altitude: () => h, speed: () => v, springs: () => springHits, requested: () => named, running: () => ready,
  };
}

export function paintGoat(g: G, t: number, phase: number, hit: number, reduced: boolean) {
  const nod = reduced ? 0 : 12 * Math.sin(t * (2.8 + phase));
  for (let side = -1; side <= 1; side += 2) {
    line(g, side * 55, -18, side * 92, -92 - nod, "#c3a9a8", 20);
    line(g, side * 91, -93 - nod, side * 52, -125 - nod, "#e3ccaa", 16);
    slab(g, side * 83 - 23, 37, 46, 63, "#484764", 12);
    line(g, side * 73, 78, side * 94, 78, gold, 9);
  }
  oval(g, 0, 24, 81, 62, "#66647d");
  slab(g, -61, -66 + nod, 122, 100, "#9b8c9a", 24);
  oval(g, 0, 12 + nod, 42, 23, "#c5ada6");
  line(g, -32, -28 + nod, -12, -18 + nod, hit ? gold : phase === 2 ? red : mint, 8);
  line(g, 32, -28 + nod, 12, -18 + nod, hit ? gold : phase === 2 ? red : mint, 8);
}
