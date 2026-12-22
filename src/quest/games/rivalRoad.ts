import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, runner, slab, type G } from "./field";

export const rivalOrders = [
  "Jump the roadblocks and take the named fork",
  "Slide under the lintel, balance on the beam and take the named road",
  "Dodge the sweeper and the rival, then slide through the closing gate",
] as const;

type Kind = "jump" | "hazard" | "fork" | "beam" | "slide" | "sweep" | "rival";
type Feature = { kind: Kind; z: number };
const courses: readonly Feature[][] = [
  [{ kind: "jump", z: 316 }, { kind: "hazard", z: 514 }, { kind: "fork", z: 750 }, { kind: "jump", z: 1015 }],
  [{ kind: "slide", z: 307 }, { kind: "beam", z: 537 }, { kind: "fork", z: 807 }, { kind: "slide", z: 1075 }],
  [{ kind: "jump", z: 325 }, { kind: "sweep", z: 536 }, { kind: "fork", z: 782 }, { kind: "rival", z: 1017 }, { kind: "slide", z: 1273 }],
];
const startFar = 510, foot = 812;
const mint = "#a0ffd8", gold = "#ffe19a", scarlet = "#ff7959";
const dust = ["#223b47", "#333455", "#402c53"];
const speed = [190, 205, 221];
const leapTime = .86, duckTime = .83;
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x));
function floorY(q: number) { return 491 + (foot - 491) * q * q; }
function laneX(lane: number, q: number) { return 360 + lane * (48 + q * 140); }
function sweepLane(distance: number) { return Math.sin(distance * .012 + 1.6) * 1.15; }
function wakeLane(z: number, at: number, side: number) { return side * clamp((at - z) / 159, 0, 1); }
export function rivalLift(remaining: number) {
  return remaining > 0 ? 124 * Math.sin(Math.PI * remaining / leapTime) : 0;
}
export function rivalBalance(lane: number, earned: boolean) { return Math.abs(lane) <= (earned ? .45 : .32); }

