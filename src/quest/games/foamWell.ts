import { notifyUserGesture } from "~/lib/voice";
import type { Dir, GameCtx, Pt } from "../engine";
import { T } from "../spoken";
import { bubbleAdjacent, bubbleStep, driftBubble, pointBubble, type BubbleFlight } from "./bubbleFlight";
import { glass, line, oval, ring, slab, type G } from "./field";
import { drawLeviathan } from "./leviathanAssault";

export type FoamKit = { shell: boolean; chill: number; charge: boolean };
export const foamOrders = [
  "Bank the called color off a wall to cut the two foam anchors.",
  "Thread the moving gate and pop each cluster with its called color.",
  "Bank off a wall and then the roof. Match the crown from behind.",
] as const;
const rooms = ["ANCLAJES DE ESPUMA", "COMPUERTA DE MAREA", "CORONA DEL LEVIATÁN"] as const;
const surfaces = ["#86e3ff", "#9affd8", "#ffc5ef"] as const;
const shadows = ["#242945", "#12404a", "#32274f"] as const;
const warningNames = ["REBOTE DE ESPUMA", "ANILLO DE PRESIÓN", "¡SUBE LA MAREA!"] as const;
const hues = ["#ff6884", "#ffcf68", "#50c8ff", "#6effa8", "#cc95ff", "#aca9cc"] as const;
const vocabulary = [T.gridRed, T.gridGold, T.gridBlue, T.gridGreen, T.bubPurple] as const;
const patterns = [[0, 2], [3, 1], [4, 0]] as const;
const yGun = 765, roof = 224, aperture = 509, radius = 27;
const sky = new WeakMap<G, CanvasGradient>();
type Result = "none" | "strike" | "hurt" | "wrong";
type Cell = { r: number; c: number; color: number; owner: number };
type Flight = BubbleFlight & {
  born: number;
  roof: boolean;
  thread: boolean;
  end: "flight" | "blocked" | "hit" | "end";
  hit?: Cell;
};
type Falling = { x: number; y: number; vx: number; vy: number; color: number; age: number };

const flight = (): Flight => ({
  x: 360, y: yGun, vx: 0, vy: 0, age: 0, bank: 0, born: 0,
  roof: false, thread: false, end: "flight",
});

function label(g: G, s: string, x: number, y: number, size: number, color: string, max = 680) {
  g.font = "900 " + size + "px system-ui";
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, max);
}

function gem(g: G, x: number, y: number, r: number, k: number, aspect: number, lit = false) {
  g.save();
  g.translate(x, y);
  g.scale(aspect, 1);
  oval(g, 1, 4, 2.06 * r, 2.06 * r, "#0b1737");
  oval(g, 0, 0, 2 * r, 2 * r, hues[k]);
  oval(g, r * 0.24, r * 0.21, r * 1.28, r * 1.27, "#13335b8d");
  oval(g, -r * 0.27, -r * 0.41, r * 0.67, r * 0.36, "#ffffffb0");
  ring(g, 0, 0, r - 2, lit ? "#fff9cf" : "#f8fdff9a", lit ? 0.96 : 0.59);
  if (k < 5) {
    const shade = "#173150c6";
    if (k === 0) oval(g, 0, 1, r * 0.38, r * 0.38, shade);
    else if (k === 1) line(g, -r * 0.19, -r * 0.13, r * 0.23, r * 0.2, shade, 4);
    else if (k === 2) {
      line(g, -r * 0.19, -r * 0.14, r * 0.2, -r * 0.14, shade, 3);
      line(g, -r * 0.16, r * 0.12, r * 0.18, r * 0.12, shade, 3);
    } else if (k === 3) slab(g, -r * 0.19, -r * 0.17, r * 0.41, r * 0.38, shade, 2);
    else {
      line(g, -r * 0.2, -r * 0.18, r * 0.18, r * 0.21, shade, 3);
      line(g, -r * 0.18, r * 0.2, r * 0.18, -r * 0.19, shade, 3);
    }
  }
  g.restore();
}

