import { notifyUserGesture } from "~/lib/voice";
import type { Dir, GameCtx, Pt } from "../engine";
import { T } from "../spoken";
import { glass, line, oval, ring, slab, type G } from "./field";
import { drawPlague } from "./plagueAssault";
import { Bottle, H, W, order, unit, wave, type Dose, type Wave } from "./wardBoard";

export type WardKit = { shield: boolean; serum: number; slow: number };
export const rencorOrders = [
  "Put the called color at the left end. Land one pill across both drains.",
  "Split the pill, then route each half into its marked drain.",
  "Hit the core in Spanish color order. Turn the last pill into the inverted inlet.",
] as const;
const rooms = ["SALA DE LAS DOSIS", "CONTENCIÓN DE ÁMBAR", "NÚCLEO DEL RENCOR"] as const;
const palette = ["#fa5b81", "#ffc64a", "#4bc8ff"] as const;
const dark = ["#472648", "#463144", "#16384f"] as const;
const notices = ["SALTO ROJO", "HORQUILLA DORADA", "FRENTE DE HIELO"] as const;
const hues = [T.gridRed, T.gridGold, T.gridBlue] as const;
const buttons = ["←", "↻", "→"] as const;
const PORTS = [
  [[1, 2, 0, 1], [5, 6, 2, 0]],
  [[2, 6, 1, 2], [1, 7, 0, 1]],
] as const;
const top = 242, left = 133, cell = 51, rise = 39, base = top + H * rise;
const roomCount = 9;
const sky = new WeakMap<G, CanvasGradient>();
const px = (x: number) => left + (x + 0.5) * cell;
const dx = [1, 0, -1, 0] as const;
const dy = [0, 1, 0, -1] as const;
type Result = "none" | "hurt" | "wrong" | "strike";

function text(g: G, s: string, x: number, y: number, size: number, color: string, max = 692) {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(s, x, y, max);
}
function endcap(g: G, x: number, y: number, color: number, aspect: number, germ = false, tick = 0) {
  g.save();
  g.translate(x, y);
  g.scale(aspect, 1);
  const ink = palette[color] ?? "#a09eba";
  if (germ) {
    for (let j = 0; j < 6; j++) {
      const angle = j * 1.0472 + tick * 0.3;
      const xx = Math.cos(angle) * 18, yy = Math.sin(angle) * 17;
      line(g, 0, 0, xx, yy, ink, 4);
      oval(g, xx, yy, 4, 3, ink);
    }
  }
  oval(g, 0, 2, 18, 16, "#070b21");
  oval(g, 0, 0, 16, 14, ink);
  oval(g, -5, -7, 7, 3, "#fcf7ff99");
  if (color === 0) oval(g, 0, 1, 4, 4, "#17223f");
  else if (color === 1) {
    g.fillStyle = "#17223f";
    g.beginPath();
    g.moveTo(0, -4);
    g.lineTo(6, 5);
    g.lineTo(-6, 5);
    g.closePath();
    g.fill();
  } else if (color === 2) slab(g, -4, -4, 8, 9, "#17223f", 1);
  if (germ) {
    line(g, -7, -4, -3, -2, "#fffbe5", 1.5);
    line(g, 7, -4, 3, -2, "#fffbe5", 1.5);
  }
  g.restore();
}

