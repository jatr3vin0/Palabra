import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { T } from "../spoken";
import { line, oval, ring, slab, type G } from "./field";
import { arenaWords } from "./arenaWords";

const copper = "#edaf6d", gold = "#ffde86", ink = "#1a2136";
const mint = "#83ffd5", red = "#ff7957", wet = "#91c8ff";
const belts = [592, 704, 816];
const speeds = [129, 158, 183];

export const merchantOrders = [
  "Carry the called crate to the dispatch dock",
  "Scan the order, then clear the weighbridge",
  "Pack both called crates and meet the moving truck",
] as const;

export function crateX(lane: number, phase: number, offset: number, time: number) {
  const along = (time * speeds[phase] + lane * 157 + offset * 91) % 508;
  return (phase + lane) % 2 ? 614 - along : 106 + along;
}

export function weighbridgeOpen(time: number) {
  return time % 2.55 < 1.42;
}

function parcel(g: G, x: number, y: number, size: number, color: string) {
  slab(g, x - size, y - size * .69, size * 2, size * 1.43, ink, 9);
  slab(g, x - size + 4, y - size * .73, size * 2 - 8, size * 1.36, color, 8);
  line(g, x - size + 10, y + size * .43, x + size - 10, y + size * .43, "#624055", 5);
  line(g, x - size * .2, y - size * .65, x - size * .2, y + size * .53, "#fff5c279", 7);
  slab(g, x - size * .65, y - size * .46, size * 1.45, size * .18, "#fff3c393", 3);
}

