import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const nightOrders = [
  "Eat the named fruit, clear the gold embers and catch the Shade",
  "Take the named fruit through the tunnel, then catch both hunters",
  "Eat the named fruit, light both lanterns and catch the open Night Hunger",
] as const;

const maps = [
  [
    "###########",
    "#o...H...o#",
    "#.##.#.##.#",
    "#...o.o...#",
    "###.#.#.###",
    "#...#o#...#",
    "#.#.....#.#",
    "#..A.S.B..#",
    "###########",
  ],
  [
    "###########",
    "#H....#..K#",
    "#.##.##.#.#",
    "#....G....#",
    "T.##...##.T",
    "#.#..#..#.#",
    "#...#.#...#",
    "#..A.S.B..#",
    "###########",
  ],
  [
    "###########",
    "#L..#H#..R#",
    "#.#...#.#.#",
    "#...#...#.#",
    "###...#...#",
    "#...#...#.#",
    "#.#...#...#",
    "#..A.S.B..#",
    "###########",
  ],
].map(rows => rows.join(""));
const cols = 11, size = 99;
const dirs: Dir[] = ["left", "up", "down", "right"];
const strides = [-1, -cols, cols, 1];
const wall = ["#423954", "#1e535a", "#4a2d58"], rim = ["#99639a", "#6bb6b0", "#9f70bb"];
const hall = ["#211d38", "#102b3e", "#211734"];
const amber = "#ffe198", aqua = "#a0fff0", crimson = "#ff7567";
const X = (n: number) => 58 + (n % cols) * 60;
const Y = (n: number) => 465 + Math.floor(n / cols) * 48;
const distance = (a: number, b: number) => Math.abs(a % cols - b % cols) + Math.abs(Math.floor(a / cols) - Math.floor(b / cols));
export function nightNeighbor(board: number, cell: number, turn: number) {
  const map = maps[board];
  if (cell < 0 || map[cell] === "#" || turn < 0 || turn > 3) return -1;
  if (board === 1 && map[cell] === "T") {
    if (cell % cols === 0 && turn === 0) return cell + 10;
    if (cell % cols === 10 && turn === 3) return cell - 10;
  }
  const next = cell + strides[turn];
  return next >= 0 && next < size && distance(cell, next) === 1 && map[next] !== "#" ? next : -1;
}
export function nightHeart(time: number) { return time % 4.35 < 2.62; }
export function nightGrille(time: number) { return time % 3.75 < 2.5; }

const graph = maps.map((_, board) => Int16Array.from({ length: size * 4 }, (_, i) => nightNeighbor(board, i >> 2, i & 3)));
const routes = maps.map((_, board) => {
  const table = new Uint8Array(size * size).fill(120), queue = new Int16Array(size), edges = graph[board];
  for (let a = 0; a < size; a++) {
    let width = 1;
    queue[0] = a;
    table[a * size + a] = 0;
    for (let i = 0; i < width; i++) for (let d = 0; d < 4; d++) {
      const n = edges[queue[i] * 4 + d];
      if (n < 0 || table[a * size + n] !== 120) continue;
      table[a * size + n] = table[a * size + queue[i]] + 1;
      queue[width++] = n;
    }
  }
  return table;
});
const chaserColors = ["#ff8967", "#df8bc7"];
type Ghost = { at: number; from: number; home: number; eyes: boolean; gone: boolean };
type Move = "none" | "dot" | "fruit" | "lantern" | "tunnel" | "capture" | "strike" | "wrong" | "hurt" | "guard";

