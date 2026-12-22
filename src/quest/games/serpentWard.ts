import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const serpentOrders = [
  "Eat the named antidote and bite the serpent’s marked fang",
  "Lay your body across both plates to expose the heart",
  "Charge both seals and strike the open crown",
] as const;

const width = 12, height = 8, cells = width * height;
const dirs: Dir[] = ["left", "up", "down", "right"];
const leaps = [-1, -width, width, 1];
const walls = [
  [17, 29, 30, 41, 53, 58, 70, 82],
  [14, 15, 20, 21, 26, 33, 38, 46, 62, 63, 67, 68, 83],
  [14, 15, 20, 21, 26, 33, 38, 45, 50, 57, 62, 69, 74, 81, 86],
];
const fruitCells = [
  [28, 44, 68],
  [27, 32, 71],
  [25, 34, 76],
];
const buds = [
  [78, 63, 40],
  [79, 66, 36],
  [79, 64, 36],
];
const plates = [39, 41];
const seals = [49, 58];
const weak = [22, 19, 18];
const opening = [76, 75, 74, 73, 72];
const green = "#a3ffb0", amber = "#ffe29c", fire = "#ff785d";
const boards = ["#183e39", "#2e314f", "#3c244c"];
const tiles = ["#244744", "#303a57", "#3b2e50"];
const shade = ["#203c3a", "#29344c", "#322742"];
const row = (cell: number) => Math.floor(cell / width);
const col = (cell: number) => cell % width;
const X = (cell: number) => 54 + col(cell) * 55;
const Y = (cell: number) => 516 + row(cell) * 51;
const near = (a: number, b: number) => Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b));
function neighbor(cell: number, dir: number) {
  const next = cell + leaps[dir];
  return next < 0 || next >= cells || near(cell, next) !== 1 ? -1 : next;
}
function crownOpen(beat: number) { return beat % 9 < 6; }

export function serpentHazard(stage: number, cell: number, beat: number) {
  const section = Math.floor(beat / 12), beatIn = beat % 12;
  const r = row(cell), q = col(cell);
  let aimed = false;
  if (stage === 0) aimed = q === (section % 2 ? 4 : 8) && r >= 1 && r <= 5;
  if (stage === 1) aimed = r === (section % 2 ? 2 : 4) && (section % 3 ? q < 5 : q > 6);
  if (stage === 2) aimed = r >= 1 && r <= 5 && (q + 2 * r + section * 2) % 8 === 0;
  if (!aimed || beatIn < 7) return 0;
  return beatIn < 10 ? 1 : 2;
}

