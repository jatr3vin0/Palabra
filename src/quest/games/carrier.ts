// CONTRACT fixed: [] swappable: [parachute loads, landing bays]
import { artPic } from "../art";
import { art, floor } from "./paint";
import { across, stage } from "../stage";
import { navigate, chosen } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";

import { paintObject } from "../objects";
import { clamp, sided } from "../draw";
import { actor, slab, line, oval, ring, retain, type G } from "./field";
export const aviones: GameDef = {
  id: "aviones",
  mechanic: "vertical-shooter-planes",
  name: { es: "Escuadrilla del Pacífico", en: "Pacific Squadron" },
  icon: "✈️",
  theme: "water",
  goal: 8,
  howto: {
    es: "Recoge suministros, esquiva con piruetas y aterriza sobre el verde.",
    en: "Collect supplies, loop over danger and land on green.",
  },
  make: (c) => guided(c, "aviones", () => crossing(c, true)),
};
type Plane = Pt & { time: number; id: number; slot: number; alive: boolean; fired: boolean };
type Dot = Pt & { vx: number; vy: number };
function text(g: G, t: string, x: number, y: number, size = 27, col = "#fff8e5") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
function plane(g: G, x: number, y: number, size: number, col: string, bank = 0, pic = "jetwhite") {
  oval(g, x + 10, y + 26, 46 * Math.abs(size), 20 * Math.abs(size), "#00275440");
  if (art(g, pic, x, y, 142 * Math.abs(size), { rot: (size < 0 ? Math.PI : 0) + 0.24 * bank })) return;
  g.save();
  g.translate(x, y);
  const m = g.getTransform(), wide = Math.max(1, Math.hypot(m.a, m.b) / Math.hypot(m.c, m.d));
  g.scale((size * (1 - 0.34 * Math.abs(bank))) / Math.sqrt(wide), size);
  g.rotate(0.19 * bank);
  oval(g, 3, 9, 78, 16, "#00275455");
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.beginPath();
    g.moveTo(5, -26);
    g.lineTo(79, 0);
    g.lineTo(75, 21);
    g.lineTo(6, 14);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = "#122a46";
    g.lineWidth = 3;
    g.stroke();
    line(g, 16, -16, 67, 3, "#ffffff99", 4);
    line(g, 20, -15, 20, 11, "#d54937", 7);
    line(g, 29, -12, 29, 11, "#253658", 4);
    line(g, 69, 1, 66, 16, "#f45639", 6);
    g.restore();
  }
  for (const i of [-1, 1]) {
    slab(g, i * 40 - 8, -24, 16, 55, "#263e55", 7);
    line(g, i * 40 - 17, -25, i * 40 + 17, -25, "#fff8", 6);
    oval(g, i * 59, 5, 7, 7, "#f8e6b5");
  }
  slab(g, -32, 37, 64, 16, col, 7);
  oval(g, 0, 0, 15, 59, col);
  oval(g, 0, -16, 10, 19, "#172e48");
  line(g, -6, -22, 6, -22, "#9edbf5", 5);
  g.restore();
}
export function crossing(c: GameCtx, radio = false) {
  c.manualEnd = true;
  if (radio) artPic("art/e-parachute");
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const flyers: Plane[] = [],
    shots: Dot[] = [],
    rain: Dot[] = [],
    counts: number[] = [];
  const sea = Math.min(4, Math.floor((level - 1) / 2));
  // Each patrol has a landmark, a moving formation and a command aircraft.
  const [ground, landmark, scout, flagship] = [
    ["river", "islandgreen", "jetred", "biplane"],
    ["water", "rock", "biplane", "jetred"],
    ["snow", "icerock", "jetblue", "shipviolet"],
    ["river", "icerock", "shipviolet", "jetblue"],
    ["sunset", "cloudy", "beeplane", "mothship1"],
    ["desert", "redrock", "jetred", "beeplane"],
    ["river", "islandfire", "jetblue", "shipviolet"],
    ["clouds", "islandgreen", "shipviolet", "jetred"],
    ["lava", "rock", "beeplane", "jetblue"],
    ["night", "e-comet", "shipviolet", "mothship1"],
  ][Math.min(level, 10) - 1];
  const airborne = level === 5 || level === 6 || level >= 8;
  const fleet = Array.from({ length: level === 1 ? 1 : 3 }, (_, lane) => ({
    x: level === 1 ? 360 : 125 + lane * 235,
    y: 310 + ((lane * 139 + level * 95) % 425), sunk: 0,
  }));
  const look = 3.2 * Math.max(1, c.speed);
  const bombHeight = (j: number) => Math.min(477, rescueY - 86) - j * 79;
  let stop = 0, shock = 0, salvo = 0, recharge = 0;
  // Cargo physically transfers to a wingman. Once both are flying, each
  // extra delivery powers a pair of outward shots during the next sortie.
  let cargo = "", fan = 0;
  let sortie = 0,
    bombX = 0,
    rescueY = 0,
    smoke = 0,
    flare = 0,
    win = 0;
  const groups = 7 + Math.floor(level / 4),
    finalTime = groups * 4.35 + 1,
    max = 43 + level * 3;
  let x = 360,
    y = 785,
    tx = x,
    ty = y,
    t = 0,
    loops = 2,
    spin = 0,
    immune = 0,
    escort = 0,
    fire = 0,
    formation = 0,
    clears = 0,
    sweep = -1,
    sweeps = 0,
    evades = 0,
    heavy = max,
    attack = 0,
    landing = 0,
    aligned = 0,
    kills = 0,
    hull = 3;
  const carrier = () => 360 + 171 * Math.sin(landing * 1.19);
  const big = (lead = 0) => 360 + 193 * Math.sin((t - finalTime + lead) * 1.18);
  let gunOn = true,
    crewY = -1,
    crew = 0,
    tag: Pt | undefined,
    deckHits = 0,
    bay = -1,
    deck: Round | undefined,
    precision = 0,
    streak = 0;

  const remove = controls(c, "aviones", ["↑", "↓"]);
  const runway = (i: number) => 474 + i * 141;
  const offset = (r: Round) => runway(r.options.indexOf(r.target));
  // A volley from three wings is one audible event. Use wall time so
  // high-level simulation speed cannot pile up shots in the mixer.
  let nextGun = 0, nextBlast = 0, nextArmor = 0;
  const pan = (u: number) => (u - 360) / 480;
  function blast(u: number, v: number, color: string, count: number) {
    const now = performance.now();
    if (now >= nextBlast) {
      nextBlast = now + 135;
      c.sfx("pop", { vol: count >= 20 ? 0.72 : 0.46, pan: pan(u) });
    }
    c.fx.burst(u, v, color, count);
  }
  function launch() {
    c.sfx("flip", { vol: 0.52 });
    if (formation % 3 === 1) crewY = 208;
    counts.push(0);
    for (let i = 0; i < 5; i++)
      flyers.push({ id: formation, slot: i, time: -i * 0.37, x: 360, y: 52, alive: true, fired: false });
    formation++;
  }
  function downPlane(a: Plane) {
    a.alive = false;
    kills++;
    if (++counts[a.id] !== 5) return;
    clears++;
    escort = Math.min(2, escort + 1);
    if (++streak >= 2) hull = 3;
    c.extraCoins += 3;
    c.sfx("levelup", { vol: 0.64 });
  }
  // Mirrored pairs, folding wings and diving slaloms can combine on later patrols.
  function track(a: Plane) {
    const q = a.time, side = a.slot % 2 ? -1 : 1;
    const kind = level === 9 ? 2 + a.id % 7 : level;
    const lane = a.slot - 2;
    const drift = Math.sin(q * 1.7 + a.id);
    const u = 360 + lane * 106;
    switch (kind) {
      case 1: return u + 38 * drift;
      case 2: return 360 + side * (250 - 106 * q);
      case 3: return 360 + lane * (88 + 48 * drift);
      case 4: return 360 + side * (240 - q * 101) + 44 * drift;
      case 5: return 360 + side * 245 * Math.cos(q * 1.45 + a.slot * 0.3);
      case 6: return u + 68 * Math.tanh(4 * drift);
      case 7: return 360 + 238 * Math.sin(q + a.slot * 0.68);
      case 8: return 360 + lane * 75 + 128 * Math.cos(q * 1.9);
      default: return 360 + (255 - 28 * q) * Math.sin(2.2 * q + lane * 1.26);
    }
  }
  function wing(j: number) {
    const sign = x < 120 ? 1 : x > 600 ? -1 : 0;
    return x + (sign ? sign * (105 + j * 84) : j ? 79 : -79);
  }
  function steer(p: Pt) {
    tx = clamp(p.x, 69, 651);
    ty = clamp(p.y, 441, 842);
  }
  function loop() {
    if (!spin && loops && !landing && !c.over) {
      if (!--loops) recharge = 3.2;
      spin = 1.5;
      c.sfx("jump");
    }
  }
  // Bullets wear down the armor bars. Ramming an enemy costs a heart at once.
  function hurt(ram = false) {
    if (t < 4.1 * c.speed || immune || spin || sortie > 0 || (drop && (read < look || chosen(c) || !flying))) return;
    stop = 0.046;
    shock = 0.19;
    immune = 1.75;

    if (escort && !ram) {
      escort--;
      effect(c, "guard", x, y);
      c.sfx("bad");
      c.fx.burst(x, y, "#ff9155", 14);
      tag = { x: wing(escort), y: y - 168 };

      return;
    }
    if (ram || --hull === 0) {
      hull = 3;
      c.hurt(x, y);
    } else {
      effect(c, "guard", x, y);
      c.sfx("bad");
    }
    c.fx.burst(x, y, "#ff9155", 14);
  }
  let flying = false;
  let drop: Round | undefined,
    next = 1.6,
    dy = 0,
    read = 0;
  const maxHearts = c.lives;
  let rescueChain = 0, recovered = false, rescueHeart = 0;
  function supplies(dt: number) {
    if (!radio) return;
    if (!c.cruising && !drop && t >= next && c.progress < c.goal - 1) {
      flying = false;
      drop = c.round(3);
      c.sfx("flap", { vol: 0.46 });
      dy = 378;
      shots.length = 0;
      read = 0;
    }
    if (!drop) return;
    read += dt;
    const selected = chosen(c);
    if (selected || c.held("left") || c.held("right") || c.held("up") || c.held("down")) flying = true;
    if (selected) dy += clamp(534 - dy, -dt * 440, dt * 440);
    else if (read >= look) dy = Math.min(650, dy + dt * 194);
    if (!selected && (!flying || read < look || spin)) return;
    for (let i = 0; i < 3; i++) {
      if (selected && selected !== drop.options[i]) continue;
      // Dragging to the far canopy must not collect one en route.
      if (!selected && c.ptr.down && Math.abs(tx - (125 + 235 * i)) > 70) continue;
      if (Math.hypot(x - (125 + 235 * i), y - dy) > 60) continue;
      const w = drop.target,
        ok = drop.options[i] === w;
      rescueChain = ok ? rescueChain + 1 : 0;
      // Four uninterrupted rescues with a full wing bring one pilot back.
      if (!recovered && rescueChain >= 4 && escort === 2 && c.lives < maxHearts) {
        recovered = true;
        rescueHeart = 1;
        c.lives++;
        c.sfx("power", { vol: 0.56 });
      }
      c.answer(ok, x, y);
      if (ok) {
        cargo = drop.mode === "w2p" ? w.emoji : "";
        fan = escort === 2 ? 4.2 : 0;
        sortie = 1.5;
        c.sfx("jet", { vol: 0.48, pan: pan(x) });
        bombX = 125 + 235 * i;
        rescueY = y;
        spin = 0;
        tx = bombX;
        ty = 735;
        loops++;
        immune = Math.max(immune, 3);
        hull = 3;
        escort = Math.min(2, escort + 1);
      } else {
        fan = 0;
        smoke = 1.2;
        stop = 0.046;
        shock = 0.22;
        immune = 1.65;
        ty = 748;
        c.fx.burst(x, y, "#ff5c32", 32);
        escort = Math.max(0, escort - 1);
      }
      drop = undefined;
      next = t + 1.75;
      return;
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (stop > 0) {
      stop -= dt;
      return;
    }
    dt *= c.speed;
    shock = Math.max(0, shock - dt);
    if (!loops && (recharge -= dt) <= 0) {
      loops++;
      c.sfx("power", { vol: 0.4 });
    }
    if (win > 0) {
      win -= dt;
      if (win <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    t += dt;
    fan = Math.max(0,fan-dt);
    smoke -= dt;
    rescueHeart = Math.max(0, rescueHeart - dt / (1.05 * c.speed));
    flare -= dt;
    if (sortie > 0) {
      const old = sortie;
      sortie -= dt;
      for (let j = 0; j < 4; j++) {
        const at = 1.26 - j * 0.24;
        if (old >= at && sortie < at) {
          const h = bombHeight(j);
          blast(bombX, h, j % 2 ? "#ff9238" : "#ffed98", 24);
          for (const f of flyers)
            if (f.alive && Math.hypot(f.x - bombX, f.y - h) < 159) {
              downPlane(f);
              c.fx.burst(f.x, f.y, "#ffac39", 14);
            }
          for (const a of rain) if (Math.hypot(a.x - bombX, a.y - h) < 177) a.y = 1200;
        }
      }
    }
    for (const ship of fleet) {
      ship.y += dt * 86;
      if (ship.y > 975) {
        ship.y = 115;
        ship.sunk = 0;
      }
      if (!ship.sunk && sortie > 0 && Math.abs(ship.x - bombX) < 70) {
        ship.sunk = 1;
        c.sfx(airborne ? "metal" : "splash", { vol: 0.64, pan: pan(ship.x) });
        c.fx.burst(ship.x, ship.y, "#ffbf57", 24);
      }
      if (!ship.sunk && sea >= 1 && ship.y >= 303 && ship.y - dt * 86 < 303 && !landing) {
        const vx = clamp((x - ship.x) * 0.4, -120, 120);
        c.sfx("rim", { vol: 0.42, pan: pan(ship.x) });
        rain.push({ x: ship.x, y: ship.y, vx, vy: 165 });
      }
    }
    fire -= dt;
    attack -= dt;
    spin = Math.max(0, spin - dt);
    immune = Math.max(0, immune - dt);
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    if ((u || v) && !chosen(c)) steer({ x: x + dt * 565 * u, y: y + dt * 565 * v });
    // Bank alongside the arriving carrier before opening any of its bays.
    // Keep the plane and its wingmen off all three pictures during the call.
    if (landing && !deck && !c.cruising) {
      tx = 199;
      ty = 613;
    }
    const f = Math.min(1, (dt * 790) / Math.max(0.01, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * f;
    y += (ty - y) * f;
    if (landing) {
      if (c.cruising) return;
      landing += dt;
      const i = Math.round((y - 474) / 141);
      if (!deck && landing > 0.68) {
        flying = false;
        deck = c.round(3);
        deck.options.splice(0, 3, ...sided(deck.options, (w) => w.es, 3, true)); // the runways lie one above the other: "arriba" is the upper one
        c.sfx("hydraulic", { vol: 0.6 });
      }
      if (deck && (u || v)) flying = true;
      if (
        (chosen(c) || (flying && landing > look + 0.68)) &&
        (!chosen(c) || deck?.options[i] === chosen(c)) &&
        i >= 0 &&
        i < 3 &&
        Math.abs(x - carrier()) < 76 &&
        Math.abs(y - runway(i)) < 59
      ) {
        if (i !== bay) aligned = 0;
        bay = i;
        aligned += dt;
      } else aligned = 0;
      if (deck && aligned > (chosen(c) ? 0.38 : 1.1)) {
        const ok = deck.options[i] === deck.target;
        c.answer(ok, x, y);
        deck = undefined;
        aligned = 0;
        if (ok) {
          if (Math.abs(x - carrier()) < 24) {
            precision++;
            c.extraCoins += 5;
          }
          win = 1.32 * c.speed;
          c.sfx("jet", { vol: 0.6 });
          for (let k = 0; k < 6; k++)
            c.fx.burst(carrier() + (k % 2 ? 114 : -114), 430 + Math.floor(k / 2) * 155, "#fbed65", 26);
          c.sfx("landstone", { vol: 0.64 });
        } else {
          deckHits++;
          landing = 0.01;
        }
      }
      return;
    }
    supplies(dt);
    if (tag) {
      tag.y += dt * 68;
      if (tag.y > 877) tag = undefined;
      else if (Math.hypot(x - tag.x, y - tag.y) < 64) {
        escort = Math.min(2, escort + 1);
        tag = undefined;
        c.sfx("power", { vol: 0.64 });
      }
    }
    if (crewY > 0) {
      crewY += dt * 124;
      if (crewY > 892) crewY = -1;
      else if (Math.hypot(x - 360, y - crewY) < 55) {
        crew++;
        crewY = -1;
        c.extraCoins += 6;
        immune = 2;
        c.sfx("coins", { vol: 0.64 });
      }
    }
    if (c.over) return;
    if (formation < groups && t > formation * 4.35 + 1) launch();
    if (sweeps < 2 + (sea >= 3 ? 1 : 0) && sweep < 0 && t > 10 + sweeps * 14) {
      sweep = 160;
      c.sfx("whistle", { vol: 0.55 });
    }
    if (sweep >= 0) {
      const old = sweep;
      sweep += dt * 300;
      if (old < y && sweep >= y) {
        if (spin) evades++;
        else hurt();
      }
      if (sweep > 976) {
        sweep = -1;
        sweeps++;
      }
    }
    if (!deck && gunOn && fire <= 0 && !spin) {
      fire = 0.139;
      if ((!drop || y - 38 - 894 * dt >= dy + 81) && performance.now() >= nextGun) {
        nextGun = performance.now() + 210;
        c.sfx("zap", { vol: 0.31, pan: pan(x), pitch: -5 });
      }
      shots.push({ x, y: y - 38, vx: 0, vy: -894 });
      if (fan && !drop && escort === 2) {
        shots.push({ x: x-22, y: y-29, vx:-230, vy:-834 }, { x: x+22, y: y-29, vx:230, vy:-834 });
      }
      for (let j = 0; j < escort; j++) shots.push({ x: wing(j), y, vx: 0, vy: -880 });
    }
    for (const a of flyers) {
      if (!a.alive) continue;
      a.time += dt;
      const q = a.time;
      a.x = track(a);
      a.y = 99 + q * (186 + level * 3);
      if (a.y < 200) continue;
      if (!a.fired && a.y > 315 && a.slot % 2 === 0) {
        a.fired = true;
        c.sfx("whip", { vol: 0.37, pan: pan(a.x) });
        const angle = Math.atan2(y - a.y, x - a.x);
        rain.push({ x: a.x, y: a.y, vx: 190 * Math.cos(angle), vy: 190 * Math.sin(angle) });
      }
      if (Math.hypot(a.x - x, a.y - y) < 46 && !spin) hurt(true);
    }
    if (t >= finalTime && !salvo) {
      attack = 0.88 * Math.max(1, c.speed);
      salvo = 1;
      c.sfx("whistle", { vol: 0.52 });
    }
    if (salvo && attack <= 0) {
      c.sfx("zapbig", { vol: 0.56, pan: pan(big()) });
      attack = 1.25 - level * 0.025;
      const fan = level < 3 ? 1 : level === 10 && heavy <= max / 2 ? 3 : 2;
      const skew = level >= 7 ? 85 * Math.sin(t * 1.5) : level >= 4 ? (salvo % 2 ? 37 : -37) : 0;
      salvo++;
      for (let j = -fan; j <= fan; j++)
        rain.push({
          x: big(),
          y: 356,
          vx: 86 * j + skew,
          vy: 221 - Math.abs(j) * 18,
        });
    }
    for (const a of rain) {
      a.x += dt * a.vx;
      a.y += dt * a.vy;
      if (Math.hypot(a.x - x, a.y - y) < 28) {
        hurt();
        a.y = 1120;
      }
    }

    for (const s of shots) {
      s.x += dt*s.vx;
      s.y += dt * s.vy;
      if (drop && s.y < dy + 81) {
        s.y = 0;
        continue;
      }
      if (crewY > 0 && Math.hypot(s.x - 360, s.y - crewY) < 32) {
        s.y = 0;
        continue;
      }
      for (const a of flyers)
        if (a.alive && a.y >= 201 && Math.hypot(s.x - a.x, s.y - a.y) < 40) {
          downPlane(a);
          s.y = 0;
          blast(a.x, a.y, "#ffc46e", 8);
          break;
        }
      if (t >= finalTime && Math.abs(s.y - 303) < 55 && Math.abs(s.x - big()) < 109) {
        if (c.progress < c.goal - 1 && heavy <= Math.ceil((max * (c.goal - 1 - c.progress)) / (c.goal - 1))) {
          s.y = 0;
          continue;
        }
        if (performance.now() >= nextArmor) {
          nextArmor = performance.now() + 135;
          c.sfx("tick", { vol: 0.5, pan: pan(big()) });
        }
        heavy--;
        s.y = 0;
        c.fx.burst(big(), 304, "#fff6a5", 3);
        if (heavy <= 0) {
          landing = 0.01;
          spin = 0;
          tag = undefined;
          crewY = sweep = -1;
          flare = 1;
          stop = 0.05;
          shock = 0.24;
          c.fx.burst(big(), 304, "#ff733b", 52);
          rain.length = shots.length = flyers.length = 0;
          c.sfx("boombig", { vol: 0.64 });
          break;
        }
      }
    }
    retain(rain, (a) => a.y < 1000 && a.x > stage.l && a.x < stage.r);
    retain(shots, (s) => s.y > 156);
    if (flyers.some((a) => a.alive && a.y >= 1040)) streak = 0;
    retain(flyers, (a) => a.alive && a.y < 1040);
  }
  function solve() {
    if (c.over) return;
    if (landing) {
      flying = true;
      steer({ x: carrier(), y: deck ? offset(deck) : 615 });
      return;
    }
    if (sweep > 0 && sweep < y && y - sweep < 312) loop();
    if (drop && read > 1.56) {
      flying = true;
      steer({ x: 125 + 235 * drop.options.indexOf(drop.target), y: 661 });
      return;
    }
    let dest = 360;
    if (t >= finalTime) dest = big(0.42);
    else {
      const a = flyers.find((b) => b.time > -0.35 && b.y < 721);
      if (a) {
        const q = a.time + 0.31,
          b = (a.id + level) % 3;
        dest = b === 0 ? 360 + 249 * Math.sin(q * 1.1) : b === 1 ? 123 + q * 102 : 591 - q * 105;
      }
    }
    for (const s of rain) if (s.y > y - 113 && s.y < y && Math.abs(s.x - dest) < 55) dest += dest > 360 ? -102 : 102;
    steer({ x: dest, y: 735 });
  }
  navigate(c, (word) => {
    const i = (deck ?? drop)?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    steer(deck ? { x: carrier(), y: runway(i) } : { x: 125 + 235 * i, y: 534 });
  });
  function draw(g: G) {
    g.save();
    if (shock) g.translate(25 * shock * Math.sin(86 * shock), 0);
    g.fillStyle = "#07417b";
    g.fillRect(stage.l, stage.t, stage.r - stage.l, stage.b - stage.t);
    floor(g, ground, stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40,
      { size: 460, oy: -t * 111, dim: level === 1 ? 0.08 : 0.28 });
    for (let i = 0; i < 14; i++) {
      const u = across(i * 217), v = (t * 178 + i * 327) % 1020;
      line(g, u, v, u + 18, v - 3, "#b8fff448", 4);
    }
    const banks = stage.wide ? 4 : 2;
    for (let i = 0; i < banks * 2; i++) {
      const u = 360 + (i % 2 ? 1 : -1) * (249 + (i % banks > 1 ? 396 : 0) + 68 * Math.sin(i + level)),
        v = ((t * 111 + i * 603 + level * 130) % 1460) - 210;
      art(g, level === 4 && i % 2 ? "islandgreen" : landmark, u, v, i % 2 ? 236 : 310,
        { rot: level === 5 ? 0 : i * 1.3, alpha: level === 10 ? 0.42 : 0.84 });
    }
    if (!landing)
      for (const ship of fleet) {
        const { x: u, y: v } = ship;
        if (ship.sunk) {
          oval(g, u, v, 31, 60, "#12203285");
          for (let j = 0; j < 5; j++)
            oval(g, u + 15 * Math.sin(t * 8 + j), v - j * 13, 10 + j * 4, 16 + j * 4, j < 2 ? "#ff8b24" : "#3433459a");
          continue;
        }
        if (!airborne)
          for (const d of [-1, 1]) line(g, u, v + 27, u + d * 38, v - 109, "#defff461", 8);
        art(g, airborne ? "e-ufo" : "warship", u, v, airborne ? 91 : 168, { rot: airborne ? 0 : Math.PI });
      }
    if (sortie > 0) {
      const tip = bombHeight(0) - 79 * clamp((1.26 - sortie) / 0.24, 0, 3);
      if (sortie > 0.52) {
        line(g, bombX, rescueY, bombX, tip, "#7fffffaa", 10);
        art(g, "e-rocket", bombX, tip, 73, { rot: -Math.PI / 4 });
      }
      art(g, "shieldball", x, y, 154, { alpha: sortie * 0.38 });
      for (let j = 0; j < 4; j++) {
        const age = 1.26 - j * 0.24 - sortie;
        if (age > 0 && age < 0.52) {
          art(g, "e-boom", bombX, bombHeight(j), 80 + age * 244, { alpha: 1 - age / 0.52 });
          ring(g, bombX, bombHeight(j), age * 248, "#ffe487");
        }
      }
    }
    if (flare > 0) ring(g, 360, 304, 470 * (1 - flare), "#ffd479");
    if (landing) {
      const u = carrier(),
        v = 615;
      slab(g, u - 119, v - 266, 238, 525, "#354763", 48);
      slab(g, u - 87, v - 241, 174, 480, "#778492", 22);
      for (const j of [-1, 1]) line(g, u + j * 73, v - 210, u + j * 73, v + 211, "#ffdd86", 5);
      if (deck)
        deck.options.forEach((_, i) => {
          const h = runway(i);
          slab(g, u - 66, h - 64, 132, 128, "#37986a", 23);
          if (bay === i) ring(g, u, h, 64, "#fffb84", Math.min(1, aligned / 1.1));
        });
      if (!win) {
        const y = 306 + 6 * Math.sin(landing * 4);
        for (const d of [-1,1]) line(g, u + d * 22, y - 13, u, y + 7, "#fff9c8", 8);
      } else for (const d of [-1, 1]) {
        const h = win / c.speed * 780;
        plane(g, u + d * 147, h, 0.77, "#fff", d * 0.4, "shiphero");
        art(g, "e-sparkles", u + d * 147, h + 114, 114);
      }
    }
    if (t >= finalTime && !landing) {
      const twin = level === 10 && heavy <= max / 2;
      if (attack < 0.82 * c.speed) art(g, "e-warn", big(), 408, 58);
      if (twin) for (const side of [-1, 1])
        plane(g, big() + side * 122, 289 + 20 * Math.sin(t * 5), -0.69, "#fff", side, "jetred");
      if (flagship === "mothship1") art(g, flagship, big(), 303, 228);
      else plane(g, big(), 308, -1.56, "#a04749", 0, flagship);
      if (c.progress < c.goal - 1) art(g, "shieldball", big(), 305, 215, { alpha: 0.47 });
      if (radio && c.progress === c.goal - 1) {
        // Show where to steer once the shield drops.
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        ring(g, big(), 303, 106 + 12 * pulse, "#ffdf77");
        text(g, "↑", big(0.42), 476 + 18 * pulse, 52);
      }
      slab(g, 175, 207, (370 * heavy) / max, 13, "#ffc057", 6);
    }
    for (const a of flyers) if (a.alive && a.y > 165) plane(g, a.x, a.y, -0.62, "#fa8354", 0, scout);
    if (tag) art(g, "jetblue", tag.x, tag.y, 72);
    if (crewY > 0) art(g, "e-lifering", 360, crewY, 80);
    for (const a of rain) {
      oval(g, a.x, a.y, 12, 12, "#ff5c40");
      oval(g, a.x, a.y, 6, 6, "#fffc8c");
    }
    for (const s of shots) {
      if (s.vx) line(g,s.x,s.y,s.x-s.vx*.04,s.y+33,"#1bbbee",13);
      line(g, s.x, s.y, s.x-s.vx*.03, s.y + 26, s.vx ? "#bcfffe" : "#faffb6", 7);
    }
    if (sweep > 0) {
      line(g, 0, sweep, 720, sweep, "#ef4b5e", 18);
      line(g, 0, sweep, 720, sweep, "#ffebb4", 6);
      text(g, "↻", 360, sweep + 43, 54);
    }
    for (let j = 0; j < escort; j++) plane(g, wing(j), y + 43, 0.48, "#ffe479");
    if (cargo && sortie > .94 && escort > 0) {
      const f = (1.5-sortie)/.56;
      const u = bombX+(wing(escort-1)-bombX)*f, v = rescueY+(y+43-rescueY)*f-77*Math.sin(Math.PI*f);
      paintObject(g,cargo,"cargo",u,v,95*(1-f),t,false);
    }
    if (smoke > 0)
      for (let k = 0; k < 5; k++)
        oval(g, x + 12 * Math.sin(k + t * 18), y + 44 + k * 16, 11 + k * 3, 13 + k * 3, "#401b27ab");
    const a = (spin * Math.PI * 2) / 1.5;
    g.save();
    g.translate(x, y - 68 * (1 - Math.cos(a)));
    g.scale(1, Math.cos(a));
    plane(g, 0, 0, 0.84, "#f9ffff", clamp((tx - x) / 150, -1, 1));
    g.restore();
    if (immune || spin) ring(g, x, y, 65, "#befff8");
    g.restore();
    if (rescueHeart > 0)
      art(g, "pwheart", 110 + (bombX - 110) * rescueHeart, 242 + 395 * rescueHeart, 62 + 24 * Math.sin(rescueHeart * Math.PI));
    if (drop && !landing)
      drop.options.forEach((w, i) => {
        const u = 125 + i * 235;
        const sway = 7 * Math.sin(t * 3 + i);
        // Keep the suspension lines on the canopy when the board widens.
        actor(g,u,dy);
        for (let side = -1; side <= 1; side += 2) {
          line(g,u+sway+side*50,dy-83,u+side*14,dy-8,"#58381d",5);
          line(g,u+sway+side*50,dy-83,u+side*14,dy-8,"#fff1bb",2);
        }
        if (!art(g, "e-parachute", u+sway, dy - 65, 148, { rot: sway*.01 })) {
          g.beginPath(); g.arc(u+sway,dy-61,62,Math.PI,2*Math.PI);
          g.fillStyle="#ff6441"; g.fill();
          line(g,u+sway-61,dy-62,u+sway+61,dy-62,"#ffd669",6);
        }
        g.restore();
        c.item(g, w, drop!.mode, u, dy, stage.wide ? 99 : 100, { box: 130, hl: +(c.hintOn && w === drop!.target) });
      });
    slab(g, 20, 155, 680, 51, "#112e4f", 18);
    plane(g, 65, 181, .32, "#ff8266", 0);
    text(g, String(formation), 120, 181);
    text(g, "◆ " + clears, 250, 181);
    if (!landing) text(g, "↻ " + loops, 400, 181);
    for (let j = 0; j < 3; j++) slab(g, 521 + j * 38, 172, 32, 18, j < hull ? "#74ffff" : "#243147", 5);
    if (deck)
      deck.options.forEach((w, i) =>
        c.item(g, w, deck!.mode, carrier(), runway(i), stage.wide ? 96 : 100, { box: 120, hl: +(c.hintOn && w === deck!.target) }),
      );
  }
  onSurge(c, () => {
    rain.length = 0;
    escort = 2;
    immune = 3;
  });
  let rollTap: Pt | undefined, pressedAt = 0;
  return {
    destroy: remove,
    dir(d: string) {
      flying = true;
      steer({
        x: tx + (d === "left" ? -24 : d === "right" ? 24 : 0),
        y: ty + (d === "up" ? -24 : d === "down" ? 24 : 0),
      });
    },
    draw,
    update,
    solve,
    down(p: Pt) {
      // Start steering immediately. Only a short, stationary tap rolls.
      flying = true;
      pressedAt = c.t;
      rollTap = !landing && p.y > 785 ? p : undefined;
      steer({ x: p.x, y: p.y - 48 });
    },
    move(p: Pt) {
      if (rollTap && Math.hypot(p.x-rollTap.x, p.y-rollTap.y) > 20) rollTap = undefined;
      if (c.ptr.down) {
        flying = true;
        steer({ x: p.x, y: p.y - 48 });
      }
    },
    up() {
      if (rollTap && c.t - pressedAt < 0.32) loop();
      rollTap = undefined;
    },
    cancel() { rollTap = undefined; },
    act: loop,
    dbg: () => ({
      t,
      tx,
      ty,
      drop: !!drop,
      read,
      finalTime,
      carrier: carrier(),
      deck: !!deck,
      flyers,
      rain,
      x,
      y,
      heavy,
      deckHits,
      precision,
      gunOn,
      crew,
      streak,
      formation,
      kills,
      clears,
      escort,
      fan,
      spin,
      loops,
      sweep,
      evades,
      hull,
      landing,
      aligned,
    }),
  };
}
