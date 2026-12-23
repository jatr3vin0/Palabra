import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Dir, Round } from "../engine";
import { oval, slab, ring, runner, line, retain, type G } from "./field";
import { clamp } from "../draw";
export const pompas: GameDef = {
  id: "pompas",
  mechanic: "bubble-capture",
  name: { es: "Pompas de luna", en: "Moon Bubbles" },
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
    if (!radio || signal || c.over || c.progress >= quota()) return;
    signal = c.round(3);
    read = 3.2;
    shots = false;
  }
  function setup() {
    room++;
    hp = room === rooms ? 3 : 0;
    clean = true;
    ghost = { x: 10, y: 300 };
    if (radio) c.say(T.moonL);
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
    if (read || cool > 0 || retry || clear || c.over) return;
    if (signal) {
      const i = signal.options.findIndex((_, j) => Math.abs(hero.x - nozzle(j)) < 76);
      if (i < 0) return;
      const ok = signal.options[i] === signal.target;
      c.answer(ok, nozzle(i), 312);
      signal = undefined;
      wave = ok ? 1.35 : 0;
      wx = hero.x;
      wy = hero.y;
      armor = ok;
      if (!ok) {
        cool = 0.45;
        return;
      }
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
    c.sfx("tick");
  }
  function pop(b: Bubble, n = 1, star = wave > 0) {
    if (b.gone || !b.caught) return;
    b.gone = b.caught.gone = true;
    popped++;
    if (hp && color === b.color) {
      hp--;
      color = 1 - color;
      c.fx.popup(360, 270, "−1", "#fff");
      if (radio && hp) c.say(colors[color]);
    }
    if (n > 1) {
      c.extraCoins += star ? 2 * n : n;
      if (star) fast = 5;
      if (radio) c.say(n >= 4 ? T.bubbleFour : n === 3 ? T.chargeThree : T.chargeTwo);
    }
    if (b.element !== undefined) {
      kind = b.element;
      light = 0.46;
      ax = b.x;
      ay = b.y;
      if (radio) c.say(elements[kind]);
      for (const a of beasts)
        if (
          !a.trapped &&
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

    c.fx.burst(b.x, b.y, "#82ffff", 15);
    c.sfx("good");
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
    blink = 2;
    if (armor) {
      armor = false;
      c.sfx("bad");
      return;
    }
    c.hurt(hero.x, hero.y - 36);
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
      c.sfx("pop");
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
          c.sfx("pop");
          break;
        }
    }
    if (hero.y < 202) {
      hero.y = 202;
      hero.vy = 0;
    }
  }
  function drift(dt: number) {
    for (const b of bubbles) {
      b.age += dt;
      if (!b.caught && b.age < 0.42) b.x += b.vx * dt;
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
            c.sfx("pop");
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
          c.fx.burst(b.x, b.y, "#ff7157", 10);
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
            c.sfx("tick");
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
    age += dt;
    fast -= dt;
    light -= dt;
    if (age > 22) {
      if (age - dt <= 22 && radio) c.say(T.bubbleHurry);
      const d = Math.hypot(hero.x - ghost.x, hero.y - 35 - ghost.y);
      if (d < 40) hit();
      ghost.x += ((hero.x - ghost.x) * dt * 87) / Math.max(1, d);
      ghost.y += ((hero.y - 35 - ghost.y) * dt * 87) / Math.max(1, d);
    }
    move(dt);
    if (shots) blow();
    drift(dt);
    for (const a of beasts) {
      if (a.trapped) continue;
      a.x += a.dir * a.speed * (a.angry ? 1.68 : 1) * dt;
      if (a.x <= a.bar.left + 24) a.dir = 1;
      if (a.x >= a.bar.right - 24) a.dir = -1;
      if (Math.hypot(a.x - hero.x, a.y - hero.y + 35) < 39) hit();
      a.charge -= dt;
      if (a.charge <= 0 && (a.angry || a.bar === bars[3] || age > 19)) {
        const dx = hero.x - a.x,
          dy = hero.y - 33 - a.y,
          r = 190 / Math.max(1, Math.hypot(dx, dy));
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
    retain(sparks, (a) => a.x >= 0 && a.x <= 720 && a.y > 170 && a.y <= 880);
    for (const a of pearls) {
      if (a.vy) a.y = Math.min(floor - 21, a.y + dt * a.vy);
      if (Math.hypot(a.x - hero.x, a.y - hero.y + 35) < 53) {
        loot++;
        if (!a.vy || loot % 3 === 1) armor = true;
        if (!a.vy || loot % 5 === 0) c.extraCoins++;
        c.sfx("tick");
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
      if (radio) c.say(colors[color]);
    }
    if (!signal && cool <= 0 && wave <= 0) refill();
    if (!beasts.length && (!radio || c.progress >= quota())) {
      clear = 2.4;
      if (clean) c.extraCoins += 2;
      if (radio) c.say(fruit[room % 2]);
      for (let i = 0; i < 7; i++) pearls.push({ x: 60 + i * 100, y: 300 + i * 33, vx: 0, vy: 342, fruit: i % 2 });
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
  navigate(c, (word) => {
    const i = signal?.options.indexOf(word) ?? -1;
    if (i >= 0) travelTo(i);
  });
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
    g.fillStyle = "#0c1136";
    g.fillRect(0, 0, 720, 1000);
    oval(g, wind < 0 ? 604 : 116, 307, 72, 72, "#5c65b8");
    oval(g, wind < 0 ? 582 : 94, 286, 62, 62, "#191d51");
    for (let i = 0; i < 70; i++)
      oval(
        g,
        (i * 163 + 720 + ((wind * clock * 11) % 720)) % 720,
        198 + ((i * 71) % 650),
        (i % 3) + 1,
        (i % 3) + 1,
        "#8ab8ff88",
      );
    for (const a of bars) {
      slab(g, a.left, a.y, a.right - a.left, 23, "#36488f");
      slab(g, a.left, a.y, a.right - a.left, 8, "#77eee7");
      for (let x = a.left + 19; x < a.right - 12; x += 35) line(g, x, a.y + 13, x + 6, a.y + 13, "#8495f7", 4);
    }
    for (const a of pearls) {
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
        g.scale(Math.min(1.12, (1.16 * m.d) / m.a), 1);
        g.translate(-x, 0);
        oval(g, x, y + 18, 21, 8, "#090e29");
        for (const k of [-1, 1]) oval(g, x + k * 24, y - 9, 9, 13 + 6 * Math.sin(clock * 14), "#d5d6ff");
        oval(g, x, y, 26, 24, a.angry ? "#ff633d" : "#d9459a");
        for (const k of [-1, 1]) {
          oval(g, x + k * 9, y - 4, 8, 10, "#ffeef1");
          oval(g, x + k * 9 + a.dir * 3, y - 4, 4, 6, "#1c1539");
        }
        g.restore();

        if (a.charge < 0.8 && (a.angry || a.bar === bars[3] || age > 19)) ring(g, x, y, 33, "#ff9253");
      }
    for (const b of bubbles) {
      const r = b.caught ? 39 : 29;
      if (b.caught && b.age > 5) text(g, T.flyFast, b.x, b.y - 52, 18);
      else if (b.element !== undefined) text(g, elements[b.element], b.x, b.y - 41, 18);
      if (hp) ring(g, b.x, b.y, r + 4, b.color ? "#42aaff" : "#ff4e5c");
      if (!b.caught && !b.moon) text(g, "LUNA"[letters], b.x, b.y, 28);
      if (!b.caught && b.moon) text(g, "🌙", b.x, b.y, 25);
      oval(g, b.x, b.y, r, r, b.caught ? "#7154b7" : "#378cb590");
      ring(g, b.x, b.y, r, b.caught && b.age > 5 ? "#ff7d46" : "#87f9ff", b.caught ? 1 - b.age / 6.5 : 1);
      oval(g, b.x - 13, b.y - 16, 9, 5, "#fff");
      if (b.caught) {
        text(g, "••", b.x, b.y + 4, 34);
      }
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
    if (hp) text(g, "👹 " + colors[color] + " ×" + hp, 360, 233, 26);
    for (const a of pearls) if (a.fruit !== undefined) text(g, a.fruit ? "🍐" : "🍎", a.x, a.y, 32);
    if (!retry) {
      g.save();
      g.translate(hero.x, hero.y);
      g.scale(hero.face * 0.78, 0.78);
      runner(g, 0, 0, hero.vx ? clock : 0, "#24d2ce");
      ring(g, 31, -47, 10, "#fbbe5f");
      g.restore();
      if (blink > 0 || armor) ring(g, hero.x, hero.y - 36, 43, armor ? "#ffeb84" : "#bafaff77");
    }
    slab(g, 0, 161, 720, 44, "#181538", 0);
    text(g, "☾ " + room + " / " + rooms, 95, 183);
    text(g, wind < 0 ? "‹ ‹ ‹" : "› › ›", 266, 182);
    text(g, "◉ " + beasts.length, 441, 183);
    text(g, "LUNA".slice(0, letters) + "·".repeat(4 - letters), 610, 183, 25, "#ffdf77");
    if (signal)
      signal.options.forEach((w, i) => {
        const x = nozzle(i);
        ring(g, x, 312, 59, Math.abs(x - hero.x) < 76 ? "#fc5" : "#9ff");
        if (Math.abs(x - hero.x) < 76) line(g, x, 373, hero.x, hero.y - 56, "#ffc63588", 4);
        c.item(g, w, signal!.mode, x, 312, 86, { box: 102, hl: +(c.hintOn && w === signal!.target) });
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
