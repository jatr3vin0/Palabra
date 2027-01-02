// CONTRACT fixed: [] swappable: [shelter beacons and rescue routes]
import { art, floor, scene } from "./paint";
import { POSES } from "../hero";
import { across, more, stage } from "../stage";
import { chosen, navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import { axes } from "./thumbs";
import type { GameCtx, GameDef, Pt, Round } from "../engine";

import { clamp, rowCard } from "../draw";
import { glass, line, oval, ring, slab, retain, runner, type G } from "./field";
import { sprite } from "./squadron";

export const defensor: GameDef = {
  id: "defensor",
  mechanic: "defender",
  icon: "🛡️",
  theme: "sunset",
  goal: 8,
  name: { es: "Defensor del Valle", en: "Valley Defender" },
  howto: {
    es: "Vuela bajo y lleva viajeros al refugio indicado.",
    en: "Fly low and deliver travelers to the named shelter.",
  },
  make: (c) => guided(c, "defensor", () => patrol(c, true)),
};
type Traveller = {
  x: number;
  y: number;
  v: number;
  status: "waiting" | "ground" | "lifted" | "fall" | "aboard" | "safe" | "lost";
};
type Raider = {
  x: number;
  y: number;
  phase: number;
  cool: number;
  hp?: number;

  pod?: boolean;
  hunter?: boolean;
  swarm?: boolean;
  mode: "seeking" | "lifting" | "rogue" | "scout";
  passenger: Traveller;
  dead: boolean;
};
type Ray = { x: number; y: number; dx: number; dy: number; enemy: boolean; life: number };
function text(g: G, str: string, x: number, y: number, size = 25, ink = "#fff", width = 645) {
  g.fillStyle = ink;
  g.font = "800 " + size + "px system-ui";
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillText(str, x, y, width);
}
export function patrol(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const [skyline, soilName, depot, craft] = [
    ["sunset", "meadow", "keep", "hoverer"],
    ["r28", "earth", "r-windmill", "beeplane"],
    ["volcano", "cave", "gate", "dragonred"],
    ["r14", "river", "r-hiddenhouse", "wasp1"],
    ["lagoon", "desert", "e-hut", "alien1a"],
    ["snow", "snow", "r-house", "dragonblue"],
    ["space", "metal", "r-moongate", "alien2a"],
    ["cyber", "asphalt", "r-lockgate", "robot2"],
    ["peaks", "clouds", "pbcastle", "dragonviolet"],
    ["r39", "marble", "r-sungate", "alien3a"],
  ][level - 1];
  const relay = level === 2 || level === 4 || level >= 6;
  const weaving = level >= 3;
  const flagship = level === 5 ? "warship" : level === 10 ? "mothship1" : "";
  const strikes = [0, 0, 0];
  const savedHere = [0, 0, 0];
  const maxLives = c.lives;
  let repair = 0, recoil = 0, discharge = 0, wrongPort = -1, burn = 0;
  let convoy = 0, salvo = 0, lift = 0;
  const width = 2100 + level * 110,
    total = c.goal + 3,
    needed = c.goal;
  const remove = controls(c, "defensor", ["↑", "↓"]);
  const wrap = (v: number) => ((v % width) + width) % width;
  const diff = (a: number, b: number) => wrap(a - b + width / 2) - width / 2;
  const base = width / 2;
  // Relay valleys have a short haul and a long haul, reversed at the falls.
  const near = level === 4 || level === 8 ? .39 : .27;
  const hubs = relay ? [base - width * near, base, base + width * (.66 - near)] : [base - width / 3, base, base + width / 3];
  let dispatch: Round | undefined,
    lastPort = -1,
    bonus = 0,
    landing = 0;
  const nearest = () => hubs.reduce((a, h, i) => (Math.abs(diff(h, x)) < Math.abs(diff(hubs[a], x)) ? i : a), 0);
  const destination = () => (dispatch ? dispatch.options.indexOf(dispatch.target) : nearest());
  const land = (X: number) => {
    const a = X * 2 * Math.PI / width;
    return 787 + (level === 6 || level === 8 ? 39 * Math.cos(5 * a) : 46 * Math.cos(3 * a))
      + (level >= 3 ? 17 : 8) * Math.cos((level + 4) * a);
  };
  const people: Traveller[] = [],
    raiders: Raider[] = [],
    rays: Ray[] = [];
  let x = base,
    y = 535,
    vx = 0,
    vy = 0,
    face = 1,
    aimX = 0,
    aimY = 0,
    fire = 0,
    time = 0,
    inv = level === 1 ? 5 : 1.6,
    shield = 2,
    burst = radio ? 0 : 2,
    burstFX = 0,
    respawn = 0;
  let wave = 1,
    spawn = level === 1 ? 3.1 : 1.6,
    sent = 0,
    pause = 0,
    score = 0,
    saved = 0,
    lost = 0,
    win = 0,
    flash = 0;
  let ship: HTMLCanvasElement | undefined;
  const valley = Math.min(4, Math.floor((level - 1) / 2));
  const light = ["#ffc284", "#f98174", "#8fe0ff", "#e19cff", "#75ffc3"][valley];
  let rescue: Traveller | undefined,
    chase: Raider | undefined,
    routeIndex = -1,
    escort = 0,
    parade = 0,
    queued = false;
  const sx = (X: number) => 360 + diff(X, x);
  for (let i = 0; i < total; i++) {
    const X = wrap(base + (i % 2 ? -1 : 1) * (210 + ((Math.floor(i / 2) * width) / (total + 1)) * 0.84));
    people.push({ x: X, y: land(X) - 26, v: 0, status: i < 2 ? "ground" : "waiting" });
  }
  const carrying = () => people.some((p) => p.status === "aboard");
  const waveSize = () => 2 + wave + Math.floor(level / 5);
  const waves = 3 + Number(level >= 6);
  let jump = 0,
    recharge = 0,
    alarm = 0,
    intercepts = 0,
    chain = 0,
    catches = 0;
  let deadline = 52, steering = false;
  const heard = new Map<string, number>();
  function cue(name: Parameters<GameCtx["sfx"]>[0], X: number, vol = 0.45) {
    const now = performance.now();
    if (now - (heard.get(name) ?? -Infinity) < 135) return;
    heard.set(name, now);
    c.sfx(name, { pan: clamp(diff(X, x) / 360, -1, 1), vol });
  }
  function warp() {
    if (respawn > 0 || jump > 0 || recharge > 0 || win || c.over || !radio) return;
    cue("warp", x);
    jump = 0.75;
    aimX = 0;
    vx = 0;
  }
  function travel(dt: number) {
    recharge -= dt;
    if (jump <= 0) return;
    jump -= dt;
    if (jump <= 0) {
      const port = nearest();
      x = hubs[(port + face + 3) % 3];
      y = 511;
      vx = vy = 0;
      inv = 2;
      recharge = 8;
      c.sfx("flip");
    }
  }
  function deploy() {
    const p = people.find(
      (p) => p.status === "ground" && !raiders.some((a) => !a.dead && a.passenger === p && a.mode === "seeking"),
    );
    const hunt = p && sent % 3 !== 2;
    const target = p ?? people[0];
    raiders.push({
      x: wrap((hunt ? target.x : x) + (sent % 2 ? -1 : 1) * (hunt ? 151 : 430)),
      y: 342,
      phase: 0,
      cool: level === 1 ? 3 : 1.8,
      mode: hunt ? "seeking" : "scout",
      passenger: target,
      pod: !hunt && radio,

      dead: false,
    });
    cue(hunt ? "swoop" : "jet", raiders[raiders.length - 1].x);
    sent++;
    spawn = Math.max(2.6, 5.3 - level * 0.12 - wave * 0.26);
  }
  function fall(p: Traveller) {
    cue("fall", p.x);
    p.status = "fall";
    p.v = 5;
  }
  function intercept(a: Raider) {
    if (a.dead) return;
    a.dead = true;
    cue(a.swarm ? "popbig" : a.hunter || a.mode === "rogue" ? "boombig" : a.pod ? "shatter" : "boom", a.x, 0.65);
    if (a.pod) {
      const good = chain >= 2;
      if (good) {
        score += 450;
        c.fx.burst(sx(a.x), a.y, "#90ffcc", 28);
      } else
        for (let i = 0; i < 5; i++)
          raiders.push({
            mode: "scout",
            swarm: true,
            x: wrap(a.x + 89 * Math.cos(i * 1.257)),
            y: a.y + 84 * Math.sin(i * 1.257),
            phase: i * 1.26,
            cool: 3.1,
            dead: false,
            passenger: a.passenger,
          });
    }
    score += 120;
    c.fx.burst(sx(a.x), a.y, "#ffb03e", 12);
    if (a.mode === "lifting") fall(a.passenger);
  }
  function pulse() {
    if (respawn > 0 || win || c.over) return;
    if (!burst) {
      queued = true;
      c.sfx("tick");
      c.fx.burst(360, y, "#acefff", 8);
      return;
    }
    queued = false;
    burst--;
    burstFX = 0.54;
    c.sfx("jump");
    for (const a of raiders)
      if (Math.abs(diff(a.x, x)) < 398) {
        a.pod = false;
        intercept(a);
      }
    rays.length = 0;
  }
  // Shots wear down the shield. Ramming a raider costs a heart at once.
  function damage(ram = false) {
    if (inv > 0 || respawn > 0 || c.over || (dispatch && (landing > 0 || !steering))) return;
    chain = 0;
    inv = 1.5;
    flash = 0.23;
    if (shield && !ram) {
      shield--;
      effect(c, "guard", 360, y);
      return;
    }
    // Keep a current passenger and their word together across a hit.
    // A collision costs a heart, never a fresh question on pickup.
    if (dispatch) {
      steering = false;
      landing = 4;
    }
    routeIndex = -1;
    escort = 0;
    if (!dispatch) for (const p of people) if (p.status === "aboard") {
      p.x = x;
      p.y = y;
      fall(p);
    }
    c.hurt(360, y);
    respawn = 1.2;
    c.fx.burst(360, y, "#ff8953", 22);
  }
  function fly(dx: number, dy: number) {
    aimX = clamp(dx, -1, 1);
    aimY = clamp(dy, -1, 1);
    if (Math.abs(aimX) > 0.09) face = Math.sign(aimX);
  }
  let touchStart: Pt | undefined,
    pointer: Pt | undefined,
    releaseAt = 0;
  function stick(p: Pt) {
    // Keep the craft above the thumb in open sky. Taper the offset near
    // the valley floor so the lowest rescues do not require steering
    // inside the warp and pulse strip.
    const offset = 52 * clamp((790 - p.y) / 100, 0, 1);
    fly(((p.x - 360) * axes(c).wide) / 128, (p.y - offset - y) / 106);
  }
  function route(dt: number) {
    const dx = axes(c).x || +c.held("right") - +c.held("left"),
      dy = axes(c).y || +c.held("down") - +c.held("up");
    if (dispatch && (dx || dy || pointer)) steering = true;
    if (pointer) stick(pointer);
    if (releaseAt && time >= releaseAt) {
      releaseAt = 0;
      fly(0, 0);
    }
    if (dx || dy) {
      rescue = chase = undefined;
      routeIndex = -1;
      fly(dx, dy);
    } else if (dispatch && routeIndex >= 0) {
      const delta = diff(hubs[routeIndex], x);
      fly((delta - vx * 0.15) / 96, ((Math.abs(delta) < 126 ? land(hubs[routeIndex]) - 57 : 532) - y) / 66);
      inv = Math.max(inv, 0.15);
    } else if (rescue) {
      const delta = diff(rescue.x, x);
      if (rescue.status === "lost" || rescue.status === "safe" || rescue.status === "aboard") {
        rescue = undefined;
        fly(0, 0);
      } else fly((delta - vx * 0.1) / 76, (rescue.y - y - (rescue.status === "lifted" ? 50 : 9)) / 60);
    } else if (chase) {
      if (chase.dead) {
        chase = undefined;
        fly(0, 0);
      } else {
        const d = diff(chase.x, x);
        fly((d - vx * 0.1) / 112, (chase.y - y) / 70);
      }
    }
    vx += (aimX * 392 - vx) * Math.min(1, dt * 8);
    vy += (aimY * 342 - vy) * Math.min(1, dt * 12);
    if (dx || dy) aimX = aimY = 0;
    x = wrap(x + vx * dt);
    y = clamp(y + vy * dt, 332, land(x) - 24);
    // Dispatch occupies the high corridor. Leave the badges clear even
    // while the player is still flying with the second thumb.
    if (dispatch) {
      // Lift away from a shelter before accepting its landing. Otherwise
      // a passenger picked up on the pad could strand a stationary pilot.
      if (lift > 0) {
        lift = Math.max(0, lift - dt);
        y += (555 - y) * Math.min(1, dt * 16);
        vy = 0;
      }
      y = clamp(y, 552, Math.min(729, land(x) - 24));
    }
    if (fire <= 0 && (!dispatch || y >= 552)) {
      cue(escort > 0 ? "zapbig" : "zap", x, 0.3);
      fire = escort > 0 ? 0.128 : 0.18;
      if (escort > 0)
        for (let j = -1; j <= 1; j += 2)
          rays.push({ x: wrap(x - face * 67), y: y + j * 44, dx: face * 840, dy: j * 45, enemy: false, life: 0.63 });
      if (escort > 0 && convoy === 1)
        rays.push({ x: wrap(x - 40 * face), y, dx: -face * 725, dy: 0, enemy: false, life: .48 });
      if (escort > 0 && convoy === 2)
        for (const side of [-1, 1]) rays.push({ x, y, dx: face * 740, dy: side * 205, enemy: false, life: .6 });
      rays.push({ x: wrap(x + 34 * face), y, dx: face * 836, dy: 0, enemy: false, life: 0.59 });
    }
  }
  function attack(a: Raider, dt: number) {
    a.phase += dt;
    a.cool -= dt;
    const p = a.passenger;
    if (a.mode === "seeking" && p.status !== "ground") a.mode = "scout";
    if (a.mode === "seeking") {
      a.x = wrap(a.x + clamp(diff(p.x, a.x), -dt * 102, dt * 102));
      a.y += (69 + level * 3) * dt;
      if (weaving) a.x = wrap(a.x + dt * 78 * Math.sin(a.phase * 3.5));
      if (level === 6 || level >= 9) a.y += dt * 42 * Math.sin(a.phase * 4);
      if (a.y >= p.y - 55) {
        a.mode = "lifting";
        p.status = "lifted";
        cue("hydraulic", a.x);
      }
    } else if (a.mode === "lifting") {
      a.y -= dt * (50 + level * 2);
      if (valley >= 2) a.x = wrap(a.x + dt * 64 * Math.sin(a.phase * 2));
      p.y = a.y + 53;
      p.x = a.x;
      if (a.y <= 308) {
        p.status = "lost";
        lost++;
        a.mode = "rogue";
        a.hp = 4;

        a.phase = 0;
        c.sfx("bad");
      }
    } else {
      const gap = diff(x, a.x),
        speed = a.hunter ? 290 : a.swarm ? 221 : a.mode === "rogue" ? 221 : 136;
      a.x = wrap(a.x + clamp(gap, -speed * dt, speed * dt));
      a.y += clamp(y - a.y, -dt * 87, dt * 87) + Math.sin(a.phase * 3) * dt * 71;
      if (a.hunter) a.y += Math.sin(a.phase * 8) * dt * 236;
      if (a.swarm && a.phase > 11) {
        a.dead = true;
        return;
      }
      a.y = clamp(a.y, 326, land(a.x) - 60);
    }
    const gap = diff(x, a.x);
    // An offscreen raider cannot arrive with an already expired tell.
    if (Math.abs(gap) >= 342) a.cool = Math.max(.9, a.cool);
    if (a.cool <= 0 && Math.abs(gap) < 342) {
      cue("whip", a.x, 0.38);
      const angle = Math.atan2(y - a.y, gap);
      a.cool = a.hunter ? 1.8 : 3.8 - level * 0.13;
      rays.push({ x: a.x, y: a.y, dx: Math.cos(angle) * 168, dy: Math.sin(angle) * 168, enemy: true, life: 3.5 });
      if (valley >= 3 && a.mode === "scout")
        rays.push({
          x: a.x,
          y: a.y,
          dx: Math.cos(angle + 0.42) * 172,
          dy: Math.sin(angle + 0.42) * 172,
          enemy: true,
          life: 3,
        });
      if (valley >= 4 && a.hunter)
        rays.push({
          x: a.x,
          y: a.y,
          dx: Math.cos(angle - 0.42) * 196,
          dy: Math.sin(angle - 0.42) * 196,
          enemy: true,
          life: 3,
        });
    }
    if (Math.hypot(gap, y - a.y) < 48 && respawn <= 0) {
      intercept(a);
      damage(true);
    }
  }
  function tick(dt: number) {
    if (c.over) return;
    if (recoil > 0) { recoil = Math.max(0, recoil - dt); return; }
    dt *= c.speed;
    time += dt;
    discharge = Math.max(0, discharge - dt);
    burn = Math.max(0, burn - dt);
    salvo -= dt;
    escort -= dt;
    parade -= dt;
    if (queued && burst && !dispatch) pulse();
    inv -= dt;
    burstFX -= dt;
    fire -= dt;
    flash -= dt;
    if (win) {
      win += dt;
      if (win >= 1.5) c.finish(c.progress >= c.goal);
      return;
    }
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0) {
        x = base;
        y = 535;
        vx = vy = 0;
        shield = 2;
        inv = 4.2;
        fly(0, 0);
      }
    } else route(dt);
    if (respawn <= 0) travel(dt);
    if (flagship && salvo <= 0 && !dispatch && !respawn && saved < needed) {
      salvo = level === 5 ? 11 : 8;
      cue("engine", x + 300);
      // Split the escort screen, with a full second of lock-on before fire.
      for (const side of [-1, 1]) raiders.push({
        x: wrap(x + side * 392), y: 402, cool: 1.6, phase: 0,
        mode: "scout", passenger: people[0], dead: false, swarm: true,
      });
    }
    if (saved < needed && respawn <= 0 && !(dispatch && (landing > 0 || !steering))) {
      deadline -= dt;
      if (deadline <= 0) {
        deadline = 26;
        shield = 0;
        inv = 0;
        damage();
        if (c.over) return;
      }
    }
    alarm += dt;
    if (alarm > 23 && (sent < waveSize() || (wave === waves && saved < needed)) && !raiders.some((a) => a.hunter)) {
      raiders.push({
        mode: "scout",
        hunter: true,
        x: wrap(x + 421),
        y: 360,
        phase: 0,
        cool: 0.95,
        hp: 3,
        dead: false,
        passenger: people[0],
      });
      cue("engine", x + 421);
      alarm = 0;
    }
    spawn -= dt;
    if (sent < waveSize() && spawn <= 0) deploy();
    for (const a of raiders) if (!a.dead) attack(a, dt * c.calm);
    for (const b of rays) {
      const flight = b.enemy ? dt * c.calm : dt;
      b.x = wrap(b.x + b.dx * flight);
      b.y += b.dy * flight;
      b.life -= flight;
      if (b.enemy) {
        const counter = rays.find((r) => !r.enemy && r.life > 0 && Math.hypot(diff(r.x, b.x), b.y - r.y) < 17);
        if (counter) {
          counter.life = b.life = 0;
          cue("metalsmall", b.x);
          intercepts++;
          score += 45;
          c.fx.burst(sx(b.x), b.y, "#9aeaff", 6);
          continue;
        }
        if (Math.hypot(diff(x, b.x), y - b.y) < 26) {
          damage();
          b.life = 0;
        }
      } else if (b.life > 0)
        for (const a of raiders)
          if (!a.dead && Math.hypot(diff(a.x, b.x), a.y - b.y) < 37) {
            if (!a.hp || --a.hp <= 0) intercept(a);
            else c.fx.burst(sx(a.x), a.y, "#ff9964", 5);
            b.life = 0;
            break;
          }
    }
    retain(rays, (b) => b.life > 0 && b.y > 292 && b.y < 853);
    retain(raiders, (a) => !a.dead);
    for (const p of people) {
      if (p.status === "fall") {
        p.v += dt * 99 * c.calm;
        p.y += p.v * dt;
        if (p.y >= land(p.x) - 24) {
          if (p.v > 216) {
            p.status = "lost";
            lost++;
            c.sfx("bad");
          } else {
            cue("land", p.x);
            p.status = "ground";
            p.y = land(p.x) - 26;
          }
        }
      }
      if (
        respawn <= 0 &&
        saved < needed &&
        !people.some((q) => q.status === "aboard") &&
        (p.status === "fall" || p.status === "ground") &&
        Math.hypot(diff(p.x, x), p.y - y) < 67
      ) {
        const caught = p.status === "fall";
        if (caught) {
          catches++;
          chain++;
          inv = 1.6;
          score += 300 * chain;
          c.fx.popup(360, y - 73, "×" + chain, "#ffee97");
        }
        p.status = "aboard";
        rescue = chase = undefined;
        fly(0, 0);
        releaseAt = 0;
        inv = Math.max(inv, 1.7);
        score += 80;
        cue(caught ? "power" : "servo", x);
        c.fx.burst(360, y, "#68ffc5", 9);
      }
    }
    bonus -= dt;
    landing -= dt;
    if (people.some((p) => p.status === "aboard")) {
      if (!c.cruising && radio && !dispatch && jump <= 0) {
        dispatch = c.round(3);
        lift = .36;
        y = clamp(y, 552, Math.min(729, land(x) - 24));
        // Stop drifting while listening, but keep ownership of the finger.
        // A deliberate move after the pickup resumes manual steering.
        if (pointer) touchStart = pointer;
        pointer = undefined;
        aimX = aimY = 0;
        retain(rays, (r) => r.enemy);
        steering = false;
        landing = Math.max(4, 4 * c.speed);
      }
      const i = nearest(),
        pad = hubs[i];
      // A flight plan can pass a different port before reaching its destination.
      const port = routeIndex >= 0 ? dispatch?.options[routeIndex] : chosen(c);
      if (
        respawn <= 0 && (!radio || dispatch) &&
        (!port || dispatch?.options[i] === port) &&
        jump <= 0 &&
        (routeIndex >= 0 || (steering && landing <= 0)) &&
        Math.abs(diff(pad, x)) < 85 &&
        y > land(pad) - 105 &&
        Math.abs(vx) < 215
      ) {
        const ok = !dispatch || i === destination();
        if (dispatch) {
          c.answer(ok, 360, y);
          recoil = .06;
          routeIndex = -1;
          lastPort = i;
          c.setPrompt({ say: "" });
          fly(0, 0);
          dispatch = undefined;
          bonus = 1.6;
        }
        if (!ok) {
          escort = 0;
          repair = 0;
          wrongPort = i;
          burn = 1.6;
          // Each wrong landing breaks one of the two rescue beams here.
          // A successful convoy from a DIFFERENT hub can repair damage.
          if (++strikes[i] === 2 && !c.over) {
            c.fx.burst(360, y, "#ffab53", 59);
            c.finish(false);
          }
          y = 559;
          vy = vx = 0;
          inv = 1.8;
          c.fx.burst(360, y, "#f4614e", 31);
          burst = Math.max(0, burst - 1);
          return;
        }
        for (const p of people)
          if (p.status === "aboard") {
            p.status = "safe";
            saved++;
            score += 500;
            c.extraCoins++;
          }
        savedHere[i]++;
        convoy = i;
        if (++repair >= 3) {
          const j = strikes.findIndex((n, k) => n > 0 && k !== i);
          if (j >= 0) {
            strikes[j]--;
            if (c.lives < maxLives) c.lives++;
            cue("power", hubs[j]);
            repair = 0;
          }
        }
        discharge = 1;
        escort = i === 0 ? 7.2 : 5.8;
        parade = 1.27;
        c.fx.burst(360, y - 55, "#7bffcf", 23);
        shield = i === 0 ? 3 : 2;
        deadline = 52;
        recharge = 0;
        alarm = 0;

        burst = Math.min(3, burst + 1);
      }
    }
    if (saved >= needed && c.progress >= c.goal && !win) {
      // All evacuees are in. Their beacons fire in concert. Nothing
      // can ram a completed delivery while the victory animation runs.
      win = .01;
      cue("zapbig", x, .7);
      for (const a of raiders) {
        a.pod = false;
        intercept(a);
      }
      raiders.length = rays.length = 0;
      c.fx.confetti(720);
      for (let i = 0; i < 5; i++) c.fx.burst(90 + 133 * i, 458 + 110 * (i % 2), light, 26);
      return;
    }
    if (total - lost < needed) {
      // One rescue too few. A heart brings one more traveler back.
      const returned = people.find(p => p.status === "lost")!;
      returned.x = wrap(x + 215);
      returned.y = land(returned.x) - 26;
      returned.status = "ground";
      lost--;
      c.hurt(360, y);
      return;
    }
    if (sent >= waveSize() && !raiders.length) {
      if (wave < waves && (pause += dt) >= 3.8) {
        pause = 0;
        cue("bell", x);
        wave++;
        for (let i = 0; i < people.length; i++) {
          const p = people[i];
          if (p.status === "waiting" && (i < wave * 2 || wave === waves)) p.status = "ground";
        }
        sent = 0;
        spawn = 0.5;
      }
    }
  }
  function paint(g: G) {
    if (!ship) ship = sprite(0);
    const sky = g.createLinearGradient(0, 225, 0, 880);
    sky.addColorStop(0, "#14163a");
    sky.addColorStop(0.52, ["#744578", "#7d3444", "#365c94", "#623179", "#126275"][valley]);
    sky.addColorStop(1, "#ffac69");
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, skyline, 0, { scroll: x * 0.12, bottom: 960 });
    for (let i = 0; !painted && i < more(70); i++)
      oval(g, across(i * 89 + 720 - ((x * 0.1) % 720)), 300 + ((i * 57) % 288), 1.6, 1.6, "#fff8e1ab");
    const view = axes(c).wide,
      margin = 360 * (view - 1);
    g.save();
    g.scale(1 / view, 1);
    g.translate(margin, 0);
    if (recoil) g.translate(5 * Math.sin(recoil * 92), 0);
    if (dispatch) {
      g.beginPath();
      g.rect(stage.l - margin, 484, stage.r - stage.l + 2 * margin, 540);
      g.clip();
    }
    if (flagship && !dispatch) {
      const u = 360 + 151 * Math.sin(time * .82), h = 382 - win * 225;
      art(g, flagship, u, h, level === 10 ? 236 : 196, {
        wide: level === 10, rot: (level === 5 ? Math.PI / 2 : 0) + win * 3,
      });
      if (!win) {
        slab(g, u - 74, 311, 148, 11, "#210d2d", 5);
        slab(g, u - 74, 311, 148 * (1 - saved / needed), 11, "#ff8670", 5);
      }
      if (discharge || win) line(g, 360, y, u, h, "#bcffff", 8 + 8 * discharge);
    }
    if (!painted) oval(g, 498, 576, 93, 93, light);
    if (valley >= 2 && !painted) oval(g, 462, 544, 74, 74, "#37295c");
    for (let i = 0; !painted && i < 6; i++) slab(g, 399, 580 + i * 16, 205, 3 + i, "#df7962", 1);
    for (let j = 0; !painted && j < 3; j++) {
      g.beginPath();
      g.moveTo(stage.l - margin, 1000);
      for (let i = stage.l - margin; i <= stage.r + 12 + margin; i += 12) {
        const w = (wrap(x + (i - 360) * (4 - j)) / width) * Math.PI * 2;
        g.lineTo(i, 649 + j * 68 + Math.sin(w * 3 + j) * 64 + Math.sin(13 * w + j) * 27);
      }
      g.lineTo(stage.r + margin, 1000);
      g.fillStyle = ["#6d3963", "#432853", "#241e45"][j];
      g.fill();
    }
    g.save();
    g.beginPath(); g.moveTo(stage.l - margin - 12, 1100);
    for (let i = stage.l - margin - 12; i <= stage.r + margin + 12; i += 12) g.lineTo(i, land(x + i - 360));
    g.lineTo(stage.r + margin + 12, 1100); g.closePath(); g.clip();
    const soil = floor(g, soilName, stage.l - margin - 12, 690, stage.r - stage.l + 2 * margin + 24, stage.b - 670, { size: 300, ox: -x });
    if (soil) { const shade = g.createLinearGradient(0, 760, 0, 1000); shade.addColorStop(0, "#0000"); shade.addColorStop(1, "#0a0c2299"); g.fillStyle = shade; g.fillRect(stage.l - margin - 12, 690, stage.r - stage.l + 2 * margin + 24, stage.b - 670); }
    g.restore();
    if (soil) {
      // Keep the same sample spacing but stroke the contour once.
      g.strokeStyle = ["#5f9a3c", "#ff8a4a", "#c98d4e", "#8fa0e8", "#ffffff"][valley];
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(stage.l - margin, land(x + stage.l - margin - 360));
      for (let i = stage.l - margin; i < stage.r + margin; i += 10) g.lineTo(i + 10, land(x + i - 350));
      g.stroke();
    } else for (let i = stage.l - margin; i < stage.r + margin; i += 10) {
      const Y = land(x + i - 360);
      slab(g, i, Y, 11, 1000 - Y, "#15192e", 0);
      line(g, i, Y, i + 10, land(x + i - 350), "#ef9a76", 4);
    }
    for (let i = 0; i < hubs.length; i++) {
      const X = sx(hubs[i]),
        Y = land(hubs[i]);
      if (!art(g, i === 1 ? depot : i === 0 ? "r-house" : "r-castle", X, Y + 8, 148, { wide: true, at: 1 })) {
      slab(g, X - 85, Y - 73, 170, 90, "#106369");
      slab(g, X - 53, Y - 59, 106, 72, "#12293a");
      line(g, X - 88, Y - 72, X + 88, Y - 72, "#72ffbc", 10);
      }
      text(g, "✚", X, Y - 27, 37, "#81ffb6");
      if (strikes[i]) art(g, "campfire", X - 41, Y - 24, 68, { rot: .1 * Math.sin(time * 8) });
      if (savedHere[i] && !dispatch) art(g, "e-finish", X + 54, Y - 85, 71, { rot: .12 * Math.sin(time * 5) });
      if (dispatch && dispatch.options[i]) {
        line(g, X, Y - 72, X, Y - 137, "#b7fff7", 4);

        ring(g, X, Y - 144, 23, "#b7fff7");
        text(g, String(i + 1), X, Y - 144, 25);
      } else if (bonus > 0 && i === lastPort) ring(g, X, Y - 30, 53, "#8affe8");
    }
    // Warm the cast during the image gate. Once flying, skip only fully
    // offscreen sprites. The radar still draws every traveler and raider.
    const offscreen = (X: number) => c.t > 0 && (X < stage.l - margin - 144 || X > stage.r + margin + 144);
    for (const p of people)
      if (p.status === "ground" || p.status === "lifted" || p.status === "fall") {
        const X = sx(p.x);
        if (offscreen(X)) continue;
        g.save();
        g.translate(X, p.y);
        if (!dispatch && !win) {
          ring(g, 0, 0, 40 + 4 * Math.sin(5 * c.t), rescue === p ? "#61fff6" : "#ffdc5b");
          const h = -65 + Math.sin(c.t * 5) * 7;
          line(g, -13, h - 11, 0, h, "#fff6a1", 8);
          line(g, 13, h - 11, 0, h, "#fff6a1", 8);
        }
        g.scale(0.73, 0.73);
        runner(g, 0, 23, 0, p.status === "ground" ? "#ffee63" : "#ff975a", { friend: true, pose: p.status === "ground" ? undefined : POSES.fall });
        g.restore();
        if (p.status === "fall") ring(g, X, p.y, 38, "#ffea66");
      }
    for (const a of raiders) {
      const X = sx(a.x),
        Y = a.y;
      if (offscreen(X)) continue;
      if (a.cool <= .9) ring(g, X, Y, 38 + 21 * a.cool, "#ff9d50", 1 - a.cool / .9);
      if (a.mode === "lifting") line(g, X, Y, X, Y + 48, "#ff80bc99", 31);
      if (a.swarm) {
        if (art(g, "wasp1", X, Y, 48)) continue;
        line(g, X - 18, Y - 12, X, Y + 10, "#ffae55", 8);
        line(g, X + 18, Y - 12, X, Y + 10, "#ffae55", 8);
        continue;
      }
      if (a.hunter) ring(g, X, Y, 48, "#ff3046");

      if (a.pod) ring(g, X, Y, 43, "#e4a2ff");
      if (art(g, a.pod ? "alien3a" : a.mode === "rogue" ? "bossalien" : craft, X, Y, a.pod ? 70 : 78)) continue;
      oval(g, X, Y - 8, 23, 22, "#ed647e");
      oval(g, X, Y - 11, 16, 14, "#361c4e");
      oval(g, X, Y + 4, 46, 14, a.mode === "rogue" ? "#ff6043" : "#bb477a");
      for (let j = -1; j <= 1; j++) oval(g, X + 24 * j, Y + 4, 6, 4, "#ffea78");
    }
    for (const b of rays) {
      const X = sx(b.x);
      if (b.enemy) {
        oval(g, X, b.y, 15, 15, "#f6214c");
        oval(g, X, b.y, 7, 7, "#fff579");
      } else line(g, X, b.y, X - Math.sign(b.dx) * 45, b.y, "#7ffcff", 6);
    }
    if (rescue) {
      const X = sx(rescue.x);
      line(g, 360, y, X, rescue.y, "#ffe57167", 18);
      const f = (c.t * 1.8) % 1;
      oval(g, 360 + (X - 360) * f, y + (rescue.y - y) * f, 11, 10, light);
    }
    if (dispatch) {
      line(g, 360, y, 360, y + 55, "#61faff99", 23);
      g.save();
      g.translate(360, Math.min(802, y + 90));
      g.scale(0.65, 0.65);
      runner(g, 0, 0, 0, "#ffe977", { friend: true });
      g.restore();
      if (routeIndex >= 0) line(g, 360, y, sx(hubs[routeIndex]), land(hubs[routeIndex]) - 55, "#75ffe982", 9);
    }
    if (escort > 0 || win)
      for (let j = -1; j <= 1; j += 2) {
        const X = 360 - face * 67;
        line(g, X - 49 * face, y + j * 44, X, y + j * 44, "#71ffeb", 7);
        if (art(g, "shipside", X, y + j * 44, 62, { wide: true, flip: face < 0 })) continue;
        g.save();
        g.translate(X, y + j * 44);
        g.rotate((face * Math.PI) / 2);
        g.drawImage(ship, -26, -26, 52, 52);
        g.restore();
      }
    if (burn && !dispatch) art(g, "e-boom", sx(hubs[wrongPort]), land(hubs[wrongPort]) - 60, 88 + burn * 50);
    if (parade > 0) ring(g, 360, y, 370 * (1.28 - parade), "#71ffcf");
    if (respawn <= 0) {
      g.save();
      g.translate(360, y);
      oval(g, 0, 7, 56, 20, "#09163085");
      line(g, -46 * face, 0, (-72 - 9 * Math.sin(time * 40)) * face, 0, "#61f4ff", 10);
      if (!art(g, "shipside", 0, 0, 124, { wide: true, flip: face < 0, rot: vy * 0.0007 * face })) {
      g.rotate((face * Math.PI) / 2 + vy * 0.0007 * face);
      g.drawImage(ship, -49, -49, 98, 98);
      }
      if (inv > 0 || (dispatch && landing > 0)) ring(g, 0, 0, 52, "#aafffb");
      g.restore();
    }

    if (burstFX > 0) ring(g, 360, y, (0.55 - burstFX) * 825, "#bcfaff");
    if (flash > 0) {
      g.fillStyle = "#ff435233";
      g.fillRect(-margin, 297, 720 * view, 592);
    }
    g.restore();
    slab(g, 0, 171, 720, 128, "#0b112d");
    text(g, "◆ " + wave + " / " + waves, 99, 202, 25, "#fbda9c");
    text(g, "✚ " + saved + " / " + needed, 352, 202, 25, "#70ffbd");
    text(g, "⬡ " + shield + "    " + score, 594, 202, 24, "#a2ecff");
    const radar = (X: number) => 360 + (diff(X, x) * 660) / width;
    slab(g, 30, 231, 660, 54, "#263052", 9);
    for (let i = 0; i < 3; i++) {
      const u = radar(hubs[i]);
      for (let j = 0; j < 2; j++) slab(g, u + 9 * j - 9, 249, 7, 32, strikes[i] > j ? "#ff7758" : "#6effbc", 2);
    }
    if (dispatch && c.hintOn) ring(g, radar(hubs[destination()]), 262, 19, "#89ffe2");
    for (const p of people)
      if (["ground", "fall", "lifted"].includes(p.status)) {
        oval(g, radar(p.x), 267, 10, 10, "#ffdf59");
        if (!dispatch && Math.abs(sx(p.x) - 360) > 360 * view && rescue === p) ring(g, radar(p.x), 265, 17, "#fff");
      }
    for (const a of raiders) oval(g, radar(a.x), 245, 7, 7, "#ff4e75");
    line(g, 360, 232, 360, 283, "#fff", 4);
    if (dispatch) {
      const centers = dispatch.options.map((_, i) => 135 + 225 * i);
      dispatch.options.forEach((w, i) => {
        const X = centers[i],
          Y = 373;
        const delta = diff(hubs[i], x);
        ring(g, X, Y, 73, "#55e2e6", 1 - Math.max(0, landing) / Math.max(4, 4 * c.speed));
        c.item(g, w, dispatch!.mode, X, Y, 116, rowCard(centers, c.hintOn && i === destination()));
        slab(g, X - 43, Y + 74, 86, 34, "#101d40", 15);
        text(g, (i + 1) + (Math.abs(delta) < 85 ? " ↓" : delta < 0 ? " ◀" : " ▶"), X, Y + 91, 25);
      });
    }
    if (deadline < 18 && saved < needed) text(g, "⏱ " + Math.ceil(deadline), 360, 515, 24);
    glass(g, 230, 825, 260, 58, "#243459");
    text(g, "↯ " + Math.ceil(Math.max(0, recharge)) + "    ◉ " + burst, 360, 854, 25);
    if (win) {
      for (let i = 0; i < 3; i++) {
        const u = 360 + (i - 1) * (120 + win * 46);
        art(g, "shipside", u, 709 - win * 119 + 48 * Math.abs(i - 1), 85, { wide: true });
      }
    }
    if (win || respawn > 0) text(g, win ? "★ ★ ★" : "↶", 360, 490, 56);
  }
  function beamTo(word: Round["target"]) {
    const index = dispatch?.options.indexOf(word) ?? -1;
    if (index < 0) return;
    releaseAt = 0;
    pointer = undefined;
    routeIndex = index;
  }
  navigate(c, beamTo, beamTo);
  function track(p: Pt) {
    const wide = axes(c).wide;
    const radar = p.y >= 231 && p.y <= 288;
    let best = radar ? 33 : 70;
    rescue = chase = undefined;
    if (!dispatch)
      for (const person of people) {
        if (person.status !== "ground" && person.status !== "fall" && person.status !== "lifted") continue;
        // The bobbing pickup arrow and the traveler form one touch target.
        const top = person.y - 76 + 7 * Math.sin(c.t * 5);
        const d = radar
          ? Math.abs(360 + (diff(person.x, x) * 660) / width - p.x)
          : Math.hypot(360 + diff(person.x, x) / wide - p.x, Math.max(top - p.y, p.y - (person.y + 23 * .73), 0));
        if (d < best) {
          best = d;
          rescue = person;
        }
      }
    if (!rescue)
      for (const a of raiders) {
        const d = radar
          ? Math.abs(360 + (diff(a.x, x) * 660) / width - p.x)
          : Math.hypot(360 + diff(a.x, x) / wide - p.x, a.y - p.y);
        if (d < best) {
          best = d;
          chase = a;
        }
      }
    if (!rescue && !chase) return false;
    pointer = undefined;
    releaseAt = 0;
    c.sfx("tick");
    return true;
  }
  function pilot() {
    if (respawn > 0 || win) return;
    if (dispatch) { beamTo(dispatch.target); return; }
    let X = hubs[destination()],
      Y = land(X) - 60;
    const faller = people.find((p) => p.status === "fall");
    const a = raiders.find((a) => a.mode === "lifting") ?? raiders[0];
    const person = people.find((p) => p.status === "ground");
    if (faller) {
      X = faller.x;
      Y = faller.y + 26;
    } else if (a && (!carrying() || a.mode === "lifting" || Math.abs(diff(a.x, x)) < 164)) {
      const side = diff(a.x, x) > 0 ? 1 : -1;
      X = wrap(a.x - side * 185);
      Y = a.y;
      face = side;
      if (Math.abs(diff(X, x)) < 58) {
        fly(0, (Y - y) / 60);
        return;
      }
      if (burst && Math.abs(diff(a.x, x)) < 130) {
        pulse();
        return;
      }
    } else if (!carrying() && person) {
      X = person.x;
      Y = person.y;
    } else if (!carrying() && a) {
      X = a.x;
      Y = a.y;
    }
    if (dispatch && Math.abs(diff(hubs[nearest()], x)) < 163 && Math.abs(diff(X, x)) > 190) Y = Math.min(Y, 553);
    fly(diff(X, x) / 85, (Y - y) / 62);
  }
  onSurge(c, () => {
    burst++;
    pulse();
    recharge = 0;
  });
  return {
    destroy: remove,
    dir(d: string) {
      if (dispatch) steering = true;
      releaseAt = time + 0.085;
      fly(d === "left" ? -1 : d === "right" ? 1 : 0, d === "up" ? -1 : d === "down" ? 1 : 0);
    },
    update: tick,
    draw: paint,
    solve: pilot,
    act: pulse,
    down(p: Pt) {
      touchStart = p.y < 817 ? p : undefined;
      if (track(p)) return;
      if (p.y >= 817 && p.x < 360) warp();
      else if (p.y >= 817) pulse();
      else {
        releaseAt = 0;
        pointer = p;
        stick(p);
      }
    },
    move(p: Pt) {
      if (!touchStart || !c.ptr.down) return;
      if (!pointer) {
        if (Math.hypot(p.x - touchStart.x, p.y - touchStart.y) < 12) return;
        rescue = chase = undefined;
        releaseAt = 0;
      }
      pointer = p;
    },
    up() {
      touchStart = undefined;
      if (pointer) {
        pointer = undefined;
        releaseAt = time + 0.1;
      }
    },
    dbg: () => ({
      x,
      vy,
      face,
      landing,
      heights: hubs.map((h) => land(h)),
      respawn,
      y,
      vx,
      jump,
      recharge,
      intercepts,
      catches,
      chain,
      alarm,
      base,
      hubs,
      target: dispatch ? destination() : -1,
      width,
      saved,
      lost,
      needed,
      wave,
      score,
      burst,
      shield,
      strikes,
      convoy,
      sent,
      people,
      raiders,
      win,
    }),
  };
}
