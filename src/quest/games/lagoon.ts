import { across, more, stage } from "../stage";
import { art, fill, scene } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";

import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Dir, Round } from "../engine";
import { oval, slab, ring, runner, line, retain, type G } from "./field";
import { clamp } from "../draw";
export const pompas: GameDef = {
  id: "pompas",
  mechanic: "bubble-capture",
  name: { es: "Burbujas de luna", en: "Moon Bubbles" },
  theme: "night",
  icon: "🌀",
  goal: 8,
  howto: {
    es: "Atrapa criaturas. Revienta la burbuja indicada para crear una reacción en cadena.",
    en: "Trap creatures. Burst the named bubble to trigger a chain reaction.",
  },
  make: (c) => guided(c, "pompas", () => lagoon(c, true)),
};
type Bar = { left: number; right: number; y: number };
type Critter = Pt & {
  bar: Bar;
  dir: number;
  speed: number;
  angry: boolean;
  trapped: boolean;
  gone: boolean;
  charge: number;
};
type Bubble = Pt & {
  vx: number;
  age: number;
  moon?: boolean;
  element?: number;
  color?: number;
  caught?: Critter;
  gone: boolean;
};
type Spark = Pt & { fruit?: number; vx: number; vy: number };
function text(g: G, t: string, x: number, y: number, size = 26, color = "#e2fbff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function lagoon(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "pompas", ["↑", "↓"]);
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const zone = Math.floor((level - 1) / 2);
  const sky = ["#0c1136", "#123c54", "#291047", "#163c3a", "#48172d"][zone];
  const deck = ["#77eee7", "#ffcb73", "#a09fff", "#a0fa74", "#ff8059"][zone];
  const screenY = (y: number) => 206 + 0.65 * y;
  let geyser = 0,
    queued = false;
  const bars: Bar[] = [],
    beasts: Critter[] = [],
    bubbles: Bubble[] = [],
    sparks: Spark[] = [],
    pearls: Spark[] = [];
  const hero = { x: 360, y: 853, vx: 0, vy: 0, face: 1 };
  let room = 0,
    clock = 0,
    age = 0,
    blink = 0,
    retry = 0,
    clear = 0,
    cool = 0,
    ground = 0,
    jump = 0,
    hold = 0,
    step = 0,
    drop = 0,
    shots = false,
    armor = false;
  let caught = 0,
    freed = 0,
    popped = 0,
    bounces = 0,
    chain = 0,
    loot = 0,
    wind = 0;
  const floor = 853,
    rooms = 6;
  const elements = [T.fireL, T.waterL, T.sparkL],
    fruit = [T.appleL, T.pearL],
    colors = [T.powerRed, T.powerBlue];
  let serial = 0,
    letters = 0,
    hp = 0,
    color = 0,
    ghost = { x: 10, y: 300 },
    fast = 0,
    light = 0,
    ax = 0,
    ay = 0,
    kind = 0,
    clean = true;
  // One spatial cue per cluster, even if a wave bursts several captives at once.
  const lastCue: Record<string, number> = {};
  function cue(name: Parameters<GameCtx["sfx"]>[0], x: number, vol = 0.48) {
    const now = performance.now();
    if (now - (lastCue[name] ?? -Infinity) < 140) return;
    lastCue[name] = now;
    c.sfx(name, { vol, pan: clamp(x / 360 - 1, -1, 1) });
  }
  const platforms = ["platgrass", "platstone", "platsteel", "platwood", "platlava"];
  const landings = ["stepgrass", "stepstone", "stepmetal", "stepwood", "fire"] as const;
  let announcement = "", announcedAt = -5;
  function reset() {
    Object.assign(hero, { x: 360, y: floor, vx: 0, vy: 0, face: 1 });
    blink = 2.95;
    ground = 0.12;
    hold = step = jump = drop = 0;
    shots = false;
  }
  let signal: Round | undefined,
    wave = 0,
    wx = 0,
    wy = 0;
  const quota = () => Math.floor((room * c.goal) / rooms);
  const nozzle = (i: number) => 136 + 224 * i;
  function refill() {
    if (!radio || signal || c.over || age < 0.85 || c.progress >= quota()) return;
    queued = false;
    if (hero.y < 277) hero.y = 277;
    signal = c.round(3);
    read = 3.2;
    shots = false;
  }
  function setup() {
    room++;
    wave = geyser = 0;
    queued = false;
    hp = room === rooms ? 3 : 0;
    clean = true;
    ghost = { x: 10, y: 300 };
    if (radio && room === 1) c.say(T.moonL);
    age = 0;
    reset();
    bars.length = beasts.length = bubbles.length = sparks.length = pearls.length = 0;
    const plan = (room + level) % 6;
    wind = plan % 2 ? 1 : -1;
    bars.push({ left: 16, right: 704, y: floor });
    for (let r = 1; r <= 3; r++) {
      const gap = [151, 226, 85, 183, 278, 119][(r + plan) % 6];
      const left = (r + plan) % 2 === 0;
      bars.push({ left: left ? 16 : gap, right: left ? 720 - gap : 704, y: floor - r * 134 });
    }
    bars.push({ left: wind < 0 ? 44 : 482, right: wind < 0 ? 238 : 676, y: 260 });
    for (let i = 0; i < 5 + Number(level >= 5) + Number(level >= 9); i++) {
      const bar = bars[i % 4],
        dir = i % 2 ? 1 : -1;
      const x =
        i === 0 ? 650 : i === 4 ? 75 : bar.left + 40 + ((bar.right - bar.left - 80) * ((i * 7 + plan * 5) % 13)) / 13;
      beasts.push({
        x,
        y: bar.y - 31,
        bar,
        dir,
        speed: 69 + i * 7 + level * 2,
        angry: false,
        trapped: false,
        gone: false,
        charge: 3 + i * 0.7,
      });
    }
    refill();
    pearls.push({ x: wind < 0 ? 132 : 588, y: 226, vx: 0, vy: 0 });
  }
  setup();
  function blow() {
    if (retry || clear || c.over) return;
    if (read || cool > 0) {
      queued = true;
      return;
    }
    queued = false;
    if (signal) {
      const i = signal.options.findIndex((_, j) => Math.abs(hero.x - nozzle(j)) < 76);
      if (i < 0) {
        const j = clamp(Math.round((hero.x - 136) / 224), 0, 2);
        hold = Math.sign(nozzle(j) - hero.x);
        step = 0.26;
        queued = true;
        return;
      }
      const ok = signal.options[i] === signal.target;
      c.answer(ok, nozzle(i), 268);
      signal = undefined;
      wave = ok ? 1.35 : 0;
      wx = hero.x;
      wy = hero.y;
      armor = ok;
      if (!ok) {
        blink = 1.8;
        c.fx.burst(hero.x, screenY(hero.y - 35), "#ff5a37", 32);
        cool = 0.45;
        return;
      }
      geyser = 1.6;
      wx = nozzle(i);
      blink = 1.75;
      // The current pulls every creature in its column plus the nearest
      // swimmer if the column was empty.
      let nearest: Critter | undefined,
        dx = Infinity;
      for (const a of beasts)
        if (!a.gone && !a.trapped && Math.abs(a.x - wx) < dx) {
          nearest = a;
          dx = Math.abs(a.x - wx);
        }
      for (const a of beasts)
        if (!a.gone && !a.trapped && (a === nearest || Math.abs(a.x - wx) < 133)) {
          a.trapped = true;
          caught++;
          bubbles.push({ x: a.x, y: a.y, age: 0, vx: 0, caught: a, gone: false, color, moon: true });
        }
      hero.vy = -890;
      ground = 0;
      drop = 0;
      cue("wave", hero.x, 0.62);
      sparks.length = 0;
      fast = 5;
    }
    serial++;
    bubbles.push({
      moon: wave > 0 || serial % 4 === 1,
      element: serial % 3 === 0 ? (serial / 3) % 3 : undefined,
      color: Math.floor(serial / 2) % 2,
      x: hero.x + hero.face * 31,
      y: hero.y - 37,
      vx: hero.face * 410,
      age: 0,
      gone: false,
    });
    cool = fast > 0 ? 0.23 : 0.44;
    cue("tick", hero.x, 0.38);
  }
  function pop(b: Bubble, n = 1, star = wave > 0) {
    if (b.gone || !b.caught) return;
    b.gone = b.caught.gone = true;
    popped++;
    cue(n > 1 ? "flip" : "pop", b.x);
    if (hp && color === b.color) {
      hp--;
      color = 1 - color;
      c.fx.popup(360, 270, "−1", "#fff");
      cue(hp ? "punch" : "boom", b.x);
      if (hp) announcement = colors[color];
    }
    if (n > 1) {
      c.extraCoins += star ? 2 * n : n;
      if (star) fast = 5;
      if (!hp) announcement = n >= 4 ? T.bubbleFour : n === 3 ? T.chargeThree : T.chargeTwo;
    }
    if (b.element !== undefined) {
      kind = b.element;
      light = 0.46;
      ax = b.x;
      ay = b.y;
      if (!hp) announcement = elements[kind];
      cue(kind === 0 ? "fire" : kind === 1 ? "splash" : "zap", b.x);
      for (const a of beasts)
        if (
          !a.gone && !a.trapped &&
          (kind === 0
            ? a.bar === b.caught.bar
            : kind === 1
              ? a.y > ay && Math.abs(a.x - ax) < 130
              : Math.abs(a.y - ay) < 64)
        ) {
          a.trapped = true;
          bubbles.push({ x: a.x, y: a.y, age: 0, vx: 0, caught: a, gone: false, color });
        }
    }

    c.fx.burst(b.x, screenY(b.y), "#82ffff", 25);
    if (geyser > 0 && hero.y > 370) {
      hero.vy = -775;
      ground = 0;
      bounces++;
    }
    pearls.push({ x: b.x, y: b.y, vx: 0, vy: 40 });
    for (const a of bubbles)
      if (a.caught && !a.gone && Math.hypot(a.x - b.x, a.y - b.y) < (wave > 0 ? 420 : 142)) {
        chain++;
        pop(a, n + 1, star || wave > 0);
      }
  }
  function hit() {
    if (blink > 0 || retry || clear || c.over) return;
    clean = false;
    blink = 1.6;
    if (armor) {
      armor = false;
      effect(c, "guard", hero.x, screenY(hero.y - 36));
      cue("guard", hero.x);
      return;
    }
    c.hurt(hero.x, screenY(hero.y - 36));
    retry = 0.78;
  }
  function move(dt: number) {
    ground -= dt;
    jump -= dt;
    drop -= dt;
    step -= dt;
    const key = Number(c.held("right")) - Number(c.held("left"));
    const d = key || (hold && step > 0 ? hold : 0);
    if (d) hero.face = d;
    hero.vx += (d * 289 - hero.vx) * Math.min(1, dt * (ground > 0 ? 20 : 10));
    hero.x = clamp(hero.x + hero.vx * dt, 25, 695);
    if (jump > 0 && ground > 0) {
      hero.vy = -682;
      ground = jump = 0;
      cue("jump", hero.x);
    }
    const old = hero.y;
    hero.vy += dt * 1480;
    hero.y += hero.vy * dt;
    if (hero.vy >= 0) {
      for (const bar of bars)
        if (
          (bar.y === floor || drop <= 0) &&
          old <= bar.y &&
          hero.y >= bar.y &&
          hero.x >= bar.left &&
          hero.x <= bar.right
        ) {
          if (old < bar.y && hero.vy > 95) cue(landings[zone], hero.x, 0.38);
          hero.y = bar.y;
          hero.vy = 0;
          ground = 0.1;
        }
      for (const b of bubbles)
        if (
          !b.gone &&
          !b.caught &&
          b.age > 0.22 &&
          Math.abs(hero.x - b.x) < 45 &&
          old <= b.y - 18 &&
          hero.y >= b.y - 29
        ) {
          b.gone = true;
          hero.vy = b.moon ? -872 : -670;
          if (b.moon) {
            armor = true;
            c.extraCoins += 2;
          }
          ground = 0;
          bounces++;
          if (!b.moon && ++letters === 4) {
            letters = 0;
            const max = (c as GameCtx & { maxLives?: number }).maxLives ?? 3;
            if (c.lives < max) c.lives++;
            else armor = true;
          }
          cue(b.moon ? "power" : "boing", hero.x);
          break;
        }
    }
    if (hero.y < (signal ? 277 : 231)) {
      hero.y = signal ? 277 : 231;
      hero.vy = 0;
    }
  }
  function drift(dt: number) {
    for (const b of bubbles) {
      b.age += dt;
      if (geyser > 0 && b.caught && b.moon) {
        b.x += (wx - b.x) * Math.min(1, dt * 6);
        b.y += (Math.max(259, hero.y - 39) - b.y) * Math.min(1, dt * 3.1);
      } else if (!b.caught && b.age < 0.42) b.x += b.vx * dt;
      else {
        b.y = Math.max(247, b.y - dt * (b.caught ? 49 : b.moon ? 155 : 88));
        b.x += dt * (wind * 42 + 21 * Math.sin(clock * 2 + b.y * 0.01));
      }
      b.x = clamp(b.x, 40, 680);
      if (!b.caught) {
        if (hero.y < 300 && b.moon && Math.abs(hero.x - b.x) < 48) armor = true;
        for (const a of beasts)
          if (!a.gone && !a.trapped && Math.hypot(b.x - a.x, b.y - a.y) < 51) {
            b.caught = a;
            a.trapped = true;
            b.age = 0;
            caught++;
            cue("field", b.x);
            break;
          }
        if (!b.caught && b.age > 3.6) b.gone = true;
      }
      if (b.caught && !b.gone) {
        if (Math.hypot(hero.x - b.x, hero.y - 35 - b.y) < 65) pop(b);
        else if (b.age > 6.5) {
          const a = b.caught;

          a.angry = true;
          a.trapped = false;
          a.x = clamp(b.x, a.bar.left + 23, a.bar.right - 23);
          a.charge = 1.3;
          b.gone = true;
          freed++;
          cue("growl", b.x);
          c.fx.burst(b.x, screenY(b.y), "#ff7157", 10);
        }
      }
    }
    retain(bubbles, (b) => !b.gone);
    retain(beasts, (a) => !a.gone);
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    clock += dt;
    wave -= dt;
    geyser = Math.max(0, geyser - dt);

    cool -= dt;
    blink -= dt;
    if (clear) {
      move(dt);
      for (const a of pearls)
        if (a.fruit !== undefined) {
          a.y += a.vy * dt;
          if (Math.hypot(hero.x - a.x, hero.y - a.y - 30) < 54) {
            if (a.fruit === room % 2) armor = true;
            else c.extraCoins++;
            a.y = 2000;
            cue(a.fruit === room % 2 ? "guard" : "coin", a.x);
          }
        }
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (room === rooms) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        reset();
      }
      return;
    }
    if (zone >= 2 && Math.floor(age / 5) !== Math.floor((age + dt) / 5)) {
      wind = -wind;
      cue("wind", wind > 0 ? 640 : 80, 0.38);
    }
    age += dt;
    fast -= dt;
    light -= dt;
    if (age > 22) {
      if (age - dt <= 22 && radio && !signal) c.say(T.bubbleHurry);
      const d = Math.hypot(hero.x - ghost.x, hero.y - 35 - ghost.y);
      if (d < 40) hit();
      ghost.x += ((hero.x - ghost.x) * dt * 87) / Math.max(1, d);
      ghost.y += ((hero.y - 35 - ghost.y) * dt * 87) / Math.max(1, d);
    }
    move(dt);
    if ((shots && !signal) || queued) blow();
    drift(dt);
    for (const a of beasts) {
      if (a.trapped) continue;
      a.x += a.dir * a.speed * (a.angry ? 1.68 : 1) * dt;
      if (a.x <= a.bar.left + 24) a.dir = 1;
      if (a.x >= a.bar.right - 24) a.dir = -1;
      if (Math.hypot(a.x - hero.x, a.y - hero.y + 35) < 39) hit();
      a.charge -= dt;
      if (a.charge <= 0 && (a.angry || a.bar === bars[3] || (zone >= 3 && a.bar === bars[1]) || age > 19)) {
        const dx = hero.x - a.x,
          dy = hero.y - 33 - a.y,
          r = 190 / Math.max(1, Math.hypot(dx, dy));
        cue("zap", a.x, 0.38);
        sparks.push({ x: a.x, y: a.y, vx: dx * r, vy: dy * r });
        a.charge = 5.2;
      }
    }
    for (const a of sparks) {
      a.x += dt * a.vx;
      a.y += dt * a.vy;
      if (Math.hypot(a.x - hero.x, a.y - hero.y + 35) < 32) {
        hit();
        a.x = -90;
      }
    }
    retain(sparks, (a) => a.x >= stage.l && a.x <= stage.r && a.y > 170 && a.y <= 880);
    for (const a of pearls) {
      if (a.vy) a.y = Math.min(floor - 21, a.y + dt * a.vy);
      if (Math.hypot(a.x - hero.x, a.y - hero.y + 35) < 53) {
        loot++;
        if (!a.vy || loot % 3 === 1) armor = true;
        if (!a.vy || loot % 5 === 0) c.extraCoins++;
        cue("glock", a.x);
        a.y = 120;
      }
    }
    retain(pearls, (a) => a.y > 170);
    if (!beasts.length && hp) {
      for (const x of [100, 620])
        beasts.push({
          x,
          y: floor - 31,
          bar: bars[0],
          dir: x < 360 ? 1 : -1,
          speed: 90,
          angry: false,
          trapped: false,
          gone: false,
          charge: 3,
        });
      announcement = colors[color];
    }
    if (!signal && wave <= 0 && geyser <= 0 && (cool <= 0 || age > 1.1)) refill();
    if (!beasts.length && (!radio || c.progress >= quota())) {
      clear = 2.4;
      cue("confetti", 360, 0.65);
      for (let i = 0; i < 5; i++) c.fx.burst(96 + 132 * i, 385 + 65 * (i % 2), deck, 14);
      if (clean) c.extraCoins += 2;
      announcement = "";
      if (radio) c.say(fruit[room % 2]);
      for (let i = 0; i < 7; i++) pearls.push({ x: 60 + i * 100, y: 300 + i * 33, vx: 0, vy: 342, fruit: i % 2 });
    }
    if (announcement) {
      if (radio && !signal && !clear && age > 1.6 && clock - announcedAt > 1.6 && c.progress >= quota()) {
        c.say(announcement);
        announcedAt = clock;
      }
      announcement = "";
    }
  }
  function command(d: Dir) {
    if (d === "up") jump = 0.18;
    else if (d === "down") {
      drop = 0.22;
      ground = 0;
    } else {
      hold = d === "left" ? -1 : 1;
      step = 0.18;
      hero.face = hold;
    }
  }
  function plan(index: number) {
    if (read || retry || clear) return;
    if (signal) {
      const dx = nozzle(index) - hero.x;
      return { dx: Math.abs(dx) > 36 ? Math.sign(dx) : 0, dy: 0, fire: Math.abs(dx) <= 36 && cool <= 0 };
    }
    let best = Infinity,
      tx = 0,
      ty = 0,
      prison = false;
    for (const b of bubbles)
      if (b.caught) {
        const score = Math.abs(b.x - hero.x) + Math.abs(b.y - hero.y + 35) * 1.4 - 235;
        if (score < best) {
          best = score;
          tx = b.x;
          ty = b.y;
          prison = true;
        }
      }
    for (const a of beasts)
      if (!a.trapped) {
        const score = Math.abs(a.x - hero.x) + Math.abs(a.y - hero.y + 35) * 1.4;
        if (score < best) {
          best = score;
          tx = a.x;
          ty = a.y;
          prison = false;
        }
      }
    const dx = tx - hero.x,
      dy = ty - hero.y + 35;
    const fire = !prison && Math.abs(dy) < 49 && cool <= 0;
    return {
      dx: Math.abs(dx) > 17 || fire ? (dx < 0 ? -1 : 1) : 0,
      dy: ground > 0 ? (dy < -45 ? -1 : dy > 65 ? 1 : 0) : 0,
      fire,
    };
  }
  navigate(
    c,
    (word) => {
      const i = signal?.options.indexOf(word) ?? -1;
      if (i >= 0) travelTo(i);
    },
    () => {
      queued = shots = false;
      step = 0;
      read = reading(c, 0);
    },
  );
  function pilot() {
    travelTo(signal ? signal.options.indexOf(signal.target) : 0);
  }
  function travelTo(goal: number) {
    const p = plan(goal);
    step = 0;
    if (p?.dx) command(p.dx > 0 ? "right" : "left");
    if (p?.dy) command(p.dy > 0 ? "down" : "up");
    if (p?.fire) blow();
  }
  function draw(g: G) {
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, ["night", "deep", "cave", "jungle", "volcano"][zone]);
    g.save();
    g.beginPath();
    g.rect(0, signal ? 325 : 201, 720, signal ? 457 : 581);
    g.clip();
    g.translate(0, 206);
    g.scale(1, 0.65);
    if (!painted) oval(g, wind < 0 ? 604 : 116, 307, 72, 72, "#5c65b8");
    if (!painted) oval(g, wind < 0 ? 582 : 94, 286, 62, 62, "#191d51");
    for (let i = 0; i < more(70); i++)
      oval(
        g,
        across(i * 163 + 720 + wind * clock * 11),
        198 + ((i * 71) % 650),
        (i % 3) + 1,
        (i % 3) + 1,
        "#8ab8ff88",
      );
    for (const a of bars) {
      const parts = Math.max(1, Math.round((a.right - a.left) / 190)), w = (a.right - a.left) / parts;
      let painted = true;
      for (let i = 0; i < parts; i++) if (!fill(g, platforms[zone], a.left + i * w - 1, a.y - 5, w + 2, 56)) painted = false;
      if (painted) continue;
      slab(g, a.left, a.y, a.right - a.left, 23, "#36488f");
      slab(g, a.left, a.y, a.right - a.left, 8, deck);
      for (let x = a.left + 19; x < a.right - 12; x += 35) line(g, x, a.y + 13, x + 6, a.y + 13, "#8495f7", 4);
    }
    for (const a of pearls) {
      if (a.fruit !== undefined || art(g, "gemyellow", a.x, a.y, 36)) continue;
      oval(g, a.x, a.y, 15, 15, "#f4a046");
      oval(g, a.x - 3, a.y - 4, 9, 9, "#fff5ae");
    }
    for (const a of beasts)
      if (!a.trapped) {
        const x = a.x,
          y = a.y + Math.sin(clock * 9 + a.x) * 3;
        const m = g.getTransform();
        g.save();
        g.translate(x, 0);
        g.translate(0, y);
        g.scale(Math.min(1.12, (1.25 * m.d) / m.a), 1.24);
        g.translate(0, -y);
        g.translate(-x, 0);
        const pic = art(g, `bubblo${Math.sin(clock * 9 + a.x) > 0 ? 1 : 2}`, x, y + 24, 66, { at: 1, flip: a.dir < 0 });
        if (pic && a.angry) ring(g, x, y - 8, 36, "#ff633d");
        if (!pic) {
        oval(g, x, y + 18, 21, 8, "#090e29");
        for (const k of [-1, 1]) oval(g, x + k * 24, y - 9, 9, 13 + 6 * Math.sin(clock * 14), "#d5d6ff");
        oval(g, x, y, 26, 24, a.angry ? "#ff633d" : "#d9459a");
        for (const k of [-1, 1]) {
          oval(g, x + k * 9, y - 4, 8, 10, "#ffeef1");
          oval(g, x + k * 9 + a.dir * 3, y - 4, 4, 6, "#1c1539");
        }
        }
        g.restore();

        if (a.charge < 0.8 && (a.angry || a.bar === bars[3] || (zone >= 3 && a.bar === bars[1]) || age > 19))
          ring(g, x, y, 33, "#ff9253");
      }
    if (geyser > 0) {
      g.save();
      g.globalAlpha = Math.min(1, geyser * 1.8);
      const stream = g.createLinearGradient(wx - 80, 0, wx + 80, 0);
      stream.addColorStop(0, "#26c7ff00");
      stream.addColorStop(0.5, "#26eaff99");
      stream.addColorStop(1, "#26c7ff00");
      g.fillStyle = stream;
      g.fillRect(wx - 80, 245, 160, 610);
      for (let i = 0; i < 21; i++)
        ring(g, wx + Math.cos(clock * 8 + i * 2) * 58, 840 - ((clock * 490 + i * 94) % 583), 7 + (i % 19), "#aaffff");
      g.restore();
    }
    for (const b of bubbles) {
      g.save();
      g.translate(b.x, b.y);
      g.scale(0.9, 1.13);
      g.translate(-b.x, -b.y);
      const r = b.caught ? 39 : 29;
      if (b.element !== undefined) text(g, ["♨", "≈", "ϟ"][b.element], b.x, b.y - 42, 30);
      if (hp) ring(g, b.x, b.y, r + 4, b.color ? "#42aaff" : "#ff4e5c");
      if (!b.caught && !b.moon) text(g, "LUNA"[letters], b.x, b.y, 28);
      if (!b.caught && b.moon) text(g, "🌙", b.x, b.y, 25);
      const caught = b.caught && art(g, "bubblo1", b.x, b.y, r * 1.45, { rot: clock * 1.6 });
      const pic = art(g, "e-bubble", b.x, b.y, r * 2.15, { alpha: 0.92 });
      if (pic) {
        if (b.caught) ring(g, b.x, b.y, r + 2, b.age > 5 ? "#ff7d46" : "#87f9ff", 1 - b.age / 6.5);
        if (!b.caught && !b.moon) text(g, "LUNA"[letters], b.x, b.y, 28, "#1c3a78");
        g.restore();
        continue;
      }
      void caught;
      oval(g, b.x, b.y, r, r, b.caught ? "#7154b7" : "#378cb590");
      ring(g, b.x, b.y, r, b.caught && b.age > 5 ? "#ff7d46" : "#87f9ff", b.caught ? 1 - b.age / 6.5 : 1);
      oval(g, b.x - 13, b.y - 16, 9, 5, "#fff");
      if (b.caught) {
        text(g, "••", b.x, b.y + 4, 34);
      }
      g.restore();
    }
    for (const a of sparks) {
      oval(g, a.x, a.y, 14, 14, "#ff603b");
      oval(g, a.x, a.y, 7, 7, "#ffe7ad");
    }
    if (wave > 0) ring(g, wx, wy, 420 * (1 - wave / 1.35), "#fef691");
    if (age > 22) text(g, "👻", ghost.x, ghost.y, 47);
    if (light > 0) {
      if (kind === 1) line(g, ax, ay, ax, 853, "#44dcffaa", 110);
      else line(g, 0, ay, 720, ay, kind === 0 ? "#ff842599" : "#ffff99", 22);
    }
    if (hp) {
      const pic = art(g, color ? "dragonblue" : "dragonred", 360, 262, 150);
      if (!pic) oval(g, 360, 246, 54, 40, color ? "#438af4" : "#d33347");
      if (!pic) for (const sign of [-1, 1]) oval(g, 360 + sign * 24, 233, 10, 11, "white");
      for (let i = 0; i < hp; i++) oval(g, 339 + i * 21, 256, 8, 8, "#fff781");
    }
    for (const a of pearls) if (a.fruit !== undefined) text(g, a.fruit ? "🍐" : "🍎", a.x, a.y, 32);
    if (!retry) {
      g.save();
      g.translate(hero.x, hero.y);
      g.scale(hero.face * 0.82, 1.05);
      runner(g, 0, 0, Math.abs(hero.vx) > 10 ? clock : 0, "#24d2ce", { at: hero.x, face: 1, vy: hero.vy });
      ring(g, 31, -47, 10, "#fbbe5f");
      g.restore();
      if (blink > 0 || armor) ring(g, hero.x, hero.y - 36, 43, armor ? "#ffeb84" : "#bafaff77");
    }
    g.restore();
    slab(g, 0, 161, 720, 44, "#181538", 0);
    text(g, "☾ " + room + " / " + rooms, 95, 183);
    text(g, wind < 0 ? "‹ ‹ ‹" : "› › ›", 266, 182);
    text(g, "◉ " + beasts.length, 441, 183);
    text(g, "LUNA".slice(0, letters) + "·".repeat(4 - letters), 610, 183, 25, "#ffdf77");
    if (signal)
      signal.options.forEach((w, i) => {
        const x = nozzle(i);
        ring(g, x, 268, 56, Math.abs(x - hero.x) < 76 ? "#fc5" : "#9ff");
        if (Math.abs(x - hero.x) < 76) line(g, x, 324, hero.x, screenY(hero.y - 56), "#ffc63588", 4);
        c.item(g, w, signal!.mode, x, 268, 86, { box: 102, hl: +(c.hintOn && w === signal!.target) });
      });
    if (clear || retry) {
      slab(g, 120, 438, 480, 77, "#172351");
      text(g, clear ? "✦ ✓ ✦" : "↶", 360, 476, 32);
    }
  }
  let anchor: Pt | undefined;
  onSurge(c, () => {
    wave = 1.35;
    wx = hero.x;
    wy = hero.y;
    sparks.length = 0;
    armor = true;
  });
  return {
    draw,
    update: tick,
    solve: pilot,
    plan,
    act: blow,
    dir: command,
    move(p: Pt) {
      if (!anchor) return;
      const dx = p.x - anchor.x,
        dy = p.y - anchor.y;
      if (Math.abs(dx) > 32) {
        command(dx < 0 ? "left" : "right");
        step = 999;
      }
      if (dy < -53) {
        command("up");
        anchor = p;
      } else if (dy > 69) {
        command("down");
        anchor = p;
      }
    },
    down(p: Pt) {
      anchor = p;
      if (signal) {
        command(p.x < hero.x ? "left" : "right");
        return;
      }
      for (const b of bubbles)
        if (b.caught && Math.hypot(p.x - b.x, p.y - screenY(b.y)) < 46) {
          pop(b);
          return;
        }
      if (p.y < 875) {
        command(p.x < hero.x ? "left" : "right");
        step = 999;
        blow();
        shots = true;
        return;
      }
      blow();
      shots = true;
    },
    up() {
      anchor = undefined;
      shots = false;
      step = Math.min(step, 0.16);
    },
    destroy: remove,
    dbg: () => ({
      read,
      hero,
      bars,
      beasts,
      bubbles,
      caught,
      freed,
      popped,
      bounces,
      chain,
      loot,
      room,
      age,
      armor,
      signal,
      wave,
    }),
  };
}
