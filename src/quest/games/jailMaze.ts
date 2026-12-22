import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const jailOrders = [
  "Find the named chest and carry its key past the guard",
  "Take the named lantern key, pull the lever and time the gates",
  "Find both called keys, free the prisoner and escort them out",
] as const;

const layouts = [
  [
    "###########",
    "#A...#...E#",
    "###.#.#.#.#",
    "#...#.....#",
    "#.#...###.#",
    "#.###.#...#",
    "#.....#.#B#",
    "#..#..S...#",
    "###########",
  ],
  [
    "###########",
    "#E...#...B#",
    "#.#.#.#.###",
    "#.#..L....#",
    "#.###.###.#",
    "#A..#...#.#",
    "###.#.#.#.#",
    "#....S....#",
    "###########",
  ],
  [
    "###########",
    "#B...#P...#",
    "#.##.#.#..#",
    "#..#...#.##",
    "##.#.#.#..#",
    "#A...#..#C#",
    "#.#.###.#.#",
    "#E...S....#",
    "###########",
  ],
].map((rows) => rows.join(""));
const cols = 11, count = 99, stride = [-1, -11, 11, 1];
const directions: Dir[] = ["left", "up", "down", "right"];
const patrol = [38, 39, 40, 41, 42, 53, 64, 75, 86];
const gates = [23, 25];
const eye = 37;
const ink = ["#1b4745", "#273a51", "#3a2a50"];
const dark = ["#223848", "#263149", "#322946"];
const road = ["#2d4952", "#313f5a", "#413454"];
const mint = "#9affde", gold = "#ffe49b", ember = "#ff7f72";

const X = (a: number) => 60 + 60 * (a % cols);
const Y = (a: number) => 501 + 46 * Math.floor(a / cols);
const distance = (a: number, b: number) =>
  Math.abs(a % cols - b % cols) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols));
function neighbor(a: number, dir: number) {
  const b = a + stride[dir];
  return b < 0 || b >= count || distance(a, b) !== 1 ? -1 : b;
}
function patrolStep(t: number) {
  return (t * 2.2 + 1) % (2 * (patrol.length - 1));
}
function guardTile(t: number) {
  const swing = patrolStep(t), end = patrol.length - 1;
  return patrol[Math.round(swing <= end ? swing : 2 * end - swing)];
}
export function jailGate(cell: number, time: number, lit: boolean) {
  if (!gates.includes(cell)) return true;
  return lit && ((time + (cell === gates[0] ? 0 : 1.45)) % 3.8 < 2.35);
}
function beamDirection(time: number) {
  return Math.floor(time / 4.9) % 4;
}
export function jailBeam(cell: number, time: number) {
  const beat = time % 4.9;
  if (beat < 2.6) return 0;
  const direction = beamDirection(time);
  let n = neighbor(eye, direction);
  while (n >= 0 && layouts[2][n] !== "#") {
    if (n === cell) return beat < 3.85 ? 1 : 2;
    n = neighbor(n, direction);
  }
  return 0;
}