export function nightMaze(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [], pictures: (HTMLCanvasElement | undefined)[] = [];
  const artwork = new Map<string, HTMLCanvasElement>();
  const dots = new Uint8Array(size), flags = new Int16Array(2), fruit = new Int16Array(2);
  const queue = new Int16Array(size), via = new Int8Array(size);
  const ghosts: Ghost[] = [
    { at: -1, from: -1, home: -1, eyes: false, gone: false },
    { at: -1, from: -1, home: -1, eyes: false, gone: false },
  ];
  const player: Pt = { x: 360, y: 800 }, mark: Pt = { x: 360, y: 800 };
  let phase = 0, count = 1, at = 0, from = 0, home = 0, heading = -1, queued = -1;
  let time = 0, elapsed = 0, huntTime = 0, reversed = 0, grace = 0, delay = 0, bossBump = 0;
  let named = 0, slots = 2, left = 0, passes = 0, lanterns = 0, catches = 0, gate = -1;
  let called = false, version = 0, prompt = "", touchX = 0, touchY = 0, swipe = false;
  const playerBeat = .17;
  const hunterBeat = () => reversed > 0 ? .30 : phase === 0 ? .32 : phase === 1 ? .265 : .23;
  const distanceTo = (a: number, b: number) => routes[phase][a * size + b];
  const neighbor = (a: number, d: number) => {
    const n = graph[phase][a * 4 + d];
    return n === gate && !nightGrille(time) ? -1 : n;
  };
  const word = () => words[named].es;
  const shielded = () => left > 0 || (phase === 1 && !passes) || (phase === 2 && (lanterns !== 3 || !nightHeart(time)));

  function picture(w: Word) {
    const prior = artwork.get(w.id);
    if (prior || typeof document === "undefined") return prior;
    const card = document.createElement("canvas");
    card.width = 104;
    card.height = 76;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 52, 38, 57);
    artwork.set(w.id, card);
    return card;
  }

  function announce() {
    version++;
    called = true;
    prompt = "Fruta  ·  " + word();
    c.setPrompt({ say: word(), es: word(), en: "Eat the pictured fruit named in Spanish" });
  }
  function restart() {
    at = from = home;
    player.x = X(home);
    player.y = Y(home);
    heading = queued = -1;
    elapsed = huntTime = 0;
    grace = 3.6;
  }
  function reset(board: number, order: number) {
    phase = board;
    const map = maps[phase], side = order % 2;
    slots = Math.min(2, vocabulary.deal(words, phase + 1 - side));
    named = side % slots;
    for (let i = 0; i < slots; i++) pictures[i] = picture(words[i]);
    home = map.indexOf("S");
    fruit[0] = map.indexOf("A");
    fruit[1] = map.indexOf("B");
    flags[0] = map.indexOf("L");
    flags[1] = map.indexOf("R");
    gate = map.indexOf("G");
    count = phase === 1 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const h = ghosts[i];
      h.home = map.indexOf(i ? "K" : "H");
      h.at = h.from = h.home;
      h.eyes = h.gone = false;
    }
    time = reversed = passes = lanterns = catches = left = delay = bossBump = 0;
    for (let i = 0; i < size; i++) {
      dots[i] = +(map[i] === "o");
      left += dots[i];
    }
    restart();
    announce();
  }
  function readCall() { const send = called; called = false; return send; }

  function steer(d: Dir) {
    const n = dirs.indexOf(d);
    if (n >= 0) queued = n;
  }
  function down(p: Pt) { touchX = p.x; touchY = p.y; swipe = false; }
  function move(p: Pt) {
    const dx = p.x - touchX, dy = p.y - touchY;
    if (swipe || Math.max(Math.abs(dx), Math.abs(dy)) < 34) return;
    swipe = true;
    steer(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down");
  }
  function up(p: Pt) {
    move(p);
    if (swipe || p.y < 440 || p.y > 891) return;
    const dx = p.x - player.x, dy = p.y - player.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 9) return;
    steer(Math.abs(dx) > Math.abs(dy) ? dx < 0 ? "left" : "right" : dy < 0 ? "up" : "down");
  }
  function cancel() { swipe = true; queued = heading = -1; }

  function lose(reason: Move) {
    mark.x = X(at);
    mark.y = Y(at);
    restart();
    delay = .52;
    reversed = 0;
    announce();
    return reason;
  }
  function collect(earned: boolean): Move {
    mark.x = X(at);
    mark.y = Y(at);
    if (reversed <= 0 && at === fruit[named]) {
      reversed = phase === 0 ? 10.9 : phase === 1 ? 12.6 : 13.5;
      if (earned) reversed += 2.5;
      c.setPrompt({ say: word(), es: word(), en: instruction() });
      return "fruit";
    }
    if (reversed <= 0 && slots > 1 && at === fruit[1 - named]) return lose("wrong");
    if (dots[at]) { dots[at] = 0; left--; return "dot"; }
    if (reversed > 0 && phase === 2) for (let i = 0; i < flags.length; i++) {
      if (flags[i] === at && !(lanterns & (1 << i))) {
        lanterns |= 1 << i;
        reversed = Math.max(reversed, 8.6);
        c.setPrompt({ say: word(), es: word(), en: instruction() });
        return "lantern";
      }
    }
    return "none";
  }
  function contact(): Move {
    for (let i = 0; i < count; i++) {
      const h = ghosts[i];
      if (h.gone || h.eyes || h.at !== at && !(h.from === at && h.at === from && huntTime < .1)) continue;
      if (reversed <= 0) {
        if (!grace) return lose("hurt");
        continue;
      }
      if (shielded()) {
        if (bossBump <= 0) {
          bossBump = .66;
          mark.x = X(at);
          mark.y = Y(at);
          return "guard";
        }
        continue;
      }
      h.eyes = true;
      catches++;
      mark.x = X(at);
      mark.y = Y(at);
      if (catches >= count) return "strike";
      return "capture";
    }
    return "none";
  }
  function hunt() {
    for (let i = 0; i < count; i++) {
      const h = ghosts[i];
      if (h.gone) continue;
      if (h.eyes && h.at === h.home) { h.gone = true; continue; }
      let wanted = at;
      if (h.eyes) wanted = h.home;
      else if (i || phase === 2 && time % 7 > 4.7) {
        for (let step = 0; step < 3 && heading >= 0; step++) {
          const ahead = neighbor(wanted, heading);
          if (ahead < 0) break;
          wanted = ahead;
        }
      }
      let best = Infinity, chosen = -1, turnback = -1;
      for (let d = 0; d < 4; d++) {
        const next = neighbor(h.at, d);
        if (next < 0) continue;
        if (next === h.from && !h.eyes) turnback = next;
        else {
          const fleeing = !h.eyes && reversed > 0 && !shielded();
          const score = fleeing ? -distanceTo(next, at) : distanceTo(next, wanted);
          if (score < best) { chosen = next; best = score; }
        }
      }
      h.from = h.at;
      if (chosen >= 0 || turnback >= 0) h.at = chosen >= 0 ? chosen : turnback;
    }
  }

  function step(dt: number, earned: boolean): Move {
    time += dt;
    grace = Math.max(0, grace - dt);
    bossBump = Math.max(0, bossBump - dt);
    if (delay > 0) { delay -= dt; return "none"; }
    if (reversed > 0) {
      reversed = Math.max(0, reversed - dt);
      if (reversed === 0) announce();
    }
    elapsed += dt;
    huntTime += dt;
    let signal: Move = "none";
    if (elapsed >= playerBeat) {
      elapsed %= playerBeat;
      const preferred = queued >= 0 ? neighbor(at, queued) : -1;
      if (preferred >= 0) { heading = queued; queued = -1; }
      const next = heading >= 0 ? neighbor(at, heading) : -1;
      from = at;
      if (next >= 0) {
        at = next;
        if (distance(at, from) > 1) { from = at; passes++; signal = "tunnel"; }
        const gain = collect(earned);
        if (gain !== "none") signal = gain;
        if (gain === "wrong") return gain;
      }
      const hit = contact();
      if (hit !== "none") signal = hit;
      if (hit === "hurt" || hit === "strike") return hit;
    }
    const beat = hunterBeat();
    if (huntTime >= beat) {
      huntTime %= beat;
      hunt();
      const hit = contact();
      if (hit !== "none") signal = hit;
      if (hit === "hurt" || hit === "strike") return hit;
    }
    const blend = elapsed / playerBeat;
    player.x = X(from) + (X(at) - X(from)) * blend;
    player.y = Y(from) + (Y(at) - Y(from)) * blend;
    return signal;
  }

  function guide(turn = true) {
    const map = maps[phase];
    if (delay > 0) return -1;
    if (reversed > 0 && phase === 1 && !passes && map[at] === "T") {
      if (turn) queued = at % cols === 0 ? 0 : 3;
      return at;
    }
    let best = -1, width = 1;
    via.fill(-1);
    via[at] = 4;
    queue[0] = at;
    for (let i = 0; i < width; i++) {
      const cell = queue[i];
      let goal = false;
      if (!reversed) goal = cell === fruit[named];
      else if (left) goal = dots[cell] === 1;
      else if (phase === 1 && !passes) goal = map[cell] === "T";
      else if (phase === 2 && lanterns !== 3)
        goal = cell === flags[0] && !(lanterns & 1) || cell === flags[1] && !(lanterns & 2);
      else for (let j = 0; j < count; j++) if (!ghosts[j].eyes && !ghosts[j].gone && ghosts[j].at === cell) goal = true;
      if (goal) { best = cell; break; }
      for (let d = 0; d < 4; d++) {
        const next = neighbor(cell, d);
        if (next < 0 || via[next] !== -1 || !reversed && slots > 1 && next === fruit[1 - named]) continue;
        via[next] = cell === at ? d : via[cell];
        queue[width++] = next;
      }
    }
    if (turn && best >= 0) {
      if (via[best] < 4) queued = via[best];
      else {
        heading = queued = -1;
        if (!reversed) for (let i = 0; i < 4; i++) {
          if (neighbor(at, i) < 0) continue;
          queued = i;
          break;
        }
      }
    }
    return best;
  }

  function hint() {
    const best = guide(false);
    if (best >= 0) c.fx.burst(X(best), Y(best), aqua, 24);
  }
  function instruction() {
    if (!reversed) return prompt;
    if (left) return "Reversal  ·  Clear the gold embers";
    if (phase === 1 && !passes) return "Use either side tunnel to break the guard";
    if (phase === 2 && lanterns !== 3) return lanterns ? "Light the second lantern" : "Light the two lanterns";
    if (phase === 2 && !nightHeart(time)) return "Armored  ·  Wait for the heart to open";
    return phase === 1 && catches ? "Reversal  ·  One hunter left" : "Reversal  ·  Chase down the hunter";
  }

  function drawHunter(g: G, x: number, y: number, i: number, fit: number, reduced: boolean) {
    const h = ghosts[i], power = reversed > 0 && !shielded();
    const flare = reduced ? 0 : Math.sin(time * (5 + i)) * 5;
    g.save();
    g.translate(x, y);
    g.scale(fit, 1);
    if (!h.eyes) {
      if (phase === 2) ring(g, 0, 0, 25 + flare / 3, power ? aqua : crimson);
      g.fillStyle = power ? "#368db4" : chaserColors[i];
      g.beginPath();
      g.moveTo(-20, 13);
      g.quadraticCurveTo(-26, -21, 0, -22);
      g.quadraticCurveTo(24, -21, 21, 16);
      g.lineTo(10, 9 + flare);
      g.lineTo(2, 21);
      g.lineTo(-7, 11 - flare);
      g.closePath();
      g.fill();
    }
    for (let side = -1; side <= 1; side += 2) {
      oval(g, side * 8, -4, 5.5, 8, "#fff4de");
      oval(g, side * 8 + 1.5, -3, 2.5, 4, "#152440");
    }
    g.restore();
  }

  function paint(g: G, fit: number, reduced: boolean) {
    const map = maps[phase];
    slab(g, 22, 435, 676, 439, hall[phase], 16);
    for (let n = 0; n < size; n++) {
      const x = X(n), y = Y(n), tile = map[n];
      if (tile === "#") {
        slab(g, x - 30, y - 24, 60, 48, wall[phase], 4);
        line(g, x - 28, y - 21, x + 27, y - 21, rim[phase], 3);
        line(g, x + 27, y - 18, x + 27, y + 19, "#11122780", 4);
      } else if (dots[n]) {
        oval(g, x, y, 10 * fit, 9, "#ffd58d44");
        oval(g, x, y, 5.5 * fit, 5.5, amber);
      } else if (tile === "T") {
        ring(g, x, y, 19 * fit, passes ? aqua : "#7ee3f4");
        line(g, x - 21 * fit, y, x + 22 * fit, y, "#b5f7ff", 4);
      } else if (tile === "G") {
        line(g, x, y - 22, x, y + 22, nightGrille(time) ? "#6bdcd1" : crimson, nightGrille(time) ? 3 : 11);
      } else if (tile === "L" || tile === "R") {
        const lit = lanterns & (tile === "L" ? 1 : 2);
        slab(g, x - 17 * fit, y - 18, 34 * fit, 38, lit ? "#7abaad" : "#52364e", 5);
        oval(g, x, y, 10 * fit, 13, lit ? aqua : amber);
      }
    }
    if (!reversed) for (let i = 0; i < slots; i++) {
      const x = X(fruit[i]), y = Y(fruit[i]), art = pictures[i];
      ring(g, x, y, 21 * fit, amber);
      if (art) g.drawImage(art, x - 30 * fit, y - 21, 60 * fit, 42);
    }
    const blend = Math.min(1, huntTime / hunterBeat());
    for (let i = 0; i < count; i++) {
      const h = ghosts[i];
      if (h.gone) continue;
      const jump = distance(h.at, h.from) > 1;
      const x = jump ? X(h.at) : X(h.from) + (X(h.at) - X(h.from)) * blend;
      const y = Y(h.from) + (Y(h.at) - Y(h.from)) * blend;
      drawHunter(g, x, y, i, fit, reduced);
    }
    g.save();
    g.translate(player.x, player.y);
    g.scale(fit, 1);
    const spark = reduced ? 0 : Math.sin(time * 17) * 2.7;
    const glow = reversed > 0 ? aqua : amber;
    oval(g, 0, 4, 24, 21, reversed > 0 ? "#52f9ed48" : "#ffbd6348");
    line(g, -12, 13, -22, 19, "#8c5d5a", 7);
    slab(g, -14, -13, 28, 31, "#473b50", 7);
    line(g, -14, -14, 14, -14, glow, 4);
    line(g, -14, 17, 14, 17, "#ae8766", 4);
    ring(g, 0, -15, 7, "#c4a384", .8);
    oval(g, spark * .27, 2, 7 + spark * .26, 10, glow);
    oval(g, 2, 4, 3, 5, "#ffffe9");
    g.restore();
    if (reversed > 0) {
      g.fillStyle = reversed <= 2.5 ? crimson : aqua;
      g.fillRect(60, 887, 600 * Math.min(1, reversed / 15), 5);
    }
  }

  return { reset, readCall, version: () => version, word, position: () => player, impact: () => mark, step,
    steer, down, move, up, cancel, guide, hint, paint, instruction, remember: vocabulary.remember,
    at: () => at, named: () => named, dots: () => left, power: () => reversed, passes: () => passes,
    lanterns: () => lanterns, captures: () => catches, time: () => time, open: () => !shielded(),
    heading: () => heading, hunter: (i: number) => ghosts[i].at };
}

