import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const pressOrders = [
  "Push the named crate onto the gold press bed",
  "Hold the blue switch and push the named freight onto the bed",
  "Load both counterweights, then time the push through the jaws",
] as const;

const side = 7, cells = side * side;
const directions: Dir[] = ["left", "up", "down", "right"];
const stride = [-1, -side, side, 1];
const dock = 10, door = 17;
const walls = [
  [2, 4, 9, 11, 16, 18, 21, 27, 35, 41],
  [2, 4, 14, 15, 16, 18, 19, 20, 41],
  [2, 4, 14, 15, 16, 18, 19, 20, 21, 27, 42, 48],
];
const switches = [[], [29], [29, 33]];
const belts = [[], [37, 38, 39], [38, 39]];
const steel = "#38475e", gold = "#ffe39b", red = "#ff7b59", cyan = "#8dfff4";
const X = (cell: number) => 63 + (cell % side) * 99;
const Y = (cell: number) => 511 + Math.floor(cell / side) * 61;
const row = (cell: number) => Math.floor(cell / side);
const distance = (a: number, b: number) => Math.abs(row(a) - row(b)) + Math.abs(a % side - b % side);
const period = (phase: number) => 4.9 - phase * .35;
function adjacent(cell: number, dir: number) {
  const to = cell + stride[dir];
  return to < 0 || to >= cells || Math.abs(cell % side - to % side) + Math.abs(row(cell) - row(to)) !== 1 ? -1 : to;
}

export function pressPulse(phase: number, cell: number, time: number) {
  const turn = Math.floor(time / period(phase)), beat = time % period(phase);
  const jaw = phase > 0 && (cell === door || (phase === 2 && cell === dock));
  const piston = phase === 0 ? cell === (turn % 2 ? 30 : 32) :
    phase === 1 ? (turn % 2 ? cell === 37 || cell === 44 : cell === 39 || cell === 46) :
      (turn % 2 ? cell === 23 || cell === 30 : cell === 25 || cell === 32);
  if (!jaw && !piston) return 0;
  return beat >= period(phase) - .65 ? 2 : beat >= period(phase) - 1.6 ? 1 : 0;
}

type Load = { feet: number; boxes: number[] };
type Move = { state: Load; route: number[] };
function belongs(cells: number[], cell: number) { return cells.includes(cell); }
function feetKey(v: Load) { return v.feet + "/" + v.boxes.join("/"); }