export function jailMaze(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const icons: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const visited = new Uint8Array(count), distances = new Int16Array(count), queue = new Int16Array(count);
  const activeChests = new Int16Array(3);
  const player: Pt = { x: 360, y: 820 }, aim: Pt = { x: 360, y: 820 }, splash: Pt = { x: 360, y: 820 };
  let phase = 0, slots = 0, order = 0, named = 0, keys = 0, version = 0, claimed = 0;
  let cell = 82, from = 82, prisoner = -1, escortFrom = -1, home = 82, goal = 20, cage = -1, lever = -1;
  let time = 0, cooldown = 0, slide = 0, grace = 0, pending = -1, lit = false, call = false;
  let downX = 0, downY = 0, swiped = false, note = "", warning = "", warningTime = 0;
  const tile = (u: number) => layouts[phase][u];
  const word = () => words[named].es;
  const keyQuota = () => phase === 2 ? 2 : 1;
  const pace = .196;
  const hasKey = () => keys >= keyQuota();
  const caught = (at: number, t: number) => phase === 0 ? guardTile(t) === at : phase === 2 && jailBeam(at, t) === 2;

  function icon(w: Word) {
    const saved = art.get(w.id);
    if (saved || typeof document === "undefined") return saved;
    const view = document.createElement("canvas");
    view.width = 116;
    view.height = 78;
    const g = view.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 58, 37, 51);
    art.set(w.id, view);
    return view;
  }

  function hear() {
    version++;
    call = true;
    const request = word();
    note = "Cofre   ·   " + request;
    c.setPrompt({ say: request, es: request, en: "Find the chest that matches the key order" });
  }

  function reset(stage: number, index: number) {
    phase = stage;
    order = index;
    keys = claimed = 0;
    prisoner = escortFrom = -1;
    lit = false;
    pending = -1;
    home = layouts[phase].indexOf("S");
    goal = layouts[phase].indexOf("E");
    cage = layouts[phase].indexOf("P");
    lever = layouts[phase].indexOf("L");
    cell = from = home;
    player.x = X(cell);
    player.y = Y(cell);
    time = slide = warningTime = 0;
    cooldown = .3;
    grace = .68;
    visited.fill(0);
    visited[cell] = 1;
    slots = Math.min(phase === 2 ? 3 : 2, vocabulary.deal(words, Math.floor((order - 1) / 2)));
    named = index % slots;
    for (let i = 0; i < slots; i++) {
      icons[i] = icon(words[i]);
      activeChests[i] = layouts[phase].indexOf("ABC"[i]);
    }
    hear();
  }

  function called() {
    if (!call) return false;
    call = false;
    return true;
  }

  function blocked(a: number, t: number, planning = false) {
    if (a < 0 || tile(a) === "#") return true;
    if (phase === 1 && gates.includes(a) && (!lit || (!planning && !jailGate(a, t, lit)))) return true;
    return phase === 2 && a === cage && !hasKey();
  }

  function objective() {
    if (!hasKey()) return activeChests[named];
    if (phase === 1 && !lit) return lever;
    if (phase === 2 && prisoner < 0) return cage;
    return goal;
  }

  function chest(a: number) {
    for (let i = 0; i < slots; i++) if (activeChests[i] === a) return i;
    return -1;
  }

  function next() {
    if (cooldown || pending >= 0) return;
    distances.fill(-1);
    const target = objective();
    const roving = grace <= 0 && (caught(cell, time + pace * .6) || caught(cell, time + pace * 1.4));
    let inQueue = 1;
    queue[0] = target;
    distances[target] = 0;
    for (let first = 0; first < inQueue; first++) {
      const old = queue[first];
      for (let d = 0; d < 4; d++) {
        const spot = neighbor(old, d);
        if (blocked(spot, time, true) || distances[spot] >= 0) continue;
        if (!hasKey() && chest(spot) >= 0 && spot !== target && !(claimed & (1 << chest(spot)))) continue;
        distances[spot] = distances[old] + 1;
        queue[inQueue++] = spot;
      }
    }
    let best = -1, value = Infinity;
    for (let dir = 0; dir < 4; dir++) {
      const spot = neighbor(cell, dir);
      if (blocked(spot, time) || distances[spot] < 0) continue;
      if (grace <= 0 && (caught(spot, time) || caught(spot, time + .14) || caught(spot, time + .31))) continue;
      if (distances[spot] >= distances[cell] && distances[cell] >= 0 && !roving) continue;
      const score = distances[spot] + (spot === from ? .2 : 0);
      if (score < value) {
        best = spot;
        value = score;
      }
    }
    if (best < 0) return;
    aim.x = X(best);
    aim.y = Y(best);
    return aim;
  }

  function arrow(dir: Dir) {
    if (pending < 0 && (slide > 0 || !cooldown)) pending = directions.indexOf(dir);
  }
  function turn(dx: number, dy: number) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    arrow(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down");
  }
  function down(p: Pt) { downX = p.x; downY = p.y; swiped = false; }
  function move(p: Pt) {
    if (swiped || Math.max(Math.abs(p.x - downX), Math.abs(p.y - downY)) < 26) return;
    swiped = true;
    turn(p.x - downX, p.y - downY);
  }
  function up(p: Pt) { if (!swiped) turn(p.x - X(cell), p.y - Y(cell)); }

  function setback(reason: string, at: number, replay: boolean) {
    splash.x = X(at);
    splash.y = Y(at);
    warning = reason;
    warningTime = 1.1;
    cell = from = home;
    player.x = X(cell);
    player.y = Y(cell);
    slide = 0;
    if (prisoner >= 0) prisoner = escortFrom = home;
    pending = -1;
    cooldown = .57;
    grace = 1.35;
    if (replay && !hasKey()) hear();
  }

  function step(dt: number, earned: boolean) {
    time += dt * (earned ? .86 : 1);
    grace = Math.max(0, grace - dt);
    slide = Math.max(0, slide - dt);
    cooldown = Math.max(0, cooldown - dt);
    warningTime = Math.max(0, warningTime - dt);
    if (!grace && caught(cell, time)) {
      setback(phase === 0 ? "The guard caught you" : "The jailer swept the corridor", cell, true);
      return "caught";
    }
    if (cooldown || pending < 0) return "wait";
    const next = neighbor(cell, pending);
    pending = -1;
    if (blocked(next, time)) {
      if (phase === 1 && gates.includes(next)) {
        warning = lit ? "Portcullis closed · watch for green" : "Pull the lantern lever first";
        warningTime = .58;
      }
      return "blocked";
    }
    if (!grace && caught(next, time)) {
      setback(phase === 0 ? "The guard blocked the passage" : "The jailer swept the corridor", next, true);
      return "caught";
    }
    from = cell;
    cell = next;
    visited[cell] = 1;
    player.x = X(cell);
    player.y = Y(cell);
    slide = pace;
    cooldown = pace;
    if (prisoner >= 0) {
      escortFrom = prisoner;
      prisoner = from;
    }
    if (!hasKey()) {
      const slot = chest(cell);
      if (slot >= 0 && !(claimed & (1 << slot))) {
        if (slot !== named) {
          setback("Wrong chest · listen again", cell, true);
          return "wrong";
        }
        keys++;
        claimed |= 1 << slot;
        if (!hasKey()) {
          named = (named + 1) % slots;
          hear();
        }
        return "key";
      }
    }
    if (phase === 1 && cell === lever && hasKey() && !lit) {
      lit = true;
      return "lever";
    }
    if (phase === 2 && cell === cage && hasKey() && prisoner < 0) {
      prisoner = escortFrom = cage;
      return "free";
    }
    if (cell === goal && hasKey() && (phase !== 1 || lit) &&
      (phase !== 2 || (prisoner >= 0 && distance(cell, prisoner) <= 1))) return "strike";
    return "move";
  }

  function instruction() {
    if (warningTime) return warning;
    if (!hasKey()) return note;
    if (phase === 1 && !lit) return "Pull the lantern lever to unlock the upper passage";
    if (phase === 2 && prisoner < 0) return "Both keys found · open the prisoner’s cell";
    return phase === 2 ? "Lead the prisoner out through the lit arch" : "Take the key to the lit arch";
  }

  function paint(g: G, fit: number, reduced: boolean) {
    slab(g, 27, 472, 666, 425, ink[phase], 16);
    for (let a = 0; a < count; a++) {
      const x = X(a), y = Y(a);
      const shade = phase && !visited[a] && distance(a, cell) > (lit ? 4 : 2);
      if (tile(a) === "#") {
        slab(g, x - 29, y - 22, 58, 44, shade ? "#252944" : "#504765", 5);
        line(g, x - 24, y - 16, x + 24, y - 16, shade ? "#4e4e67" : "#928096", 4);
        line(g, x + 9, y - 16, x + 9, y + 16, "#141d305e", 3);
      } else {
        slab(g, x - 29, y - 22, 58, 44, shade ? dark[phase] : road[phase], 4);
        if (visited[a]) line(g, x - 7, y + 5, x + 7, y + 5, "#a6e5d251", 3);
      }
      if (phase === 2) {
        const beam = jailBeam(a, time);
        if (beam) {
          slab(g, x - 27, y - 19, 54, 38, beam === 2 ? "#e45c68" : "#ffb36473", 5);
          line(g, x - 18, y + 13, x + 18, y - 13, beam === 2 ? "#fff5cc" : gold, beam === 2 ? 8 : 4);
        }
      }
    }
    if (phase === 0) {
      const swing = patrolStep(time), end = patrol.length - 1;
      const u = swing <= end ? swing : 2 * end - swing;
      const n = Math.floor(u), mix = u - n, a = patrol[n], b = patrol[Math.min(end, n + 1)];
      const gx = X(a) + mix * (X(b) - X(a)), gy = Y(a) + mix * (Y(b) - Y(a));
      oval(g, gx, gy, 26 * fit, 21, "#603756");
      oval(g, gx, gy - 5, 17 * fit, 14, "#b77482");
      line(g, gx - 8 * fit, gy - 5, gx + 8 * fit, gy - 5, ember, 5);
    }
    if (phase === 1) {
      for (const a of gates) {
        const x = X(a), y = Y(a), open = jailGate(a, time, lit);
        line(g, x - 25, y - 13, x + 25, y - 13, open ? mint : ember, 5);
        if (!open) for (let i = -1; i <= 1; i++)
          line(g, x + 13 * i, y - 11, x + 13 * i, y + 18, "#be9dab", 6);
      }
      const lx = X(lever), ly = Y(lever);
      ring(g, lx, ly, 19, lit ? mint : gold);
      line(g, lx - 5, ly + 11, lx + (lit ? 15 : -15), ly - 11, "#fff3b4", 6);
    }
    if (phase === 2) {
      const x = X(eye), y = Y(eye);
      oval(g, x, y, 19 * fit, 14, "#563f61");
      oval(g, x, y, 8 * fit, 11, time % 4.9 < 2.6 ? "#e3b17d" : ember);
      if (prisoner < 0) {
        const px = X(cage), py = Y(cage);
        ring(g, px, py, 20, hasKey() ? mint : gold);
        if (!hasKey()) for (let i = -1; i <= 1; i++)
          line(g, px + 10 * i, py - 14, px + 10 * i, py + 14, "#a0bfd1", 5);
      } else {
        const blend = reduced ? 0 : slide / pace;
        const ex = X(prisoner) + blend * (X(escortFrom) - X(prisoner));
        const ey = Y(prisoner) + blend * (Y(escortFrom) - Y(prisoner));
        oval(g, ex, ey + 5, 17 * fit, 17, "#83b5c9");
        oval(g, ex, ey - 6, 9 * fit, 9, "#ffcc8e");
      }
    }
    for (let i = 0; i < slots; i++) {
      const a = activeChests[i], x = X(a), y = Y(a), empty = !!(claimed & (1 << i));
      slab(g, x - 27, y - 19, 54, 39, empty ? "#273d48" : "#6e5267", 7);
      line(g, x - 23, y - 15, x + 23, y - 15, empty ? "#58818b" : "#d8a16f", 5);
      const image = icons[i];
      if (!empty && image) {
        const w = 102 * Math.max(.53, fit);
        g.drawImage(image, x - w / 2, y - 32, w, 65);
      }
    }
    const ex = X(goal), ey = Y(goal), open = hasKey() && (phase !== 1 || lit) && (phase !== 2 || prisoner >= 0);
    slab(g, ex - 26, ey - 21, 52, 43, open ? "#487c70" : "#594960", 9);
    ring(g, ex, ey, 19, open ? mint : "#c6a38a");
    const f = reduced ? 0 : slide / pace;
    const x = player.x + (X(from) - player.x) * f, y = player.y + (Y(from) - player.y) * f;
    oval(g, x, y + 5, 21 * fit, 18, "#142b46");
    oval(g, x, y + 1, 16 * fit, 16, hasKey() ? "#dcaf6b" : "#5fa7ae");
    oval(g, x, y - 9, 10 * fit, 10, "#ffd4a0");
    if (hasKey()) ring(g, x, y, 23 * fit, "#ffda87");
  }

  return {
    remember: vocabulary.remember, reset, called, word, version: () => version, down, move, up, arrow, next, step,
    paint, instruction, position: () => player, splash: () => splash, cell: () => cell, time: () => time,
    keys: () => keys, lit: () => lit, prisoner: () => prisoner, requested: () => activeChests[named],
    exit: () => goal, cage: () => cage, lever: () => lever, warning: () => warningTime > 0,
  };
}

export function paintJailer(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const sway = reduced ? 0 : 17 * Math.sin(time * (2.4 + phase * 1.4));
  g.beginPath();
  g.moveTo(-134, 77);
  g.quadraticCurveTo(-82, -20, -60, -49);
  g.quadraticCurveTo(-35, -110, 0, -111);
  g.quadraticCurveTo(37, -110, 61, -48);
  g.quadraticCurveTo(87, -13, 130, 77);
  g.closePath();
  g.fillStyle = "#514765";
  g.fill();
  oval(g, 0, -45, 52, 46, "#24263e");
  oval(g, 0, -47, 29, 32, "#141f35");
  ring(g, 0, -46, 16, hit ? gold : phase === 2 ? ember : mint);
  if (phase === 2) line(g, -13, -47, 13, -47, ember, 7);
  for (let d = -1; d <= 1; d += 2) {
    line(g, d * 36, 27, d * 114, 30 + d * sway, "#a892aa", 11);
    for (let i = 1; i <= 3; i++)
      ring(g, d * (82 + i * 15), 38 + i * 10 + d * sway, 13, phase ? gold : "#a6dfd7");
  }
}