export function merchantOrder(c: GameCtx) {
  const vocabulary = arenaWords(c);
  const words: Word[] = [], art = new Map<string, HTMLCanvasElement>();
  const tiles: (HTMLCanvasElement | undefined)[] = [];
  const dock: Pt = { x: 0, y: 0 }, objective: Pt = { x: 0, y: 0 };
  let phase = 0, index = 0, cargo = -1, packed = 0, first = 0, second = 0;
  let scanned = false, call = true, cue = "", revision = 0, lanes = 3;
  let denyUntil = 0, listenUntil = 0, blocked = -1;
  const wanted = () => phase === 2 && packed ? second : first;
  const word = () => words[wanted()].es;
  function callOrder(time: number) {
    call = true;
    revision++;
    listenUntil = time + 1.55;
    cue = T.bdA + "   ·   " + word();
  }
  function tile(w: Word) {
    if (typeof document === "undefined") return;
    const cached = art.get(w.id);
    if (cached) return cached;
    const tile = document.createElement("canvas");
    tile.width = 91;
    tile.height = 73;
    const g = tile.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 45, 36, 45);
    art.set(w.id, tile);
    return tile;
  }
  function reset(stage: number, order: number) {
    phase = stage;
    index = order;
    cargo = blocked = -1;
    packed = denyUntil = 0;
    scanned = false;
    lanes = vocabulary.deal(words, index);
    first = index % lanes;
    second = (first + 1 + index % Math.max(1, lanes - 1)) % lanes;
    for (let i = 0; i < words.length; i++) tiles[i] = tile(words[i]);
    callOrder(0);
  }
  function scanner() {
    objective.x = index % 2 ? 145 : 575;
    objective.y = 649;
    return objective;
  }
  function truck(time: number) {
    const left = index % 2 === 0;
    dock.x = phase === 2 ? (left ? 212 : 508) + Math.sin(time * 1.8) * 83 : left ? 145 : 575;
    dock.y = phase === 2 ? 525 : 885;
    return dock;
  }
  function next(time: number) {
    if (phase === 1 && cargo >= 0 && !scanned) return scanner();
    if (phase === 2 && cargo >= 0) {
      objective.x = 360;
      objective.y = 881;
      return objective;
    }
    if (cargo >= 0 || packed === 2) return truck(time);
    const lane = wanted();
    objective.x = crateX(lane, phase, index, time);
    objective.y = belts[lane];
    return objective;
  }
  function called() {
    if (!call) return false;
    call = false;
    return true;
  }
  const listening = (time: number) => time < listenUntil;
  function clearCall(order: number) {
    if (order === revision) listenUntil = 0;
  }
  function gate(time: number) {
    return phase === 1 && cargo >= 0 && scanned && !weighbridgeOpen(time);
  }
  function step(x: number, y: number, tx: number, ty: number, time: number) {
    if (cargo >= 0 || packed === 2) {
      const point = next(time);
      if (Math.hypot(x - point.x, y - point.y) >= 44 || gate(time)) return "wait";
      if (phase === 1 && !scanned) {
        scanned = true;
        return "stamp";
      }
      if (phase === 2 && packed < 2) {
        cargo = -1;
        packed++;
        if (packed === 1) callOrder(time);
        return "pack";
      }
      return "strike";
    }
    if (Math.hypot(x - tx, y - ty) >= 37 || time < denyUntil || listening(time)) return "wait";
    for (let i = 0; i < lanes; i++) {
      const v = crateX(i, phase, index, time);
      const near = Math.abs(x - v) < 41 && Math.abs(y - belts[i]) < 36;
      if (blocked === i && !near) blocked = -1;
      if (!near || i === blocked) continue;
      if (i !== wanted()) {
        blocked = i;
        denyUntil = time + .65;
        callOrder(time);
        return "wrong";
      }
      cargo = i;
      return "load";
    }
    return "wait";
  }
  function paint(g: G, time: number, x: number, y: number, reduced: boolean) {
    for (let i = 0; i < 3; i++) {
      const py = belts[i], px = crateX(i, phase, index, time);
      line(g, 56, py + 14, 664, py + 14, "#090e22", 56);
      line(g, 58, py + 14, 662, py + 14, "#454569", 43);
      for (let j = 0; j < 11; j++) {
        const forward = (phase + i) % 2 ? -1 : 1;
        const p = 74 + j * 55 + (reduced ? 0 : forward * ((time * 34) % 22));
        line(g, p - 8, py + 8, p + forward * 3, py + 14, "#87ccdd85", 4);
        line(g, p + forward * 3, py + 14, p - 8, py + 20, "#87ccdd85", 4);
      }
      if (i >= lanes || cargo === i || (packed && i === first && second !== first) || packed === 2) continue;
      parcel(g, px, py, 40, blocked === i ? red : copper);
      const face = tiles[i];
      if (face) g.drawImage(face, px - 45, py - 42);
    }
    if (phase === 1) {
      const point = scanner(), sx = point.x, sy = point.y;
      slab(g, sx - 52, sy - 25, 104, 51, "#223751", 12);
      line(g, sx - 37, sy, sx + 37, sy, scanned ? mint : wet, 8);
      ring(g, sx, sy, 26, scanned ? mint : wet);
    }
    if (phase === 2) {
      slab(g, 287, 861, 146, 40, "#304c65", 10);
      for (let i = 0; i < 2; i++) {
        if (i < packed) parcel(g, 332 + 56 * i, 877, 21, mint);
        else ring(g, 332 + 56 * i, 877, 20, "#aefbe5");
      }
    }
    const currentDock = truck(time);
    const gateTint = phase === 1 && !weighbridgeOpen(time) ? red : mint;
    slab(g, currentDock.x - 64, currentDock.y - 29, 128, 58, "#22364d", 10);
    line(g, currentDock.x - 50, currentDock.y - 24, currentDock.x + 50, currentDock.y - 24, gateTint, 8);
    for (let i = -2; i <= 2; i++)
      line(g, currentDock.x + i * 20, currentDock.y - 14, currentDock.x + i * 20, currentDock.y + 19,
        gateTint, gateTint === red ? 6 : 3);
    if (cargo >= 0) parcel(g, x, y - 33, 23, scanned ? mint : gold);
    else if (packed === 2) {
      parcel(g, x - 23, y - 27, 19, mint);
      parcel(g, x + 23, y - 27, 19, gold);
    }
  }
  function instruction() {
    if (packed === 2) return "Deliver the packed cart to the moving truck";
    if (cargo < 0) return cue;
    if (phase === 1 && !scanned) return "Take the crate through the blue scanner";
    return phase === 2 ? "Stage the crate at the packing counter" : "Deliver to the lit dock";
  }
  return {
    remember: vocabulary.remember, reset, next, called, word, gate, step, paint, instruction,
    listening, clearCall, loaded: () => cargo >= 0 || packed === 2,
    version: () => revision, cargo: () => cargo, scanned: () => scanned, packed: () => packed,
  };
}

