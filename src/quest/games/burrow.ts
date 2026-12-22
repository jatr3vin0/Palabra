import { onInterrupt } from "./interrupt";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { glass, line, oval, ring, runner, slab, retain, type G } from "./field";
import { T } from "../spoken";
import { clamp } from "../draw";

export const excava: GameDef = {
  id: "excava",
  mechanic: "tunnel-pump",
  icon: "⛏️",
  name: { es: "Galerías de ámbar", en: "Amber Tunnels" },
  theme: "desert",
  goal: 3,
  howto: {
    es: "Excava, infla las criaturas, rescata al minero y vuelve al ascensor.",
    en: "Dig, inflate creatures, rescue the miner and return to the lift.",
  },
  make: (c) => guided(c, "excava", () => mine(c, true), true),
};
const W = 9,
  H = 9,
  S = 72,
  entry = 4,
  at = (x: number, y: number) => x + y * W;
const dirs = ["left", "up", "down", "right"],
  arrows = ["←", "↑", "↓", "→"];
const topRow = 364,
  pitch = 59;
const strata = [
  ["#9b5c3b", "#522641", [12, 21, 30, 39]],
  ["#86684c", "#342d50", [25, 34, 43, 52]],
  ["#84648d", "#361f4e", [20, 29, 47, 56]],
  ["#658870", "#25443f", [38, 47, 56, 65]],
  ["#a66a55", "#3f254a", [24, 33, 42, 51]],
  ["#867264", "#403b56", [41, 50, 59, 68]],
  ["#7d6579", "#2e3654", [46, 47, 48, 49]],
  ["#487599", "#27365b", [51, 60, 69, 70]],
  ["#90536b", "#4d2c4a", [28, 37, 55, 64]],
  ["#ba6c58", "#43314b", [58, 59, 67, 68]],
] as const;
const X = (pos: number) => 72 + (pos % W) * S,
  Y = (pos: number) => topRow + Math.floor(pos / W) * pitch;
