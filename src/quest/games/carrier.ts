// CONTRACT fixed: [] swappable: [parachute loads, landing bays]
import { art, floor } from "./paint";
import { across, stage } from "../stage";
import { navigate, chosen } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";

import { clamp } from "../draw";
import { slab, line, oval, ring, retain, type G } from "./field";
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
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const flyers: Plane[] = [],
    shots: Dot[] = [],
    rain: Dot[] = [],
    counts: number[] = [];
  const sea = Math.min(4, Math.floor((level - 1) / 2));
  const coast = ["#007e9c", "#148079", "#3961a3", "#814467", "#31316a"][sea];
  const fleet = Array.from({ length: 3 }, (_, lane) => ({ x: 125 + lane * 235, y: 310 + lane * 120, sunk: 0 }));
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
  const big = () => 360 + 193 * Math.sin((t - finalTime) * 1.18);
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
      loops--;
      spin = 1.5;
      c.sfx("jump");
    }
  }
  // Bullets wear down the armor bars. Ramming an enemy costs a heart at once.
  function hurt(ram = false) {
    if (immune || spin || sortie > 0 || (drop && (read < 1.2 || chosen(c)))) return;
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
  let drop: Round | undefined,
    next = 1.6,
    dy = 0,
    read = 0;
  function supplies(dt: number) {
    if (!radio) return;
    if (!drop && t >= next && c.progress < c.goal - 1) {
      drop = c.round(3);
      c.sfx("flap", { vol: 0.46 });
      dy = 378;
      shots.length = 0;
      read = 0;
    }
    if (!drop) return;
    read += dt;
    const selected = chosen(c);
    if (selected) dy = Math.min(534, dy + dt * 440);
    else if (read >= 3.2) dy = Math.min(650, dy + dt * 194);
    if (!selected && (read < 3.2 || spin)) return;
    for (let i = 0; i < 3; i++) {
      if (selected && selected !== drop.options[i]) continue;
      if (Math.hypot(x - (125 + 235 * i), y - dy) > 60) continue;
      const w = drop.target,
        ok = drop.options[i] === w;
      c.answer(ok, x, y);
      if (ok) {
        sortie = 1.5;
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
        smoke = 1.2;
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
    dt *= c.speed;
    if (win > 0) {
      win -= dt;
      if (win <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    t += dt;
    smoke -= dt;
    flare -= dt;
    if (sortie > 0) {
      const old = sortie;
      sortie -= dt;
      for (let j = 0; j < 4; j++) {
        const at = 1.26 - j * 0.24;
        if (old >= at && sortie < at) {
          const h = 310 + j * 118;
          blast(bombX, h, j % 2 ? "#ff9238" : "#ffed98", 24);
          for (const f of flyers)
            if (f.alive && Math.hypot(f.x - bombX, f.y - h) < 159) {
              f.alive = false;
              kills++;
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
        c.sfx("splash", { vol: 0.64, pan: pan(ship.x) });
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
    if (u || v) steer({ x: x + dt * 565 * u, y: y + dt * 565 * v });
    const f = Math.min(1, (dt * 790) / Math.max(0.01, Math.hypot(tx - x, ty - y)));
    x += (tx - x) * f;
    y += (ty - y) * f;
    if (landing) {
      landing += dt;
      const i = Math.round((y - 474) / 141);
      if (!deck && landing > 0.35) {
        deck = c.round(3);
        c.sfx("hydraulic", { vol: 0.6 });
      }
      if (
        (chosen(c) || landing > 3.6) &&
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
          win = 1;
          for (let k = 0; k < 6; k++)
            c.fx.burst(carrier() + (k % 2 ? 114 : -114), 430 + Math.floor(k / 2) * 155, "#fbed65", 26);
          c.sfx("landstone", { vol: 0.64 });
        } else {
          deckHits++;
          landing = 0.01;
        }
      } else if (landing > 13) {
        c.hurt(x, y);
        landing = 0.01;
        aligned = 0;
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
      sweep += dt * 368;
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
      for (let j = 0; j < escort; j++) shots.push({ x: wing(j), y, vx: 0, vy: -880 });
    }
    for (const a of flyers) {
      a.time += dt;
      const q = a.time,
        b = (a.id + level) % 3;
      a.x = b === 0 ? 360 + 249 * Math.sin(q * 1.1) : b === 1 ? 123 + q * 102 : 591 - q * 105;
      if (sea >= 2 && a.id % 2) a.x = 360 + (a.slot - 2) * (80 + 35 * Math.sin(q * 2));
      if (sea === 4 && a.id % 2 === 0 && a.slot % 2) a.x = 720 - a.x;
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
    if (t >= finalTime && attack <= 0) {
      c.sfx("zapbig", { vol: 0.56, pan: pan(big()) });
      attack = 1.25 - level * 0.025;
      for (let j = -2; j <= 2; j++)
        rain.push({
          x: big(),
          y: 356,
          vx: 86 * j + (sea >= 3 ? 65 * Math.sin(t * 1.5) : 0),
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
          a.alive = false;
          kills++;
          s.y = 0;
          blast(a.x, a.y, "#ffc46e", 8);
          if (++counts[a.id] === 5) {
            clears++;

            escort = Math.min(2, escort + 1);
            streak++;
            if (streak >= 2) hull = 3;
            c.extraCoins += 3;
            c.sfx("levelup", { vol: 0.64 });
          }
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
          flare = 1;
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
      steer({ x: carrier(), y: deck ? offset(deck) : 615 });
      return;
    }
    if (sweep > 0 && sweep < y && y - sweep < 312) loop();
    if (drop && read > 1.56) {
      steer({ x: 125 + 235 * drop.options.indexOf(drop.target), y: 661 });
      return;
    }
    let dest = 360;
    if (t >= finalTime) dest = 360 + 193 * Math.sin((t - finalTime + 0.42) * 1.18);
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
    const water = g.createLinearGradient(0, 0, 720, 1000);
    water.addColorStop(0, "#07417b");
    water.addColorStop(0.5, coast);
    water.addColorStop(1, "#023665");
    g.fillStyle = water;
    g.fillRect(0, 0, 720, 1000);
    const painted = floor(g, "river", stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40, { size: 380, oy: -t * 129, mood: [0, 0, 2, 1, 4][sea] });
    for (let i = 0; i < (painted ? 14 : 53); i++) {
      const u = across(i * 217),
        v = (t * 178 + i * 327) % 1020;
      line(g, u, v, u + 18, v - 3, "#b8fff448", 4);
    }
    for (let i = 0; i < 3; i++) {
      const u = 49 + i * 311 + Math.sin(i + sea) * 119,
        v = ((t * 129 + i * 679) % 1590) - 277;
      if (art(g, sea >= 3 ? "islandfire" : "islandgreen", u, v, [330, 270, 380][i], { rot: i * 1.3 })) continue;
      g.save();
      g.translate(u, v);
      g.rotate(0.32 * sea);
      g.scale(1 - 0.12 * sea, 0.82);
      g.translate(-u, -v);
      for (let j = 3; j > 0; j--) oval(g, u, v, 131 + 9 * j + 3 * Math.sin(j + t * 2), 198 + 10 * j, "#8affea24");
      oval(g, u, v, 131, 198, "#71d8c9");
      oval(g, u, v, 108, 180, "#ffe4a0");
      oval(g, u, v, 94, 162, "#54a36c");
      for (let j = 0; j < 33; j++) {
        const a = u + 65 * Math.sin(j * 4) * Math.cos(j * 3),
          b = v + 130 * Math.cos(j * 3);
        oval(g, a + 3, b + 7, 19, 20, "#124745");
        oval(g, a, b, 18, 19, j % 3 ? "#27715b" : "#36a269");
        oval(g, a - 3, b - 5, 12, 10, j % 3 ? "#439c63" : "#89c75f");
      }
      if (sea >= 3) {
        oval(g, u, v, 55, 72, "#47383b");
        oval(g, u, v, 33, 45, "#f55530");
        oval(g, u, v, 19, 28, "#ffc55a");
      }
      g.restore();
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
        for (const d of [-1, 1]) line(g, u, v + 27, u + d * 38, v - 109, "#defff461", 8);
        if (art(g, "warship", u, v, 168, { rot: Math.PI })) continue;
        oval(g, u, v, 26, 69, "#0a284c");
        slab(g, u - 20, v - 46, 40, 97, "#657d99", 14);
        slab(g, u - 16, v - 29, 32, 39, "#2a364d", 7);
        oval(g, u, v + 23, 13, 14, "#ff8353");
        line(g, u, v + 23, u, v + 50, "#263859", 8);
      }
    if (sortie > 0) {
      line(g, bombX, rescueY, bombX, 750, "#fff5c490", 10);
      for (let j = 0; j < 4; j++) {
        const age = 1.26 - j * 0.24 - sortie;
        if (age > 0 && age < 0.52) ring(g, bombX, 310 + j * 118, age * 248, "#ffe487");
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
      text(g, "⚑ " + Math.ceil(13 - landing), 360, 285, 37);
    }
    if (t >= finalTime && !landing) {
      plane(g, big(), 308, -1.62, "#a04749", 0, "biplane");
      if (c.progress < c.goal - 1) text(g, "🔒", big(), 305, 38);
      slab(g, 175, 207, (370 * heavy) / max, 13, "#ffc057", 6);
    }
    for (const a of flyers) if (a.y > 165) plane(g, a.x, a.y, -0.62, "#fa8354", 0, sea % 2 ? "jetblue" : "jetred");
    if (tag) text(g, "✧", tag.x, tag.y, 40);
    if (crewY > 0) {
      oval(g, 360, crewY - 30, 44, 26, "#fff");
      text(g, "✚", 360, crewY, 51, "#95ffce");
    }
    for (const a of rain) {
      oval(g, a.x, a.y, 12, 12, "#ff5c40");
      oval(g, a.x, a.y, 6, 6, "#fffc8c");
    }
    for (const s of shots) line(g, s.x, s.y, s.x, s.y + 26, "#faffb6", 7);
    if (sweep > 0) {
      line(g, 0, sweep, 720, sweep, "#ef4b5e", 18);
      line(g, 0, sweep, 720, sweep, "#ffebb4", 6);
      text(g, "↻", 360, sweep + 43, 54);
    }
    for (let j = 0; j < escort; j++) plane(g, wing(j), y + 43, 0.48, "#ffe479");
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
    if (drop && !landing)
      drop.options.forEach((w, i) => {
        const u = 125 + i * 235;
        oval(g, u, dy - 60, 60, 28, "#fceda6");
        for (const j of [-1, 1]) line(g, u + j * 55, dy - 55, u, dy, "white", 3);
        c.item(g, w, drop!.mode, u, dy, stage.wide ? 99 : 100, { box: 130, hl: +(c.hintOn && w === drop!.target) });
      });
    slab(g, 20, 155, 680, 51, "#112e4f", 18);
    text(g, formation + " / " + groups, 90, 181);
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
  return {
    destroy: remove,
    dir(d: string) {
      steer({
        x: tx + (d === "left" ? -24 : d === "right" ? 24 : 0),
        y: ty + (d === "up" ? -24 : d === "down" ? 24 : 0),
      });
    },
    draw,
    update,
    solve,
    down(p: Pt) {
      if (!landing && p.y > 785) loop();
      else if (t >= finalTime && !landing && p.y < 420) steer({ x: p.x, y: 654 });
      else steer({ x: p.x, y: p.y - 48 });
    },
    move(p: Pt) {
      if (c.ptr.down) steer({ x: p.x, y: p.y - 48 });
    },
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
