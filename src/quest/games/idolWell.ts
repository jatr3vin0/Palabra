import { notifyUserGesture } from "~/lib/voice";
import type { Dir, GameCtx, Pt } from "../engine";
import { T } from "../spoken";
import { glass, line, oval, ring, slab, type G } from "./field";
import { drawIdol, facet } from "./idolAssault";
import { collapse, cycle, scan, well, W, H, type Jewel, type Wave } from "./prismWell";

export type IdolKit = { shield: boolean; super: boolean; jump: boolean };
export const idolOrders = [
  "Cycle the called hue to the bottom. Finish both diagonal circuits.",
  "Close horizontal lines across the press. Drop between the closing jaws.",
  "Make two-wave cascades to pull both prisms out of the crown.",
] as const;
const stageNames = ["PUENTES DE SAL", "PRENSA DE LA CODICIA", "CORONA DEL ÍDOLO"] as const;
const ink = ["#f6a6eb", "#ffc975", "#8dffe9"] as const;
const dark = ["#351944", "#422627", "#124050"] as const;
const buttons = ["←", "↺", "↻", "→", "GOLPE"] as const;
const hues = ["#ff557d", "#49eab6", "#4eb9fb", "#ffd369", "#cb86ff", "#76739d"] as const;
const spokenColors = [T.gridRed, T.gridGreen, T.gridBlue, T.gridGold, T.bubPurple] as const;
const attackNames = ["LLUVIA DE SAL", "¡CIERRA LA PRENSA!", "CORONA · MAREA DE CRISTAL"] as const;
const left = 143, cell = 72, rise = 41, floor = 741;
const top = floor - H * rise;
const backdrop = new WeakMap<G, CanvasGradient>();
const px = (col: number) => left + (col + 0.5) * cell;
const py = (row: number) => floor - (row + 0.5) * rise;
type Result = "none" | "hurt" | "wrong" | "strike";
type Coord = readonly [lane: number, row: number];
type Socket = { lane: number; height: number; starts: readonly Coord[] };
const sockets: readonly (readonly [Socket, Socket])[] = [
  [
    { lane: 2, height: 2, starts: [[0, 0], [1, 1]] },
    { lane: 3, height: 2, starts: [[5, 0], [4, 1]] },
  ],
  [
    { lane: 1, height: 2, starts: [[0, 2], [2, 2]] },
    { lane: 4, height: 4, starts: [[3, 4], [5, 4]] },
  ],
  [
    { lane: 1, height: 1, starts: [[1, 0]] },
    { lane: 4, height: 2, starts: [[4, 1]] },
  ],
];
function label(g: G, text: string, x: number, y: number, size: number, color: string, max = 676) {
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y, max);
}
function cellGem(g: G, x: number, y: number, jewel: Jewel, aspect: number, alpha = 1) {
  g.save();
  g.translate(x, y);
  g.scale(aspect, 1);
  g.globalAlpha *= alpha;
  facet(g, 0, 0, jewel.rock ? 23 : 20, jewel.rock ? hues[5] : hues[jewel.k]);
  if (jewel.rock) {
    line(g, -12, 6, 12, -5, "#c9b3df8e", 3);
    line(g, -9, 11, 12, 5, "#41324f", 2);
  } else {
    // Facet marks distinguish the five hues at the size of a falling gem.
    const detail = "#211a44bd";
    if (jewel.k === 0) oval(g, 0, 1, 5, 5, detail);
    else if (jewel.k === 1) {
      line(g, -5, 1, 5, 1, detail, 3);
      line(g, 0, -4, 0, 6, detail, 3);
    } else if (jewel.k === 2) {
      line(g, -5, -3, 5, -3, detail, 3);
      line(g, -4, 4, 4, 4, detail, 3);
    } else if (jewel.k === 3) {
      line(g, -4, -4, 4, 5, detail, 3);
    } else {
      line(g, -4, 4, 4, -4, detail, 3);
      line(g, -4, -4, 4, 4, detail, 3);
    }
    if (jewel.ice) {
      g.fillStyle = "#ccfff644";
      g.fillRect(-20, -17, 40, 34);
      line(g, -17, -12, 16, 11, "#ffffff82", 2);
    }
  }
  if (jewel.buried !== undefined) ring(g, 0, 0, 13, "#fffce8", 0.79);
  g.restore();
}