export function pressDepot(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const stamps: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const wall = new Uint8Array(cells);
  const aim: Pt = { x: 360, y: 860 }, worker: Pt = { x: 360, y: 860 }, impact: Pt = { x: 360, y: 650 };
  const animation = new Int16Array(4);
  const history = new Int16Array(160 * 5);
  const solution = new Map<string, number>();
  const walk = new Int16Array(cells), queue = new Int16Array(cells), walkDir = new Int16Array(cells);
  let load: Load = { feet: 38, boxes: [23, 25] };
  let phase = 0, named = 1, time = 0, version = 0, historySize = 0, pending = -1;
  let ease = 0, cooldown = 0, calls = false, prompt = "", warning = "", warned = 0;
  let moved = -1, pushes = 0, slide = false, gestureX = 0, gestureY = 0, swiped = false;
  const word = () => words[named].es;
  function activated(s: Load) {
    for (const cell of switches[phase]) if (!belongs(s.boxes, cell)) return false;
    return true;
  }
  const sealed = (s: Load, cell: number) => cell < 0 || !!wall[cell] || (phase > 0 && cell === door && !activated(s));
  const slow = (earned: boolean) => earned ? .78 : 1;

  function stamp(entry: Word) {
    const old = art.get(entry.id);
    if (old || typeof document === "undefined") return old;
    const image = document.createElement("canvas");
    image.width = 142;
    image.height = 77;
    const g = image.getContext("2d");
    if (!g) return;
    c.item(g, entry, entry.emoji ? "w2p" : "w2e", 71, 36, 51);
    art.set(entry.id, image);
    return image;
  }

  function announce() {
    version++;
    calls = true;
    prompt = "Carga   ·   " + word();
    c.setPrompt({ say: word(), es: word(), en: "Push the named freight onto the gold bed" });
  }

  function restore() {
    load = { feet: phase === 2 ? 45 : 38, boxes: phase === 2 ? [30, 32, 38] : phase === 1 ? [30, 32] : [23, 25] };
    worker.x = X(load.feet);
    worker.y = Y(load.feet);
    ease = time = pushes = historySize = 0;
    warned = cooldown = .4;
    pending = moved = -1;
    slide = false;
  }

  function reset(stage: number, order: number) {
    phase = stage;
    named = order % 2;
    wall.fill(0);
    for (const tile of walls[phase]) wall[tile] = 1;
    vocabulary.deal(words, Math.floor((order - 1) / 2));
    for (let i = 0; i < 2; i++) stamps[i] = stamp(words[i]);
    solution.clear();
    warning = "";
    restore();
    announce();
  }

  function called() {
    if (!calls) return false;
    calls = false;
    return true;
  }

  function land(s: Load, box: number, dir: number) {
    const src = s.boxes[box], to = adjacent(src, dir);
    if (sealed(s, to) || belongs(s.boxes, to)) return -1;
    if (phase === 1 && to === door && dir === 1 && !belongs(s.boxes, dock)) return dock;
    // The freight belt carries a horizontally pushed crate one extra tile east.
    if (to !== dock && belongs(belts[phase], to) && (dir === 0 || dir === 3)) {
      const exit = adjacent(to, 3);
      if (exit >= 0 && exit !== src && !sealed(s, exit) && !belongs(s.boxes, exit)) return exit;
    }
    return to;
  }

  function flood(s: Load) {
    walk.fill(-1);
    walk[s.feet] = s.feet;
    queue[0] = s.feet;
    let write = 1, min = s.feet;
    for (let read = 0; read < write; read++) {
      const cell = queue[read];
      for (let dir = 0; dir < directions.length; dir++) {
        const next = adjacent(cell, dir);
        if (sealed(s, next) || walk[next] >= 0 || belongs(s.boxes, next)) continue;
        min = Math.min(min, next);
        walk[next] = cell;
        walkDir[next] = dir;
        queue[write++] = next;
      }
    }
    return min;
  }

  function plan() {
    const search: Move[][] = Array.from({ length: 180 }, () => []);
    const seen = new Set<string>(), staged = new Set<string>();
    let first = search.length;
    function enqueue(state: Load, route: number[]) {
      const key = feetKey(state);
      if (staged.has(key)) return;
      staged.add(key);
      const cargo = distance(state.boxes[named], dock);
      let counterweight = 0;
      if (phase) {
        const decoy = state.boxes[1 - named];
        const pair = switches[phase];
        counterweight = phase === 1 ? distance(decoy, pair[0]) : Math.min(
          distance(decoy, pair[0]) + distance(state.boxes[2], pair[1]),
          distance(decoy, pair[1]) + distance(state.boxes[2], pair[0]),
        );
      }
      const p = Math.min(search.length - 1, 4 * cargo + 5 * counterweight + Math.floor(route.length / 6));
      search[p].push({ state, route });
      first = Math.min(first, p);
    }
    enqueue(load, []);
    while (first < search.length && seen.size < 9000) {
      const entry = search[first].pop();
      if (!entry) {
        first++;
        continue;
      }
      const { state, route } = entry;
      if (state.boxes[named] === dock && activated(state)) return route;
      const reachable = flood(state);
      const key = reachable + "/" + state.boxes.join("/");
      if (seen.has(key)) continue;
      seen.add(key);
      for (let b = 0; b < state.boxes.length; b++) {
        const cell = state.boxes[b];
        for (let dir = 0; dir < directions.length; dir++) {
          const behind = adjacent(cell, 3 - dir);
          if (behind < 0 || walk[behind] < 0) continue;
          const to = land(state, b, dir);
          if (to < 0 || (to === dock && b !== named)) continue;
          if (to === 0 || to === side - 1 || to === cells - side || to === cells - 1) continue;
          const boxes = state.boxes.slice();
          boxes[b] = to;
          const next = { feet: cell, boxes };
          if (sealed(next, cell) || boxes.some((at) => sealed(next, at))) continue;
          const access = [];
          for (let t = behind; t !== state.feet; t = walk[t]) access.push(walkDir[t]);
          access.reverse().push(dir);
          enqueue(next, route.concat(access));
        }
      }
    }
  }

  function rememberRoute() {
    const route = plan();
    if (!route) {
      solution.set(feetKey(load), -1);
      return;
    }
    const sim = { feet: load.feet, boxes: load.boxes.slice() };
    for (const dir of route) {
      solution.set(feetKey(sim), dir);
      const foot = adjacent(sim.feet, dir), i = sim.boxes.indexOf(foot);
      if (i >= 0) sim.boxes[i] = land(sim, i, dir);
      sim.feet = foot;
    }
  }

  function next(earned: boolean) {
    if (cooldown || pending >= 0 || load.boxes[named] === dock) return;
    const key = feetKey(load);
    if (!solution.has(key)) rememberRoute();
    const dir = solution.get(key);
    if (dir == null || dir < 0) return;
    const cell = adjacent(load.feet, dir), box = load.boxes.indexOf(cell);
    const ahead = box < 0 ? cell : land(load, box, dir);
    const brake = time + .45 * slow(earned);
    if (pressPulse(phase, cell, time) === 2 || pressPulse(phase, ahead, time) === 2 ||
      pressPulse(phase, cell, brake) || pressPulse(phase, ahead, brake)) return;
    aim.x = X(cell);
    aim.y = Y(cell);
    return aim;
  }

  function arrow(dir: Dir) {
    if (pending < 0 && (!cooldown || ease)) pending = directions.indexOf(dir);
  }

  function command(dx: number, dy: number) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    arrow(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down");
  }

  function down(p: Pt) { gestureX = p.x; gestureY = p.y; swiped = false; }
  function move(p: Pt) {
    if (swiped || Math.max(Math.abs(p.x - gestureX), Math.abs(p.y - gestureY)) < 29) return;
    swiped = true;
    command(p.x - gestureX, p.y - gestureY);
  }
  function up(p: Pt) {
    if (swiped) return;
    if (p.y > 920 && p.x > 584 && gestureX > 584) undo();
    else if (p.y > 920 && p.x < 136 && gestureX < 136) {
      warning = "Bay reset · same freight order";
      restore();
      announce();
    } else command(p.x - X(load.feet), p.y - Y(load.feet));
  }

  function snapshot() {
    if (historySize >= 160) {
      history.copyWithin(0, 5);
      historySize--;
    }
    const offset = historySize++ * 5;
    history[offset] = load.feet;
    history[offset + 4] = pushes;
    for (let i = 0; i < load.boxes.length; i++) history[offset + i + 1] = load.boxes[i];
  }

  function undo() {
    if (!historySize || (cooldown && !ease)) return;
    const offset = --historySize * 5;
    animation[0] = load.feet;
    load.feet = history[offset];
    worker.x = X(load.feet);
    worker.y = Y(load.feet);
    pushes = history[offset + 4];
    for (let i = 0; i < load.boxes.length; i++) {
      animation[i + 1] = load.boxes[i];
      load.boxes[i] = history[offset + i + 1];
    }
    ease = .18;
    cooldown = .21;
    pending = moved = -1;
    warning = "Move undone";
    warned = .75;
    slide = false;
  }

  function step(dt: number, earned: boolean) {
    const wasOpen = activated(load);
    time += dt * slow(earned);
    warned = Math.max(0, warned - dt);
    ease = Math.max(0, ease - dt);
    cooldown = Math.max(0, cooldown - dt);
    if (cooldown) return "wait";
    if (load.feet === door && pressPulse(phase, door, time) === 2) {
      impact.x = X(door);
      impact.y = Y(door);
      warning = "The jaws closed · move on green";
      cooldown = warned = .8;
      pending = -1;
      return "crush";
    }
    if (pending < 0) return "wait";
    const dir = pending;
    pending = -1;
    const foot = adjacent(load.feet, dir);
    if (sealed(load, foot)) return "blocked";
    const box = load.boxes.indexOf(foot);
    const to = box < 0 ? foot : land(load, box, dir);
    if (to < 0) return "blocked";
    if (pressPulse(phase, foot, time) === 2 || pressPulse(phase, to, time) === 2) {
      impact.x = X(to);
      impact.y = Y(to);
      warning = "The press slammed · wait for the green light";
      cooldown = warned = .8;
      return "crush";
    }
    if (box >= 0 && to === dock && box !== named) {
      impact.x = X(to);
      impact.y = Y(to);
      warning = "Wrong crate · listen to the order again";
      cooldown = warned = .8;
      announce();
      return "wrong";
    }
    if (box >= 0 && phase > 0 && wasOpen) {
      const left = switches[phase].includes(foot) && !switches[phase].includes(to);
      if (left && (foot === door || belongs(load.boxes, door))) return "blocked";
    }
    snapshot();
    animation[0] = load.feet;
    load.feet = foot;
    for (let i = 0; i < load.boxes.length; i++) animation[i + 1] = load.boxes[i];
    ease = .18;
    cooldown = .215;
    if (box >= 0) {
      pushes++;
      load.boxes[box] = to;
      moved = box;
      slide = to !== adjacent(foot, dir);
    } else {
      moved = -1;
      slide = false;
    }
    worker.x = X(load.feet);
    worker.y = Y(load.feet);
    if (box === named && to === dock && activated(load)) {
      impact.x = X(to);
      impact.y = Y(to);
      return "strike";
    }
    if (!wasOpen && activated(load)) return "unlock";
    if (slide) return "belt";
    return box >= 0 ? "push" : "walk";
  }

  function note() {
    if (warned && warning) return warning;
    if (phase && !activated(load)) return phase === 1 ? "Leave counterweight on the blue switch" : "Fill both blue switches with weights";
    if (phase && pressPulse(phase, door, time)) return "Watch the jaws · push when the lane turns green";
    return prompt;
  }

  function actorX(cell: number, prior: number, fraction: number) { return X(cell) + (X(prior) - X(cell)) * fraction; }
  function actorY(cell: number, prior: number, fraction: number) { return Y(cell) + (Y(prior) - Y(cell)) * fraction; }

  function paint(g: G, fit: number, reduced: boolean) {
    slab(g, 10, 480, 700, 427, phase === 0 ? "#263344" : phase === 1 ? "#224149" : "#372c47", 17);
    const gate = activated(load);
    for (let cell = 0; cell < cells; cell++) {
      const x = X(cell), y = Y(cell), danger = pressPulse(phase, cell, time);
      slab(g, x - 48, y - 29, 96, 58, wall[cell] ? "#6a6072" : (row(cell) + cell % side) % 2 ? steel : "#303f54", 6);
      if (wall[cell]) {
        slab(g, x - 43, y - 22, 86, 37, "#575469", 5);
        for (let j = -1; j <= 1; j++) line(g, x + 24 * j - 6, y + 13, x + 24 * j + 6, y - 13, "#b0a1aa", 4);
      }
      if (danger) {
        slab(g, x - 45, y - 24, 90, 48, danger === 2 ? "#f95f5a" : "#ffb96d6b", 9);
        for (let j = -1; j <= 1; j++) line(g, x + 28 * j - 10, y + 17, x + 28 * j + 10, y - 16, "#ffdc93", 5);
      }
      if (belongs(belts[phase], cell)) {
        const ax = reduced ? 0 : (time * 37) % 14;
        line(g, x - 38, y + 22, x + 38, y + 22, cyan, 4);
        for (let j = 0; j < 3; j++) {
          const xx = x - 28 + j * 22 + ax;
          line(g, xx, y - 10, xx + 8, y, "#639ea7", 3);
          line(g, xx + 8, y, xx, y + 10, "#639ea7", 3);
        }
      }
    }
    const dies = pressPulse(phase, dock, time);
    slab(g, X(dock) - 45, Y(dock) - 25, 90, 50, dies === 2 ? "#c44862" : "#7f6241", 9);
    ring(g, X(dock), Y(dock), 22, dies === 2 ? red : gold);
    if (phase) {
      const dx = X(door), dy = Y(door), hot = pressPulse(phase, door, time);
      line(g, dx - 41, dy - 23, dx + 41, dy - 23, !gate || hot ? red : cyan, 8);
      if (!gate || hot === 2) for (let j = -2; j <= 2; j++)
        line(g, dx + 15 * j, dy - 18, dx + 15 * j, dy + 24, "#c5a9a6", 8);
    }
    for (const foot of switches[phase]) {
      const x = X(foot), y = Y(foot), set = belongs(load.boxes, foot);
      slab(g, x - 41, y - 23, 82, 46, set ? "#368b8a" : "#1e4d73", 10);
      ring(g, x, y, 20, set ? cyan : "#9ecaff");
    }
    const f = !reduced ? Math.min(1, ease / .18) : 0;
    for (let i = 0; i < load.boxes.length; i++) {
      const cell = load.boxes[i], x = actorX(cell, animation[i + 1], f), y = actorY(cell, animation[i + 1], f);
      slab(g, x - 39, y - 24, 78, 53, "#202136", 10);
      slab(g, x - 35, y - 23, 70, 43, i === 2 ? "#737c94" : "#8b655a", 9);
      line(g, x - 29, y - 17, x + 29, y - 17, i === 2 ? "#dae3ee" : "#f3bc85", 5);
      const icon = stamps[i];
      if (i < 2 && icon) {
        const w = 109 * Math.max(.72, fit);
        g.drawImage(icon, x - w / 2, y - 32, w, 65);
      } else {
        ring(g, x, y, 15, "#e1e7e8");
        line(g, x - 11, y + 8, x + 11, y + 8, "#dfedff", 5);
      }
    }
    const x = actorX(load.feet, animation[0], f), y = actorY(load.feet, animation[0], f);
    oval(g, x, y + 10, 23 * fit, 18, "#102a3f");
    oval(g, x, y + 7, 17 * fit, 18, "#59aeb7");
    oval(g, x, y - 10, 14 * fit, 15, "#f1be97");
    line(g, x - 19 * fit, y - 17, x + 19 * fit, y - 17, gold, 8);
  }

  return {
    remember: vocabulary.remember, reset, called, word, version: () => version, down, move, up, undo, arrow, next, step, paint,
    position: () => worker, impact: () => impact, note, feet: () => load.feet, cargo: () => load.boxes,
    wanted: () => named, count: () => pushes, gate: () => activated(load), time: () => time,
    piston: () => pressPulse(phase, phase ? door : 30, time), moved: () => moved, slide: () => slide,
  };
}

export function paintPress(g: G, t: number, phase: number, hit: number, reduced: boolean, pulse: number) {
  const stroke = (reduced ? 0 : 8 * Math.sin(t * 6.4)) + phase * 7 + (pulse === 2 ? 33 : pulse ? 12 : 0);
  for (let i = -1; i <= 1; i += 2) {
    slab(g, i * 90 - 24, -72, 48, 168, "#344158", 14);
    line(g, i * 90, -53, i * 90, 66, "#a3a9bd", 10);
    ring(g, i * 101, -11, 25, phase ? cyan : gold);
  }
  slab(g, -123, -82, 246, 51, "#6a6077", 15);
  slab(g, -56, -59, 112, 79, "#454362", 12);
  line(g, 0, -20, 0, 33 + stroke, "#b9b4bf", 31);
  slab(g, -75, 31 + stroke, 150, 43, hit ? "#e7c07e" : "#985e77", 11);
  for (let i = -2; i <= 2; i++)
    line(g, i * 25 - 6, 66 + stroke, i * 25 + 6, 42 + stroke, "#ffc577", 6);
}