export function foamWell(c: GameCtx) {
  const board: Cell[] = [];
  const falling: Falling[] = [];
  const shot = flight(), preview = flight(), probe = flight();
  const aim = { x: 360, y: 310 };
  const solution = { x: 0, y: 0 };
  const point = { x: 360, y: 390 };
  let phase = 0, socket = 0, opened = 0, pops = 0, cuts = 0;
  let loaded = 0, reserve = 1, swapped = false, shotColor = 0;
  let player = 360, time = 0, accumulation = 0, live = false, rest = 0, guideWait = 0;
  let armor = false, freeze = 0, charged = false, breeze = 0, stunned = 0;
  let tide = 0, depth = 0, clock = 0;
  let warning = 0, attack = 0, attackSide = 1, safe = 0, strikes = 0;
  let shock = 0, failed = 0, successes = 0, misses = 0, wrong = 0, blocked = 0;
  let listening = 0, caption = 0, pending = false, version = 0;
  let owner = -1, drag: "aim" | "rail" | "" = "", hint = 0;
  let result: Result = "none", downed = false, message = "";
  let showAim = false, started = false;

  const key = () => patterns[phase][socket];
  const warm = () => !live && !downed && rest <= 0 && stunned <= 0;
  const shift = (t: number) => phase === 2 ? 38 * Math.sin(t * 1.18) : 0;
  const cx = (b: Cell, t: number) => 96 + b.c * 60 + (b.r & 1) * 30 + shift(t);
  const cy = (b: Cell) => (phase === 2 ? 282 : 267) + b.r * 53 + depth;
  const hole = (t: number) => 360 + 118 * Math.sin(t * 1.07);
  const shellX = (t: number) => 360 + shift(t);
  const born = (b: Cell, t: number) => (b.r === 0 && phase === 2 ? 11 * Math.sin(t * 1.6) : 0);

  function add(r: number, c: number, color: number, owner = -1) {
    const cell = { r, c, color, owner };
    board.push(cell);
    return cell;
  }
  function cancel() {
    owner = -1;
    drag = "";
    showAim = false;
  }
  function call() {
    version++;
    pending = true;
    listening = 1.6;
  }
  function load() {
    const correct = key(), other = (correct + 2 + phase) % 5;
    loaded = (socket + phase) % 2 === 0 ? other : correct;
    reserve = loaded === correct ? other : correct;
    swapped = false;
    listening = caption = 0;
    call();
  }
  function layer() {
    board.length = 0;
    if (phase === 0) {
      add(0, 1, key(), 0);
      add(1, 1, key(), 0);
      add(2, 2, 5);
      add(3, 1, 5);
      add(0, 7, patterns[0][1], 1);
      add(1, 6, patterns[0][1], 1);
      add(2, 6, 5);
      add(3, 6, 5);
      add(0, 4, 5);
      add(1, 3, 5);
    } else if (phase === 1) {
      add(0, 2, key(), 0);
      add(1, 2, key(), 0);
      add(2, 2, 5);
      add(0, 6, patterns[1][1], 1);
      add(1, 5, patterns[1][1], 1);
      add(2, 6, 5);
    } else {
      add(0, 3, key(), 0);
      add(1, 2, key(), 0);
      add(0, 5, patterns[2][1], 1);
      add(1, 5, patterns[2][1], 1);
      add(2, 2, 5);
      add(2, 6, 5);
    }
  }
  function reset(part: number, seed: number, earned: boolean) {
    phase = part;
    socket = 0;
    downed = live = showAim = false;
    time = accumulation = rest = depth = warning = attack = clock = stunned = shock = failed = 0;
    tide = 0;
    guideWait = 0.45;
    result = "none";
    message = "";
    attackSide = seed % 2 ? 1 : -1;
    player = phase === 2 ? 170 : 360;
    aim.x = 360;
    aim.y = 309;
    breeze = earned ? 0 : phase === 2 ? -57 : 0;
    if (phase === 1) breeze = 38;
    strikes = 0;
    safe = seed % 6;
    cancel();
    layer();
    load();
  }
  function carry(kit?: FoamKit) {
    armor = kit?.shell ?? false;
    freeze = Math.min(8, kit?.chill ?? 0);
    charged = kit?.charge ?? false;
  }
  function launch(s: Flight, to: Pt) {
    pointBubble(s, player, yGun, to.x, to.y);
    s.born = time;
    s.roof = s.thread = false;
    s.end = "flight";
    s.hit = undefined;
  }
  function advance(s: Flight) {
    const y0 = s.y;
    driftBubble(s, breeze);
    const moment = s.born + s.age;
    if (phase === 1 && !s.thread && y0 > aperture && s.y <= aperture) {
      if (Math.abs(s.x - hole(moment)) > 57) {
        s.end = "blocked";
        return;
      }
      s.thread = true;
    }
    if (phase === 2) {
      if (!s.roof && y0 > 433 && s.y <= 433 && Math.abs(s.x - shellX(moment)) < 132) {
        s.end = "blocked";
        return;
      }
      if (!s.roof && s.y < roof) {
        s.y = 2 * roof - s.y;
        s.vy = -s.vy;
        s.roof = true;
      }
    }
    for (let i = 0; i < board.length; i++) {
      const b = board[i];
      const dx = s.x - cx(b, moment), dy = s.y - cy(b) - born(b, moment);
      if (dx * dx + dy * dy <= 50 * 50) {
        s.hit = b;
        s.end = "hit";
        return;
      }
    }
    if ((phase !== 2 && s.y < roof) || s.y > yGun + 20 || s.age > 2.2) s.end = "end";
  }
  function qualified(s: Flight) {
    return phase === 0 ? s.bank > 0 : phase === 1 ? s.thread : s.bank > 0 && s.roof && s.vy > 0;
  }
  function trace(s: Flight, to: Pt, g?: G) {
    launch(s, to);
    if (g) g.moveTo(s.x, s.y);
    for (let i = 0; i < 530 && s.end === "flight"; i++) {
      advance(s);
      if (g && (!(i & 3) || s.end !== "flight")) g.lineTo(s.x, s.y);
    }
  }
  function findAim() {
    for (let j = 0; j < 150; j++) {
      const a = -0.133 - j * 0.019;
      solution.x = player + Math.cos(a) * 550;
      solution.y = yGun + Math.sin(a) * 550;
      trace(probe, solution);
      if (probe.hit?.owner === socket && qualified(probe)) return true;
    }
    return false;
  }
  function group(start: Cell, color: boolean) {
    const open = [start];
    for (const p of open) for (const b of board) {
      if (!open.includes(b) && (!color || b.color === start.color) && bubbleAdjacent(p, b)) open.push(b);
    }
    return open;
  }
  function dislodge() {
    const kept = new Set<Cell>();
    for (const b of board) {
      if (b.r || kept.has(b)) continue;
      for (const held of group(b, false)) kept.add(held);
    }
    for (let i = board.length - 1; i >= 0; i--) {
      const b = board[i];
      if (kept.has(b)) continue;
      falling.push({
        x: cx(b, time), y: cy(b), color: b.color, age: 0,
        vx: (b.c - 4) * 32, vy: -80 - 18 * b.r,
      });
      board.splice(i, 1);
      cuts++;
    }
  }
  function attach(s: Flight, b: Cell) {
    let near = Infinity, r = 0, col = 0;
    const guess: Cell = { r: 0, c: 0, color: shotColor, owner: -1 };
    for (let y = Math.max(0, b.r - 1); y <= Math.min(7, b.r + 1); y++)
      for (let x = 0; x < 9 - (y & 1); x++) {
        guess.r = y;
        guess.c = x;
        if (!bubbleAdjacent(b, guess) || board.some((j) => j.r === y && j.c === x)) continue;
        const d = (s.x - cx(guess, time)) ** 2 + (s.y - cy(guess)) ** 2;
        if (d < near) {
          near = d;
          r = y;
          col = x;
        }
      }
    if (near < Infinity) return add(r, col, shotColor);
  }
  function pop(cells: Cell[]) {
    for (const b of cells) {
      c.fx.burst(cx(b, time), cy(b), hues[b.color], 38);
      const ix = board.indexOf(b);
      if (ix >= 0) board.splice(ix, 1);
    }
    pops += cells.length;
    dislodge();
  }
  function settleShot() {
    live = false;
    swapped = false;
    rest = 0.47;
    const hit = shot.hit;
    point.x = shot.x;
    point.y = shot.y;
    if (!hit || shot.end === "blocked") {
      misses++;
      blocked++;
      failed = 0.55;
      message = phase === 2 ? "BORDEA EL CAPARAZÓN Y USA EL TECHO" : phase === 1 ? "SIGUE LA ABERTURA" : "BUSCA LA PARED";
      c.fx.burst(point.x, point.y, "#ffc670", 25);
      c.sfx("pop");
      return;
    }
    if (hit.owner >= 0 && hit.owner !== socket) {
      message = "ANCLA AÚN CERRADA";
      c.sfx("tick");
      return;
    }
    if (hit.owner === socket) {
      if (shotColor !== key()) {
        wrong++;
        failed = 0.88;
        rest = 0.9;
        caption = 5;
        message = "−1 ♥ · " + vocabulary[key()];
        result = "wrong";
        c.fx.burst(point.x, point.y, "#ff5462", 85);
        c.sfx("bad");
        call();
        return;
      }
      if (!qualified(shot)) {
        blocked++;
        message = phase === 0 ? "REQUIERE UN REBOTE EN LA PARED" : phase === 1 ? "CRUZA LA COMPUERTA" : "REQUIERE PARED Y TECHO";
        c.fx.burst(point.x, point.y, "#e6e2b0", 29);
        c.sfx("pop");
        return;
      }
      const joined = attach(shot, hit);
      if (!joined) return;
      const matched = group(joined, true);
      if (matched.length < 3) {
        message = "JUNTA TRES";
        return;
      }
      pop(matched);
      opened++;
      successes++;
      shock = 1;
      if (charged) {
        charged = false;
        breeze = 0;
        tide = Math.max(0, tide - 5.8);
        c.fx.burst(361, 438, "#8affed", 63);
      }
      c.fx.burst(583, 365, "#98ffe3", 79);
      c.fx.confetti(720);
      c.sfx("win");
      message = "¡ANCLA ROTA!";
      if (socket === 1) {
        result = "strike";
        downed = true;
        return;
      }
      socket = 1;
      rest = 0.66;
      load();
    } else {
      const joined = attach(shot, hit);
      if (!joined) return;
      const matched = group(joined, true);
      if (matched.length >= 3 && matched.every((b) => b.owner < 0)) {
        pop(matched);
        c.sfx("good");
      } else c.sfx("tick");
    }
  }
  function fire(to: Pt) {
    if (!warm()) return;
    launch(shot, to);
    shotColor = loaded;
    live = true;
    accumulation = 0;
    started = true;
    cancel();
    c.sfx("jump");
  }
  function swap() {
    if (!warm() || swapped) return;
    const was = loaded;
    loaded = reserve;
    reserve = was;
    swapped = true;
    c.sfx("flip");
  }
  function move(to: number) {
    player = Math.min(626, Math.max(94, to));
  }
  function vent() {
    for (let i = board.length - 1; i >= 0; i--) {
      const b = board[i];
      if (b.owner >= 0 || b.color === 5) continue;
      const at = cx(b, time);
      c.fx.burst(at, cy(b), "#96ffe7", 15);
      falling.push({ x: at, y: cy(b), vx: (b.c - 4) * 26, vy: -60, color: b.color, age: 0 });
      board.splice(i, 1);
    }
    depth = 0;
  }
  function hit() {
    if (stunned > 0) return;
    stunned = 1.05;
    failed = 0.8;
    point.x = player;
    point.y = yGun;
    c.fx.burst(player, yGun, armor ? "#74ffee" : "#ff6584", 67);
    if (armor) {
      armor = false;
      message = "ESPUMA PROTECTORA";
      c.sfx("flip");
    } else {
      result = "hurt";
      message = "¡GOLPE DEL LEVIATÁN!";
      c.sfx("bad");
    }
  }
  function tideStep(dt: number) {
    if (freeze > 0) return;
    tide += dt;
    if (tide < 15.2 - phase * 1.35) return;
    tide = 0;
    depth += 28;
    message = "↓ BAJA LA ESPUMA";
    c.sfx("tick");
    if (depth >= 115) {
      vent();
      hit();
    }
  }
  function spray(g: G | undefined, aspect: number) {
    if (!warning && !attack) return false;
    const running = attack > 0;
    const duration = phase === 0 ? 1.65 : phase === 1 ? 1.42 : 1.45;
    const p = running ? 1 - attack / duration : 0;
    let collision = false;
    const amber = running ? "#ff807d" : "#df85b0";
    if (phase === 0) {
      const turn = p <= 0.54 ? p / 0.54 : (1 - p) / 0.46;
      for (let j = 0; j < 2; j++) {
        const side = j ? -attackSide : attackSide;
        const wall = side > 0 ? 690 : 30;
        const b = 360 + (wall - 360) * turn;
        const y = j ? 677 + 18 * Math.sin(Math.PI * p) : yGun;
        if (running && Math.abs(player - b) < 42 && Math.abs(yGun - y) < 39) collision = true;
        if (!g) continue;
        line(g, 360, y, wall, y, running ? "#ff7b9366" : "#ff987a88", 3);
        ring(g, wall, y, 21, "#ffb0a8", running ? 0.72 : warning);
        endcap(g, b, y, 24, amber, aspect);
      }
    } else if (phase === 1) {
      const radius = 121 + 57 * p;
      const spin = strikes * 0.54 + attackSide * (p * 1.8);
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * i / 6 + spin;
        const x = 360 + Math.cos(a) * radius;
        const y = 660 + Math.sin(a) * radius;
        if (i === 2 || i === 3 || i === 8 || i === 9) {
          if (g) ring(g, x, y, 14, "#adffdc", 0.81);
          continue;
        }
        if (running && (player - x) ** 2 + (yGun - y) ** 2 < 40 ** 2) collision = true;
        if (g) endcap(g, x, y, 17 + 6 * p, amber, aspect);
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const x = 103 + i * 103;
        const opening = i === safe || i === (safe + 3) % 6;
        if (g) line(g, x, 890, x, 513, opening ? "#81ffd561" : "#ffa2a469", opening ? 4 : 6);
        if (opening) continue;
        for (let j = 0; j < 2; j++) {
          const q = p * 1.55 - j * 0.46 - i % 2 * 0.13;
          if (!running || q < 0 || q > 1) continue;
          const y = 898 - 430 * q;
          const side = x + 13 * Math.sin(6.283 * q + i);
          if ((player - side) ** 2 + (yGun - y) ** 2 < 39 ** 2) collision = true;
          if (g) {
            line(g, side, y, x, Math.min(898, y + 93), "#81ffdf88", 12);
            endcap(g, side, y, 23, amber, aspect);
          }
        }
      }
    }
    return collision;
  }
  function endcap(g: G, x: number, y: number, r: number, fill: string, aspect: number) {
    oval(g, x, y, r * 2 * aspect, r * 2, fill);
    oval(g, x - r * 0.23 * aspect, y - r * 0.37, r * 0.6 * aspect, r * 0.3, "#fff3ebcf");
    ring(g, x, y, r, "#ffe4eaae", 0.66);
  }
  function pressure(dt: number) {
    if (attack > 0) {
      attack = Math.max(0, attack - dt);
      if (spray(undefined, 1)) hit();
      return;
    }
    clock += dt * (freeze > 0 ? 0.57 : 1);
    const repeat = phase === 0 ? 7.9 : phase === 1 ? 7.0 : 6.6;
    const lead = phase === 0 ? 2.3 : phase === 1 ? 2.58 : 2.82;
    if (clock < repeat - lead) return;
    if (clock < repeat) {
      if (!warning) {
        attackSide *= -1;
        safe = (safe + 1 + (strikes & 1)) % 6;
        c.sfx("tick");
      }
      warning = (clock - repeat + lead) / lead || 0.001;
      return;
    }
    warning = clock = 0;
    attack = phase === 0 ? 1.65 : phase === 1 ? 1.42 : 1.45;
    strikes++;
    c.sfx("pop");
  }
  function step(dt: number): Result {
    const event = result;
    result = "none";
    if (event !== "none" || downed) return event;
    time += dt;
    rest = Math.max(0, rest - dt);
    hint = Math.max(0, hint - dt);
    shock = Math.max(0, shock - dt);
    failed = Math.max(0, failed - dt);
    stunned = Math.max(0, stunned - dt);
    freeze = Math.max(0, freeze - dt);
    caption = Math.max(0, caption - dt);
    guideWait -= dt;
    if (listening > 0) {
      listening -= dt;
      if (listening <= 0) caption = Math.max(caption, 5);
    }
    for (let i = falling.length - 1; i >= 0; i--) {
      const b = falling[i];
      b.age += dt;
      b.vy += 430 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > 1032 || b.age > 2.3) falling.splice(i, 1);
    }
    pressure(dt);
    if (!live) {
      tideStep(dt);
      return "none";
    }
    accumulation += dt;
    while (accumulation >= bubbleStep) {
      accumulation -= bubbleStep;
      const bank = shot.bank, wasRoof = shot.roof;
      advance(shot);
      if (shot.bank > bank || shot.roof !== wasRoof) {
        c.fx.burst(shot.x, shot.y, "#fff3b1", 17);
        c.sfx("flip");
      }
      if (shot.end !== "flight") {
        settleShot();
        break;
      }
    }
    return "none";
  }
  function down(p: Pt) {
    if (p.y >= 153 && p.y <= 216 && p.x > 264 && p.x < 456) {
      if (!downed) {
        caption = 4;
        call();
      }
      return;
    }
    if (p.y >= 825 && p.y < 907) {
      if (p.x < 169) swap();
      else if (p.x < 334) move(player - 67);
      else if (p.x < 499) move(player + 67);
      else fire(aim);
      return;
    }
    if (p.y > 721 && p.y < 825) {
      drag = "rail";
      move(p.x);
    } else if (p.y > 216 && p.y <= 721 && warm()) {
      drag = "aim";
      aim.x = p.x;
      aim.y = p.y;
      showAim = true;
    }
  }
  function movePointer(p: Pt) {
    if (drag === "rail") move(p.x);
    else if (drag === "aim") {
      aim.x = p.x;
      aim.y = Math.min(724, p.y);
    }
  }
  function up(p: Pt) {
    if (drag === "aim") {
      movePointer(p);
      fire(aim);
    }
    cancel();
  }
  function dir(d: Dir) {
    if (d === "left") move(player - 52);
    else if (d === "right") move(player + 52);
    else {
      aim.x += d === "up" ? -55 : 55;
      aim.y = 332;
      hint = Math.max(hint, 1.7);
    }
  }
  function guide() {
    if (guideWait > 0 || downed) return;
    if (attack || warning > 0.78) {
      if (phase === 0) move(attackSide > 0 ? 151 : 569);
      if (phase === 1) move(player < 360 ? 130 : 593);
      if (phase === 2) move(103 + 103 * safe);
      guideWait = 0.18;
      return;
    }
    if (!warm()) return;
    if (loaded !== key()) {
      swap();
      guideWait = 0.17;
      return;
    }
    if (findAim()) fire(solution);
    else move(player > 500 ? 132 : player + 84);
    guideWait = 0.22;
  }
  function listen(canvas: HTMLCanvasElement | undefined, enabled: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const p = { x: 0, y: 0 };
    const types = ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;
    function track(event: PointerEvent) {
      if (!event.isTrusted || event.pointerType !== "touch") return;
      const owns = owner === event.pointerId;
      if (!owns && !enabled()) return;
      event.stopImmediatePropagation();
      if (event.type === "pointercancel" || event.type === "lostpointercapture") {
        if (owns) cancel();
        return;
      }
      const rect = surface.getBoundingClientRect();
      p.x = 720 * (event.clientX - rect.left) / rect.width;
      p.y = 1000 * (event.clientY - rect.top) / rect.height;
      if (event.type === "pointerdown") {
        notifyUserGesture();
        if (owner >= 0) {
          if (p.y >= 825 && p.y < 907 && p.x < 169) swap();
          return;
        }
        down(p);
        if (drag) {
          owner = event.pointerId;
          surface.setPointerCapture(owner);
        }
      } else if (owns) {
        if (event.type === "pointermove") movePointer(p);
        else up(p);
      }
    }
    for (const type of types) surface.addEventListener(type, track, true);
    return () => {
      for (const type of types) surface.removeEventListener(type, track, true);
      cancel();
    };
  }
  function scenery(g: G, aspect: number, reduced: boolean) {
    const ink = surfaces[phase];
    line(g, 22, roof + 30, 22, yGun - 42, shadows[phase], 24);
    line(g, 698, roof + 30, 698, yGun - 42, shadows[phase], 24);
    for (let j = 0; j < 8; j++) {
      const y = 281 + j * 56;
      if (phase === 0) {
        line(g, 46, y, 173 - (j % 2) * 42, y - 32, "#5999b84b", 18);
        line(g, 674, y, 547 + (j % 2) * 42, y - 32, "#5999b84b", 18);
      } else if (phase === 1) {
        oval(g, 80 + 25 * (j % 2), y, 49 * aspect, 42, "#377b8570");
        oval(g, 640 - 25 * (j % 2), y, 49 * aspect, 42, "#377b8570");
      } else {
        line(g, 69 + j * 18, roof + 95, 37 + j * 39, 650 - j * 20, "#c29df053", 4);
        line(g, 650 - j * 18, roof + 95, 683 - j * 39, 650 - j * 20, "#c29df053", 4);
      }
      if (!reduced) {
        const pulse = Math.sin(time * 2.3 + j);
        oval(g, (j % 2 ? 43 : 676) + pulse * 13, y + pulse * 17, 5 * aspect, 5, ink + "75");
      }
    }
    if (phase === 1) {
      const x = hole(time);
      slab(g, 28, aperture - 11, x - 86, 22, "#396584", 8);
      slab(g, x + 58, aperture - 11, 663 - x - 58, 22, "#396584", 8);
      line(g, x - 57, aperture, x + 57, aperture, "#93ffecad", 4);
      ring(g, x, aperture, 25, "#9cfff0", 0.77);
    } else if (phase === 2) {
      const x = shellX(time);
      line(g, 32, roof, 688, roof, "#deb6f4", 4);
      oval(g, x, 414, 264, 38, "#6a4d8ac2");
      line(g, x - 128, 432, x + 128, 432, "#fed6efab", 4);
    } else {
      line(g, 30, 314, 30, 651, "#77c8f6a3", 3);
      line(g, 690, 314, 690, 651, "#77c8f6a3", 3);
    }
  }
  function draw(g: G, intro: boolean, done: boolean, reduced: boolean) {
    let wash = sky.get(g);
    if (!wash) {
      wash = g.createLinearGradient(0, 138, 0, 1000);
      wash.addColorStop(0, "#111835");
      wash.addColorStop(0.62, "#102945");
      wash.addColorStop(1, "#0b142c");
      sky.set(g, wash);
    }
    const m = g.getTransform();
    const aspect = Math.max(0.31, Math.min(1.13, Math.hypot(m.b, m.d) / Math.max(0.001, Math.hypot(m.a, m.c))));
    g.fillStyle = wash;
    g.fillRect(0, 138, 720, 862);
    scenery(g, aspect, reduced);
    g.save();
    g.translate(phase === 2 ? shellX(time) : 588, phase === 2 ? 432 : 365);
    g.scale(Math.min(phase === 2 ? 0.74 : 0.47, 0.72 * aspect), phase === 2 ? 0.7 : 0.56);
    drawLeviathan(g, reduced ? 0 : time, phase, shock, warning || attack);
    g.restore();
    for (let i = 0; i < board.length; i++) {
      const b = board[i], x = cx(b, time), y = cy(b) + born(b, time);
      gem(g, x, y, radius, b.color, aspect, b.owner === socket);
      if (b.owner >= 0 && b.owner !== socket)
        line(g, x - 15 * aspect, y, x + 15 * aspect, y, "#35314ac4", 5);
    }
    for (let i = 0; i < falling.length; i++) {
      const b = falling[i];
      gem(g, b.x, b.y, 24, b.color, aspect);
    }
    spray(g, aspect);
    if (warm() && (showAim || hint > 0 || !started)) {
      g.strokeStyle = "#d5ffeb9c";
      g.lineWidth = 2;
      g.beginPath();
      trace(preview, aim, g);
      g.stroke();
      const fit = preview.hit?.owner === socket && qualified(preview);
      ring(g, preview.x, preview.y, 19, fit ? "#acff75" : "#fff4cf", 0.8);
    }
    if (live) gem(g, shot.x, shot.y, radius - 1, shotColor, aspect, true);
    slab(g, 78, yGun + 15, 563, 10, "#6696ad", 5);
    line(g, 80, yGun + 17, 640, yGun + 17, "#bbebf1", 3);
    line(g, player - 26, yGun + 8, player + 26, yGun + 8, "#25344e", 16);
    gem(g, player, yGun, 25, loaded, aspect, armor);
    if (armor) ring(g, player, yGun, 33, "#b3fff1", 0.77);
    if (shock > 0 && !reduced) {
      g.globalAlpha = shock;
      ring(g, point.x, point.y, 26 + 124 * (1 - shock), surfaces[phase]);
      const hx = phase === 2 ? shellX(time) : 588;
      line(g, point.x, point.y, hx, phase === 2 ? 410 : 350, surfaces[phase], shock * 21 + 5);
      ring(g, hx, phase === 2 ? 410 : 350, 31 + 124 * (1 - shock), "#f6ffbb", shock);
      g.globalAlpha = 1;
    }
    if (failed > 0) {
      line(g, 14, 350, 14, 767, "#ff6e88", 4 + 9 * failed);
      line(g, 706, 350, 706, 767, "#ff6e88", 4 + 9 * failed);
    }
    label(g, rooms[phase], 360, 149, 26, surfaces[phase]);
    glass(g, 275, 167, 170, 50, "#334867", 14);
    label(g, caption > 0 ? vocabulary[key()] : "OÍR COLOR", 360, 191, 23, "#fff7e9");
    for (let i = 0; i < 6; i++) oval(g, 360 + (i - 2.5) * 29, 236, 5 * aspect, 4, i < opened ? surfaces[phase] : "#657291");
    if (warning || attack || message) {
      slab(g, 52, 782, 616, 31, warning || attack ? "#6f3655" : "#2b3a59", 9);
      label(g, warning || attack ? warningNames[phase] : message, 360, 797, 19, "#ffe6d3", 602);
      if (warning) line(g, 52, 811, 52 + warning * 616, 811, "#ff9f89", 3);
    }
    for (let j = 0; j < 4; j++) {
      const x = 7 + 180 * j;
      glass(g, x, 828, 166, 70, j === 3 ? "#65517a" : "#334b67", 13);
      if (!j) {
        gem(g, x + 35, 861, 14, reserve, aspect);
        label(g, "CAMBIA", x + 107, 861, 19, "#f5faf8", 98);
      } else label(g, j === 1 ? "←" : j === 2 ? "→" : "DISPARA", x + 83, 861, j === 3 ? 22 : 32, "#fff7e9");
    }
    label(g, phase === 0 ? "Apunta a la pared y corta el anclaje"
      : phase === 1 ? "Encuentra la abertura en movimiento"
      : "Rebota en la pared y el techo para llegar por detrás",
      360, 932, 23, "#eef6ff");
    if (intro || done) {
      slab(g, 16, 475, 688, 143, "#0e182ded", 15);
      label(g, done ? "¡LEVIATÁN VENCIDO!" : rooms[phase], 360, 522, 39, surfaces[phase]);
      label(g, done ? "El pozo está en calma" : foamOrders[phase], 360, 574, 23, "#fff");
    }
  }
  return {
    reset, carry, step, draw, down, move: movePointer, up, dir, listen, cancel, guide,
    act: () => fire(aim),
    hint() {
      c.assisted = c.hintOn = true;
      caption = 5;
      if (findAim()) {
        aim.x = solution.x;
        aim.y = solution.y;
      } else message = "MUEVE EL CAÑÓN PARA BUSCAR EL ÁNGULO";
      hint = 4;
    },
    takeCall() { const next = pending; pending = false; return next; },
    version: () => version,
    word: () => vocabulary[key()],
    acknowledge(token: number, missing = false) {
      if (token !== version) return;
      listening = 0;
      if (missing) caption = 5;
    },
    gap: () => rooms[phase] + " · " + (socket + 1) + "/2",
    mark: () => point,
    debug: () => ({
      phase, socket, opened, pops, cuts, loaded, reserve, hue: key(), word: vocabulary[key()],
      version, caption, armor, freeze, charged, time, depths: depth, rest, live, downed,
      shotColor, shot: { ...shot }, aim: { ...aim }, player, warning, attack, strikes, safe, failed,
      gate: hole(time), message, misses, wrong, blocked, successes,
      cells: board.map((b) => ({ ...b, x: cx(b, time), y: cy(b) + born(b, time) })),
    }),
  };
}