export function paintMerchant(g: G, time: number, phase: number, flash: number, wind: number) {
  oval(g, 0, 10, 96, 99, "#172038");
  const cloth = flash ? "#fff5d5" : "#4a5479";
  slab(g, -81, -32, 162, 97, cloth, 31);
  for (let i = -2; i <= 2; i++)
    line(g, i * 25, -29, i * 25 - 5, 62, i % 2 ? "#b7868b" : copper, 11);
  oval(g, 0, -25, 55, 53, "#35253c");
  oval(g, 0, -23, 34, 31, flash ? "#fff3bb" : "#58465c");
  for (let side = -1; side <= 1; side += 2) {
    oval(g, side * 14, -23, 7, 8, phase === 2 ? red : gold);
    const sway = Math.sin(time * 3 + side) * 10;
    line(g, side * 66, 10, side * (95 + wind * 26), 31 + sway, "#1e2538", 28);
    line(g, side * 70, 6, side * (95 + wind * 26), 29 + sway, copper, 9);
    parcel(g, side * (101 + wind * 26), 30 + sway, 21, phase === 1 ? mint : gold);
  }
  line(g, -40, -68, 40, -68, copper, 10);
  for (let i = 0; i <= phase; i++)
    ring(g, (i - phase / 2) * 26, 43, 11, gold);
}

export function merchantAssault() {
  const warning = [1.59, 1.56, 1.66], duration = [1.21, 1.23, 1.42];
  let age = 0, round = 0, stage = 0, row = 704, pillar = 360;
  function reset() { age = round = stage = 0; row = 704; pillar = 360; }
  function update(dt: number, x: number, y: number, phase: number) {
    stage = phase;
    if (!age) {
      row = y < 649 ? 592 : y < 760 ? 704 : 816;
      pillar = x < 220 ? 165 : x > 500 ? 555 : 360;
    }
    age += dt;
    if (age > warning[stage] + duration[stage] + 1) { age = 0; round++; }
  }
  const wind = () => Math.min(1, age / warning[stage]);
  function cast(g: G | null, x: number, y: number, phase: number) {
    const z = (age - warning[phase]) / duration[phase];
    if (z > 1) return false;
    const live = z >= 0, t = Math.max(0, z);
    if (phase === 0) {
      const v = round % 2 ? 660 - 600 * t : 60 + 600 * t;
      if (g) {
        line(g, 58, row, 662, row, "#ffb3896e", live ? 4 : 12);
        if (live) {
          oval(g, v, row, 33, 32, red);
          ring(g, v, row, 25, "#ffdeaf");
          line(g, v - 15, row + 8, v + 15, row - 8, ink, 8);
        }
      }
      return live && Math.abs(x - v) < 39 && Math.abs(y - row) < 35;
    }
    if (phase === 1) {
      const y1 = 533 + t * 357, y2 = 890 - t * 357;
      const p2 = pillar < 360 ? 555 : 165;
      if (g) {
        line(g, pillar, 532, pillar, 897, "#ffbb896e", live ? 4 : 13);
        line(g, p2, 532, p2, 897, "#ffbb896e", live ? 4 : 13);
        if (live) {
          parcel(g, pillar, y1, 34, red);
          parcel(g, p2, y2, 32, red);
        }
      }
      return live && (Math.abs(x - pillar) < 39 && Math.abs(y - y1) < 31 ||
        Math.abs(x - p2) < 38 && Math.abs(y - y2) < 31);
    }
    let hit = false;
    for (let i = 0; i < 3; i++) {
      const py = belts[i], f = t * 1.31 - i * .17;
      const px = (round + i) % 2 ? 655 - f * 590 : 65 + f * 590;
      if (g && !live) ring(g, (round + i) % 2 ? 651 : 69, py, 32, "#ffcf96");
      if (!live || f < 0 || f > 1) continue;
      if (g) {
        parcel(g, px, py, 28, red);
        oval(g, px - 20, py + 19, 7, 9, ink);
        oval(g, px + 20, py + 19, 7, 9, ink);
      }
      if (Math.abs(x - px) < 40 && Math.abs(y - py) < 30) hit = true;
    }
    return hit;
  }
  return { reset, update, wind, cast };
}