function adjacent(i: number, d: number) {
  if (
    (d === 0 && i % W === 0) ||
    (d === 3 && i % W === W - 1) ||
    (d === 1 && i < W) ||
    (d === 2 && i >= W * (H - 1))
  )
    return -1;
  return i + [-1, -W, W, 1][d];
}
function caption(
  g: G,
  s: string,
  x: number,
  y: number,
  size = 24,
  color = "#fff1d0",
  width = 660,
) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "800 " + size + "px system-ui";
  g.fillText(s, x, y, width);
}
type Beast = {
  pos: number;
  from: number;
  dir: number;
  tween: number;
  delay: number;
  anger: number;
  rage?: number;
  ghost: boolean;
  fire: number;
  fill: number;
  gone: boolean;
  kind: number;
};
type Stone = {
  pos: number;
  warn: number;
  fall: number;
  gone: boolean;
  speed: number;
  combo?: number;
};
export function mine(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    stages = 3 + Number(level >= 7);
  const [sky, shadow, shelter] = strata[Math.min(9, Math.max(0, level - 1))];
  const gradients = new WeakMap<G, CanvasGradient>();
  const ground = new Uint8Array(W * H),
    beasts: Beast[] = [],
    rocks: Stone[] = [];
  let time = 0,
    depth = 0,
    pos = entry,
    prev = entry,
    face = 2,
    stride = 1,
    manual = false,
    pressTime = 0,
    pendingFood = false,
    fruitCell = 40,
    walking = 0,
    tap = -1,
    held = -1,
    away = 0,
    blink = 0,
    helmet = 1;
  let miner = 0,
    saved = false,
    exit = 0,
    rescues = 0,
    popped = 0,
    crushed = 0,
    pumping = false,
    nozzle = 0,
    flare = 0;
  const stats = c as GameCtx & { score?: number };
  const points = (v: number) => (stats.score = (stats.score ?? 0) + v);
  let carrying = false,
    falls = 0,
    food = 0,
    gem = -1,
    bridge = -1,
    drill = 0,
    perfect = true,
    treasure: Stone | undefined,
    tank: Beast | undefined;
  let hook: Beast | undefined;
  const blocked = (i: number) =>
    i < 0 || rocks.some((r) => !r.gone && r.pos === i);
  const safe = (i: number) =>
    !rocks.some(
      (a) => !a.gone && (a.fall || a.warn) && a.pos % W === i % W && a.pos < i,
    );
  let kit: Round | undefined,
    bins: number[] = [],
    hose = 3,
    supply = 0,
    silence = 0,
    bonus = 0;
  const centers = [40, 39, 41, 31, 49];
  const layers = [T.brAbove, T.middleF, T.brBelow];
  const layer = (i: number) => Math.floor(i / (W * 3));
  let way = -1,
    stalled = 0, detour = 0, lessonAt = 0,
    seal = -1,
    sealTime = 0,
    trap = 0,
    zone = 0;
  const complete = () =>
    !radio || c.progress >= Math.ceil((depth * c.goal) / stages);
  function warn(word: string) {
    if (radio && silence <= 0) {
      c.say(word);
      silence = 1.5;
    }
  }
  function stock() {
    if (complete()) {
      kit = undefined;
      return;
    }
    kit = c.round(2);
    silence = 2;
    zone = (depth - 1 + supply) % 3;
    let row = zone === 0 ? 2 : zone === 1 ? 4 : 7;
    // Never grade a newly issued order under the player's feet.
    if (pos === at(0, row) || pos === at(8, row)) row += zone === 0 ? -1 : 1;
    c.say(layers[zone]);
    bins = [at(0, row), at(8, row)];
  }
  function collect() {
    const i = bins.indexOf(pos);
    if (!kit || i < 0) return;
    const w = kit.target,
      ok = kit.options[i] === w;
    c.answer(ok, X(pos), Y(pos), w, true);
    c.setPrompt({ es: w.es, en: w.en, emoji: w.emoji, say: w.es });
    silence = 2;
    hose = ok ? hose + 2 : 3;
    if (ok) {
      drill = Math.max(8 + zone * 2, drill);
      points((zone + 1) * 100);
      c.extraCoins += zone;
      c.fx.burst(X(pos), Y(pos), "#ffde75", 22);
      c.fx.popup(
        X(pos),
        Y(pos) - 48,
        layers[zone] + " +" + (zone + 1) * 100,
        "#ffde75",
      );
    } else blink = Math.max(blink, 2.5);
    helmet = ok ? 1 : 0;
    bonus = ok ? 1.7 : -1.7;
    kit = undefined;
    if (ok) supply++;
    else {
      way = -1;
      perfect = false;
    }
  }
  function setup() {
    depth++;
    carrying = false;
    perfect = true;
    pendingFood = manual = false;
    falls = food = drill = 0;
    gem = -1;
    way = seal = -1;
    sealTime = 0;
    bridge = at(depth % 2 ? 3 : 5, 5);
    hose = 3;
    supply = 0;
    bonus = 0;
    pos = prev = entry;
    stock();
    walking = 0;
    face = 2;
    tap = held = -1;
    blink = 2.7;
    helmet = 1;
    pumping = saved = false;
    hook = undefined;
    ground.fill(0);
    beasts.length = rocks.length = 0;
    lessonAt = time;
    stalled = detour = 0;
    for (const tile of shelter) {
      const col = tile % W, row = Math.floor(tile / W);
      // Keep the original supported rocks available in each depth.
      if (row > 3 && (row !== 4 || col !== 4))
        ground[at(depth % 2 ? col : W - 1 - col, row)] = 1;
    }
    const flip = (level + depth) % 2 === 0;
    const plan = (level + depth * 3) % 5;
    for (let j = 0; j < plan; j++) {
      const x = 1 + ((j * 3 + level + depth) % 7);
      for (let row = 4; row < 7; row++) ground[at(x, row)] = 1;
    }
    miner = at(flip ? 1 + (plan % 2) : 7 - (plan % 2), 8);
    for (let i = 0; i <= 3; i++) ground[at(4, i)] = 1;
    for (let x = 2; x <= 6; x++) ground[at(x, 2)] = 1;
    ground[miner] = 1;
    ground[miner - W] = 1;
    const n =
      3 + Number(level >= 3) + Number(depth === stages) + Number(level >= 8);
    for (let i = 0; i < n; i++) {
      const a = [1 + (plan % 2), 7 - (plan % 2), 3 + (plan % 3), 1, 7, 4][i],
        b = [4, 5, 7, 6, 3, 5][i],
        spot = at(flip ? 8 - a : a, b);
      ground[spot] = ground[spot - 1] = ground[spot + 1] = 1;
      beasts.push({
        pos: spot,
        from: spot,
        dir: 0,
        tween: 0,
        delay: 1 + i * 0.43,
        anger: 5 + 2 * i,
        ghost: false,
        fire: 0,
        fill: 0,
        gone: false,
        kind: (i + depth + level) % 3,
      });
    }
    for (const col of [1, 3, 5, 7, level >= 4 ? 4 : -1]) {
      if (col < 0) continue;
      const row = col === 4 ? 4 : (col + plan) % 3 === 1 ? 1 : 3;
      const cell = at(col, row);
      if (!ground[cell])
        rocks.push({ pos: cell, warn: 0, fall: 0, speed: 0, gone: false });
    }
    treasure = rocks[depth % rocks.length];
    tank = beasts[depth % beasts.length];
  }
  setup();
  function release() {
    if (hook && !hook.gone && hook.fill > 0) {
      hook.anger = 0;
      hook.rage = 2;
      c.sfx("bad");
      hook.delay = 0.12;
    }
    manual = false;
    pumping = false;
    hook = undefined;
    nozzle = 0;
  }
  function hit() {
    if (blink > 0 || away || exit || c.over) return;
    release();
    perfect = false;
    blink = 2.8;
    if (helmet) {
      helmet = 0;
      c.fx.burst(X(pos), Y(pos), "#fffaae", 14);
      c.sfx("bad");
    } else {
      c.hurt(X(pos), Y(pos));
      away = 0.85;
    }
  }
  function step(d: number) {
    if (walking || exit || away || d < 0) return;
    face = d;
    const n = adjacent(pos, d);
    if (blocked(n)) return;
    prev = pos;
    pos = n;
    stride = walking = ground[n]
      ? 0.16
      : carrying
        ? 0.49
        : drill > 0
          ? 0.115
          : 0.245;
    if (pos === seal) {
      seal = -1;
      sealTime = 0;
    }
    if (prev === bridge && d === 2) {
      seal = prev;
      sealTime = 5;
      c.fx.burst(X(prev), Y(prev), "#eba358", 24);
      warn(T.breakH);
      ground[prev] = 0;
      bridge = -1;
      c.sfx("pop");
      for (const b of beasts)
        if (
          !b.gone &&
          (b.pos === prev ||
            adjacent(b.pos, 2) === prev ||
            Math.abs(b.pos - prev) === 1)
        ) {
          b.delay = Math.max(b.delay, 2.5);
          b.anger = 3;
          b.fire = 0;
          trap++;
          points(175);
          c.fx.popup(X(b.pos), Y(b.pos), "+175", "#ffdd61");
        }
    }
    if (!ground[n]) points(1 + layer(n));
    if (!ground[n]) {
      ground[n] = 1;
      c.sfx("tick");
      c.fx.burst(X(n), Y(n), "#df9044", 5);
    }
  }
  function range(target: number, dir: number, origin = pos, reach = hose) {
    let p = origin;
    for (let j = 1; j <= reach; j++) {
      p = adjacent(p, dir);
      if (blocked(p) || !ground[p]) break;
      if (target === p) return j;
    }
    return 0;
  }
  function pump(touch = false) {
    if (away || exit || carrying) return;
    held = tap = -1;
    manual = touch;
    pressTime = 0;
    pumping = true;
    nozzle = 0.42;
    c.sfx("pop");
  }
  function capture(b: Beast, stone = false) {
    b.gone = true;
    points(20 * (1 + layer(b.pos)));
    if (!stone && b === tank) {
      hose += 2;
      warn(T.tankExc);
      c.fx.popup(X(b.pos), Y(b.pos) - 30, "+2 ↔", "#88fff1");
    }
    stone ? crushed++ : popped++;
    c.fx.burst(X(b.pos), Y(b.pos), stone ? "#ffad55" : "#7dffe1", 40);
    if (stone) {
      helmet = 1;
      c.extraCoins++;
    }
    c.sfx("good");
    if (hook === b) release();
  }
  const q = new Int16Array(W * H),
    first = new Int8Array(W * H);
  function path(start: number, target: number, dig: boolean) {
    if (start === target) return -1;
    let tail = 1;
    q[0] = start;
    first.fill(-1);
    first[start] = 4;
    for (let k = 0; k < tail; k++)
      for (let d = 0; d < 4; d++) {
        const j = adjacent(q[k], d);
        if (j === seal && start !== pos) continue;
        if (dig && start === pos && kit && bins.includes(j) && j !== target)
          continue;
        if (
          blocked(j) ||
          first[j] !== -1 ||
          (!dig && !ground[j]) ||
          (dig && !safe(j) && j !== target)
        )
          continue;
        first[j] = k ? first[q[k]] : d;
        if (j === target) return first[j];
        q[tail++] = j;
      }
    return -1;
  }
  function stones(dt: number) {
    for (const a of rocks) {
      if (a.gone) continue;
      const under = adjacent(a.pos, 2);
      if (!a.fall) {
        if (under < 0 || !ground[under]) continue;
        if (!a.warn) {
          a.warn = 1.65;
          if (a === treasure) warn(T.mineRock);
          c.sfx("tick");
        }
        a.warn -= dt;
        if (a.warn <= 0) {
          a.warn = 0;
          a.fall = 0.01;
          if (++falls === 2) pendingFood = true;
        }
      } else {
        a.speed += dt * 815;
        a.fall += dt * a.speed;
        if (a.fall > S * 0.42 && pos === under) hit();
        for (const b of beasts)
          if (!b.gone && b.pos === under && a.fall > S * 0.38) {
            capture(b, true);
            a.combo = (a.combo ?? 0) + 1;
            points(50 * a.combo);
            if (a === treasure) gem = under;
          }
        if (a.fall >= S) {
          a.pos = under;
          a.fall -= S;
          const next = adjacent(under, 2);
          if (next < 0 || !ground[next] || blocked(next)) {
            a.gone = true;
            c.fx.burst(X(under), Y(under), "#ae7f6a", 12);
            c.sfx("pop");
          }
        }
      }
    }
    retain(rocks, (a) => !a.gone);
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    time += dt;
    if (manual && c.speed > 0) pressTime += dt / c.speed;
    food -= dt;
    if (pendingFood && silence <= 0 && !away && !exit) {
      for (const i of centers) {
        if (i === pos || blocked(i) || !safe(i) || i === gem || i === seal)
          continue;
        fruitCell = i;
        food = 8;
        pendingFood = false;
        warn(depth % 2 ? T.carrotExc : T.tomatoExc);
        c.fx.burst(X(i), Y(i), "#ffdd77", 22);
        break;
      }
    }
    if (seal >= 0 && (sealTime -= dt) <= 0) seal = -1;
    drill -= dt;
    if (!walking && pos === gem) {
      gem = -1;
      drill = Math.max(drill, 8);
      c.fx.burst(X(pos), Y(pos), "#6efbff", 44);
      c.fx.popup(X(pos), Y(pos), "+3 ◆", "#88fff1");
      c.extraCoins += 3;
      c.sfx("good");
    }
    if (food > 0 && !walking && pos === fruitCell) {
      food = 0;
      points(200);
      c.fx.burst(X(pos), Y(pos), "#ffcd55", 48);
      c.fx.popup(X(pos), Y(pos), "+200", "#ffe383");
      helmet = 1;
      c.sfx("good");
    }
    if (carrying && pos === entry && !walking) {
      carrying = false;
      blink = 3;
      c.sfx("good");
    }
    silence -= dt;
    bonus = Math.sign(bonus) * Math.max(0, Math.abs(bonus) - dt);
    blink -= dt;
    flare -= dt;
    detour -= dt;
    if (exit) {
      exit -= dt;
      if (exit <= 0) {
        exit = 0;
        if (depth === stages) c.finish(true);
        else setup();
      }
      return;
    }
    if (away) {
      away -= dt;
      if (away <= 0) {
        away = 0;
        pos = prev = entry;
        walking = 0;
        blink = 3;
        helmet = 1;
        held = tap = -1;
      }
      return;
    }
    walking = Math.max(0, walking - dt);
    if (!walking) {
      if (!kit && !bonus && !complete()) stock();
      collect();
      if (pos === miner && !saved) {
        saved = true;
        carrying = true;
        release();
        rescues++;
        c.sfx("good");
        flare = 1.4;
        helmet = 1;
      }
      if (pos === entry && saved && !beasts.length && complete()) {
        if (perfect) c.extraCoins += 2;
        exit = 1.7;
        c.sfx("good");
        return;
      }
      const key = dirs.findIndex((d) =>
        c.held(d as "up" | "down" | "left" | "right"),
      );
      if (key >= 0) {
        release();
        way = -1;
      }
      if (way === pos) way = -1;
      if (!pumping) {
        if (way >= 0) {
          const route = path(pos, way, true);
          if (route >= 0) {
            stalled = 0;
            step(route);
          } else {
            stalled += dt;
            if (stalled > 1.30 || !rocks.some((r) => r.fall || r.warn)) {
              way = -1;
              stalled = 0;
              detour = 3.2;
              c.sfx("bad");
            }
          }
        } else step(key >= 0 ? key : tap >= 0 ? tap : held);
      }
      tap = -1;
    }
    stones(dt);
    if (pumping && !walking) {
      if (!hook) {
        let best = hose + 1;
        for (const b of beasts) {
          const d = range(b.pos, face);
          if (d && d < best && !b.ghost && !b.gone) {
            best = d;
            hook = b;
          }
        }
        if (!hook && (nozzle -= dt) <= 0) release();
      }
      if (hook) {
        const beat = Math.floor(hook.fill * 4);
        hook.fill += dt * 1.32;
        if (Math.floor(hook.fill * 4) > beat) c.sfx("tick");
        hook.fire = 0;
        if (hook.fill >= 1) capture(hook);
      }
    }
    for (const b of beasts) {
      if (b.gone || b === hook) continue;
      b.fill = Math.max(0, b.fill - dt * 0.46);
      b.tween = Math.max(0, b.tween - dt * 4.5);
      b.anger -= dt;
      if (b.rage && b.rage > 0) {
        b.rage -= dt;
        b.delay -= dt * 0.65;
      }
      b.delay -= dt;
      if (b.fire > 0) {
        b.fire -= dt;
        if (b.fire < 0.34 && range(pos, b.dir, b.pos, 3)) hit();
        continue;
      }
      if (b.delay <= 0) {
        let dir = path(b.pos, pos, false);
        if (dir < 0 && b.anger <= 0) dir = path(b.pos, pos, true);
        if (dir < 0 && b.pos !== pos) {
          for (const d of [b.dir, 3 - b.dir, 0, 1, 2, 3]) {
            const j = adjacent(b.pos, d);
            if (j >= 0 && ground[j] && !blocked(j)) {
              dir = d;
              break;
            }
          }
        }
        if (dir >= 0) {
          b.dir = dir;
          if (
            b.kind === 2 &&
            !b.ghost &&
            range(pos, dir, b.pos, 3) &&
            b.anger <= 0
          ) {
            b.fire = 1.42;
            warn(T.mineFire);
            b.anger = 4.5;
          } else {
            b.from = b.pos;
            b.pos = adjacent(b.pos, dir);
            b.tween = 1;
            if (!ground[b.pos] && !b.ghost) warn(T.dangerGhost);
            b.ghost = !ground[b.pos];
            if (
              carrying &&
              Math.abs(X(b.pos) - X(pos)) +
                (Math.abs(Y(b.pos) - Y(pos)) * S) / pitch <
                S * 4
            )
              warn(
                [T.escapeLeft, T.jetUp, T.jetDown, T.escapeRight][
                  path(pos, b.pos, true)
                ] ?? T.dangerGhost,
              );
          }
        }
        b.delay =
          (b.ghost ? 0.96 : 0.78) -
          level * 0.025 -
          0.032 * layer(b.pos) +
          Math.random() * 0.15;
      }
      if (b.pos === pos && b.tween < 0.45 && !b.ghost && !b.fill) hit();
    }
    retain(beasts, (b) => !b.gone);
  }
  function paint(g: G) {
    let earth = gradients.get(g);
    if (!earth) {
      earth = g.createLinearGradient(0, 200, 0, 910);
      earth.addColorStop(0, sky);
      earth.addColorStop(1, shadow);
      gradients.set(g, earth);
    }
    g.fillStyle = earth;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === 0 ? "#bc643c77" : i === 1 ? "#85244688" : "#24206199";
      g.fillRect(0, topRow - pitch / 2 + i * 3 * pitch, 720, 3 * pitch);
    }
    for (let i = 0; i < 130; i++) {
      const u = (i * 293) % 720,
        v = ((i * 311) % 680) + 210;
      oval(g, u, v, 11 + (i % 6), 4, i % 2 ? "#ffb14b36" : "#180e2859");
      if (i % 7 === 3) {
        line(g, u, v, u + 12, v - 14, "#f19944", 7);
        line(g, u, v, u - 2, v - 10, "#ffe47d", 4);
      }
    }
    for (let size = 62; size >= 53; size -= 9)
      for (let j = 0; j < ground.length; j++)
        if (ground[j]) {
          const x = X(j),
            y = Y(j),
            fill = size === 62 ? "#c27b4b" : "#1b172d";
          oval(g, x, y, size / 2, size / 2, fill);
          if (j % W && ground[j - 1])
            slab(g, x - S, y - size / 2, S, size, fill, 0);
          if (ground[j - W])
            slab(g, x - size / 2, y - pitch, size, pitch, fill, 0);
        }
    if (kit)
      kit.options.forEach((w, i) => {
        const x = X(bins[i]),
          y = Y(bins[i]);
        slab(g, x - 35, y - 39, 70, 78, "#21788f", 15);
        slab(g, x - 15, y - 45, 30, 8, "#c2ffff", 3);
        c.item(g, w, kit!.mode, x, y, 66, {
          hl: +(c.hintOn && w === kit!.target),
        });
      });
    if (bridge >= 0) {
      slab(g, X(bridge) - 34, Y(bridge) - 19, 68, 38, "#733a21", 8);
      caption(g, T.breakH + " ↓", X(bridge), Y(bridge), 16, "#ffdd80", 64);
    }
    if (seal >= 0) {
      for (let k = -1; k < 2; k++)
        slab(
          g,
          X(seal) - 29 + 4 * k,
          Y(seal) + k * 16 - 8,
          55,
          15,
          "#cca377",
          5,
        );
      ring(g, X(seal), Y(seal), 33, "#ffca68", sealTime / 5);
    }
    if (way >= 0)
      ring(g, X(way), Y(way), 36 + 3 * Math.sin(8 * time), "#ffe173");
    if (food > 0) {
      const x = X(fruitCell),
        y = Y(fruitCell);
      oval(g, x, y, 29, 29, "#321935");
      ring(g, x, y, 29, "#ffda63", food / 8);
      if (depth % 2) {
        for (let i = 0; i < 5; i++)
          oval(
            g,
            x - i * 4 + 8,
            y + i * 6 - 10,
            12 - i * 2,
            6,
            i % 2 ? "#ff9c27" : "#ff7c16",
          );
      } else oval(g, x, y + 4, 17, 15, "#f84533");
      for (let i = -1; i <= 1; i++)
        line(
          g,
          x + 8 * (depth % 2),
          y - 8,
          x + i * 10 + 8 * (depth % 2),
          y - 20,
          "#80ee78",
          5,
        );
      slab(g, x - 79, y + 20, 158, 26, "#25152f", 9);
      caption(
        g,
        (depth % 2 ? T.carrotExc : T.tomatoExc) + " " + Math.ceil(food),
        x,
        y + 33,
        18,
        "#ffe184",
        150,
      );
    }
    if (gem >= 0) {
      const x = X(gem),
        y = Y(gem);
      ring(g, x, y, 26 + 3 * Math.sin(time * 6), "#79ffff");
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI / 4);
      slab(g, -15, -15, 30, 30, "#18aed9", 4);
      slab(g, -14, -14, 19, 19, "#c9ffff", 3);
      g.restore();
    }
    for (let i = 0; i < 3; i++) {
      const y = Y(3 * i * W) - 31;
      slab(g, 32, y - 7, 111, 24, i === zone && kit ? "#1f7783" : "#493136", 7);
      caption(g, layers[i], 87, y + 5, 18, "#ffeab1");
    }
    const open = saved && !beasts.length && complete();
    slab(g, X(entry) - 36, Y(entry) - 33, 72, 67, open ? "#1a996b" : "#35415c");
    caption(
      g,
      open ? "↑" : "▥",
      X(entry),
      Y(entry),
      46,
      open ? "#a8ffda" : "#ddddfc",
    );
    if (!saved && !carrying) {
      ring(g, X(miner), Y(miner), 34 + Math.sin(time * 4) * 5, "#ffd255");
      g.save();
      g.translate(X(miner), Y(miner) + 27);
      g.scale(0.62, 0.62);
      runner(g, 0, 0, 0, "#ffb847");
      g.restore();
    }
    for (const a of rocks) {
      const x = X(a.pos) + (a.warn ? Math.sin(time * 39) * 6 : 0),
        y = Y(a.pos) + (a.fall * pitch) / S;
      oval(g, x, y, 37, 34, "#2e273a");
      oval(g, x - 3, y - 3, 31, 27, "#716377");
      oval(g, x - 9, y - 13, 18, 10, "#ae9b95");
      if (a === treasure) caption(g, "roca", x, y - 20, 19);
      if (a.warn) {
        caption(g, radio ? T.mineRock : "!", x, y, radio ? 21 : 35, "#fff077");
        ring(g, x, y, 38, "#ff9951", a.warn / 1.65);
      }
    }
    for (const b of beasts) {
      const x = X(b.pos) + (X(b.from) - X(b.pos)) * b.tween,
        y = Y(b.pos) + (Y(b.from) - Y(b.pos)) * b.tween;
      if (b.ghost || b === tank)
        caption(g, b.ghost ? "fantasma" : "tanque", x, y - 32, 18);
      const color = ["#bc7bec", "#fd8e4c", "#ff4b68"][b.kind];
      if (b.fire > 0) {
        if (radio) caption(g, T.mineFire, x, y - 36, 23, "#fff58a");
        let j = b.pos;
        for (let n = 0; n < 3; n++) {
          const i = adjacent(j, b.dir);
          if (blocked(i) || !ground[i]) break;
          line(
            g,
            X(j),
            Y(j),
            X(i),
            Y(i),
            b.fire > 0.34 ? "#ff694d99" : "#ff9934",
            b.fire > 0.34 ? 6 : 32,
          );
          j = i;
        }
      }
      g.save();
      g.translate(x, y);
      g.scale(1 + b.fill * 0.52, 1 + b.fill * 0.52);
      if (b.ghost) g.globalAlpha = 0.5;
      for (let k = -1; k <= 1; k += 2) {
        oval(g, k * 17, -16, 9, 15, color);
        oval(g, k * 16, 16, 12, 9, "#101429");
      }
      oval(g, 0, 0, 29, 22, color);
      slab(g, -21, -9, 42, 16, "#2e1738", 7);
      for (const k of [-1, 1]) oval(g, 10 * k, -2, 4, 5, "white");
      if (b.rage && b.rage > 0)
        ring(g, 0, 0, 32 + 3 * Math.sin(time * 17), "#ff513d");
      if (b.fill) ring(g, 0, 0, 31, "#87ffdd", b.fill);
      g.restore();
    }
    if (!away) {
      const f = Math.min(1, walking / stride),
        x = X(pos) + (X(prev) - X(pos)) * f,
        y = Y(pos) + (Y(prev) - Y(pos)) * f;
      let j = pos;
      for (let n = 0; n < hose; n++) {
        const i = adjacent(j, face);
        if (blocked(i) || !ground[i]) break;
        j = i;
      }
      if (pumping) {
        line(g, x, y, X(hook?.pos ?? j), Y(hook?.pos ?? j), "#80fff5", 10);
      }
      g.save();
      if (carrying) {
        g.save();
        g.translate(x - 19, y + 8);
        g.scale(0.39, 0.39);
        runner(g, 0, 0, 0, "#ffb847");
        g.restore();
      }
      g.translate(x, y + 24);
      g.scale(0.56, 0.56);
      runner(g, 0, 0, walking ? time : 0, "#20d3c7");
      g.restore();
      if (blink > 0 || helmet)
        ring(g, x, y, 32, blink > 0 ? "#c5fff2" : "#71c0c688");
      caption(
        g,
        arrows[face],
        x + [-30, 0, 0, 30][face],
        y + [0, -30, 30, 0][face],
        24,
        "#fffa85",
      );
    }
    slab(g, 0, 288, 720, 43, "#1e1631", 0);
    caption(g, "◆ " + depth + " / " + stages, 84, 310);
    caption(g, "◉  " + beasts.length, 244, 310);
    caption(
      g,
      detour > 0 ? "Use arrows to dig around"
        : carrying
        ? "↑   LIFT"
        : kit
          ? "Tap cargo · " + layers[zone]
          : open
            ? "↑   LIFT"
            : saved
              ? "Tap creature · Pump"
              : "Tap miner · Rescue",
      505,
      310,
      25,
      open ? "#85ffce" : "#ffdd7b",
    );
    if (time - lessonAt < 5 && !exit) {
      glass(g, 29, 232, 662, 46, "#27182cdc", 12);
      caption(g, "Tap the called supply to dig there  ·  Hold PUMP to clear the tunnel", 360, 255, 19);
    }
    slab(g, 0, 880, 720, 120, "#17132b9e", 0);
    for (let i = 0; i < 4; i++) {
      glass(
        g,
        10 + 130 * i,
        891,
        122,
        99,
        face === i ? "#176476" : "#393254",
        16,
      );
      caption(g, arrows[i], 71 + i * 130, 935, 48);
    }
    glass(g, 531, 891, 179, 99, pumping ? "#e68358" : "#ffcb64", 15);
    caption(
      g,
      carrying
        ? "↑"
        : hook
          ? Math.floor(hook.fill * 4) + " / 4"
          : drill > 0
            ? "⚡ " + Math.ceil(drill)
            : bonus < 0
              ? "⚠ −1 ⛑"
              : pumping
                ? "•••"
                : "PUMP ×" + hose,
      620,
      941,
      29,
      "#30203c",
    );
    if (exit || flare > 0) {
      slab(g, 105, 413, 510, 75, "#1a142cf0", 18);
      caption(
        g,
        exit
          ? "↑  LIFT"
          : flare > 0
            ? "↑   TO LIFT"
            : "DIG  •  RESCUE  •  RETURN",
        360,
        451,
        30,
      );
    }
  }
  function order(d: number) {
    if (away || exit) return;
    way = -1;
    release();
    tap = d;
    face = d;
  }
  function pilot() {
    if (away || exit || walking || pumping) return;
    let nearest = -1,
      best = Infinity;
    for (const b of beasts) {
      if (b.ghost) continue;
      for (let d = 0; d < 4; d++)
        if (!carrying && range(b.pos, d)) {
          face = d;
          pump();
          return;
        }
      const dist =
        Math.abs(X(b.pos) - X(pos)) + (Math.abs(Y(b.pos) - Y(pos)) * S) / pitch;
      if (dist < best) {
        best = dist;
        nearest = b.pos;
      }
    }
    const target = kit
      ? bins[kit.options.indexOf(kit.target)]
      : carrying
        ? entry
        : nearest >= 0 && nearest !== pos
          ? nearest
          : !saved
            ? miner
            : entry;
    let d = path(pos, target, true);
    if (d < 0 || !safe(pos)) {
      for (let i = 0; i < 4; i++) {
        const n = adjacent(pos, i);
        if (
          (!kit || !bins.includes(n) || n === target) &&
          !blocked(n) &&
          safe(n) &&
          !beasts.some((b) => b.pos === n)
        ) {
          d = i;
          break;
        }
      }
    }
    if (d >= 0) order(d);
  }
  onSurge(c, () => {
    drill = 12;
    helmet = 1;
    hose += 3;
  });
  const destroy = onInterrupt(() => {
    way = held = tap = -1;
    release();
  });
  return {
    destroy,
    update: tick,
    draw: paint,
    solve: pilot,
    tunnelKit: () => ({ helmet, hose }),
    down(p: Pt) {
      if (p.y < 331) return;
      way = -1;
      if (p.y < 880 && !exit && !away) {
        const tile = at(
          clamp(Math.round((p.x - 72) / S), 0, 8),
          clamp(Math.round((p.y - topRow) / pitch), 0, 8),
        );
        if (
          tile !== pos &&
          ((kit && bins.includes(tile)) ||
            (!saved && !carrying && tile === miner) ||
            tile === entry ||
            tile === gem ||
            (food > 0 && tile === fruitCell))
        ) {
          release();
          way = tile;
          stalled = detour = 0;
          held = tap = -1;
          c.sfx("flip");
          return;
        }
        if (
          !carrying &&
          beasts.some((b) => b.pos === tile && !b.ghost && !b.gone)
        ) {
          for (let d = 0; d < 4; d++)
            if (range(tile, d)) {
              face = d;
              pump(true);
              return;
            }
        }
      }
      if (p.y >= 880) {
        if (p.x >= 528) pump(true);
        else {
          held = clamp(Math.floor(p.x / 130), 0, 3);
          order(held);
        }
        return;
      }
      const dx = p.x - X(pos),
        dy = p.y - Y(pos);
      if (Math.hypot(dx, dy) < 30) {
        pump(true);
        return;
      }
      held = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 3) : dy < 0 ? 1 : 2;
      order(held);
    },
    up() {
      if (manual && pressTime >= 0.2) release();
      manual = false;
      held = -1;
    },
    dir(d: string) {
      order(dirs.indexOf(d));
    },
    act() {
      way = -1;
      pump();
    },
    hint() {
      if (kit) c.say(kit.target.es);
    },
    dbg: () => ({
      food,
      fruitCell,
      falls,
      gem,
      tank: tank?.pos,
      hook: hook?.pos,
      carrying,
      way,
      walking,
      seal,
      sealTime,
      trap,
      bridge,
      zone,
      supply,
      drill,
      pos,
      face,
      depth,
      miner,
      saved,
      hose,
      bins,
      kit,
      pumping,
      beasts,
      rocks,
      helmet,
      popped,
      crushed,
      rescues,
      time,
      ground: Array.from(ground),
    }),
  };
}