export function paintNightHunger(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const pulse = reduced ? 0 : Math.sin(time * (3 + .68 * phase));
  const exposed = phase === 2 && nightHeart(time);
  g.fillStyle = "#1a172c";
  g.beginPath();
  g.moveTo(-113, 58);
  g.quadraticCurveTo(-129, -32, -69, -54);
  g.lineTo(-49, -91);
  g.lineTo(-27, -65);
  g.quadraticCurveTo(0, -85, 29, -65);
  g.lineTo(53, -91);
  g.lineTo(73, -55);
  g.quadraticCurveTo(132, -39, 114, 58);
  g.quadraticCurveTo(0, 92 + pulse * 22, -113, 58);
  g.closePath();
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = hit > .1 ? "#ffdc9c" : "#a269b4";
  g.stroke();
  for (let side = -1; side <= 1; side += 2) {
    oval(g, 48 * side, -18, 17, 9 + pulse * 2, exposed ? aqua : crimson);
    line(g, 61 * side, 1, 89 * side, 29, "#694d79", 6);
    line(g, 71 * side, 20, 97 * side, 41, "#493958", 5);
  }
  oval(g, 0, 37, 43, 23 + 6 * pulse, "#100e25");
  oval(g, 0, 37, exposed ? 21 : 10, 12 + pulse * 3, exposed ? aqua : "#875684");
  for (let i = -2; i <= 2; i++) {
    line(g, i * 12, 17, i * 13 + 2, 26 + pulse * 3, "#d3b4a7", 4);
    line(g, i * 12, 54, i * 13 - 2, 47 - pulse * 2, "#926d89", 3);
  }
}