export function idolWell(c: GameCtx) {
  const board = well();
  const support = new WeakSet<Jewel>();
  const anchors: [Jewel[], Jewel[]] = [[], []];
  const colors = [0, 1];
  const point = { x: 360, y: 700 };
  const fallFrom = new WeakMap<Jewel, number>();
  let phase = 0, stageWins = 0, sequence = 0, time = 0;
  let piece: Jewel[] = [], held: Jewel[] = [];
  let x = 2, y = H, fall = 0, settle = 0, swapping = false;
  let touched = false, committed = false;
  let flight = -1, from = 0, dropY = 0, rest = 0;
  let chain = 0, deepest = 0, matches = 0, verified = false;
  let wave: Wave | undefined, explosion = 0, cooling = 0, defeated = false;
  let mode: "place" | "fall" | "wave" | "settle" = "place";
  let blocked = 0, shimmer = 0, danger = 0, shot = 0, clock = 0;
  let sweep = 0, waveMask = 0, turn = 0;
  let guard = false, superMove = false, jump = false;
  let called = false, version = 0, pending = 0, caption = 0;
  let message = "", wrong = 0, mined = 0, alarms = 0;
  let drag = -1, dragOwner = -1, moved = false;
  let guideClock = 0, hint = false;
  let result: Result = "none";
  const node = () => sockets[phase][sequence];
  const hue = () => colors[sequence];
  const free = () => mode === "place" && !defeated && rest <= 0;
  function cancel() {
    drag = dragOwner = -1;
    moved = false;
  }
  function call() {
    version++;
    called = true;
    pending = 1.4;
  }
  function stone(lane: number, fixed: boolean): Jewel {
    const j = { k: fixed ? 5 : (lane * 2 + board[lane].length + phase) % 5, rock: true };
    if (fixed) support.add(j);
    return j;
  }
  function cut() {
    for (let lane = 0; lane < W; lane++) board[lane].length = 0;
    for (let index = 0; index < 2; index++) {
      anchors[index].length = 0;
      const entry = sockets[phase][index], k = colors[index];
      while (board[entry.lane].length < entry.height)
        board[entry.lane].push(stone(entry.lane, true));
      for (const [lane, row] of entry.starts) {
        while (board[lane].length <= row) board[lane].push(stone(lane, true));
        const a: Jewel = { k, ice: true };
        if (phase === 2) a.buried = index;
        anchors[index].push(a);
        board[lane][row] = a;
        support.add(a);
      }
    }
  }
  function stack(variant: number): Jewel[] {
    const k = hue(), other = (k + 2 + (variant % 2)) % 5;
    const colors = phase === 2
      ? [k, other, other, other, k]
      : [k, (k + 1) % 5, other === (k + 1) % 5 ? (k + 3) % 5 : other];
    const jewels = colors.map((k) => ({ k, long: phase === 2 }));
    cycle(jewels, 1);
    if (variant % 2) cycle(jewels, 1);
    return jewels;
  }
  function spawn(fresh = false) {
    if (fresh || !piece.length) piece = stack(sequence + turn);
    x = sequence === 0 ? 2 : 3;
    y = H - piece.length;
    if (board[x].length > y) {
      for (let lane = 0; lane < W; lane++)
        if (board[lane].length < board[x].length) x = lane;
    }
    fall = settle = 0;
    mode = "place";
    swapping = touched = false;
    cancel();
  }
  function reset(next: number, seed: number, earned: boolean) {
    phase = next;
    sequence = 0;
    time = rest = clock = sweep = turn = cooling = caption = shot = danger = blocked = shimmer = 0;
    deepest = chain = 0;
    guideClock = 0.56;
    wave = undefined;
    verified = defeated = hint = false;
    result = "none";
    message = "";
    colors[0] = (phase * 2 + seed) % 5;
    colors[1] = (colors[0] + 2) % 5;
    if (earned) healing = 2.4;
    cut();
    held = [];
    spawn(true);
    call();
  }
  let healing = 0;
  function carry(gear?: IdolKit) {
    guard = gear?.shield ?? false;
    superMove = gear?.super ?? false;
    jump = gear?.jump ?? false;
  }
  function move(wanted: number) {
    if (!free() || wanted < 0 || wanted >= W || x === wanted) return;
    const direction = Math.sign(wanted - x);
    const near = x + direction;
    let lane = near;
    while (lane >= 0 && lane < W) {
      if (board[lane].length <= y) {
        if (lane !== near) jump = false;
        x = lane;
        touched = true;
        settle = 0;
        c.sfx("tick");
        return;
      }
      if (!jump) break;
      lane += direction;
    }
    blocked = 0.6;
  }
  function spin(direction: number) {
    if (!free()) return;
    cycle(piece, direction);
    touched = true;
    c.sfx("flip");
    settle = Math.max(0, settle - 0.23);
  }
  function reserve() {
    if (!free() || swapping) return;
    const current = piece;
    piece = held.length ? held : stack(turn + 1);
    held = current;
    swapping = touched = true;
    c.sfx("flip");
  }
  function chisel() {
    if (!free() || !superMove) return;
    const col = board[x];
    let cut = false;
    while (col.length && !support.has(col[col.length - 1])) {
      col.pop();
      cut = true;
    }
    if (!cut) return;
    superMove = false;
    healing = Math.max(healing, 4.4);
    c.fx.burst(px(x), py(col.length), "#79fff0", 62);
    c.sfx("win");
  }
  function shoot(automatic = false) {
    if (!free()) return;
    committed = !automatic || touched;
    from = y;
    dropY = board[x].length;
    flight = 0;
    mode = "fall";
    cancel();
    c.sfx("jump");
  }
  function beginWave() {
    const next = scan(board);
    if (!next.removed.size) return false;
    wave = next;
    chain++;
    deepest = Math.max(deepest, chain);
    if (phase < 2 && x === node().lane && next.matched.some((match) =>
      match.j.k === hue() && (phase === 0 ? match.d >= 2 : match.d === 0))) verified = true;
    if (next.matched.length) matches += next.matched.length;
    mode = "wave";
    explosion = 0.48;
    for (let lane = 0; lane < W; lane++)
      for (let row = 0; row < board[lane].length; row++) {
        const jewel = board[lane][row];
        fallFrom.set(jewel, row);
        if (next.removed.has(jewel))
          c.fx.burst(px(lane), py(row), hues[jewel.k], chain > 1 ? 12 : 8);
      }
    if (chain > 1) {
      message = "¡CASCADA ×" + chain + "!";
      shimmer = 0.88;
      c.fx.burst(360, 626, ink[phase], 45);
      c.sfx("win");
    } else c.sfx("pop");
    return true;
  }
  function finishDrop() {
    if (verified) {
      stageWins++;
      shimmer = 1.05;
      c.fx.burst(px(node().lane), py(node().height), ink[phase], 82);
      c.fx.burst(621, 407, "#ff945d", 68);
      c.fx.confetti(720);
      c.sfx("win");
      if (sequence === 1) {
        defeated = true;
        result = "strike";
        point.x = 612;
        point.y = 408;
        message = phase === 2 ? "¡CORONA DESTRUIDA!" : "SE ROMPE EL SELLO";
        return;
      }
      sequence = 1;
      message = "¡VETA ABIERTA!";
      rest = 0.7;
      held = [];
      caption = 0;
      hint = false;
      spawn(true);
      call();
    } else spawn(true);
  }
  function lock() {
    const aim = node();
    point.x = px(x);
    point.y = py(dropY);
    const future = sequence === 0 && x === sockets[phase][1].lane;
    if (future) {
      message = "SELLO CERRADO";
      blocked = 0.75;
      rest = 0.35;
      c.fx.burst(point.x, point.y, "#f3ab71", 23);
      c.sfx("pop");
      spawn();
      return;
    }
    if (dropY + piece.length > H) {
      const column = board[x];
      while (column.length > H - piece.length - 2 && !support.has(column[column.length - 1])) column.pop();
      message = "¡DERRUMBE EN EL TECHO!";
      blocked = 0.9;
      rest = 0.8;
      result = "hurt";
      c.fx.burst(point.x, 341, "#ff685e", 72);
      c.sfx("bad");
      spawn();
      return;
    }
    if (x === aim.lane && !committed) {
      message = "GIRA Y PULSA GOLPE";
      rest = 0.32;
      spawn();
      return;
    }
    if (x === aim.lane && piece[0].k !== hue()) {
      wrong++;
      caption = 5;
      message = "−1 ♥ · " + spokenColors[hue()];
      shimmer = 0.45;
      rest = 1;
      c.fx.burst(point.x, point.y, "#ff5a68", 79);
      c.sfx("bad");
      result = "wrong";
      spawn();
      call();
      return;
    }
    if (x === aim.lane && phase === 2 && piece.at(-1)?.k !== hue()) {
      message = "MISMO COLOR EN AMBOS EXTREMOS";
      blocked = 0.8;
      rest = 0.38;
      c.sfx("pop");
      spawn();
      return;
    }
    if (x === aim.lane)
      for (const a of anchors[sequence]) a.ice = false;
    board[x].push(...piece);
    turn++;
    chain = 0;
    verified = false;
    if (!beginWave()) finishDrop();
  }
  function rubble() {
    if (phase === 0 && alarms % 2) return;
    for (let lane = 0; lane < W; lane++) {
      if (!(danger & (1 << lane)) || sockets[phase].some((p) => p.lane === lane)) continue;
      const column = board[lane];
      if (column.length >= H - 5) continue;
      column.push(stone(lane, false));
      c.fx.burst(px(lane), py(column.length - 1), "#ffb085", 14);
      break;
    }
  }
  function hurt() {
    if (!free() && mode !== "fall") return;
    point.x = px(x);
    point.y = py(y);
    rest = 0.86;
    blocked = 1;
    c.fx.burst(point.x, point.y, guard ? "#6ffeed" : "#ff6672", 73);
    if (guard) {
      guard = false;
      message = "EL ESCUDO ABSORBE EL GOLPE";
      c.sfx("flip");
    } else {
      result = "hurt";
      message = "¡GOLPE DEL ÍDOLO!";
      c.sfx("bad");
    }
    spawn();
  }
  function pressure(dt: number) {
    const interval = phase === 0 ? 9.4 : phase === 1 ? 7.7 : 7.2;
    const warnAt = interval - (phase === 2 ? 2.85 : 2.25);
    clock += dt;
    if (clock < warnAt) return;
    if (clock < interval) {
      if (!sweep) {
        danger = phase === 0 ? alarms % 2 ? 42 : 21
          : phase === 1 ? alarms % 2 ? 39 : 57
          : 63 ^ (1 << ((alarms + phase) % W)) ^ (1 << ((alarms + phase + 1) % W));
        waveMask = phase === 2 && alarms % 2 ? ((danger << 1) | (danger >> 5)) & 63 : danger;
        c.sfx("tick");
      }
      sweep = Math.max(0.001, (clock - warnAt) / (interval - warnAt));
      return;
    }
    alarms++;
    sweep = clock = 0;
    shot = 0.88;
    c.sfx("pop");
    rubble();
  }
  function hot(lane: number, row: number) {
    if (!shot) return false;
    const t = (0.88 - shot) / 0.88;
    if (phase === 0) return (danger & (1 << lane)) && row >= 1 && row <= H - 1 && Math.abs(row - (H - 1 - t * H)) < 1.25;
    if (phase === 1) return (danger & (1 << lane)) && row >= 1 && row <= 5 && t > 0.12;
    return ((danger & (1 << lane)) && Math.abs(row - (H - 1 - t * 13)) < 0.9) ||
      ((waveMask & (1 << lane)) && Math.abs(row - (H + 1 - t * 13)) < 0.9);
  }
  function collision(at: number) {
    for (let j = 0; j < piece.length; j++)
      if (hot(x, at + j)) return true;
    return false;
  }
  function step(dt: number): Result {
    const next = result;
    result = "none";
    if (next !== "none" || defeated) return next;
    time += dt;
    rest = Math.max(0, rest - dt);
    healing = Math.max(0, healing - dt);
    shimmer = Math.max(0, shimmer - dt);
    blocked = Math.max(0, blocked - dt);
    caption = Math.max(0, caption - dt);
    if (pending > 0) {
      pending -= dt;
      if (pending <= 0) caption = Math.max(caption, 5);
    }
    guideClock -= dt;
    shot = Math.max(0, shot - dt);
    if (mode === "wave" && wave) {
      explosion -= dt;
      if (explosion <= 0) {
        collapse(board, wave, chain);
        for (let index = sequence; index < 2; index++) {
          if (index === sequence && x === node().lane) continue;
          for (const anchor of anchors[index]) anchor.ice = true;
        }
        if (phase === 2 && x === node().lane && chain >= 2 &&
          !board[x].includes(anchors[sequence][0])) {
          verified = true;
          mined++;
        }
        wave = undefined;
        mode = "settle";
        cooling = 0.27;
      }
      return "none";
    }
    if (mode === "settle") {
      cooling -= dt;
      if (cooling <= 0 && !beginWave()) finishDrop();
      return "none";
    }
    if (rest > 0) return "none";
    pressure(dt);
    if (mode === "fall") {
      flight += dt * 37;
      const at = Math.max(from - flight, dropY);
      if (collision(at)) hurt();
      else if (at <= dropY) lock();
      return "none";
    }
    if (collision(y)) {
      hurt();
      return "none";
    }
    fall += dt * (1.36 + phase * 0.27) * (healing > 0 ? 0.63 : 1);
    if (fall >= 1) {
      fall--;
      if (y > board[x].length) y--;
    }
    settle = y > board[x].length ? 0 : settle + dt;
    if (settle >= 1.9) shoot(true);
    return "none";
  }
  function down(p: Pt) {
    if (p.y >= 155 && p.y <= 224 && p.x >= 267 && p.x <= 453) {
      if (!defeated) {
        caption = 4;
        call();
      }
      return;
    }
    if (!free()) return;
    if (p.y >= 818 && p.y <= 899) {
      const key = Math.floor(p.x / 144);
      if (key === 0) move(x - 1);
      else if (key === 1) spin(-1);
      else if (key === 2) spin(1);
      else if (key === 3) move(x + 1);
      else if (key === 4) shoot();
    } else if (p.y >= 751 && p.y <= 815) {
      if (p.x < 205) reserve();
      else if (p.x > 514) chisel();
    } else if (p.y >= top && p.y <= floor && p.x >= left && p.x <= left + W * cell) {
      drag = p.x;
      moved = false;
    }
  }
  function dragTo(p: Pt) {
    if (drag < 0 || !free()) return;
    if (!moved && Math.abs(p.x - drag) < 11) return;
    moved = true;
    const lane = Math.max(0, Math.min(W - 1, Math.floor((p.x - left) / cell)));
    for (let i = 0; i < W && x !== lane; i++) {
      const old = x;
      move(x + Math.sign(lane - x));
      if (x === old) break;
    }
  }
  function up(p: Pt) {
    if (drag < 0 || !free()) {
      cancel();
      return;
    }
    if (!moved) spin(1);
    else if (Math.floor((p.x - left) / cell) === x) shoot();
    cancel();
  }
  function dir(d: Dir) {
    if (d === "up") spin(-1);
    else if (d === "down") shoot();
    else move(x + (d === "left" ? -1 : 1));
  }
  function listen(canvas: HTMLCanvasElement | undefined, enabled: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const coords = { x: 0, y: 0 };
    const types = ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;
    function press(e: PointerEvent) {
      if (!e.isTrusted || e.pointerType !== "touch") return;
      const first = dragOwner === e.pointerId;
      if (!first && !enabled()) return;
      e.stopImmediatePropagation();
      if (e.type === "pointercancel" || e.type === "lostpointercapture") {
        if (first) cancel();
        return;
      }
      const bounds = surface.getBoundingClientRect();
      coords.x = (e.clientX - bounds.left) * 720 / bounds.width;
      coords.y = (e.clientY - bounds.top) * 1000 / bounds.height;
      if (e.type === "pointerdown") {
        notifyUserGesture();
        if (dragOwner >= 0 && coords.y > top && coords.y < floor) return;
        down(coords);
        if (drag >= 0 && dragOwner < 0) {
          dragOwner = e.pointerId;
          surface.setPointerCapture(e.pointerId);
        }
      } else if (first) {
        if (e.type === "pointermove") dragTo(coords);
        else up(coords);
      }
    }
    for (const type of types) surface.addEventListener(type, press, true);
    return () => {
      for (const type of types) surface.removeEventListener(type, press, true);
      cancel();
    };
  }
  function guide() {
    if (!free() || guideClock > 0 || shot || sweep > 0.62) return;
    const aim = node().lane;
    if (x !== aim) move(x + Math.sign(aim - x));
    if (piece[0].k !== hue() || (phase === 2 && piece.at(-1)?.k !== hue())) spin(1);
    if (x === aim && piece[0].k === hue() && (phase !== 2 || piece.at(-1)?.k === hue())) shoot();
    guideClock = 0.19;
  }
  function drawHollows(g: G, reduced: boolean) {
    const t = reduced ? 0 : time;
    for (let i = 0; i < 7; i++) {
      const n = 28 + i * 97, q = 278 + (i * 79 % 325);
      if (phase === 0) {
        line(g, n, q, n + (i % 2 ? -52 : 61), 723, "#a56c9b66", 17);
        facet(g, n, q, 14 + (i % 3) * 6, "#765286");
      } else if (phase === 1) {
        line(g, n, q, n + 69, q + 225, "#cc78644b", 24);
        oval(g, n, q + 25 + Math.sin(t * 3 + i) * 15, 6, 13, "#ffbb68");
      } else {
        facet(g, n, q + Math.cos(t * 1.8 + i) * 10, 22 + 2 * i, "#4c9aab");
        line(g, n, q, n - 26, 735, "#6bb9d44f", 6);
      }
    }
  }
  function draw(g: G, intro: boolean, done: boolean, reduced: boolean) {
    if (!piece.length) return;
    const projection = g.getTransform();
    const aspect = Math.max(0.32, Math.min(1.12,
      Math.hypot(projection.b, projection.d) / Math.max(0.001, Math.hypot(projection.a, projection.c)),
    ));
    let sky = backdrop.get(g);
    if (!sky) {
      sky = g.createLinearGradient(0, 138, 0, 988);
      sky.addColorStop(0, "#120d29");
      sky.addColorStop(0.63, "#221635");
      sky.addColorStop(1, "#071322");
      backdrop.set(g, sky);
    }
    g.fillStyle = sky;
    g.fillRect(0, 138, 720, 862);
    drawHollows(g, reduced);
    slab(g, left - 15, top - 12, W * cell + 30, H * rise + 22, dark[phase], 15);
    g.fillStyle = "#080d1a";
    g.fillRect(left, top, W * cell, H * rise);
    for (let i = 0; i <= W; i++) line(g, left + i * cell, top, left + i * cell, floor, "#d2c7ff29", i % W === 0 ? 3 : 1);
    for (let z = 0; z < 2; z++) {
      if (z < sequence || defeated) continue;
      const node = sockets[phase][z], gx = px(node.lane), gy = py(node.height);
      g.fillStyle = z === sequence ? "#f8eab42a" : "#a926632a";
      g.fillRect(gx - 34, gy - 19, 68, 38);
      g.strokeStyle = z === sequence ? "#fff1ad" : "#847699";
      g.lineWidth = z === sequence ? 3 : 2;
      g.strokeRect(gx - 33, gy - 19, 66, 38);
      if (z === sequence) {
        ring(g, gx, gy, 18 + Math.sin(time * 3) * 3, hint ? hues[hue()] : "#fff4bc", 0.76);
        for (const [lane, row] of node.starts)
          line(g, gx, gy, px(lane), py(row), "#fff2c370", 3);
      }
    }
    for (let lane = 0; lane < W; lane++) {
      const col = board[lane];
      for (let row = 0; row < col.length; row++) {
        const j = col[row];
        const f = mode === "settle" ? (fallFrom.get(j) ?? row) : row;
        const y = py(row + (f - row) * Math.max(0, cooling) / 0.27);
        cellGem(g, px(lane), y, j, aspect);
        if (wave?.removed.has(j) && !reduced) {
          const pct = Math.max(0.01, explosion / 0.48);
          ring(g, px(lane), y, 23 + 40 * (1 - pct), "#fff1c2", pct);
        }
      }
    }
    if (sweep || shot) {
      for (let lane = 0; lane < W; lane++) {
        if (sweep && ((danger | waveMask) & (1 << lane))) {
          g.fillStyle = "#ff696b32";
          g.fillRect(px(lane) - 34, phase === 1 ? py(5) - 20 : top, 68, phase === 1 ? 5 * rise : H * rise);
          line(g, px(lane) - 26, top, px(lane) + 26, top, "#ff9397", 5);
        }
        if (shot) for (let row = 0; row < H; row++) {
          if (!hot(lane, row)) continue;
          g.fillStyle = phase === 1 ? "#ff913986" : "#f9564b83";
          g.fillRect(px(lane) - 34, py(row) - 20, 68, 40);
          facet(g, px(lane), py(row), 17, "#ffae8f");
        }
      }
    }
    if ((mode === "place" || mode === "fall") && rest <= 0 && !defeated) {
      const at = mode === "fall" ? Math.max(from - flight, dropY) : y;
      const landing = board[x].length;
      for (let i = 0; i < piece.length; i++) {
        if (landing + i < H) cellGem(g, px(x), py(landing + i), piece[i], aspect, 0.25);
        cellGem(g, px(x), py(at + i), piece[i], aspect);
      }
      oval(g, px(x) - 27, py(at), 4, 7, "#fff6c3");
    }
    g.save();
    g.translate(637, 405);
    g.scale(Math.min(0.43, 0.52 * aspect), 0.51);
    drawIdol(g, reduced ? 0 : time, phase, shimmer, sweep || shot);
    g.restore();
    if (shimmer && !reduced) {
      const p = Math.min(1, shimmer);
      g.globalAlpha = p;
      ring(g, point.x, point.y, 25 + 148 * (1 - p), ink[phase], p);
      if (stageWins > phase * 2) {
        line(g, px(sockets[phase][sequence ? 0 : 1].lane), 688, 635, 434, ink[phase], 6 + p * 19);
        ring(g, 633, 409, 43 + 90 * (1 - p), "#fff3d7", p);
      }
      g.globalAlpha = 1;
    }
    if (blocked && !reduced) {
      line(g, 18, top, 18, floor, "#ff5b62", blocked * 5 + 3);
      line(g, 702, top, 702, floor, "#ff5b62", blocked * 5 + 3);
    }
    label(g, stageNames[phase], 360, 148, 25, ink[phase]);
    glass(g, 274, 167, 172, 55, "#47406c", 14);
    label(g, caption > 0 ? spokenColors[hue()] : "OÍR COLOR", 360, 194, 24, "#fff7df");
    for (let i = 0; i < 6; i++) oval(g, 360 + (i - 2.5) * 34, 244, 7, 5, i < stageWins ? ink[phase] : "#685679");
    glass(g, 23, 757, 173, 48, "#3d3857", 11);
    label(g, "RESERVA", 109, 781, 19, "#efe1ff");
    glass(g, 525, 757, 172, 48, superMove ? "#775247" : "#33374c", 11);
    label(g, superMove ? "SUPER" : guard ? "ESCUDO" : jump ? "SALTO" : "·", 611, 781, 19, "#fff6d9");
    if (held.length) {
      for (let i = 0; i < held.length; i++) facet(g, 82, 680 - i * 20, 11, hues[held[i].k]);
    }
    if (sweep || shot || message) {
      slab(g, 204, 757, 312, 47, sweep || shot ? "#702d47" : "#333251", 9);
      label(g, sweep || shot ? attackNames[phase] : message, 360, 779, 19, "#fff1d2", 300);
      if (sweep) line(g, 204, 803, 204 + 312 * sweep, 803, "#ffaba0", 3);
    }
    for (let i = 0; i < buttons.length; i++) {
      glass(g, 7 + i * 144, 823, 130, 75, i === 4 ? "#75435e" : "#343252", 14);
      label(g, buttons[i], 72 + i * 144, 859, i === 4 ? 23 : 30, "#fff6e3");
    }
    label(g, phase === 2 ? "Pon el color pedido en ambos extremos" : "Gira el color pedido hacia abajo y alinea la veta", 360, 928, 23, "#ecedff");
    if (intro || done) {
      slab(g, 18, 474, 684, 144, "#120e29ee", 15);
      label(g, done ? "¡CORONA DESTRUIDA!" : stageNames[phase], 360, 519, 38, ink[phase]);
      label(g, done ? "El camino está abierto" : idolOrders[phase], 360, 573, 23, "#fff");
    }
  }
  return {
    reset, carry, step, draw, down, move: dragTo, up, dir, listen, cancel, guide,
    act: () => spin(1),
    hint() {
      c.hintOn = c.assisted = true;
      hint = true;
      caption = 5;
    },
    takeCall() { const next = called; called = false; return next; },
    version: () => version,
    word: () => spokenColors[hue()],
    acknowledge(token: number, unavailable = false) {
      if (token !== version) return;
      pending = 0;
      if (unavailable) caption = 5;
    },
    gap: () => stageNames[phase] + " · " + (sequence + 1) + "/2",
    mark: () => point,
    debug: () => ({
      phase, sequence, stageWins, lane: node().lane, hue: hue(), word: spokenColors[hue()],
      x, y, mode, rest, shot, warning: sweep, danger, waveMask, version, caption, guard, jump, superMove,
      time, wrong, matches, deepest, mined, alarms, verified, message, defeated,
      piece: piece.map((j) => j.k), held: held.map((j) => j.k),
      board: board.map((col) => col.map((j) => ({ ...j }))),
    }),
  };
}