export function rivalRoad(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const signs: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const player: Pt = { x: 360, y: foot }, blow: Pt = { x: 360, y: foot };
  let phase = 0, named = 0, version = 0, slots = 2, call = false, checkpoint = -1, order = 0;
  let z = 0, next = 0, lane = 0, target = 0, jump = 0, slide = 0, rest = 0, hintFor = 0, runTime = 0;
  let sx = 0, sy = 0, active = false, swiped = false, prompt = "", fault = "", jumpSignal = false;
  const word = () => words[named].es;
  const side = () => order % 2 ? 1 : -1;
  const width = (earned: boolean) => earned ? .40 : .48;
  const correctLane = () => named ? 1 : -1;
  const feature = () => courses[phase][next];
  const fork = () => courses[phase].findIndex((e) => e.kind === "fork");
  const inBeam = () => feature()?.kind === "beam" && feature().z - z < 86;

  function tile(w: Word) {
    const old = art.get(w.id);
    if (old || typeof document === "undefined") return old;
    const card = document.createElement("canvas");
    card.width = 148;
    card.height = 90;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 74, 46, 61);
    art.set(w.id, card);
    return card;
  }
  function announce() {
    version++;
    call = true;
    const text = word();
    prompt = "Cruce   ·   " + text;
    c.setPrompt({ say: text, es: text, en: "Take the pictured lane named in Spanish" });
  }
  function reset(stage: number, index: number) {
    phase = stage;
    order = index;
    slots = Math.min(2, vocabulary.deal(words, Math.floor((order - 1) / 2)));
    named = index % slots;
    for (let i = 0; i < slots; i++) signs[i] = tile(words[i]);
    next = z = lane = target = rest = jump = slide = hintFor = runTime = 0;
    checkpoint = -1;
    active = swiped = jumpSignal = false;
    player.x = 360;
    player.y = foot;
    fault = "";
    announce();
  }
  function called() {
    if (!call) return false;
    call = false;
    return true;
  }
  function action(dir: Dir) {
    if (rest || !feature()) return;
    if (dir === "left" || dir === "right") {
      target = clamp(Math.round(target) + (dir === "left" ? -1 : 1), -1, 1);
    } else if (!jump && !slide) {
      if (dir === "up") {
        jump = leapTime;
        jumpSignal = true;
      } else slide = duckTime;
    }
  }
  function down(p: Pt) { sx = p.x; sy = p.y; active = true; swiped = false; }
  function move(p: Pt) {
    if (!active || swiped) return;
    const dx = p.x - sx, dy = p.y - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 33) return;
    swiped = true;
    action(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down");
  }
  function up(p: Pt) {
    active = false;
    if (swiped || rest || !feature()) return;
    if (p.y >= 817 && p.y <= 900 && p.x <= 180) action("up");
    else if (p.y >= 817 && p.y <= 900 && p.x >= 540) action("down");
    else if (p.y > 486 && p.y < 885) target = p.x < 244 ? -1 : p.x > 476 ? 1 : 0;
  }
  function cancel() { active = false; swiped = true; }

  function guide() {
    if (rest) return;
    const e = feature();
    if (!e) return;
    const distance = e.z - z;
    if (distance > 185) return;
    if (e.kind === "fork") target = correctLane();
    else if (e.kind === "beam") target = 0;
    else if (e.kind === "hazard") target = -side();
    else if (e.kind === "sweep") target = sweepLane(e.z) < 0 ? 1 : -1;
    else if (e.kind === "rival") target = side();
    else if (e.kind === "jump" && distance / speed[phase] < .36) action("up");
    else if (e.kind === "slide" && distance / speed[phase] < .36) action("down");
  }

  function fail(reason: string, wrong = false) {
    blow.x = player.x;
    blow.y = player.y;
    fault = reason;
    rest = .78;
    jump = slide = 0;
    if (wrong) {
      next = fork();
      z = feature().z - 248;
      announce();
    } else if (checkpoint >= 0) {
      next = checkpoint + 1;
      z = courses[phase][checkpoint].z + 12;
    } else {
      // Return the missed obstacle to the horizon without resetting the order.
      z = Math.max(0, feature().z - 261);
    }
    lane = target = wrong ? 0 : checkpoint >= 0 ? correctLane() : 0;
    return wrong ? "wrong" : "crash";
  }

  function step(dt: number, earned: boolean) {
    runTime += dt;
    hintFor = Math.max(0, hintFor - dt);
    if (rest) {
      rest = Math.max(0, rest - dt);
      return "wait";
    }
    jump = Math.max(0, jump - dt);
    slide = Math.max(0, slide - dt);
    const e = feature();
    if (!e) return "wait";
    lane += clamp(target - lane, -5.1 * dt, 5.1 * dt);
    z += speed[phase] * dt;
    if (inBeam()) lane += Math.sin((z - e.z) * .035 + order) * .51 * dt;
    player.x = laneX(lane, 1);
    player.y = foot - rivalLift(jump);
    if (e.kind === "beam") {
      if (z >= e.z - 38 && !rivalBalance(lane, earned)) return fail("Off the beam · center the runner");
      if (z < e.z + 78) return "wait";
    } else if (z < e.z) return "wait";

    if (e.kind === "jump" && rivalLift(jump) < (earned ? 58 : 67))
      return fail("Jump sooner · clear the gap at the top of the arc");
    if (e.kind === "slide" && slide <= (earned ? .10 : .16))
      return fail("Duck under the gate · slide as it approaches");
    if (e.kind === "hazard" && Math.abs(lane - side()) < width(earned))
      return fail("A boulder blocked the lane");
    if (e.kind === "sweep" && Math.abs(lane - sweepLane(e.z)) < width(earned) + .17)
      return fail("The sweep caught your lane");
    if (e.kind === "rival" && Math.abs(lane - wakeLane(z, e.z, side())) < width(earned))
      return fail("The rival cut into the middle lane");
    if (e.kind === "fork") {
      if (Math.abs(lane - correctLane()) > .49) return fail("Wrong fork · hear the same sign", true);
      checkpoint = next;
    }
    next++;
    if (next >= courses[phase].length) return "strike";
    return e.kind === "fork" ? "branch" : "pass";
  }

  function instruction() {
    if (rest) return fault;
    const e = feature();
    if (!e) return "Stage cleared";
    if (e.z - z > 430 || e.kind === "fork") return prompt;
    if (e.kind === "jump") return "JUMP · gap ahead";
    if (e.kind === "slide") return "SLIDE · low clearance";
    if (e.kind === "beam") return "CENTER · stay on the beam";
    if (e.kind === "sweep") return "WATCH THE SWEEP";
    return e.kind === "rival" ? "DODGE THE RIVAL" : "CHANGE LANES · boulder";
  }

  function paint(g: G, fit: number, reduced: boolean) {
    slab(g, 30, 468, 660, 433, dust[phase], 21);
    g.beginPath();
    g.moveTo(293, 493); g.lineTo(427, 493);
    g.lineTo(698, 891); g.lineTo(22, 891);
    g.closePath();
    g.fillStyle = phase === 2 ? "#5c486a" : "#536475";
    g.fill();
    for (let j = 0; j < 9; j++) {
      const q = ((z / 83 + j) % 9) / 9;
      const y = floorY(q);
      for (let s = -1; s <= 1; s += 2)
        line(g, laneX(s / 2, q), y, laneX(s / 2, q + .071), floorY(q + .071), "#d8e5d682", 3 + 5 * q);
    }
    if (checkpoint >= 0) line(g, 82, 842, 638, 842, "#8affc78c", 4);
    for (let n = next; n < courses[phase].length; n++) {
      const e = courses[phase][n], away = e.z - z;
      if (away > startFar || away < -92) continue;
      const q = clamp(1 - away / startFar, .04, 1.08);
      const y = floorY(q), reach = 37 + 180 * q, ink = away < 115 ? scarlet : gold;
      if (e.kind === "fork") {
        for (let i = 0; i < slots; i++) {
          const x = laneX(i ? 1 : -1, q), w = 76 + 49 * q;
          slab(g, x - w / 2, y - 61, w, 50, "#263e5c", 9);
          line(g, x - w / 2 + 7, y - 57, x + w / 2 - 7, y - 57, gold, 5);
          const face = signs[i];
          if (face) {
            const size = (77 + q * 41) * Math.max(.76, fit);
            g.drawImage(face, x - size / 2, y - 69, size, 62);
          }
          if (hintFor && i === named) ring(g, x, y - 33, 41, mint);
        }
      } else if (e.kind === "jump") {
        slab(g, 360 - reach, y - 12, reach * 2, 31, "#182640", 6);
        line(g, 369 - reach, y - 10, 351 + reach, y - 10, ink, 7);
        line(g, 369 - reach, y + 16, 351 + reach, y + 16, "#b87f81", 4);
      } else if (e.kind === "slide") {
        const h = 22 + q * 57;
        slab(g, 360 - reach, y - h, reach * 2, 33, "#3b3654", 8);
        line(g, 364 - reach, y - h + 27, 356 + reach, y - h + 27, ink, 8);
        line(g, 369 - reach, y - h, 369 - reach, y + 16, "#7c718a", 7);
        line(g, 351 + reach, y - h, 351 + reach, y + 16, "#7c718a", 7);
      } else if (e.kind === "beam") {
        const end = clamp(q + .17, .08, 1.14), start = clamp(q - .12, .04, .99);
        const cover = floorY(end) - floorY(start);
        if (cover > 0) slab(g, 360 - 49 * q, floorY(start), 98 * q, cover, "#83b6ac", 4);
        line(g, 360 - reach, y, 360 - 55 * q, y, "#32253a", 22);
        line(g, 360 + 55 * q, y, 360 + reach, y, "#32253a", 22);
      } else {
        const slot = e.kind === "hazard" ? side() : e.kind === "sweep" ? sweepLane(Math.min(z + 85, e.z)) : wakeLane(z, e.z, side());
        const x = laneX(slot, q);
        const s = 12 + q * 37;
        if (e.kind === "rival") {
          oval(g, x, y, s * .68 * fit, s * .87, "#4c3257");
          oval(g, x, y - s * .71, s * .43 * fit, s * .38, "#d78c75");
          line(g, x - s * .5 * fit, y + 8, x + s * .48 * fit, y - 8, gold, 6);
        } else if (e.kind === "sweep") {
          line(g, 360 - reach, y - 11, 360 + reach, y - 11, "#ffc98469", 8);
          slab(g, x - s, y - s, 2 * s, 1.3 * s, "#a05067", 12);
          line(g, x - s * .75, y - .7 * s, x + s * .75, y - .7 * s, ink, 6);
        } else {
          oval(g, x, y - s * .22, s, s * .68, "#756477");
          line(g, x - s * .57, y - s * .45, x + s * .36, y - s * .73, ink, 5);
        }
      }
    }
    if (!rest) {
      const x = player.x;
      oval(g, x, foot + 9, 28 * fit, 11, "#1b193b88");
      if (slide) {
        oval(g, x, foot - 5, 37 * fit, 13, "#65bdb3");
        oval(g, x + 27 * fit, foot - 9, 11 * fit, 10, "#f1c284");
        line(g, x - 47 * fit, foot - 3, x - 18 * fit, foot - 3, mint, 4);
      } else runner(g, x, player.y, reduced ? 0 : runTime);
    }
  }

  return {
    remember: vocabulary.remember, reset, called, word, version: () => version, down, move, up, cancel,
    arrow: action, guide, step, instruction, paint, position: () => player, splash: () => blow,
    hint: () => { hintFor = 1.65; }, signal: () => { const pending = jumpSignal; jumpSignal = false; return pending; },
    z: () => z, lane: () => lane, gate: () => checkpoint, kind: () => feature()?.kind,
    jump: () => jump, slide: () => slide, requested: () => correctLane(),
  };
}

export function paintRival(g: G, t: number, phase: number, hit: number, reduced: boolean) {
  const stride = reduced ? 0 : Math.sin(t * (8.2 + phase)) * (20 + phase * 7);
  oval(g, 0, 86, 77, 15, "#23243e71");
  for (let side = -1; side <= 1; side += 2) {
    line(g, side * 17, 27, side * 47, 40 + side * stride, "#54466a", 15);
    line(g, side * 46, 40 + side * stride, side * 57, 72 + side * stride * .3, "#93809a", 15);
    line(g, side * 53, 73 + side * stride * .3, side * 70, 73 + side * stride * .3, "#e3bb97", 10);
    line(g, side * 27, -36, side * 52, -13 - side * stride, "#9c7192", 14);
  }
  slab(g, -43, -56, 86, 91, "#6c4c72", 18);
  oval(g, 0, -69, 39, 34, "#3d3b5d");
  line(g, -24, -70, 24, -76, hit ? gold : phase === 2 ? scarlet : mint, 8);
  line(g, -27, 2, 30, -23, "#f6bd96", 8);
  if (phase) line(g, -36, -44, -114 + stride, -12, "#c17b8c", 16);
}
