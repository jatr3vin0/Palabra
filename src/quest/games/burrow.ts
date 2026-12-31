import { plinth, token } from "./relief";
import { vista, closeWalker } from "./distance";
import { across, more, stage } from "../stage";
import { art, floor } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { line, oval, ring, runner, slab, retain, walker, type G } from "./field";
import { T } from "../spoken";

export const excava: GameDef = {
  id: "excava",
  mechanic: "tunnel-pump",
  icon: "⛏️",
  name: { es: "Galerías de ámbar", en: "Amber Tunnels" },
  theme: "desert",
  goal: 8,
  howto: {
    es: "Excava, infla las criaturas, rescata al minero y vuelve al elevador.",
    en: "Dig, inflate creatures, rescue the miner and return to the lift.",
  },
  make: (c) => guided(c, "excava", () => mine(c, true)),
};
const W = 9,
  H = 9,
  S = 72,
  entry = 4,
  at = (x: number, y: number) => x + y * W;
const dirs = ["left", "up", "down", "right"],
  arrows = ["←", "↑", "↓", "→"];
const X = (pos: number) => 72 + (pos % W) * S,
  Y = (pos: number) => (stage.wide ? 257 : 316) + Math.floor(pos / W) * 61;
function adjacent(i: number, d: number) {
  if ((d === 0 && i % W === 0) || (d === 3 && i % W === W - 1) || (d === 1 && i < W) || (d === 2 && i >= W * (H - 1)))
    return -1;
  return i + [-1, -W, W, 1][d];
}
function caption(g: G, s: string, x: number, y: number, size = 24, color = "#fff1d0", width = 660) {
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
  ghost: boolean;
  fire: number;
  fill: number;
  gone: boolean;
  kind: number;
};
type Stone = { pos: number; warn: number; fall: number; gone: boolean; speed: number; combo?: number };
export function mine(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "excava", ["↑", "↓"]);
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    stages = 3 + Number(level >= 7);
  const layer = Math.min(4, Math.floor((level - 1) / 2));
  const zone = Math.min(9, level - 1);
  const terrain = ["earth","desert","meadow","brick","cave","snow","wood","metal","dungeon","lava"][zone];
  const local = ["digger1","crab","e-beetle","bat","giant1","dragonblue","digger2","giant3","horned1","dragonred"][zone];
  const oreAt=(n:number)=>(Math.floor(n/(W*3))+zone)%3;
  const shaft = vista(["mine","desert","ruins","site","cave","snow","waterworks","station","castle","volcano"][zone], "lamp", "crystal");
  const ore = ["gemgreen","rock","mushroom","brick","crystal","icerock","ropevine","e-rails","gemblue","redrock"][zone];
  const full = c.lives;
  let streak = 0, repairs = 0, lastShaft = -1, same = 0, pursuit: Beast | undefined;
  const minerals = ["#874633", "#176872", "#893e71", "#536591", "#a03e21"];
  const fault = new Uint8Array(W * H);
  let quake = 0,
    routeTo = -1;
  const ground = new Uint8Array(W * H),
    beasts: Beast[] = [],
    rocks: Stone[] = [];
  let time = 0,
    depth = 0,
    pos = entry,
    prev = entry,
    face = 2,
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
    nozzle = 0;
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
  const blocked = (i: number) => i < 0 || rocks.some((r) => !r.gone && r.pos === i);
  const safe = (i: number) => !rocks.some((a) => !a.gone && (a.fall || a.warn) && a.pos % W === i % W && a.pos < i);
  let kit: Round | undefined,
    bins: number[] = [],
    hose = 3,
    supply = 0,
    silence = 0,
    bonus = 0;
  let stride = 0.245;
  const last = { stone: 0, stepdirt: 0, stepstone: 0, creak: 0, fall: 0, popbig: 0, hydraulic: 0,
    warp: 0, sizzle: 0, fire: 0, ratchet: 0, thud: 0, drag: 0 };
  function cue(name: keyof typeof last, cell: number, vol = 0.46) {
    const now = performance.now();
    if (now < last[name]) return;
    last[name] = now + (name === "stepstone" ? 275 : 160);
    c.sfx(name, { pan: (X(cell) - 360) / 365, vol });
  }
  function warn(word: string) {
    if (radio && !kit && silence <= 0) {
      c.say(word);
      silence = 1.5;
    }
  }
  const quota = () => Math.floor((depth * c.goal) / stages);
  function stock() {
    if (c.cruising) return;
    if (!radio || c.progress >= quota()) {
      kit = undefined;
      return;
    }
    routeTo = -1;
    pursuit = undefined;
    kit = c.round(3);
    read = 3.2;
    silence = 2;
    // Keep the lift, miner and the player's feet free, including on a retry.
    bins = [0, 4, 8].map(x => {
      const rows = Math.floor(pos / W) >= 5 || !supply ? [2, 6, 7, 5] : [7, 6, 2, 5];
      for (const y of rows) {
        const cell = at(x,y);
        if (!blocked(cell) && cell !== pos && !beasts.some(b => b.pos === cell)) return cell;
      }
      return at(x, pos === at(x, 2) ? 7 : 2);
    });
    const i = kit.options.indexOf(kit.target);
    if (!kit.sides && same >= 2 && i === lastShaft) {
      const j = (i + 1 + ((depth + supply) % 2)) % 3;
      [bins[i], bins[j]] = [bins[j], bins[i]];
    }
    held = tap = -1;
  }
  function split() {
    // Loosen the supports beneath the closest rocks. Their fall still uses
    // the same warning, crush and gem physics as digging by hand.
    quake = 1.45;
    c.sfx("pop", { vol: 0.57 });
    fault.fill(0);
    let count = 0;
    const pattern = (depth + layer - 1) % 5;
    for (let d = 0; d < W && count < 2; d++)
      for (const r of rocks) {
        if (r.gone || r.fall || Math.abs((r.pos % W) - (pos % W)) !== d || count === 2) continue;
        count++;
        const col = r.pos % W;
        for (let n = r.pos + W; n < W * H; n += W) {
          const y = Math.floor(n / W);
          fault[n] = 1;
          if (pattern === 1 && col > 0) fault[n - 1] = 1;
          if (pattern === 2 && col < W - 1) fault[n + 1] = 1;
          if (pattern === 3 && y === 5) fault.fill(1, 5 * W, 6 * W);
          if (pattern === 4 && y % 2 === 0) {
            if (col > 0) fault[n - 1] = 1;
            if (col < W - 1) fault[n + 1] = 1;
          }
        }
        r.warn = Math.max(0.85, c.speed * 0.7);
      }
    for (let x = 0; x < W; x++) fault[W * Math.floor(pos / W) + x] = 1;
    for (let i = 0; i < fault.length; i++)
      if (fault[i] && !blocked(i)) {
        ground[i] = 1;
        if (i % 3 === 0) c.fx.burst(X(i), Y(i), "#ffcf65", 5);
      }
    for (const b of beasts)
      if (fault[b.pos]) {
        b.fire = 0;
        b.delay = 1.85;
      }
    blink = Math.max(blink, 1.65);
  }
  function collect() {
    const i = bins.indexOf(pos);
    if (!kit || i < 0) return;
    const w = kit.target,
      ok = kit.options[i] === w;
    c.answer(ok, X(pos), Y(pos));
    silence = 2;
    hose = ok ? hose + 2 : 3;
    if (ok) {
      const shaft = (pos % W) / 4;
      same = shaft === lastShaft ? same + 1 : 1;
      lastShaft = shaft;
      if (++streak >= 3 && repairs < 2 && c.lives < full) {
        repairs++;
        c.lives++;
        streak = 0;
        c.sfx("power");
      }
      drill = Math.max(8, drill);
      split();
    } else {
      streak = 0;
      blink = Math.max(blink, 1.3);
      c.fx.burst(X(pos), Y(pos), "#ff6529", 25);
    }
    helmet = ok ? 1 : 0;
    bonus = ok ? 1.7 : -1.7;
    kit = undefined;
    if (ok) supply++;
    else supply = 1;
  }
  function setup() {
    quake = 0;
    routeTo = -1;
    depth++;
    carrying = false;
    perfect = true;
    falls = food = drill = 0;
    gem = -1;
    bridge = at(depth % 2 ? 3 : 5, 5);
    hose = 3;
    supply = 0;
    bonus = 0;
    pursuit = undefined;
    pos = prev = entry;
    walking = 0;
    face = 2;
    tap = held = -1;
    blink = 2.7;
    helmet = 1;
    pumping = saved = false;
    hook = undefined;
    ground.fill(0);
    beasts.length = rocks.length = 0;
    const flip = (level + depth) % 2 === 0;
    const plan = (level + depth * 3) % 5;
    // Clear galleries also determine the runout of every falling stone.
    for (let y = 3; y <= 8; y++) for (let x = 0; x < W; x++) {
      const u = flip ? 8 - x : x;
      const shaft = u === 2 || u === 6, shelf = y === 4 || y === 7;
      let open = false;
      switch (zone) {
        case 0: open = u === 4 && y < 7; break;
        case 1: open = shaft; break;
        case 2: open = shelf; break;
        case 3: open = shelf || shaft; break;
        case 4: open = u === 0 || u === 8 || y === 8 || y === 3; break;
        case 5: open = u === y || u === y - 1; break;
        case 6: open = u % 3 === 1 && y < 8 || y === 8; break;
        case 7: open = y % 2 === 0 && u !== y - 2 || u === (y === 5 ? 8 : 0); break;
        case 8: open = shaft || shelf || u === y || y === 8; break;
        case 9: open = Math.abs(u - 4) <= y - 4 && y < 8 || u === 4; break;
      }
      if (open) ground[at(x, y)] = 1;
    }
    miner = at(flip ? 1 + (plan % 2) : 7 - (plan % 2), 8);
    for (let i = 0; i <= 3; i++) ground[at(4, i)] = 1;
    for (let x = 2; x <= 6; x++) ground[at(x, 2)] = 1;
    ground[miner] = 1;
    ground[miner - W] = 1;
    const n = (level === 1 ? 1 : level === 2 ? 2 : 3) + Number(level >= 3) + Number(depth === stages) + Number(level >= 8);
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
        delay: (level === 1 ? 5.2 : 1.35) + i * 0.43,
        anger: 5 + 2 * i,
        ghost: false,
        fire: 0,
        fill: 0,
        gone: false,
        kind: level < 3 ? 0 : (i + depth + level) % 3,
      });
    }
    for (const col of [1, 3, 5, 7, level >= 4 ? 4 : -1]) {
      if (col < 0 || (level === 1 && col !== 1)) continue;
      const row = col === 4 ? 4 : ground[at(col,3)] || (col + plan) % 3 === 1 ? 1 : 3;
      const cell = at(col, row);
      if (!ground[cell]) rocks.push({ pos: cell, warn: 0, fall: 0, speed: 0, gone: false });
    }
    treasure = rocks[depth % rocks.length];
    tank = beasts[0];
    stock();
  }
  setup();
  function release() {
    if (hook && !hook.gone && hook.fill > 0) {
      hook.anger = 0;
      hook.delay = 0.12;
    }
    pumping = false;
    hook = undefined;
    nozzle = 0;
  }
  function hit() {
    if (blink > 0 || away || exit || c.over) return;
    release();
    perfect = false;
    blink = 1.8;
    if (helmet) {
      helmet = 0;
      effect(c, "guard", X(pos), Y(pos));
      c.sfx("guard");
    } else {
      c.hurt(X(pos), Y(pos));
      away = 0.85;
    }
  }
  function step(d: number) {
    if (read || walking || exit || away || d < 0) return;
    face = d;
    const n = adjacent(pos, d);
    if (blocked(n)) return;
    prev = pos;
    pos = n;
    const ore=oreAt(n);
    stride = walking = ground[n] ? 0.16 : carrying ? 0.49 : drill > 0 ? 0.115 : [0.2,0.245,0.29][ore];
    if(!ground[n] && ore===2){c.fx.burst(X(n),Y(n),"#75eeff",9);if(helmet)drill=Math.min(9,drill+.32);}
    if (prev === bridge) {
      ground[prev] = 0;
      bridge = -1;
      c.sfx("plank");
      for (const b of beasts) if (b.pos === prev) b.delay = 2.5;
    }
    if (!ground[n]) c.arcadePoints(1 + Math.floor(n / (W * 3)));
    if (!ground[n]) {
      ground[n] = 1;
      cue("stepdirt", n);
      c.fx.burst(X(n), Y(n), "#df9044", 5);
    } else cue(carrying ? "drag" : "stepstone", n, 0.31);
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
  function pump(aim?: Beast) {
    if (read || away || exit) return;
    if (!kit && !aim && !beasts.length && !saved) {
      routeTo = miner;
      c.sfx("lever");
      return;
    }
    if (carrying) {
      routeTo = entry;
      c.sfx("lever");
      return;
    }
    // Snap the hose to an exposed creature when the facing tunnel is empty.
    let nearest = hose + 1;
    for (const b of beasts)
      if ((!aim || b === aim) && !b.gone && !b.ghost)
        for (let d = 0; d < 4; d++) {
          const distance = range(b.pos, d);
          if (distance && distance < nearest) {
            nearest = distance;
            face = d;
          }
        }
    held = tap = -1;
    pumping = true;
    nozzle = 0.42;
    cue("hydraulic", pos);
  }
  function capture(b: Beast, stone = false) {
    b.gone = true;
    c.arcadePoints(20 * (1 + Math.floor(b.pos / (W * 3))));
    if (!stone && b === tank) {
      hose += 2;
      warn(T.tankExc);
    }
    stone ? crushed++ : popped++;
    cue(stone ? "thud" : "popbig", b.pos, 0.61);
    c.fx.burst(X(b.pos), Y(b.pos), stone ? "#ffad55" : "#7dffe1", 19);
    if (stone) {
      helmet = 1;
      c.extraCoins++;
    }
    if (pursuit === b) pursuit = undefined;
    if (hook === b) release();
  }
  const queue = new Int16Array(W * H), first = new Int16Array(W * H);
  function path(start: number, target: number, dig: boolean) {
    if (start === target) return -1;
    queue[0] = start;
    let count = 1;
    first.fill(-1);
    first[start] = 4;
    for (let k = 0; k < count; k++)
      for (let d = 0; d < 4; d++) {
        const j = adjacent(queue[k], d);
        if (dig && start === pos && kit && bins.includes(j) && j !== target) continue;
        if (blocked(j) || first[j] !== -1 || (!dig && !ground[j]) || (dig && !safe(j) && j !== target)) continue;
        first[j] = k ? first[queue[k]] : d;
        if (j === target) return first[j];
        queue[count++] = j;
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
          cue("creak", a.pos);
        }
        a.warn -= dt;
        if (a.warn <= 0) {
          a.warn = 0;
          cue("fall", a.pos);
          a.fall = 0.01;
          if (++falls === 2) {
            food = 8;

          }
        }
      } else {
        a.speed += dt * 815;
        a.fall += dt * a.speed;
        if (a.fall > S * 0.42 && pos === under) hit();
        for (const b of beasts)
          if (!b.gone && b.pos === under && a.fall > S * 0.38) {
            capture(b, true);
            a.combo = (a.combo ?? 0) + 1;
            c.arcadePoints(50 * a.combo);
            if (a === treasure) gem = under;
          }
        if (a.fall >= S) {
          a.pos = under;
          a.fall -= S;
          const next = adjacent(under, 2);
          if (next < 0 || !ground[next] || blocked(next)) {
            a.gone = true;
            cue("stone", under);
            c.fx.burst(X(under), Y(under), "#ae7f6a", 12);
          }
        }
      }
    }
    retain(rocks, (a) => !a.gone);
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    quake = Math.max(0, quake - dt);
    time += dt;
    food -= dt;
    drill -= dt;
    if (pos === gem) {
      gem = -1;
      drill = 8;
      c.extraCoins += 3;
      c.sfx("coins");
    }
    if (food > 0 && pos === at(4, 4)) {
      food = 0;
      c.arcadePoints(200);
      helmet = 1;
      c.sfx("power");
    }
    if (carrying && pos === entry && !walking) {
      carrying = false;
      blink = 3;
      c.sfx("gate");
    }
    silence -= dt;
    bonus = Math.sign(bonus) * Math.max(0, Math.abs(bonus) - dt);
    blink -= dt;
    if (exit) {
      exit -= dt;
      if (exit <= 0) {
        exit = 0;
        if (depth === stages) c.finish(c.progress >= c.goal);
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
      const final = depth === stages && level === 10;
      const rescued = saved && !carrying && !beasts.length;
      if (!c.cruising && !kit && !bonus && c.progress < quota() && !pumping &&
          (!final || c.progress < c.goal - 1 || rescued)) {
        stock();
        return;
      }
      collect();
      if (routeTo === pos) routeTo = -1;
      if (pos === miner && !saved) {
        saved = true;
        carrying = true;
        release();
        rescues++;
        c.sfx("bell");
        helmet = 1;
      }
      if (final && rescued && c.progress >= c.goal) {
        c.fx.burst(X(entry), Y(entry), "#ffdd75", 48);
        c.sfx("boombig");
        exit = 1.7;
        return;
      }
      if (pos === entry && saved && !beasts.length && (!radio || c.progress >= quota())) {
        if (perfect) c.extraCoins += 2;
        exit = 1.7;
        c.sfx("door");
        return;
      }
      const key = dirs.findIndex((d) => c.held(d as "up" | "down" | "left" | "right"));
      // Turning and pressing the pump can land in one frame. The previous
      // direction still counts as held, even if that thumb already lifted.
      // Finish this pump unless a fresh direction explicitly cancels it in order().
      if (key >= 0 && !pumping) {
        routeTo = -1;
        pursuit = undefined;
        release();
      } else if (pursuit && !kit && !pumping && !carrying) {
        for (let i = 0; i < 4; i++)
          if (!pursuit.ghost && range(pursuit.pos, i)) {
            pump(pursuit);
            break;
          }
        if (!pumping) {
          const d = plan(pursuit.pos);
          if (d != null && d >= 4) pump();
          else tap = d ?? -1;
        }
      } else if (routeTo >= 0 && !pumping && !kit) {
        let next = path(pos, routeTo, true);
        if (next >= 0) tap = next;
      }
      if (!pumping) step(key >= 0 ? key : tap >= 0 ? tap : held);
      tap = -1;
    }
    if (level > 1 || time > 5.1) stones(dt * c.calm);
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
        if (Math.floor(hook.fill * 4) > beat) cue("ratchet", pos, 0.33);
        hook.fire = 0;
        if (hook.fill >= 1) capture(hook);
      }
    }
    for (const b of beasts) {
      if (b.gone || b === hook) continue;
      b.fill = Math.max(0, b.fill - dt * 0.46);
      b.tween = Math.max(0, b.tween - dt * 4.5);
      b.anger -= dt;
      b.delay -= dt * c.calm;
      if (b.fire > 0) {
        if (b.fire >= 0.34 && b.fire - dt < 0.34) cue("fire", b.pos);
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
          if (b.kind === 2 && !b.ghost && range(pos, dir, b.pos, 3) && b.anger <= 0) {
            cue("sizzle", b.pos);
            b.fire = 1.42;
            warn(T.mineFire);
            b.anger = 4.5;
          } else {
            b.from = b.pos;
            b.pos = adjacent(b.pos, dir);
            b.tween = 1;
            if (!ground[b.pos] && !b.ghost) { cue("warp", b.pos); warn(T.dangerGhost); }
            b.ghost = !ground[b.pos];
            if (carrying && Math.abs(X(b.pos) - X(pos)) + Math.abs(Y(b.pos) - Y(pos)) < S * 4)
              warn([T.escapeLeft, T.jetUp, T.jetDown, T.escapeRight][path(pos, b.pos, true)] ?? T.dangerGhost);
          }
        }
        b.delay = (b.ghost ? 0.96 : 0.78) - level * 0.025 - 0.032 * Math.floor(b.pos / (3 * W)) + Math.random() * 0.15;
      }
      if (b.pos === pos && b.tween < 0.45 && !b.ghost && !b.fill) hit();
    }
    retain(beasts, (b) => !b.gone);
  }
  function paint(g: G) {
    const earth = g.createLinearGradient(0, 200, 0, 910);
    earth.addColorStop(0, minerals[(layer + depth - 1) % 5]);
    earth.addColorStop(1, depth === 1 ? "#482039" : "#26284b");
    g.fillStyle = earth;
    g.fillRect(0, 0, 720, 1000);
    const painted = floor(g, terrain, stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40, { size: 330, dim: level === 1 ? 0.1 : 0.41 });
    shaft(g, 823, 208, time);
    if (painted) {
      // Mineral seams run below the tunnels. Every pocket has its own glint.
      for (let i=0;i<more(6);i++) {
        const u=across(22+i*283), v=310+(i*139)%422;
        art(g,ore,u,v,64+(i%3)*12,{alpha:.44,rot:i*.4});
        art(g,ore,u+36,v+21,38,{alpha:.55,rot:i*.4+.5});
        oval(g,u-3,v-17,2+Math.sin(time*2+i),3,"#fffac6af");
      }
      if (!stage.wide) {
        line(g,0,890,720,890,"#261a28",10);
        art(g,"minecart",231+72*Math.sin(time*.53),888,84,{at:1});
      }
    }
    for (let i = 0; !painted && i < more(130); i++) {
      const u = across(i * 293),
        v = ((i * 311) % 680) + 210;
      oval(g, u, v, 11 + (i % 6), 4, i % 2 ? "#ffb14b36" : "#180e2859");
      if (i % 7 === 3) {
        line(g, u, v, u + 12, v - 14, "#f19944", 7);
        line(g, u, v, u - 2, v - 10, "#ffe47d", 4);
      }
    }
    for(let i=0;i<ground.length;i++)if(!ground[i]){
      const ore=oreAt(i);
      plinth(g,X(i)-S*.46,Y(i)-27,S*.92,47,[0,1,4][ore],10);
      if(ore===2&&(i+zone)%3===0)token(g,46,X(i),Y(i),32,.42);
    }
    for (const size of [70, 58])
      for (let j = 0; j < ground.length; j++)
        if (ground[j]) {
          const x = X(j),
            y = Y(j),
            fill = size === 70 ? "#e0a066" : "#241a24";
          oval(g, x, y, size / 2, size / 2, fill);
          if (j % W && ground[j - 1]) slab(g, x - S, y - size / 2, S, size, fill, 0);
          if (ground[j - W]) slab(g, x - size / 2, y - 61, size, 61, fill, 0);
        }
    if (quake > 0) {
      g.save();
      g.globalAlpha = Math.min(1, quake * 1.1);
      for (let n = 0; n < fault.length; n++)
        if (fault[n]) {
          if (n >= W && fault[n - W]) line(g, X(n), Y(n), X(n), Y(n - W), "#ff8040", 13);
          if (n % W && fault[n - 1]) line(g, X(n), Y(n), X(n - 1), Y(n), "#ffd84c", 12);
          oval(g, X(n), Y(n), 10, 9, "#fff9cb");
        }
      g.restore();
    }
    if (bridge >= 0) art(g, "mkhammer", X(bridge), Y(bridge), 43);
    if (food > 0) art(g, "e-battery", X(at(4, 4)), Y(at(4, 4)), 48);
    if (gem >= 0 && !art(g, "gemblue", X(gem), Y(gem), 46)) caption(g, "💎", X(gem), Y(gem), 32);
    const open = saved && !beasts.length && (!radio || c.progress >= quota());
    if (!art(g, open ? "exitdoor" : "lockdoor", X(entry), Y(entry) + 34, 78, { at: 1 })) slab(g, X(entry) - 36, Y(entry) - 33, 72, 67, open ? "#1a996b" : "#35415c");
    else if (open) ring(g, X(entry), Y(entry), 44 + 4 * Math.sin(time * 6), "#a8ffda");
    if (!painted) caption(g, open ? "↑" : "▥", X(entry), Y(entry), 46, open ? "#a8ffda" : "#ddddfc");
    if (!kit && !exit && (carrying || !beasts.length) && !(saved && pos === entry)) {
      const aim = saved ? entry : miner;
      caption(g, saved ? "↑" : "↓", X(aim), Y(aim) + (saved ? 56 : -52) + 6 * Math.sin(time * 5), 36, "#acfcea");
    }
    if (level === 10 && depth === stages && c.progress >= c.goal - 1 && !beasts.length)
      art(g, "dragonviolet", X(entry), Y(entry) + 14 - (exit ? 190 * (1.7 - exit) : 0), 113);
    if (!saved) {
      ring(g, X(miner), Y(miner), 34 + Math.sin(time * 4) * 5, "#ffd255");
      g.save();
      g.translate(X(miner), Y(miner) + 27);
      g.scale(.78,.78);
      runner(g, 0, 0, 0, "#ffb847", { friend: true });
      g.restore();
    }
    for (const a of rocks) {
      const x = X(a.pos) + (a.warn ? Math.sin(time * 39) * 6 : 0),
        y = Y(a.pos) + (a.fall * 61) / S;
      oval(g,x,y,34,33,a.warn?"#ff8841":"#ffd481");
      if (!art(g, "boulder", x, y, 71)) {
      oval(g, x, y, 37, 34, "#2e273a");
      oval(g, x - 3, y - 3, 31, 27, "#716377");
      oval(g, x - 9, y - 13, 18, 10, "#ae9b95");
      }
      if (a.warn) {
        caption(g, "!", x, y, 35, "#fff077");
        ring(g, x, y, 38, "#ff9951", a.warn / 1.65);
      }
    }
    for (const b of beasts) {
      const x = X(b.pos) + (X(b.from) - X(b.pos)) * b.tween,
        y = Y(b.pos) + (Y(b.from) - Y(b.pos)) * b.tween;
      const color = ["#bc7bec", "#fd8e4c", "#ff4b68"][b.kind];
      if (b.fire > 0) {
        if (radio) art(g, "campfire", x, y - 36, 40);
        let j = b.pos;
        for (let n = 0; n < 3; n++) {
          const i = adjacent(j, b.dir);
          if (blocked(i) || !ground[i]) break;
          line(g, X(j), Y(j), X(i), Y(i), b.fire > 0.34 ? "#ff694d99" : "#ff9934", b.fire > 0.34 ? 6 : 32);
          j = i;
        }
      }
      g.save();
      g.translate(x, y);
      g.scale(1 + b.fill * 0.52, 1 + b.fill * 0.52);
      if (b.ghost) g.globalAlpha = 0.5;
      if (art(g, b === tank ? local : ["digger2", "digger1", "horned1"][b.kind], 0, 0, b === tank && level >= 5 ? 89 : 66, { flip: X(b.from) < X(b.pos) === false && b.tween > 0 })) {
        if (b.fill) ring(g, 0, 0, 34, "#87ffdd", b.fill);
        g.restore();
        continue;
      }
      for (let k = -1; k <= 1; k += 2) {
        oval(g, k * 17, -16, 9, 15, color);
        oval(g, k * 16, 16, 12, 9, "#101429");
      }
      oval(g, 0, 0, 29, 22, color);
      slab(g, -21, -9, 42, 16, "#2e1738", 7);
      for (const k of [-1, 1]) oval(g, 10 * k, -2, 4, 5, "white");
      if (b.fill) ring(g, 0, 0, 31, "#87ffdd", b.fill);
      g.restore();
    }
    slab(g, 0, 163, 720, 56, "#1e1631", 0);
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
      if (!kit && !carrying)
        for (const b of beasts)
          if (!b.gone) {
            ring(g, X(b.pos), Y(b.pos), 36 + Math.sin(time * 5) * 4, b === pursuit ? "#ffda67" : "#9beeff99");
            for (let d = 0; d < 4; d++)
              if (range(b.pos, d)) {
                ring(g, X(b.pos), Y(b.pos), 32 + Math.sin(time * 7) * 3, "#74fffe");
              }
          }
      if (pumping) {
        line(g, x, y, X(hook?.pos ?? j), Y(hook?.pos ?? j), "#80fff5", 10);
      }
      const size = closeWalker(x, y+32, 226, .66, kit ? bins : undefined, X, Y);
      walker(g, x, y + 32, "burrow", { size });
      if (blink > 0 || helmet) ring(g, x, y+32-size*54, size*60, blink > 0 ? "#c5fff2" : "#71c0c688");
      caption(g, arrows[face], x + [-40, 0, 0, 40][face], y + [0, -Math.max(30, size*108-17), 39, 0][face], 24, "#fffa85");
    }
    caption(g, "◆ " + depth + " / " + stages, 84, 193);
    caption(g, "◉  " + beasts.length, 244, 193);
    caption(g, carrying || open ? "↑" : saved ? "✓" : "✦", 525, 193, 34);
    caption(g, hook ? Math.floor(hook.fill * 4) + "/4" : "◎ ×" + hose, 381, 193, 23);
    if (exit) caption(g, "↑", 360, 424, 64);
    if (exit) ring(g, X(entry), Y(entry), 40 + (1.7 - exit) * 185, "#8fffea");
    if (kit)
      kit.options.forEach((w, i) => {
        const x = X(bins[i]),
          y = Y(bins[i]);
        slab(g, x - 35, y - 39, 70, 78, "#21788f", 15);
        slab(g, x - 15, y - 45, 30, 8, "#c2ffff", 3);
        c.item(g, w, kit!.mode, x, y, 98, { box: 92, hl: +(c.hintOn && w === kit!.target) });
      });
  }
  function order(d: number) {
    if (read || away || exit) return;
    release();
    tap = d;
    face = d;
  }
  navigate(
    c,
    (word) => {
      const i = kit?.options.indexOf(word) ?? -1;
      if (i >= 0) travelTo(bins[i]);
    },
    () => {
      release();
      held = tap = routeTo = -1;
      read = reading(c, 0);
    },
  );
  function pilot() {
    travelTo(kit ? bins[kit.options.indexOf(kit.target)] : -1);
  }
  function travelTo(goal: number) {
    const step = plan(goal);
    if (step != null) {
      order(step % 4);
      if (step >= 4) pump();
    }
  }
  function plan(goal: number) {
    if (read || away || exit || walking || pumping) return;
    if (goal >= 0 && goal !== pos) {
      const direct = path(pos, goal, true);
      if (direct >= 0) return direct;
    }
    let nearest = -1,
      best = Infinity;
    for (const b of beasts) {
      if (b.ghost) continue;
      for (let d = 0; d < 4; d++)
        if (!carrying && range(b.pos, d)) {
          return d + 4;
        }
      const dist = Math.abs(X(b.pos) - X(pos)) + Math.abs(Y(b.pos) - Y(pos));
      if (dist < best) {
        best = dist;
        nearest = b.pos;
      }
    }
    const target =
      goal >= 0 ? goal : carrying ? entry : nearest >= 0 && nearest !== pos ? nearest : !saved ? miner : entry;
    let d = path(pos, target, true);
    if (d < 0 || !safe(pos)) {
      for (let i = 0; i < 4; i++) {
        const n = adjacent(pos, i);
        if ((!kit || !bins.includes(n) || n === target) && !blocked(n) && safe(n) && !beasts.some((b) => b.pos === n)) {
          d = i;
          break;
        }
      }
    }
    if (d >= 0) return d;
  }
  onSurge(c, () => {
    drill = 12;
    helmet = 1;
    hose += 3;
  });
  return {
    update: tick,
    draw: paint,
    solve: pilot,
    down(p: Pt) {
      if (p.y >= 862) {
        pump();
        return;
      }
      if (!kit) {
        pursuit = undefined;
        if ((carrying || saved) && Math.hypot(p.x - X(entry), p.y - Y(entry)) < 47) {
          routeTo = entry;
          return;
        }
        if (!saved && Math.hypot(p.x - X(miner), p.y - Y(miner)) < 49) {
          routeTo = miner;
          return;
        }
        for (const b of beasts)
          if (!carrying && Math.hypot(p.x - X(b.pos) - (X(b.from)-X(b.pos))*b.tween,
            p.y - Y(b.pos) - (Y(b.from)-Y(b.pos))*b.tween) < 48) {
            pursuit = b;
            routeTo = held = tap = -1;
            return;
          }
      }
      routeTo = -1;
      const dx = p.x - X(pos),
        dy = p.y - Y(pos);
      if (Math.hypot(dx, dy) < 45) {
        pump();
        return;
      }
      held = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 3) : dy < 0 ? 1 : 2;
      order(held);
    },
    up() {
      held = -1;
    },
    dir(d: string) {
      pursuit = undefined;
      routeTo = -1;
      order(dirs.indexOf(d));
    },
    plan,
    act: pump,
    destroy: remove,
    dbg: () => ({
      read,
      pos,
      face,
      depth,
      miner,
      carrying,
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