export function rencorWard(c: GameCtx) {
  const bottle = new Bottle(3, 0, 0);
  const at = { x: 360, y: 519 };
  const ids: number[] = [];
  const protection = new Set<number>();
  let phase = 0, sequence = 0, half = 0, completed = 0;
  let dose: Dose = { colors: [], spot: false, super: false };
  let spared = -1, x = 3, y = 1, rot = 0, turn = 0;
  let reserve = 0, shield = false, slow = 0, heat = 0, wiped = 0;
  let lastWave: Wave | undefined, follow = 0, power = 0;
  let t = 0, fall = 0, idle = 0, delay = 0, guideWait = 0;
  let flight = -1, from = 0, to = 0, touched = false, commit = false;
  let danger = 0, pulse = 0, hot = 0, timer = 0, attacks = 0;
  let called = false, version = 0, buffer = 0, caption = 0;
  let result: Result = "none", phaseDown = false, marker = "", rejection = 0;
  let dragging = false, anchor = -1, pointer = -1, hint = false;
  const row = (y: number) => top + ((bottle.up ? H - 1 - y : y) + 0.5) * rise;
  const free = () => flight < 0 && delay <= 0 && !phaseDown;
  const relay = () => PORTS[phase as 0 | 1][sequence];
  const lane = () => phase === 2 ? sequence === 1 ? 4 : 3 : relay()[half ? 1 : 0];
  const color = () => phase === 2 ? order[sequence] : relay()[half ? 3 : 2];

  function seedLine(x: number, color: number) {
    bottle.a[9 * W + x] = unit(color);
    bottle.a[10 * W + x] = unit(color, "germ");
    bottle.a[11 * W + x] = unit(color, "germ");
    protection.add(x);
  }
  function call() {
    version++;
    called = true;
    buffer = 1.4;
  }
  function cancel() {
    anchor = pointer = -1;
    dragging = false;
  }
  function fit(cx: number, cy: number, r: number) {
    for (let i = 0; i < dose.colors.length; i++) {
      const a = cx + dx[r] * i, b = cy + dy[r] * i;
      if (a < 0 || a >= bottle.width || b < 0 || b >= H || bottle.a[b * W + a]) return false;
    }
    return true;
  }
  function floor() {
    let at = y;
    while (fit(x, at + 1, rot)) at++;
    return at;
  }
  function load(useNew: boolean) {
    if (useNew) {
      if (phase === 2) {
        const k = color();
        dose = { colors: [k, (k + 1) % 3], spot: false, super: false };
      } else {
        const [, , first, second] = relay();
        dose = { colors: [second, first], spot: false, super: false };
      }
    }
    x = Math.floor(bottle.width / 2) - 1;
    y = 1;
    rot = 0;
    flight = -1;
    fall = idle = 0;
    touched = false;
    cancel();
    if (fit(x, y, 0)) return;
    const middle = x;
    for (let n = 1; n < bottle.width; n++) {
      if (fit(middle - n, y, 0)) { x = middle - n; return; }
      if (fit(middle + n, y, 0)) { x = middle + n; return; }
    }
    // A capped bottle loses a heart and vents only loose pill fragments.
    for (let i = 0; i < bottle.a.length; i++) {
      const a = bottle.a[i];
      if (a && i < 5 * W && (a.kind === "junk" || a.kind === "dose")) bottle.a[i] = null;
    }
    result = "hurt";
    delay = 0.75;
    marker = "¡ENTRADA OBSTRUIDA!";
    x = middle;
  }
  function reset(next: number, _seed: number, earned: boolean) {
    phase = next;
    sequence = half = 0;
    t = danger = pulse = hot = timer = attacks = power = follow = caption = 0;
    delay = 0;
    guideWait = 0.65;
    phaseDown = hint = false;
    result = "none";
    marker = "";
    spared = -1;
    lastWave = undefined;
    bottle.a.fill(null);
    bottle.width = roomCount;
    bottle.hp = bottle.max = bottle.turns = 0;
    bottle.sealed = bottle.up = false;
    protection.clear();
    if (phase === 2) {
      bottle.crown(3, 3, H - 2);
      for (let x = 2; x <= 5; x++) protection.add(x);
      for (const x of [2, 5])
        for (let r = 10; r < H; r++) bottle.a[r * W + x] = unit(-1, "wall");
      for (const lane of [0, 1, 7, 8])
        bottle.a[(H - 1) * W + lane] = unit((lane + 2) % 3, "junk");
    } else {
      for (const [a, b, u, v] of PORTS[phase]) {
        seedLine(a, u);
        seedLine(b, v);
      }
      if (phase === 1)
        for (const lane of [3, 4, 5])
          bottle.a[(8 + lane % 2) * W + lane] = unit(-1, "wall");
    }
    if (earned) slow = Math.max(slow, 3);
    load(true);
    call();
  }
  function carry(kit?: WardKit) {
    reserve = Math.max(0, Math.min(4, kit?.serum ?? 0));
    shield = kit?.shield ?? false;
    slow = Math.min(9, kit?.slow ?? 0);
  }

  function move(side: number) {
    if (!free() || !fit(x + side, y, rot)) return;
    x += side;
    idle = 0;
    touched = true;
    c.sfx("tick");
  }
  function rotate() {
    if (!free() || dose.colors.length < 2) return;
    const next = (rot + 1) % 4;
    if (fit(x, y, next)) rot = next;
    else if (fit(x - 1, y, next)) { x--; rot = next; }
    else if (fit(x + 1, y, next)) { x++; rot = next; }
    else if (y > 0 && fit(x, y - 1, next)) { y--; rot = next; }
    else return;
    idle = 0;
    touched = true;
    c.sfx("flip");
  }
  function split() {
    if (!free() || phase !== 1 || half) return;
    if (spared >= 0) {
      spared = -1;
      load(true);
      c.sfx("flip");
      return;
    }
    if (dose.colors.length !== 2) return;
    if (rot % 2) {
      marker = "NIVELA LA DOSIS ANTES DE SEPARAR";
      return;
    }
    const first = rot === 2 ? 1 : 0;
    spared = dose.colors[1 - first];
    if (rot === 2) x--;
    dose = { colors: [dose.colors[first]], spot: false, super: false };
    rot = 0;
    touched = true;
    idle = 0;
    c.sfx("flip");
  }
  function serum() {
    if (!free() || reserve < 2 || protection.has(x)) return;
    const at = bottle.top(x) * W + x;
    const j = bottle.a[at];
    if (!j || j.kind === "wall" || j.kind === "core") return;
    reserve -= 2;
    const w = wave();
    bottle.hit(at, w);
    bottle.settle(w);
    show(w, px(x), row(Math.floor(at / W)));
    slow = Math.max(slow, 4);
    marker = "SUERO · VÍA LIMPIA";
  }
  function drop(automatic = false) {
    if (!free()) return;
    commit = !automatic || touched;
    from = y;
    to = floor();
    flight = 0;
    cancel();
    c.sfx("jump");
  }
  function show(w: Wave, x: number, y: number) {
    lastWave = w;
    follow = 0.56;
    power = Math.min(1, 0.25 + w.chain * 0.34 + w.king * 0.6);
    for (const spot of w.spots) c.fx.burst(px(spot % W), row(Math.floor(spot / W)), "#e4fff8", 12);
    if (w.chain || w.king) {
      c.fx.burst(x, y, "#a2ffe0", w.king ? 76 : 59);
      c.sfx(w.king || w.chain > 1 ? "win" : "good");
    } else c.fx.burst(x, y, "#ffd197", 13);
  }
  function chargeDone(w: Wave) {
    completed++;
    reserve = Math.min(4, reserve + 1);
    heat = Math.min(5, heat + 1);
    power = 1;
    at.x = phase === 2 ? 627 : px(lane());
    at.y = phase === 2 ? 455 : row(8);
    c.fx.burst(at.x, at.y, phase === 2 ? "#97f5ff" : "#ffe598", 73);
    c.fx.burst(628, 455, "#ff9a64", 57);
    c.fx.confetti(720);
    c.sfx("win");
    if ((phase === 2 && !bottle.hp) || (phase < 2 && sequence === 1 && (phase !== 1 || half === 1))) {
      marker = phase === 2 ? "¡NÚCLEO NEUTRALIZADO!" : "¡SALA LIBERADA!";
      phaseDown = true;
      result = "strike";
      return;
    }
    if (phase === 1 && half === 0) {
      half = 1;
      const next = spared;
      spared = -1;
      dose = { colors: [next], spot: false, super: false };
      marker = "GUÍA LA SEGUNDA MITAD";
      load(false);
    } else {
      sequence++;
      half = 0;
      if (phase === 2 && sequence === 2) {
        bottle.flip();
        delay = 0.9;
        marker = "¡GRAVEDAD INVERTIDA!";
        c.fx.burst(360, 520, "#9cffff", 72);
      } else marker = phase === 2 ? "¡NUEVO COLOR DEL NÚCLEO!" : "¡VÍA DESPEJADA!";
      load(true);
    }
    delay = Math.max(delay, w.chain > 1 ? 0.6 : 0.41);
    caption = 0;
    call();
  }
  function protectedLanding() {
    for (const i of ids) if (protection.has(i % W)) return true;
    return false;
  }
  function geometry() {
    if (phase === 1) return dose.colors.length === 1 && x === lane();
    if (phase === 2 && sequence === 2) return rot % 2 === 1 && x === lane();
    if (rot % 2) return false;
    const left = Math.min(x, x + dx[rot]);
    return left === (phase === 2 ? sequence === 0 ? 2 : 4 : lane());
  }
  function facingColor() {
    if (phase === 1) return dose.colors[0];
    if (phase === 2 && sequence === 2) return dose.colors[rot === 1 ? 1 : 0];
    if (phase === 2 && sequence === 0) return dose.colors[rot === 0 ? 1 : 0];
    return dose.colors[rot === 0 ? 0 : 1];
  }
  function fillMissing() {
    if (phase === 2) return;
    for (let n = sequence; n < 2; n++) {
      const [a, b, u, v] = PORTS[phase][n];
      if (!(n === sequence && half === 1) && !bottle.a[10 * W + a]) seedLine(a, u);
      if (!bottle.a[10 * W + b]) seedLine(b, v);
    }
  }
  function lock() {
    at.x = px(x);
    at.y = row(to);
    ids.length = dose.colors.length;
    for (let i = 0; i < ids.length; i++) ids[i] = (to + i * dy[rot]) * W + x + i * dx[rot];
    const correctDock = geometry(), locked = protectedLanding();
    if (locked && (!correctDock || !commit)) {
      delay = 0.4;
      marker = commit ? phase === 1 ? "SEPARA Y BUSCA LA VÍA ABIERTA" : "ENCAJA LA DOSIS EN LA GUÍA" : "APUNTA Y SUELTA PARA TRATAR";
      c.sfx("pop");
      load(false);
      return;
    }
    if (correctDock && facingColor() !== color()) {
      rejection++;
      caption = 5;
      delay = 0.89;
      marker = "−1 ♥ · " + hues[color()];
      result = "wrong";
      c.fx.burst(at.x, at.y, "#ff4d6a", 83);
      c.sfx("bad");
      if (phase === 1 && half === 0) {
        spared = -1;
        load(true);
      } else load(false);
      call();
      return;
    }
    const w = bottle.land(ids, dose.colors, to - from, dose.colors.length === 1, dose);
    turn++;
    show(w, at.x, at.y);
    if (correctDock && (phase === 2 ? w.king > 0 : w.kills.reduce((n, k) => n + k, 0) >= (phase === 0 ? 4 : 2))) {
      chargeDone(w);
    } else {
      fillMissing();
      marker = w.chain ? "¡CADENA ×" + w.chain + "!" : "REORDENA LA DOSIS";
      load(false);
    }
  }
  function splash() {
    let taken = 0;
    for (let lane = 0; lane < bottle.width; lane++) {
      if (!(danger & (1 << lane)) || protection.has(lane)) continue;
      const pos = bottle.top(lane) - 1;
      if (pos < 5 || (flight >= 0 && lane === x)) continue;
      if (phase === 2) {
        const existing = bottle.a[(pos + 1) * W + lane];
        if (!existing || existing.kind === "wall") continue;
        existing.ice = Math.max(existing.ice, 2);
      } else bottle.a[pos * W + lane] = unit((lane + phase + attacks) % 3, "junk");
      wiped++;
      c.fx.burst(px(lane), row(pos), palette[phase], 15);
      if (++taken >= (phase === 1 ? 2 : 1)) break;
    }
  }
  function pressure(dt: number) {
    const end = phase === 0 ? 8.2 : phase === 1 ? 7.4 : 6.8;
    const lead = phase === 2 ? 2.8 : 2.35;
    timer += dt;
    if (timer < end - lead) return;
    if (timer < end) {
      if (!pulse) {
        danger = phase === 0 ? (attacks % 2 ? 0b010101010 : 0b101010101)
          : phase === 1 ? (attacks % 2 ? 0b110000011 : 0b011101110)
          : 511 ^ (3 << ((2 * attacks + 1) % 7));
        c.sfx("tick");
      }
      pulse = (timer - end + lead) / lead || 0.001;
    } else {
      hot = phase === 2 ? 1.2 : 0.93;
      attacks++;
      pulse = timer = 0;
      splash();
      c.sfx("pop");
    }
  }
  function hotAt(lane: number, at: number) {
    if (!hot || !(danger & (1 << lane))) return false;
    if (phase === 0) {
      const t = 1 - hot / 0.93;
      return Math.abs(at - (2.2 + 8.3 * t - Math.sin(t * Math.PI) * 2.4)) < 1.2;
    }
    if (phase === 1) {
      const t = 1 - hot / 0.93;
      return at >= 2 && Math.abs(at - (6.6 + (lane % 2 ? 1 : -1) * t * 4.5)) < 1.2;
    }
    const front = 11 * (1 - hot / 1.2);
    return Math.abs(at - front) < 1.15 || Math.abs(at - (front - 3.3)) < 0.9;
  }
  function collide(at: number) {
    for (let i = 0; i < dose.colors.length; i++)
      if (hotAt(x + dx[rot] * i, at + dy[rot] * i)) return true;
    return false;
  }
  function hit() {
    at.x = px(x);
    at.y = row(y);
    delay = 0.88;
    power = 0.72;
    c.fx.burst(at.x, at.y, shield ? "#91fff7" : "#ff7156", 72);
    if (shield) {
      shield = false;
      marker = "ESCUDO DE CONTENCIÓN";
      c.sfx("flip");
    } else {
      marker = "¡GOLPE DEL RENCOR!";
      result = "hurt";
      c.sfx("bad");
    }
    load(false);
  }
  function step(dt: number): Result {
    const next = result;
    result = "none";
    if (next !== "none" || phaseDown) return next;
    t += dt;
    delay = Math.max(0, delay - dt);
    follow = Math.max(0, follow - dt);
    power = Math.max(0, power - dt);
    hot = Math.max(0, hot - dt);
    slow = Math.max(0, slow - dt);
    caption = Math.max(0, caption - dt);
    guideWait -= dt;
    if (buffer > 0) {
      buffer -= dt;
      if (buffer <= 0) caption = Math.max(caption, 5);
    }
    if (delay > 0) return "none";
    pressure(dt);
    if (flight >= 0) {
      flight += dt * 36;
      if (collide(Math.min(to, from + flight))) hit();
      else if (from + flight >= to) lock();
      return "none";
    }
    if (collide(y)) {
      hit();
      return "none";
    }
    fall += dt * (1.39 + 0.17 * phase + 0.035 * heat) * (slow > 0 ? 0.68 : 1);
    if (fall >= 1) {
      fall--;
      if (fit(x, y + 1, rot)) y++;
    }
    idle = fit(x, y + 1, rot) ? 0 : idle + dt;
    if (idle >= 2.05) drop(true);
    return "none";
  }
  function down(p: Pt) {
    if (p.y >= 158 && p.y <= 222 && p.x >= 267 && p.x <= 453) {
      if (!phaseDown) {
        caption = 4;
        call();
      }
      return;
    }
    if (!free()) return;
    if (p.y >= 823 && p.y <= 905) {
      const k = Math.floor(p.x / 180);
      if (k === 0) move(-1);
      else if (k === 1) rotate();
      else if (k === 2) move(1);
      else if (k === 3) drop();
    } else if (p.y >= 755 && p.y <= 813) {
      if (p.x < 197) split();
      else if (p.x > 520) serum();
    } else if (p.x >= left && p.x < left + cell * bottle.width && p.y >= top && p.y <= base) {
      anchor = p.x;
      dragging = false;
    }
  }
  function dragTo(p: Pt) {
    if (anchor < 0 || !free() || (!dragging && Math.abs(p.x - anchor) < 11)) return;
    dragging = true;
    const want = Math.max(0, Math.min(bottle.width - 1, Math.floor((p.x - left) / cell)));
    for (let i = 0; i < bottle.width && x !== want; i++) {
      const old = x;
      move(Math.sign(want - x));
      if (x === old) break;
    }
  }
  function up(p: Pt) {
    if (anchor >= 0 && free()) {
      if (!dragging) rotate();
      else if (Math.floor((p.x - left) / cell) === x) drop();
    }
    cancel();
  }
  function dir(d: Dir) {
    if (d === "left") move(-1);
    else if (d === "right") move(1);
    else if ((!bottle.up && d === "down") || (bottle.up && d === "up")) drop();
    else rotate();
  }
  function listen(canvas: HTMLCanvasElement | undefined, enabled: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const p = { x: 0, y: 0 };
    const events = ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;
    function track(event: PointerEvent) {
      if (!event.isTrusted || event.pointerType !== "touch") return;
      const owner = pointer === event.pointerId;
      if (!owner && !enabled()) return;
      event.stopImmediatePropagation();
      if (event.type === "pointercancel" || event.type === "lostpointercapture") {
        if (owner) cancel();
        return;
      }
      const r = surface.getBoundingClientRect();
      p.x = 720 * (event.clientX - r.left) / r.width;
      p.y = 1000 * (event.clientY - r.top) / r.height;
      if (event.type === "pointerdown") {
        notifyUserGesture();
        if (pointer >= 0 && p.y > top && p.y < base) return;
        down(p);
        if (pointer < 0 && anchor >= 0) {
          pointer = event.pointerId;
          surface.setPointerCapture(pointer);
        }
      } else if (owner) {
        if (event.type === "pointermove") dragTo(p);
        else up(p);
      }
    }
    for (const event of events) surface.addEventListener(event, track, true);
    return () => {
      for (const event of events) surface.removeEventListener(event, track, true);
      cancel();
    };
  }
  function guide() {
    if (!free() || guideWait > 0 || hot || pulse > 0.65) return;
    if (phase === 1 && dose.colors.length > 1) {
      if (rot !== 2) rotate();
      else split();
    } else {
      const aimRot = phase === 0 ? 2 : phase === 1 ? 0 : [2, 0, 3][sequence];
      const aimX = phase === 0 ? lane() + 1 : phase === 1 ? lane() : sequence === 1 ? 4 : 3;
      if (rot !== aimRot) rotate();
      if (x !== aimX) move(Math.sign(aimX - x));
      if (x === aimX && rot === aimRot) drop();
    }
    guideWait = 0.2;
  }
  function drawTube(g: G, aspect: number, row: number, color: number) {
    const x = phase === 0 ? 78 : phase === 1 ? 94 : 99;
    line(g, x - 28, top + 25, x - 28, base - 11, "#8a83b642", 15);
    line(g, x - 28, base - 11, 129, base - 11, palette[color], 5);
    for (let j = 0; j < 4; j++) {
      const y = top + 70 + 106 * j;
      if (phase === 0) {
        slab(g, x - 29, y - 30, 37, 57, "#2f2a4d", 8);
        oval(g, x - 12, y - 8 + Math.sin(t * 3 + j) * 14, 6 * aspect, 6, palette[(j + row) % 3]);
      } else if (phase === 1) {
        line(g, x - 38, y - 20, x + 27, y + 12, "#e5ab5a83", 12);
        line(g, x - 38, y + 17, x + 26, y - 13, "#9d608b85", 9);
      } else {
        oval(g, x - 14, y, 19 * aspect, 32, "#213958");
        line(g, x - 13, y - 24, x - 13, y + Math.cos(t * 3 + j) * 24, "#9cf1ff", 4);
      }
    }
  }
  function draw(g: G, intro: boolean, done: boolean, reduced: boolean) {
    if (!dose.colors.length) return;
    let gradient = sky.get(g);
    if (!gradient) {
      gradient = g.createLinearGradient(0, 140, 0, 982);
      gradient.addColorStop(0, "#1a112d");
      gradient.addColorStop(0.63, "#111d38");
      gradient.addColorStop(1, "#0b122a");
      sky.set(g, gradient);
    }
    const m = g.getTransform();
    const aspect = Math.max(0.31, Math.min(1.12, Math.hypot(m.b, m.d) / Math.max(0.001, Math.hypot(m.a, m.c))));
    g.fillStyle = gradient;
    g.fillRect(0, 138, 720, 862);
    drawTube(g, aspect, sequence, phase);
    slab(g, left - 13, top - 11, bottle.width * cell + 26, H * rise + 24, dark[phase], 14);
    g.fillStyle = "#0a1229";
    g.fillRect(left, top, bottle.width * cell, H * rise);
    for (let x = 0; x <= bottle.width; x++) line(g, left + x * cell, top, left + x * cell, base, "#d3f1ff2c", x % bottle.width ? 1 : 3);
    for (let r = 1; r < H; r++) line(g, left, top + r * rise, left + cell * bottle.width, top + r * rise, "#b8d9ff16", 1);
    if (pulse || hot) {
      for (let lane = 0; lane < bottle.width; lane++) {
        if (!(danger & (1 << lane))) continue;
        if (pulse) {
          g.fillStyle = "#fb775b27";
          g.fillRect(px(lane) - 24, top, 48, H * rise);
          line(g, px(lane) - 21, bottle.up ? base : top, px(lane) + 21, bottle.up ? base : top, palette[phase], 4);
        }
        if (hot) for (let y = 0; y < H; y++) if (hotAt(lane, y)) {
          g.fillStyle = phase === 2 ? "#68deff5c" : "#f4605b78";
          g.fillRect(px(lane) - 24, row(y) - 19, 48, 38);
          endcap(g, px(lane), row(y), phase, aspect, true, t * 3);
        }
      }
    }
    for (let i = 0; i < bottle.a.length; i++) {
      const j = bottle.a[i];
      if (!j) continue;
      const x = px(i % W), y = row(Math.floor(i / W));
      if (j.kind === "wall" || j.kind === "junk") {
        slab(g, x - 21, y - 15, 42, 30, j.kind === "wall" ? "#536b88" : "#955b77", 6);
        line(g, x - 15, y - 9, x + 16, y - 9, "#ffd4ed63", 3);
      } else {
        if (j.link) {
          const horizontal = i % W < bottle.width - 1 && bottle.a[i + 1]?.link === j.link;
          const vertical = bottle.a[i + W]?.link === j.link;
          if (horizontal) line(g, x, y, x + cell, y, "#dbe9f590", 13);
          if (vertical) line(g, x, y, x, row(Math.floor(i / W) + 1), "#dbe9f590", 13);
        }
        const boss = j.kind === "core";
        endcap(g, x, y, j.k, aspect, boss || j.kind === "germ", reduced ? 0 : t);
        if (boss) ring(g, x, y, 20, "#fff1c7", 0.78);
      }
      if (j.ice) {
        slab(g, x - 20, y - 16, 40, 32, "#8df4ff52", 5);
        line(g, x - 15, y - 10, x + 16, y + 11, "#cdfdff", 2);
      }
    }
    if (follow > 0 && lastWave && !reduced)
      for (let i = 0; i < lastWave.spots.length; i++) {
        const spot = lastWave.spots[i], p = follow / 0.56;
        ring(g, px(spot % W), row(Math.floor(spot / W)), 16 + 43 * (1 - p), "#ddfff7", p);
      }
    if (free() || flight >= 0) {
      const r = flight < 0 ? y : Math.min(to, from + flight);
      const land = flight < 0 ? floor() : to;
      g.globalAlpha = 0.28;
      for (let n = 0; n < dose.colors.length; n++)
        endcap(g, px(x + n * dx[rot]), row(land + n * dy[rot]), dose.colors[n], aspect);
      g.globalAlpha = 1;
      if (dose.colors.length === 2)
        line(g, px(x), row(r), px(x + dx[rot]), row(r + dy[rot]), "#ebeffab9", 19);
      for (let n = 0; n < dose.colors.length; n++)
        endcap(g, px(x + n * dx[rot]), row(r + n * dy[rot]), dose.colors[n], aspect);
      if (phase === 1 && spared >= 0)
        endcap(g, 648, 609, spared, aspect);
    }
    const targetY = row(phase === 2 ? 9 : 8);
    const laneX = px(lane());
    g.strokeStyle = hint ? palette[color()] : "#fff3bb";
    g.lineWidth = 3;
    if (!phaseDown) {
      g.strokeRect(laneX - 24, targetY - 18, 48, 36);
      if (phase === 0) g.strokeRect(laneX + 27, targetY - 18, 48, 36);
    }
    g.save();
    g.translate(635, 450);
    g.scale(Math.min(0.4, 0.5 * aspect), 0.5);
    drawPlague(g, reduced ? 0 : t, phase, power, pulse || hot);
    g.restore();
    if (power > 0.4 && !reduced) {
      g.globalAlpha = Math.min(1, power);
      ring(g, at.x, at.y, 22 + 115 * (1 - power), "#acffeb");
      if (completed) line(g, laneX, targetY, 622, 447, "#aaffeb", power * 19 + 4);
      g.globalAlpha = 1;
    }
    text(g, rooms[phase], 360, 151, 26, palette[phase]);
    glass(g, 278, 169, 164, 53, "#3e3c63", 14);
    text(g, caption > 0 ? hues[color()] : "OÍR COLOR", 360, 196, 25, "#fff5e7");
    for (let i = 0; i < 9; i++) oval(g, 360 + (i - 4) * 25, 230, 5 * aspect, 4, i < completed ? palette[phase] : "#685b7d");
    glass(g, 15, 758, 174, 50, "#3b3652", 11);
    text(g, phase === 1 && !half ? spared >= 0 ? "REUNIR" : "SEPARAR" : bottle.up ? "INVERTIDO" : "·", 102, 782, 21, "#ffe1f6");
    glass(g, 532, 758, 174, 50, reserve >= 2 ? "#4d495c" : "#343a56", 11);
    text(g, reserve ? "SUERO " + reserve : shield ? "ESCUDO" : "·", 620, 782, 22, "#baffe9");
    if (pulse || hot || marker) {
      slab(g, 194, 757, 332, 50, pulse || hot ? "#632d49" : "#303e56", 9);
      text(g, pulse || hot ? notices[phase] : marker, 360, 780, 19, "#fff1e5", 318);
      if (pulse) line(g, 194, 806, 194 + 332 * pulse, 806, "#ff9d9e", 3);
    }
    for (let i = 0; i < 4; i++) {
      glass(g, 8 + i * 180, 825, 164, 75, i === 3 ? "#7a4662" : "#34345a", 14);
      text(g, i < 3 ? buttons[i] : bottle.up ? "▲ SOLTAR" : "▼ SOLTAR", 90 + i * 180, 861, i === 3 ? 26 : 32, "#fff8ea");
    }
    text(g, phase === 0 ? "Color pedido a la izquierda · une las dos vías"
      : phase === 1 ? "Separa · cada mitad tiene su vía"
      : bottle.up ? "Gira el color hacia el núcleo invertido" : "Caída directa · alinea el color con el núcleo",
      360, 934, 22, "#e4f1ff");
    if (intro || done) {
      slab(g, 17, 465, 686, 143, "#110f29ed", 15);
      text(g, done ? "¡NÚCLEO NEUTRALIZADO!" : rooms[phase], 360, 513, 37, palette[phase]);
      text(g, done ? "La sala queda en paz" : rencorOrders[phase], 360, 562, 23, "#fff");
    }
  }
  return {
    reset, carry, step, draw, down, move: dragTo, up, dir, listen, cancel, guide,
    act: () => drop(),
    hint() {
      c.hintOn = c.assisted = true;
      caption = 5;
      hint = true;
    },
    takeCall() { const next = called; called = false; return next; },
    version: () => version,
    word: () => hues[color()],
    acknowledge(token: number, unavailable = false) {
      if (token !== version) return;
      buffer = 0;
      if (unavailable) caption = 5;
    },
    gap: () => rooms[phase] + " · " + (phase === 2 ? bottle.hp + " HP" : (sequence + 1) + "/2"),
    mark: () => at,
    debug: () => ({
      phase, sequence, half, completed, lane: lane(), hue: color(), word: hues[color()],
      colors: dose.colors.slice(), spared, x, y, rot, flight, drop: floor(), shield, reserve,
      delay, hot, pulse, danger, attacks, wiped, turn, remaining: bottle.remaining(),
      hp: bottle.hp, up: bottle.up, rejection, version, caption, marker, phaseDown,
      lesions: lastWave?.kills, chain: lastWave?.chain,
      cells: bottle.a.map((j) => j ? { ...j } : null),
    }),
  };
}