export function serpentWard(c: GameCtx) {
  const vocabulary = arenaWords(c);
  const words: Word[] = [];
  const cards: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const body = new Int16Array(cells), trail = new Int16Array(cells);
  const stone = new Uint8Array(cells);
  const visited = new Int16Array(cells), first = new Int16Array(cells), queue = new Int16Array(cells);
  const rider: Pt = { x: X(opening[0]), y: Y(opening[0]) };
  const aim: Pt = { x: rider.x, y: rider.y }, blow: Pt = { x: rider.x, y: rider.y };
  let phase = 0, order = 0, named = 0, count = 0, version = 0, length = 5, heading = 3, asked = 3, queued = -1;
  let charged = false, bound = false, sigils = 0, eaten = 0, clock = 0, beat = 0;
  let rest = 0, ready = false, call = false, swipe = false, px = 0, py = 0;
  let prompt = "", failure = "";
  const word = () => words[named].es;
  const pace = (wide: boolean) => .304 - .024 * phase + (charged ? (wide ? .094 : .059) : 0);

  function card(w: Word) {
    const saved = art.get(w.id);
    if (saved || typeof document === "undefined") return saved;
    const sprite = document.createElement("canvas");
    sprite.width = 112;
    sprite.height = 74;
    const g = sprite.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 56, 35, 54);
    art.set(w.id, sprite);
    return sprite;
  }

  function announce() {
    version++;
    call = true;
    prompt = "Antídoto   ·   " + word();
    c.setPrompt({ say: word(), es: word(), en: "Turn to collect the named antidote" });
  }

  function restart() {
    length = opening.length;
    body.set(opening);
    trail.set(opening);
    rider.x = X(body[0]);
    rider.y = Y(body[0]);
    heading = asked = 3;
    queued = -1;
    charged = bound = ready = false;
    sigils = eaten = clock = 0;
    rest = .8;
  }

  function reset(stage: number, index: number) {
    if (!order || stage !== phase) {
      phase = stage;
      stone.fill(0);
      for (const cell of walls[phase]) stone[cell] = 1;
      beat = 0;
      restart();
    }
    order = index;
    charged = bound = false;
    sigils = eaten = 0;
    failure = "";
    count = vocabulary.deal(words, Math.floor(index / 3));
    named = index % count;
    for (let i = 0; i < count; i++) cards[i] = card(words[i]);
    announce();
  }

  function called() {
    if (!call) return false;
    call = false;
    return true;
  }

  function turn(dir: number) {
    if (rest) return;
    if (asked === heading) {
      if (3 - heading === dir) return;
      asked = dir;
      ready = true;
    } else if (dir !== asked && dir !== 3 - asked) {
      queued = dir;
    }
  }

  function arrow(dir: Dir) {
    turn(dirs.indexOf(dir));
  }

  function tap(x: number, y: number) {
    if (Math.max(Math.abs(x), Math.abs(y)) < 13) return;
    turn(Math.abs(x) > Math.abs(y) ? x < 0 ? 0 : 3 : y < 0 ? 1 : 2);
  }

  function down(p: Pt) { px = p.x; py = p.y; swipe = false; }
  function move(p: Pt) {
    const dx = p.x - px, dy = p.y - py;
    if (swipe || Math.max(Math.abs(dx), Math.abs(dy)) < 27) return;
    swipe = true;
    tap(dx, dy);
  }
  function up(p: Pt) {
    if (!swipe) tap(p.x - X(body[0]), p.y - Y(body[0]));
  }

  function contains(cell: number, cap = length) {
    for (let i = 0; i < cap; i++) if (body[i] === cell) return true;
    return false;
  }

  function fruitAt(cell: number) {
    for (let i = 0; i < count; i++) if (fruitCells[phase][i] === cell) return i;
    return -1;
  }

  function isEdible(cell: number) {
    for (let i = 0; i < 3; i++) if (buds[phase][i] === cell) return !(eaten & (1 << i));
    return false;
  }

  function objective() {
    if (!charged) return fruitCells[phase][named];
    if (phase === 1 && !bound) {
      if (contains(plates[0])) return plates[1];
      if (contains(plates[1])) return plates[0];
      return near(body[0], plates[0]) <= near(body[0], plates[1]) ? plates[0] : plates[1];
    }
    if (phase === 2 && sigils !== 3) {
      if (sigils === 1) return seals[1];
      if (sigils === 2) return seals[0];
      return near(body[0], seals[0]) <= near(body[0], seals[1]) ? seals[0] : seals[1];
    }
    return weak[phase];
  }

  function next() {
    if (rest) return;
    const goal = objective(), head = body[0];
    visited.fill(-1);
    visited[head] = 0;
    queue[0] = head;
    let read = 0, write = 1, best = -1, cost = Infinity;
    while (read < write) {
      const old = queue[read++], distance = visited[old] + 1;
      for (let dir = 0; dir < 4; dir++) {
        if (old === head && 3 - heading === dir) continue;
        const cell = neighbor(old, dir);
        if (cell < 0 || visited[cell] >= 0 || stone[cell] ||
          contains(cell, length - Number(old === head && !isEdible(cell)))) continue;
        if (!charged && fruitAt(cell) >= 0 && cell !== goal) continue;
        if (serpentHazard(phase, cell, beat + distance) === 2) continue;
        first[cell] = old === head ? cell : first[old];
        if (cell === goal && (phase !== 2 || goal !== weak[2] || crownOpen(beat + distance))) {
          aim.x = X(first[cell]);
          aim.y = Y(first[cell]);
          return aim;
        }
        const value = near(cell, goal) + (cell === head ? 8 : 0) + distance * .06;
        if (value < cost) {
          best = first[cell];
          cost = value;
        }
        visited[cell] = distance;
        queue[write++] = cell;
      }
    }
    if (best < 0) return;
    aim.x = X(best);
    aim.y = Y(best);
    return aim;
  }

  function crash(reason: string, cell: number) {
    blow.x = X(cell < 0 ? body[0] : cell);
    blow.y = Y(cell < 0 ? body[0] : cell);
    failure = reason;
    restart();
    announce();
  }

  function step(dt: number, wide: boolean) {
    if (rest > 0) {
      rest = Math.max(0, rest - dt);
      return "wait";
    }
    if (!ready) return "wait";
    clock += dt;
    const interval = pace(wide);
    if (clock < interval) return "wait";
    clock -= interval;
    heading = asked;
    asked = queued < 0 ? heading : queued;
    queued = -1;
    const head = neighbor(body[0], heading);
    beat++;
    if (head < 0 || stone[head]) {
      crash("The hedge blocked your route", head);
      return "crash";
    }
    let bud = -1;
    for (let i = 0; i < 3; i++) if (!(eaten & (1 << i)) && buds[phase][i] === head) bud = i;
    if (contains(head, length - Number(bud < 0))) {
      crash("You bit your tail", head);
      return "crash";
    }
    if (serpentHazard(phase, head, beat) === 2) {
      crash("Venom struck the lane", head);
      return "crash";
    }
    trail.set(body);
    if (bud >= 0) {
      trail[length] = body[length - 1];
      length = Math.min(length + 1, cells - 1);
      eaten |= 1 << bud;
    }
    for (let i = length - 1; i >= 1; i--) body[i] = body[i - 1];
    body[0] = head;
    rider.x = X(head);
    rider.y = Y(head);
    if (!charged) {
      const fruit = fruitAt(head);
      if (fruit >= 0) {
        if (fruit !== named) {
          crash("False fruit · listen again", head);
          return "wrong";
        }
        charged = true;
        length = Math.max(opening.length, length - 2);
        return "charge";
      }
    }
    if (phase === 1 && charged && !bound && contains(plates[0]) && contains(plates[1])) {
      bound = true;
      return "seal";
    }
    if (phase === 2 && charged) {
      const old = sigils;
      if (head === seals[0]) sigils |= 1;
      if (head === seals[1]) sigils |= 2;
      if (old !== sigils) return "seal";
    }
    if (charged && head === weak[phase] &&
      (phase === 0 || (phase === 1 && bound) || (phase === 2 && sigils === 3 && crownOpen(beat))))
      return "strike";
    return bud < 0 ? "move" : "grow";
  }

  function instruction() {
    if (failure && !ready) return failure;
    if (!charged) return prompt;
    if (phase === 1 && !bound) return "Cross both plates without lifting your tail";
    if (phase === 2 && sigils < 3) return "Touch the two turquoise seals";
    if (phase === 2 && !crownOpen(beat)) return "Crown closed · loop around the orchard";
    return phase === 0 ? "Bite the exposed fang" : phase === 1 ? "Bite the open heart" : "Bite the open crown";
  }

  function paint(g: G, wide: boolean, reduced: boolean, fit: number) {
    slab(g, 22, 486, 676, 423, boards[phase], 15);
    for (let cell = 0; cell < cells; cell++) {
      const x = X(cell), y = Y(cell), state = serpentHazard(phase, cell, beat);
      slab(g, x - 26, y - 24, 52, 48, (col(cell) + row(cell)) % 2 ? tiles[phase] : shade[phase], 5);
      if (state) {
        slab(g, x - 24, y - 22, 48, 44, state === 2 ? "#ff6b586e" : "#ffbd5860", 6);
        line(g, x - 18, y + 13, x + 18, y - 13, state === 2 ? fire : amber, state === 2 ? 12 : 3);
      }
      if (stone[cell]) {
        slab(g, x - 24, y - 24, 48, 47, "#484057", 8);
        line(g, x - 18, y + 7, x - 5, y - 17, "#a8899c", 6);
        line(g, x + 5, y + 13, x + 17, y - 11, "#907d9b", 5);
      }
    }
    for (let i = 0; i < 3; i++) if (!(eaten & (1 << i))) {
      const x = X(buds[phase][i]), y = Y(buds[phase][i]);
      oval(g, x, y + 3, 12 * fit, 12, "#f29362");
      line(g, x, y - 8, x + 11 * fit, y - 15, green, 4);
    }
    if (!charged) for (let i = 0; i < count; i++) {
      const cell = fruitCells[phase][i], x = X(cell), y = Y(cell), plaque = cards[i];
      ring(g, x, y, 23, "#d198a7");
      if (plaque) {
        const w = 112 * Math.max(.50, fit);
        g.drawImage(plaque, x - w / 2, y - 37, w, 74);
      }
    }
    if (phase) for (let i = 0; i < 2; i++) {
      const cell = (phase === 1 ? plates : seals)[i], x = X(cell), y = Y(cell);
      const on = phase === 1 ? bound || contains(cell) : !!(sigils & (1 << i));
      slab(g, x - 21, y - 20, 42, 40, on ? "#287968" : "#365077", 8);
      ring(g, x, y, 16, on ? green : "#97c3fa");
    }
    const opening = charged && (phase === 0 || (phase === 1 && bound) ||
      (phase === 2 && sigils === 3 && crownOpen(beat)));
    const gx = X(weak[phase]), gy = Y(weak[phase]);
    slab(g, gx - 25, gy - 24, 50, 48, opening ? "#596b55" : "#60374e", 10);
    ring(g, gx, gy, 18, opening ? amber : fire);
    if (!opening) line(g, gx - 15, gy + 9, gx + 15, gy - 9, fire, 5);
    const p = ready && !reduced && !rest ? Math.min(1, clock / pace(wide)) : 1;
    for (let i = length - 1; i >= 1; i--) {
      const prev = trail[i], cell = body[i], prevNext = trail[i - 1], next = body[i - 1];
      const x = X(prev) + (X(cell) - X(prev)) * p, y = Y(prev) + (Y(cell) - Y(prev)) * p;
      const xx = X(prevNext) + (X(next) - X(prevNext)) * p, yy = Y(prevNext) + (Y(next) - Y(prevNext)) * p;
      const width = i === 1 ? 18 : 15;
      line(g, x, y + 6, xx, yy + 6, "#151b31", width);
      line(g, x, y, xx, yy, charged ? "#cca865" : "#3b9c78", width);
    }
    for (let i = length - 1; i >= 0; i--) {
      const cell = body[i], prev = trail[i];
      const x = X(prev) + (X(cell) - X(prev)) * p;
      const y = Y(prev) + (Y(cell) - Y(prev)) * p;
      oval(g, x, y + 7, (i === 0 ? 24 : 20) * fit, 18, "#151b31");
      oval(g, x, y, (i === 0 ? 24 : 20) * fit, i ? 15 : 19, charged ? "#e8c873" : i % 2 ? "#4fbb8a" : "#6be0a8");
      if (!i) {
        oval(g, x - 8 * fit, y - 5, 4 * fit, 5, "#09293a");
        oval(g, x + 8 * fit, y - 5, 4 * fit, 5, "#09293a");
      } else line(g, x - 7 * fit, y + 2, x + 7 * fit, y - 6, charged ? "#fff6c1" : "#a7ffd7", 3);
    }
  }

  return {
    remember: vocabulary.remember, reset, called, word, down, move, up, arrow, next, step, paint,
    position: () => rider, blow: () => blow, instruction, version: () => version, length: () => length,
    head: () => body[0], charged: () => charged, bound: () => bound, sigils: () => sigils, beat: () => beat,
    plates: () => Number(contains(plates[0])) + Number(contains(plates[1])),
    crown: () => crownOpen(beat), fruit: () => fruitCells[phase][named],
  };
}

export function paintSerpent(g: G, at: number, phase: number, hit: number, reduced: boolean) {
  const sw = reduced ? 0 : 15 * Math.sin(at * (3 + phase * .7));
  const eye = hit ? "#ffffff" : phase === 2 ? "#ffc195" : "#bef9bf";
  for (let i = 15; i >= 0; i--) {
    const x = 119 * Math.sin(i * .56 + sw * .024), y = -9 + i * 6.5;
    oval(g, x, y, 21 + i, 21, i % 2 ? "#64627c" : "#484965");
    line(g, x - 15, y + 5, x + 20, y - 10, "#a28aaa", 5);
  }
  slab(g, -58, -81, 116, 112, "#332c52", 24);
  slab(g, -51, -74, 102, 80, "#685e85", 19);
  line(g, -44, -41, -13, -26, eye, 10);
  line(g, 44, -41, 13, -26, eye, 10);
  for (let side = -1; side <= 1; side += 2) {
    line(g, side * 28, 4, side * 38, 31 + phase * 4, "#fff2cd", 11);
    if (phase) line(g, side * 38, -65, side * 65, -95 - 9 * phase, "#a88ca9", 13);
  }
}
