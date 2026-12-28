// CONTRACT fixed: [] swappable: [three energy wells]
import { art, scene } from "./paint";
import { first, stage } from "../stage";
import { navigate, chosen } from "./listening";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { controls } from "./padStart";
import { clamp } from "../draw";
import { line, oval, ring, slab, retain, type G } from "./field";
export const neon: GameDef = {
  id: "neon",
  mechanic: "twin-stick",
  name: { es: "Enjambre de Neón", en: "Neon Swarm" },
  icon: "💠",
  theme: "night",
  goal: 8,
  howto: {
    es: "Dispara al núcleo nombrado. Sobrevive y escapa por el portal.",
    en: "Hit the named core. Survive and escape through the portal.",
  },
  make: (c) => guided(c, "neon", () => swarm(c, true)),
};
type Foe = Pt & { tag?: Round["target"]; kind: number; hp: number; age: number };
type Pulse = Pt & { vx: number; vy: number };
function msg(g: G, t: string, x: number, y: number, size = 27, col = "#e7ffff") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function swarm(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const region = Math.min(9, level - 1);
  const terrain = ["cyber", "lagoon", "peaks", "ruins", "lab", "cave", "volcano", "waterworks", "space", "station"][
    region
  ];
  // Alternating long and short legs let the pilot cut across an incoming pack.
  const route = [
    [0, 2, 4, 6],
    [1, 5, 3, 7],
    [0, 3, 6, 1, 4, 7, 2, 5],
    [0, 4, 2, 6, 3, 7],
    [7, 1, 5, 3, 0, 4],
    [2, 5, 0, 3, 6, 1, 4, 7],
    [0, 5, 2, 7, 4, 1, 6, 3],
    [7, 3, 5, 1, 6, 2, 4, 0],
    [1, 4, 7, 2, 6, 3, 0, 5],
    [2, 6, 0, 4, 7, 3, 5, 1],
  ][region];
  const anchors = [
    [112, 267],
    [360, 259],
    [608, 267],
    [602, 453],
    [608, 638],
    [360, 641],
    [112, 638],
    [118, 453],
  ];
  const emitter = [
    "e-bulb",
    "gemblue",
    "icerock",
    "gemgreen",
    "e-battery",
    "crystal",
    "redrock",
    "bolt",
    "gemviolet",
    "e-battery",
  ][region];
  const swarmArt = [
    "germpurple",
    "jellyfish",
    "bat",
    "e-beetle",
    "robot1",
    "e-ghost",
    "r-sparkbomb",
    "crab",
    "alien2a",
    "robotguard",
  ][region];
  const common = ["germpurple", "germyellow", "jellyfish", "germgreen", "germblue"];
  const relay = { x: 360, y: 450 };
  // Bad links heat the cable. Completing a route cools it, even in armor.
  let heat = 0;
  function protection() {
    const hud = (c as GameCtx & { hud?: () => { shield: number; revive: number } }).hud?.();
    return c.lives + (hud?.shield ?? 0) + (hud?.revive ?? 0);
  }
  let legs = 0,
    cursor = 0,
    pulseTime = 0,
    recoil = 0,
    autoFly = false,
    tracking = false,
    impactX = 0,
    impactY = 0,
    retreat = 0,
    charged = 0;
  const point = { x: 0, y: 0 };
  const guardian = level === 5 || level >= 10;
  const heard = new Map<string, number>();
  function cue(name: Parameters<GameCtx["sfx"]>[0], X: number, vol = 0.45) {
    const now = performance.now();
    if (now - (heard.get(name) ?? -Infinity) < 135) return;
    heard.set(name, now);
    c.sfx(name, { vol, pan: clamp((X - 360) / (360 - stage.l), -1, 1) });
  }
  const impacts = ["pop", "squish", "boom", "glass", "whip"] as const;
  const foes: Foe[] = [],
    shots: Pulse[] = [];
  let x = 360,
    y = 454,
    t = 0,
    spawnT = 0.2,
    id = 0,
    mx = 0,
    my = 0,
    dx = 0,
    dy = 0,
    fire = 0,
    immune = 0,
    charges = 2,
    burst = 0,
    score = 0,
    mult = 1,
    kills = 0,
    dead = 0,
    won = false;
  const gems: (Pt & { ttl: number; bonus: boolean })[] = [],
    strength = [1, 1, 1];
  let restored = 0,
    returnTime = 0,
    named = 0,
    unlocked = !radio,
    ripple = 0,
    rx = 0,
    ry = 0,
    combo = 0,
    magnet = 0;
  function gemsTick(dt: number) {
    ripple = Math.max(0, ripple - dt);
    returnTime -= dt;
    magnet -= dt;
    for (const gem of gems) {
      gem.ttl -= dt;
      const d = Math.hypot(x - gem.x, y - gem.y);
      if (d < (magnet > 0 ? 208 : 77)) {
        gem.x += (x - gem.x) * dt * 7;
        gem.y += (y - gem.y) * dt * 7;
      }
      if (d > 35) continue;
      gem.ttl = 0;
      combo++;
      if (combo % 7 === 0) magnet = 3;
      if (gem.bonus && returnTime > 0) {
        mult = Math.max(mult, restored);
        returnTime = 0;
      }
      mult = Math.min(50, mult + (gem.bonus ? 2 : 1));

      score += mult * 12;
      cue(combo % 7 === 0 ? "power" : gem.bonus ? "coin" : "flip", gem.x, 0.36);
    }
    retain(gems, (a) => a.ttl > 0);
    if (!call) return;
    for (let i = 0; i < wells.length; i++) {
      const a = wells[i],
        weight = strength[i];
      const h = Math.hypot(a.x - x, a.y - y);
      if (chosen(c) && h < 189) {
        x += (a.x - x) * dt * 0.25 * weight;
        y += (a.y - y) * dt * 0.25 * weight;
      }
      for (const p of shots)
        if (Math.hypot(p.x - a.x, p.y - a.y) < 235) {
          p.vx += (a.x - p.x) * dt * 2 * weight;
          p.vy += (a.y - p.y) * dt * 2 * weight;
        }
      for (const f of foes)
        if (f.age > 0 && Math.hypot(f.x - a.x, f.y - a.y) < 150) {
          f.x += (a.x - f.x) * dt * 0.42 * weight;
          f.y += (a.y - f.y) * dt * 0.42 * weight;
        }
    }
  }
  const sector = Math.min(4, Math.floor((level - 1) / 2));
  const neon = ["#44ffdc", "#ff8cea", "#febe53", "#84aaff", "#f7ff67"][sector];
  function relayPosition() {
    const a = anchors[route[cursor]];
    relay.x = a[0] + (level >= 6 ? Math.cos(t * 2.2) * 32 : 0);
    relay.y = a[1] + (level >= 8 ? Math.sin(t * 2.4) * 26 : 0);
  }
  function startCircuit() {
    legs = level === 2 ? 5 : level <= 4 ? 4 : 3;
    cursor = (cursor + 1) % route.length;
    relayPosition();
    if (Math.hypot(relay.x - x, relay.y - y) < 180) {
      cursor = (cursor + 1) % route.length;
      relayPosition();
    }
    electric = magnet = 2.8;
    immune = 1.6;
    cue("jump", x, 0.5);
    for (let j = 0; j < 2 + sector; j++) spawn((j + named) % 2);
  }
  function link() {
    if (!legs) return;
    relayPosition();
    if (Math.hypot(relay.x - x, relay.y - y) > 54) return;
    charged++;
    legs--;
    autoFly = false;
    mx = my = 0;
    pulseTime = 0.52;
    impactX = relay.x;
    impactY = relay.y;
    recoil = 0.05;
    rx = relay.x;
    ry = relay.y;
    ripple = 0.4;
    score += mult * 65;
    cue(legs ? "flip" : "power", relay.x, 0.55);
    c.fx.burst(relay.x, relay.y, neon, legs ? 14 : 30);
    electric = magnet = 2.1;
    for (const f of foes) arc(f);
    if (legs) {
      cursor = (cursor + 1) % route.length;
      relayPosition();
      spawn((named + legs) % 3);
    } else {
      if (heat > 0) {
        heat = Math.max(0, heat - 10);
        cue("glass", relay.x, 0.35);
      }
      next = t + 0.6;
      if (guardian) {
        cue("metal", 360);
        c.fx.burst(360, 448, neon, 24);
      }
    }
  }
  const gate = { x: level % 2 ? 610 : 110, y: 279 };
  // Sample by distance so a quick dash still leaves a continuous live wire.
  const wire = Array.from({ length: 64 }, () => ({ x, y }));
  let head = 0,
    length = 1,
    electric = 0,
    lock = -1,
    dwell = 0,
    exit = 0,
    overload = 0;
  function trace() {
    const end = wire[head];
    if (Math.hypot(x - end.x, y - end.y) < 11) return;
    head = (head + 1) % wire.length;
    wire[head].x = x;
    wire[head].y = y;
    length = Math.min(length + 1, wire.length);
  }
  function arc(f: Foe) {
    if (electric <= 0 || f.age < 0 || f.hp <= 0) return;
    for (let i = 0; i < length; i++) {
      const a = wire[(head + 64 - i) % 64];
      if ((a.x - f.x) ** 2 + (a.y - f.y) ** 2 > 42 ** 2) continue;
      f.hp = 0;
      score += mult * 90;
      kills++;
      cue("zapbig", f.x);
      c.fx.burst(f.x, f.y, neon, 14);
      gems.push({ x: f.x, y: f.y, ttl: 5, bonus: true });
      break;
    }
  }
  function pad(i: number, u: number, v: number) {
    const d = Math.max(1, Math.hypot(u, v));
    if (i === 0) {
      mx = u / d;
      my = v / d;
    } else {
      dx = u / d;
      dy = v / d;
    }
  }
  function panic() {
    if (dead || c.over) return;
    if (!charges) {
      cue("switch", x, 0.3);
      c.fx.burst(x, y, "#ff8075", 8);
      return;
    }
    charges--;
    burst = 0.6;
    immune = 2;
    cue("jump", x, 0.55);
    for (const f of foes) if (Math.hypot(x - f.x, y - f.y) < 310) f.hp = 0;
  }

  const remove = controls(c, "neon", ["↑", "↓"]);
  let beam = 0,
    selected = -1;
  let limit = 25;
  function spawn(kind: number) {
    const side = (id * 7 + level) % 4,
      q = (id * 139 + level * 29) % 493;
    id++;
    if (sector >= 1 && id % 4 === 0) kind = 3;
    if (sector >= 2 && id % 6 === 0) kind = 2;
    if (sector >= 3 && id % 3 === 0) kind = 4;

    foes.push({
      kind,

      hp: kind === 2 ? 4 : 1,
      x: side === 0 ? stage.l + 32 : side === 1 ? stage.r - 32 : stage.l + 96 + (q * (stage.r - stage.l)) / 720,
      y: side === 2 ? 225 : side === 3 ? 695 : 211 + q,
      age: -Math.max(0.85, 0.7 * c.speed),
    });
  }
  const wells = [0, 1, 2].map((i) => ({ x: 129 + 231 * i, y: 445 + 132 * Math.sin(level * 1.4 + i * 2.09) }));
  let call: Round | undefined,
    next = 1.65,
    warm = 0;
  // A well can supply two successful links in a row. It stays depleted
  // through misses until the player connects somewhere else.
  let lastLink = -1, linksHere = 0;
  function siphon(dt: number) {
    if (!radio) return;
    if (!c.cruising && !call && !legs && t >= next && c.progress < c.goal) {
      call = c.round(3);
      if (linksHere >= 2 && call.options[lastLink] === call.target) {
        // Move pictures before drawing. Keep the same word, alternatives,
        // hit testing, steering and scoring for the whole life of this call.
        const other = (lastLink + 1 + Math.floor(Math.random() * 2)) % 3;
        const cards = call.options;
        [cards[lastLink], cards[other]] = [cards[other], cards[lastLink]];
      }
      autoFly = false;
      shots.length = 0;
      warm = 4;
      lock = -1;
      dwell = 0;
      mx = my = 0;
      for (let i = 0; i < 3; i++) {
        const v = wells[i];
        v.x = 129 + 231 * i;
        v.y =
          level % 2 ? 447 + 135 * Math.sin(level * 1.4 + i * 2.09 + named * 0.96) : 445 + (((i + named) % 3) - 1) * 133;
        if (Math.hypot(v.x - x, v.y - y) < 111) v.y = y < 449 ? 588 : 308;
      }
    }
    if (!call) return;
    warm = Math.max(0, warm - dt / c.speed);
    const choice = chosen(c);
    const i = wells.findIndex(
      (w, k) => (!choice || call!.options[k] === choice) && Math.hypot(w.x - x, w.y - y) < (choice ? 65 : 38),
    );
    if (lock !== i) {
      lock = i;
      dwell = 0;
    }
    // An explicit tap connects immediately. Crossing a node while steering
    // is safe until the pilot stays in its socket long enough to connect.
    if (!choice && (dwell += dt) < 0.5) return;
    if (i >= 0) {
      const u = wells[i];
      const ok = call.target === call.options[i];
      selected = i;
      beam = 0.45;
      const before = protection();
      c.answer(ok, u.x, u.y);
      c.setPrompt({ say: "", sub: ok ? "⚡" : "↶" });
      mx = my = 0;
      call = undefined;
      warm = 0;
      next = t + 1.35;
      if (ok) {
        linksHere = lastLink === i ? linksHere + 1 : 1;
        lastLink = i;
        named++;
        unlocked = c.progress >= c.goal;
        strength[i] = 1;
        charges = Math.min(6, charges + 2);
        electric = 2.7 + Math.min(1.5, mult * 0.09);
        magnet = electric;
        burst = 0.6;
        for (const f of foes) arc(f);
        if (c.combo > 0 && c.combo % 4 === 0 && c.lives < 3) {
          c.lives++;
          cue("sparkle", x);
          c.fx.burst(x, y, "#6cff91", 30);
        }
        if (unlocked) {
          electric = 5;
          immune = 5;
          cue("open", gate.x);
          if (guardian) {
            retreat = 1.2;
            cue("thunder", 360);
            c.fx.burst(360, 448, neon, 65);
          }
          recoil = 0.075;
          foes.length = shots.length = 0;
        } else startCircuit();

        score += 500;
      } else {
        if (protection() < before) {
          heat += 40;
          charges = 0;
          recoil = 0.06;
          cue("fire", x);
          if (heat >= 100 && !c.over) {
            for (let j = 0; j < length; j += 6) c.fx.burst(wire[j].x, wire[j].y, "#ff7631", 12);
            cue("boombig", x);
            c.finish(false);
          }
        }
        overload = 0.8;
        electric = 0;
        immune = 1.4;
        length = 1;
        mult = 1;
        c.fx.burst(x, y, "#ff446f", 36);
        strength[i] = Math.min(2.4, strength[i] + 0.45);
        spawn(0);
        spawn(1);
        spawn(0);
      }
      return;
    }
  }
  function tick(dt: number) {
    if (recoil > 0) {
      recoil -= dt / c.speed;
      return;
    }
    retreat = Math.max(0, retreat - dt);
    pulseTime = Math.max(0, pulseTime - dt);
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) {
        x = 360;
        y = 451;
        head = 0;
        length = 1;
        wire[0].x = x;
        wire[0].y = y;
        mx = my = 0;
        immune = 2.5;
        for (const f of foes) if (Math.hypot(x - f.x, y - f.y) < 146) f.hp = 0;
      }
      return;
    }
    if (exit > 0) {
      exit -= dt;
      if (exit <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    t += dt;
    electric -= dt;
    overload -= dt;
    fire -= dt;
    spawnT -= dt;
    siphon(dt);
    gemsTick(dt);
    beam -= dt;
    immune = Math.max(0, immune - dt);
    burst = Math.max(0, burst - dt);
    if (unlocked && !retreat && Math.hypot(x - gate.x, y - gate.y) < 51) {
      won = true;
      exit = 0.85;
      cue("warp", gate.x, 0.7);
      c.fx.burst(gate.x, gate.y, neon, 56);
      foes.length = shots.length = 0;
      return;
    }
    if (call || unlocked || !legs) limit = 25;
    else limit -= dt;
    if (limit <= 0) {
      limit = 25;
      c.hurt(x, y);
      return;
    }
    if (!unlocked && spawnT <= 0) {
      spawnT = 0.94 - 0.17 * Math.min(2, Math.floor(t / 15)) - level * 0.015;
      spawn(t > 13 && id % 9 === 0 ? 2 : id % 3 === 2 ? 1 : 0);
      if (t > 30 || sector === 4) spawn(1);
      if (sector === 4 && id % 4 === 0) spawn(3);
    }
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    const norm = Math.hypot(u, v);
    if (norm) tracking = autoFly = false;
    if (autoFly && !call) {
      const dest = unlocked ? gate : tracking && legs ? relay : point;
      pad(0, dest.x - x, dest.y - y);
      if (Math.hypot(dest.x - x, dest.y - y) < 9) {
        autoFly = false;
        mx = my = 0;
      }
    }
    const dash = !!chosen(c) || (unlocked && (!!mx || !!my));
    const speed = dash ? 990 : electric > 0 ? 382 : 305;
    x += (norm && !dash ? u / norm : mx) * dt * speed;
    y += (norm && !dash ? v / norm : my) * dt * speed;
    trace();
    link();
    let distToThreat = Infinity;
    for (const f of foes) {
      const d = Math.hypot(f.x - x, f.y - y);
      if (f.age >= 0 && d < distToThreat) {
        distToThreat = d;
        pad(1, f.x - x, f.y - y);
      }
    }
    if (fire <= 0 && distToThreat < Infinity) {
      shots.push({ x, y, vx: dx * 783, vy: dy * 783 });
      fire = electric > 0 ? 0.078 : 0.136;
      cue("tick", x, 0.3);
    }
    for (const s of shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      // A well absorbs incoming fire. The discharge hits nearby drones,
      // never the picture or the learner's score.
      if (call)
        for (const p of wells) {
          if (Math.hypot(p.x - s.x, p.y - s.y) > 68) continue;
          s.x = stage.l - 200;
          ripple = 0.32;
          rx = p.x;
          ry = p.y;
          for (const f of foes)
            if (f.hp > 0 && f.age >= 0 && Math.hypot(f.x - p.x, f.y - p.y) < 112) {
              if (--f.hp === 0) {
                cue(impacts[f.kind], f.x);
                c.fx.burst(f.x, f.y, "#ff71dc", 7);
              } else cue("metal", f.x, 0.32);
            }
          break;
        }
    }
    for (const f of foes) {
      f.age += dt;
      if (f.age < 0 || f.hp <= 0) continue;
      if (f.age < dt && f.kind === 4) cue("swoop", f.x, 0.35);
      arc(f);
      if (!f.hp) continue;
      const dist = Math.max(1, Math.hypot(f.x - x, f.y - y)),
        nx = (x - f.x) / dist,
        ny = (y - f.y) / dist;
      if (f.kind === 2) {
        if (!call && !(autoFly && tracking) && dist < 254) {
          x -= nx * dt * 97;
          y -= ny * dt * 97;
        }
      } else {
        const speed = f.kind === 4 ? (f.age % 2 < 0.58 ? 330 : 35) : 96 + level * 3 + t * 0.94,
          side = f.kind === 3 ? Math.cos(f.age * 2) * 174 : f.kind === 1 ? Math.sin(f.age * 5) * 132 : 0;
        f.x = clamp(f.x + dt * (nx * speed - ny * side), stage.l + 19, stage.r - 19);
        f.y = clamp(f.y + dt * (ny * speed + nx * side), 211, 705);
      }
      for (const s of shots)
        if (s.x >= stage.l && Math.hypot(s.x - f.x, s.y - f.y) < (f.kind === 2 ? 38 : 25)) {
          s.x = stage.l - 200;
          f.hp--;
          cue(f.hp ? "metal" : impacts[f.kind], f.x, f.hp ? 0.32 : 0.5);
          if (!f.hp) {
            score += mult * 40;
            ripple = 0.55;
            rx = f.x;
            ry = f.y;
            const good = f.kind === 2;
            for (let j = 0; j < (good ? 3 : 1); j++)
              gems.push({ x: f.x + Math.sin(j * 2) * 19, y: f.y + Math.cos(j * 2) * 18, ttl: 5, bonus: good });
            if (good && shots.length >= 3) score += mult * 85;
            kills++;
            c.fx.burst(f.x, f.y, "#ff71dc", 7);
            break;
          }
        }
      if (
        f.hp &&
        dist < (f.kind === 2 ? 51 : 35) &&
        !immune &&
        (!call || ((norm || mx || my) && !chosen(c))) &&
        t >= 5 &&
        warm <= 0
      ) {
        f.hp = 0;
        restored = Math.ceil(mult / 2);
        returnTime = 6;
        mult = 0;
        combo = 0;
        magnet = 0;
        dead = 1.06;
        c.hurt(x, y);
        return;
      }
    }
    x = clamp(x, stage.l + 24, stage.r - 24);
    y = clamp(y, 224, 691);
    retain(foes, (f) => f.hp > 0);
    retain(shots, (s) => s.x >= stage.l && s.x <= stage.r && s.y >= 196 && s.y < 720);
  }
  function update(dt: number) {
    const n = Math.ceil(dt * c.speed * 86);
    for (let i = 0; i < n && !c.over; i++) tick((c.speed * dt) / n);
  }
  function solve() {
    if (c.over || dead) return;
    let near = Infinity;
    let u = 360 + 221 * Math.cos(t * 0.94) - x,
      v = 452 + 155 * Math.sin(t * 0.94) - y;
    for (const f of foes) {
      const d = Math.hypot(x - f.x, y - f.y);
      if (d < near && f.age > -0.14) {
        near = d;
      }
      if (d < 138) {
        u += 1.75 * (x - f.x);
        v += 1.75 * (y - f.y);
      }
    }
    if (legs) {
      u = relay.x - x;
      v = relay.y - y;
    }
    if (unlocked) {
      u = gate.x - x;
      v = gate.y - y;
    }
    if (near < 92 && !immune) panic();
    pad(0, u, v);
    if (call) {
      const p = wells[call.options.indexOf(call.target)];
      pad(0, p.x - x, p.y - y);
    }
  }
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    immune = Math.max(immune, 0.25);
    const dx = wells[i].x - x,
      dy = wells[i].y - y;
    const d = Math.hypot(dx, dy);
    mx = d > 8 ? dx / d : 0;
    my = d > 8 ? dy / d : 0;
  });
  function draw(g: G) {
    g.fillStyle = "#090d25";
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, terrain, 0, { bottom: 1000 });
    g.fillStyle = "#050a2a76";
    g.fillRect(stage.l, 0, stage.r - stage.l, 1000);
    for (let u = first(48); u <= stage.r; u += 48) line(g, u, 202, u, 722, painted ? "#7a86ff2e" : "#222344", 2);
    for (let i = 0; i < 12; i++) line(g, 0, 202 + i * 47, 720, 202 + i * 47, painted ? "#7a86ff2e" : "#222344", 2);
    if (ripple > 0)
      for (let j = 0; j < 12; j++) {
        const b = 202 + 47 * j;
        for (let a = first(48); a < stage.r; a += 48) {
          const d = Math.hypot(a - rx, b - ry);
          line(g, a, b, a + 48, b + ripple * 33 * Math.sin(d * 0.035 + ripple * 11), "#6155b766", 3);
        }
      }
    if (guardian && !unlocked && !call) {
      const u = 360 + Math.sin(t * 2) * 36;
      art(g, level === 5 ? "robotguard" : "bossalien", u, 448, 140, { rot: Math.sin(t * 4) * 0.09, alpha: 0.84 });
      ring(g, u, 448, 92, neon, 1 - c.progress / c.goal);
    }
    if (call)
      for (let i = 0; i < 3; i++)
        ring(g, wells[i].x, wells[i].y, strength[i] * (37 + 9 * Math.sin(t * 6)), "#5dd9ff77");
    for (const a of gems)
      if (!art(g, a.bonus ? "star" : "gemgreen", a.x, a.y, a.bonus ? 34 : 24))
        oval(g, a.x, a.y, 7, 8, a.bonus ? "#ffd450" : "#49ffad");
    if (magnet > 0) ring(g, x, y, 61, "#6fffa6");
    if (unlocked) {
      for (let j = 0; j < 5; j++) {
        const radius = (j * 18 + t * 100 + exit * 330) % 90;
        ring(g, gate.x, gate.y, radius, neon, 0.82);
      }
      line(g, x, y, gate.x, gate.y, "#83ffaf88", 6);
      msg(g, "◎", gate.x, gate.y, 60);
      if (won) {
        for (let i = 0; i < 6; i++) ring(g, gate.x, gate.y, (0.86 - exit) * 850 + i * 27, i % 2 ? neon : "#fff");
      }
    }
    g.save();
    g.lineJoin = "round";
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, y);
    for (let i = 0; i < length; i++) {
      const a = wire[(head + 64 - i) % 64];
      g.lineTo(a.x, a.y);
    }
    g.strokeStyle = overload > 0 ? "#ff435a" : neon;
    g.globalAlpha = electric > 0 ? 0.56 : 0.3;
    g.lineWidth = electric > 0 ? 45 : 18;
    g.stroke();
    g.globalAlpha = 1;
    g.lineWidth = electric > 0 ? 17 : 5;
    g.stroke();
    if (electric > 0) {
      g.strokeStyle = "#fff";
      g.lineWidth = 5;
      g.stroke();
    }
    g.restore();
    for (const f of foes) {
      const col = ["#ff557f", "#fdca48", "#ad79ff", "#8dffa8", "#ff4623"][f.kind];

      if (f.age < 0) {
        ring(g, f.x, f.y, 26, col, 1 + f.age);
        continue;
      }
      g.save();
      g.translate(f.x, f.y);
      if (
        art(g, f.kind === 0 ? swarmArt : common[f.kind], 0, 0, f.kind === 2 ? 74 : 56, {
          rot: Math.sin(f.age * 5) * 0.2,
        })
      ) {
        if (f.kind === 4) ring(g, 0, 0, 36, col, (f.age % 2) / 2);
        g.restore();
        continue;
      }
      g.rotate(f.age * 2);
      if (f.kind === 2) {
        ring(g, 0, 0, 31, col);
        ring(g, 0, 0, 17, col);
        ring(g, 0, 0, 49, "#9777ff55");
      } else {
        oval(g, 0, 0, 23, 23, col + "48");
        oval(g, 0, 0, 8, 8, "#fff");
        if (f.kind === 4) ring(g, 0, 0, 33, col, (f.age % 2) / 2);
        g.strokeStyle = col;
        g.lineWidth = 6;
        g.strokeRect(-15, -15, 30, 30);
        if (f.kind === 1) line(g, -13, -13, 13, 13, col, 5);
      }
      g.restore();
    }

    for (const s of shots) line(g, s.x, s.y, s.x - s.vx * 0.028, s.y - s.vy * 0.028, "#7fffe3", 7);
    if (pulseTime > 0 && !call) {
      ring(g, impactX, impactY, 26 + (0.52 - pulseTime) * 218, neon);
      if (!legs && guardian) line(g, impactX, impactY, 360, 448, neon, pulseTime * 41);
    }
    if (retreat > 0) {
      const size = retreat / 1.2;
      line(g, x, y, 360, 448, neon, 16 * size);
      art(g, level === 5 ? "robotguard" : "bossalien", 360, 448, 190 * size, { rot: (1 - size) * 6 });
      ring(g, 360, 448, 60 + (1 - size) * 340, "#ffe991");
    }
    if (legs) {
      const h = relay.x,
        k = relay.y;
      line(g, x, y, h, k, neon + "86", 6);
      for (let j = 0; j < 3; j++) {
        const a = (t * 0.65 + j / 3) % 1;
        oval(g, x + (h - x) * a, y + (k - y) * a, 7, 7, "#ffffff");
      }
      ring(g, h, k, 57 + 5 * Math.sin(t * 6), neon);
      art(g, emitter, h, k, 80, { rot: Math.sin(t * 4) * 0.16 });
      for (let i = 0; i < legs; i++) oval(g, h + (i - (legs - 1) / 2) * 19, k + 71, 6, 6, neon);
    }
    if (!dead && !won) {
      if (call)
        for (const w of wells) {
          const d = Math.hypot(w.x - x, w.y - y);
          if (d > 96) {
            const a = 0.15 + 0.55 * ((c.t * 1.3) % 1);
            line(g, x, y, w.x, w.y, neon + "42", 4);
            oval(g, x + (w.x - x) * a, y + (w.y - y) * a, 6, 6, neon);
          }
        }
      ring(g, x, y, 37, neon, 0.8);

      if (immune) ring(g, x, y, 32, "#b7ffcd");
      if (burst) ring(g, x, y, 310 * (1 - burst / 0.6), "#8afcff");
      if (!art(g, "shiphero", x, y, 78, { rot: Math.atan2(dx, -dy) })) {
        oval(g, x, y, 21, 21, "#56f4ff");
        oval(g, x, y, 13, 13, "#153568");
        line(g, x, y, x + dx * 35, y + dy * 35, "#fff", 9);
      }
    }
    if (beam > 0) {
      const p = wells[selected];
      line(g, x, y, p.x, p.y, "#e6ffff", 16);
      ring(g, p.x, p.y, 180 * (1 - beam / 0.45), "#fff");
    }
    if (call)
      call.options.forEach((w, i) => {
        const p = wells[i];
        ring(g, p.x, p.y, 70, neon);
        if (lock === i) ring(g, p.x, p.y, 76, "#fff", Math.min(1, dwell / 0.5));
        c.item(g, w, call!.mode, p.x, p.y, 110, { hl: +(c.hintOn && w === call!.target) });
      });
    msg(g, "◆ " + named + "/" + c.goal, 95, 186, 23);
    if (legs && limit < 8) msg(g, Math.ceil(limit) + " s", 360, 186, 26, "#ff9563");
    msg(g, score + " ×" + mult, 592, 186, 23);
    if (!painted) slab(g, 0, 729, 720, 271, "#0e1733");
    else {
      g.fillStyle = "#0b1030a8";
      g.fillRect(stage.l - 20, 729, stage.r - stage.l + 40, 320);
    }
    for (let i = 0; i < 6; i++) oval(g, 290 + 28 * i, 766, 9, 9, i < charges ? neon : "#314068");
    if (electric > 0) line(g, 249, 735, 249 + Math.min(222, electric * 80), 735, neon, 9);
    if (heat > 0) {
      art(g, "r-sparkbomb", 139, 758, 50);
      ring(g, 139, 758, 31, "#ff633c", Math.min(1, heat / 100));
      if (heat >= 60 && !call) ring(g, x, y, 48 + 3 * Math.sin(t * 7), "#ff643c", heat / 100);
    }
  }
  onSurge(c, () => {
    charges = Math.min(7, charges + 2);
    panic();
  });
  return {
    draw,
    update,
    solve,
    act: panic,
    destroy: remove,
    dir(d: "up" | "down" | "left" | "right") {
      mx = my = 0;
      autoFly = false;
      if (c.held(d)) return;
      x = clamp(x + (d === "left" ? -12 : d === "right" ? 12 : 0), stage.l + 24, stage.r - 24);
      y = clamp(y + (d === "up" ? -12 : d === "down" ? 12 : 0), 224, 691);
    },
    down(p: Pt) {
      if (unlocked) {
        autoFly = true;
        pad(0, gate.x - x, gate.y - y);
        return;
      }
      if (p.y >= 729) panic();
      else {
        autoFly = !call;
        tracking = !!legs && Math.hypot(p.x - relay.x, p.y - relay.y) < 96;
        point.x = p.x;
        point.y = p.y;
        pad(0, p.x - x, p.y - y);
      }
    },
    move(p: Pt) {
      if (c.ptr.down) {
        tracking = !!legs && Math.hypot(p.x - relay.x, p.y - relay.y) < 96;
        point.x = p.x;
        point.y = p.y;
        pad(0, p.x - x, p.y - y);
      }
    },
    up() {
      if (unlocked || autoFly) return;
      mx = my = 0;
    },
    dbg: () => ({
      x,
      wells,
      relay: legs ? relay : undefined,
      charged,
      heat,
      gate,
      warm,
      live: !!call,
      immune,
      targets: foes,
      y,
      dx,
      dy,
      mx,
      my,
      t,
      kills,
      mult,
      named,
      unlocked,
      magnet,
      gems: gems.length,
      charges,
      dead,
      won,
      foes: foes.length,
    }),
  };
}
