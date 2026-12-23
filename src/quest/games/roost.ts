import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

import { T } from "../spoken";
import { clamp } from "../draw";
import { oval, slab, ring, runner, retain, type G } from "./field";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
export const justa: GameDef = {
  id: "justa",
  mechanic: "aerial-joust",
  name: { es: "Justa del cielo", en: "Sky Tilt" },
  theme: "sunset",
  icon: "🪶",
  goal: 8,
  howto: {
    es: "Ataca desde arriba y recoge los huevos antes de que nazcan.",
    en: "Strike from above and grab eggs before they hatch.",
  },
  make: (c) => guided(c, "justa", () => roost(c, true)),
};
type Flyer = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: number;
  flap: number;
  safe: number;
  dead: boolean;
  mind: number;
  arrival: number;
};
type Egg = { x: number; y: number; vx: number; vy: number; age: number; gone: boolean; order?: number };
type Ledge = { x: number; y: number; w: number; phase: number; home: number; end?: number; wood?: boolean };
const gap = (a: number, b: number) => ((a - b + 1080) % 720) - 360;
function wing(g: G, p: Flyer, ally: boolean) {
  g.save();
  g.translate(p.x, p.y);
  const m = g.getTransform();
  g.scale(p.dir * 0.78 * Math.min(1.12, Math.hypot(m.b, m.d) / Math.hypot(m.a, m.c)), 0.78);
  const color = ally ? "#32efe0" : p.mind === 1 ? "#eb5576" : p.mind === 2 ? "#a8bcca" : "#596dff";
  const dark = ally ? "#075972" : "#5d243e";
  // Two sweeping tails and layered feathers show direction even in silhouette.
  for (let i = 0; i < 2; i++) {
    g.fillStyle = i ? dark : color;
    g.beginPath();
    g.moveTo(-24, -10);
    g.quadraticCurveTo(-70, 20, -85, 7 + i * 22);
    g.quadraticCurveTo(-44, 46, -7, 9);
    g.fill();
  }
  runner(g, -4, -3, 0, dark);
  oval(g, 0, 0, 49, 24, dark);
  oval(g, 4, -3, 44, 18, color);
  oval(g, 32, -14, 23, 24, color);
  oval(g, 40, -10, 15, 13, "#fff0cb");
  oval(g, 42, -18, 5, 6, "#14203b");
  oval(g, 44, -20, 2, 2, "white");
  g.fillStyle = "#ffac39";
  g.beginPath();
  g.moveTo(51, -17);
  g.lineTo(72, -9);
  g.lineTo(52, -4);
  g.fill();
  g.rotate(-0.55 + Math.max(0, p.flap) * 7);
  for (let i = 0; i < 4; i++) {
    oval(g, -23 - i * 6, 6 - i * 6, 33 - i * 2, 9, i === 3 ? "#fff7d0" : i % 2 ? color : dark);
  }
  g.restore();
}
function say(g: G, str: string, x: number, y: number, size = 27, color = "#fff8db", width = 650) {
  g.fillStyle = color;
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(str, x, y, width);
}
export function roost(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "justa", ["↑", "↓"]);
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const rivals: Flyer[] = [],
    eggs: Egg[] = [],
    ledges: Ledge[] = [];
  const flyer = (x: number, y: number, mind: number): Flyer => ({
    x,
    y,
    mind,
    arrival: 0,
    vx: 0,
    vy: 0,
    dir: 1,
    safe: 1,
    flap: 0,
    dead: false,
  });
  const hero = flyer(360, 728, 0);
  let time = 0,
    wave = 0,
    age = 0,
    steer = 0,
    hold = 0,
    ready = 0,
    respawn = 0,
    shield = 1,
    won = 0,
    hatched = 0,
    collected = 0,
    dive = 0,
    duels = 0;
  let wind: Round | undefined,
    power = 0,
    notice = 0;
  const order = [T.firstEgg, T.secondEgg, T.thirdEgg],
    colors = ["", T.powerRed, T.grayBird, T.powerBlue];
  let troll = 0,
    timer = 0,
    skid = 0,
    dragon = -200,
    dy = 0,
    next = 19,
    ordinal = 1,
    perfect = true,
    rescue = 0;
  const nestSpacing = 172;
  const nest = (i: number) => 360 + (i - 1) * nestSpacing;
  function mark() {
    if (!radio || wind || c.progress >= Math.floor((wave * c.goal) / waves) || respawn > 0) return;
    wind = c.round(3);
    read = 3.2;
  }
  function plunge() {
    if (read || respawn > 0 || ready || won || c.over) return;
    dive = 0.43;
    hero.vy = 246;
    if (!wind || hero.y > 710) return;
    const i = clamp(Math.round((hero.x - nest(0)) / nestSpacing), 0, 2);
    if (Math.abs(hero.x - nest(i)) > 85) return;
    const ok = wind.options[i] === wind.target;
    c.answer(ok, nest(i), 766);
    if (ok) {
      shield = 1;
      power = 5.8;
      hero.safe = Math.max(hero.safe, power);
      notice = 1.35;
      c.fx.burst(nest(i), 765, "#7fffe6", 13);
    } else {
      shield = 0;
      power = 0;
      notice = -1.5;
    }
    wind = undefined;
  }
  const waves = 5 + Math.floor((level - 1) / 4);
  function round() {
    wave++;
    perfect = true;
    next = 19;
    dragon = -200;
    timer = 0;
    ordinal = 1;
    age = 0;
    ledges.length = 0;
    const offset = (wave + level) % 3;
    for (const [a, b, w] of [
      [360, 770, 240],
      [105, 595, 165],
      [615, 595, 165],
      [360, 462, 140],
    ]) {
      const x = a === 360 ? a + (b === 462 ? (offset - 1) * 125 : 0) : a;
      ledges.push({
        x,
        home: x,
        wood: b === 462 || a === 105,
        end: wave < 2 || b === 770 ? undefined : b === 462 ? 7 : a === 105 ? 12 : 19,
        y: b + (a === 105 ? offset * 30 : a === 615 ? -offset * 24 : 0),
        w: w - level * 3,
        phase: b,
      });
    }
    if (wave === 3) {
      for (let i = 0; i < 3; i++)
        eggs.push({ x: 185 + i * 175, y: 322 + i * 24, vx: 0, vy: -50, age: -i * 0.7, gone: false, order: i + 1 });
      if (radio) c.say(order[0]);
      return;
    }
    const n = wave === 1 ? 2 : wave === 2 ? 3 : 4;
    for (let i = 0; i < n; i++) {
      const p = flyer(
        (105 + Math.floor(i / 2) * 122) * (i % 2 ? -1 : 1) + 720 * (i % 2),
        370 + 65 * i,
        1 + ((wave + i + level) % 3),
      );
      p.safe = 0.65;
      p.arrival = 1 + i * 2.75;
      rivals.push(p);
    }
    hero.safe = Math.max(hero.safe, 3.2);
  }
  round();
  function flap() {
    if (read || hero.flap > 0 || respawn > 0 || won || c.over) return;
    if (skid > 0 && hero.vx * (+c.held("right") - +c.held("left") || steer) < 0) {
      hero.vx *= -0.22;
      skid = 0;
      c.sfx("tick");
    }
    hero.flap = 0.155;
    hero.vy = Math.max(-525, Math.min(0, hero.vy) - 284);
    c.sfx("jump");
  }
  function point(p: Pt) {
    steer = clamp((p.x - 360) / 170, -1, 1);
    hold = 0.38;
  }
  function hit() {
    if (hero.safe > 0 || respawn > 0) return;
    hero.safe = 2.5;
    hero.vy = -335;
    hero.vx *= -0.5;
    if (shield > 0) {
      shield--;
      c.fx.burst(hero.x, hero.y, "#7cffff", 12);
      c.sfx("bad");
    } else {
      if (rescue) {
        rescue = 0;
        hero.safe = 3;
        hero.vy = -445;
        return;
      }
      c.hurt(hero.x, hero.y);
      respawn = 0.84;
      steer = 0;
    }
  }
  function slide(p: Flyer | Egg, dt: number) {
    const Y = p.y;
    p.vy = Math.min(620, p.vy + dt * 752);
    p.x = (p.x + dt * p.vx + 720) % 720;
    p.y += p.vy * dt;
    if (p.y < 317) {
      p.y = 317;
      p.vy = Math.max(44, p.vy);
    }
    if (p.vy > 0 && (p !== hero || dive <= 0))
      for (const b of ledges)
        if (Y + 20 <= b.y && p.y + 20 >= b.y && Math.abs(p.x - b.x) < b.w / 2 + 8) {
          p.y = b.y - 20;
          p.vy = 0;
          if (p === hero && b.wood && Math.abs(hero.vx) > 160) {
            skid = 0.42;
            p.vx *= 0.998;
          } else p.vx *= 0.94;
        }
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    time += dt;
    power -= dt;
    notice -= Math.sign(notice) * Math.min(Math.abs(notice), dt);
    age += dt;
    if (won) {
      won += dt;
      if (won >= 1.45) c.finish(c.progress >= c.goal);
      return;
    }
    if (ready > 0) {
      ready -= dt;
      if (ready <= 0) {
        ready = 0;
        round();
      }
      return;
    }
    skid -= dt;
    retain(ledges, (b) => !b.end || age < b.end);
    timer -= dt;
    if (timer <= 0) {
      timer = 6;
      troll = hero.x;
    }
    if (age > next) {
      dragon = -65;
      dy = hero.y;
      next += 12;
      if (radio) c.say(T.watchBird);
    }
    if (dragon >= -65 && dragon < 830) {
      dragon += dt * 288;
      if (respawn <= 0 && Math.hypot(hero.x - dragon, hero.y - dy) < 65) {
        if (hero.dir < 0 && Math.abs(hero.y - dy) < 19 && hero.x > dragon) {
          c.extraCoins += 3;
          hero.safe = 3;
          c.sfx("good");
          dragon = -200;
        } else hit();
      }
    }
    hold -= dt;
    dive -= dt;
    hero.safe -= dt;
    hero.flap -= dt;
    for (const b of ledges)
      if (b.y !== 770 && wave + level > 3)
        b.x = b.home + Math.sin(time * 1.25 + b.phase) * Math.min(62, 24 + level * 4);
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0) {
        Object.assign(hero, flyer(360, 712, 0));
        hero.safe = 3;
        shield = 1;
      }
    } else {
      const dir = +c.held("right") - +c.held("left") || (hold > 0 ? steer : 0);
      hero.vx = clamp(hero.vx + dir * dt * 977, -354, 354) * Math.pow(skid > 0 ? 0.999 : dir ? 0.98 : 0.78, dt * 10);
      if (Math.abs(hero.vx) > 24) hero.dir = Math.sign(hero.vx);
      slide(hero, dt);
      if (timer < 4.5 && timer > 3.8 && hero.y > 774 && Math.abs(gap(hero.x, troll)) < 60) {
        hit();
        hero.vy = -430;
      }
      if (hero.y > 859) {
        hit();
        hero.y = 828;
        hero.vy = -422;
      }
    }
    for (const p of rivals) {
      if (age < p.arrival) continue;
      if (age - p.arrival < dt && radio && !wind) c.say(colors[p.mind]);
      p.safe -= dt;
      p.flap -= dt;
      const d = gap(hero.x, p.x);
      const altitude =
        hero.y +
        (p.mind === 1 ? -61 : p.mind === 2 ? 33 : Math.sin(age * 4) * 76 - 20) +
        Math.sin(age * 2 + p.mind) * 46;
      const cap = 98 + level * 6 + wave * 11 + p.mind * 9;
      p.vx += clamp(d * 1.9 - p.vx, -dt * 238, dt * 238);
      p.vx = clamp(p.vx, -cap, cap);
      if (Math.abs(p.vx) > 10) p.dir = Math.sign(p.vx);
      if (
        p.flap <= 0 &&
        (p.y > Math.max(430 + 25 * Math.sin(age * 1.4 + p.mind), altitude) || p.y > 733) &&
        p.vy >= 0
      ) {
        p.vy = -310 - level * 4;
        p.flap = 0.24;
      }
      slide(p, dt);
      if (p.y > 848) {
        p.y = 835;
        p.vy = -466;
      }
      if (respawn > 0 || p.safe > 0 || Math.abs(d) > 63 || Math.abs(p.y - hero.y) > 51) continue;
      const height = p.y - hero.y;
      if (height > 12) {
        duels++;
        if (height > 40) {
          c.extraCoins++;
          c.fx.popup(hero.x, hero.y - 70, "+1", "#fce579");
        }
        p.dead = true;
        hero.vy = -189;
        hero.safe = Math.max(1.6, hero.safe);
        eggs.push({ x: p.x, y: p.y, vx: p.vx * 0.42, vy: -81, age: 0, gone: false });
        c.fx.burst(p.x, p.y, "#ffe18b", 11);
        c.sfx("pop");
      } else {
        p.safe = 0.55;
        p.vx = -Math.sign(d || 1) * 264;
        hero.vx = -p.vx;
        if (height < -12) hit();
        else {
          hero.vy = -293;
          p.vy = 139;
          c.sfx("tick");
        }
      }
    }
    retain(rivals, (p) => !p.dead);
    for (const egg of eggs) {
      egg.age += dt;
      slide(egg, dt);
      if (egg.y > 838) {
        egg.y = 838;
        egg.vy = -168;
        egg.vx *= 0.86;
      }
      if (egg.age > 0.28 && respawn <= 0 && Math.hypot(gap(egg.x, hero.x), egg.y - hero.y) < 61) {
        egg.gone = true;
        collected++;
        if (egg.order) {
          if (egg.order !== ordinal) perfect = false;
          ordinal++;
          if (radio && ordinal < 4) c.say(order[ordinal - 1]);
          if (ordinal === 4) {
            c.extraCoins += perfect ? 9 : 3;
            if (perfect) rescue = 1;
          }
        }
        c.sfx("good");
        c.fx.burst(egg.x, egg.y, "#fffad1", 8);
        if (egg.order && egg.order === 3) {
          shield = 1;
          c.extraCoins++;
        }
      } else if (egg.age > 8 - level * 0.24) {
        egg.gone = true;
        hatched++;
        perfect = false;
        const p = flyer(egg.x, egg.y, 3);
        p.vy = -390;
        rivals.push(p);
        c.sfx("bad");
      }
    }
    retain(eggs, (e) => !e.gone);
    if (notice === 0) mark();
    if (!rivals.length && !eggs.length && (!radio || c.progress >= Math.floor((wave * c.goal) / waves))) {
      if (wave === waves) won = 0.01;
      else {
        ready = 2.6;
        shield = 1;
      }
    }
  }
  function paint(g: G) {
    const sky = g.createLinearGradient(0, 200, 0, 978);
    sky.addColorStop(0, "#293763");
    sky.addColorStop(0.55, "#ae6383");
    sky.addColorStop(1, "#ffa95c");
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    oval(g, 478, 556, 129, 129, "#ffda91");
    for (let j = 0; j < 3; j++) {
      g.fillStyle = ["#b05a74", "#743967", "#482951"][j];
      g.beginPath();
      g.moveTo(0, 970);
      for (let i = 0; i <= 720; i += 24)
        g.lineTo(i, 620 + 78 * j + Math.cos(i / 83 + j * 4) * 65 + Math.sin(i / 38 + j * 7) * 29);
      g.lineTo(720, 980);
      g.fill();
    }
    for (const b of ledges) {
      if (b.end && b.end - age < (b.wood ? 2.3 : 4)) say(g, b.wood ? "madera" : "piedra", b.x, b.y - 20, 20);
      else if (b.wood) say(g, "resbaloso", b.x, b.y + 36, 17);
      const X = b.x - b.w / 2;
      slab(g, X + 12, b.y, b.w - 24, 42, "#302147", 16);
      slab(g, X, b.y, b.w, 24, "#523659", 7);
      slab(g, X, b.y, b.w, 9, "#fac579", 5);
      for (let j = 24; j < b.w - 12; j += 27) oval(g, X + j, b.y + 21, 4, 4, "#dc8374");
    }
    slab(g, 0, 878, 720, 124, "#51244a", 0);
    for (let j = 0; j < 40; j++) {
      const X = j * 19,
        Y = 882 + Math.sin(time * 4 + j) * 6;
      oval(g, X, Y, 20, 12, "#ff6942");
      oval(g, X, Y, 10, 5, "#ffd06e");
    }
    for (const p of rivals) {
      if (age >= p.arrival) {
        wing(g, p, false);
        say(g, colors[p.mind], p.x, p.y - 68, 18);
      } else if (p.arrival - age < 1) ring(g, p.x, p.y, 42, "#ffb396", 1 - (p.arrival - age));
    }
    for (const e of eggs) {
      if (e.order) say(g, order[e.order - 1], e.x, e.y - 50, 20);
      oval(g, e.x, e.y, 22, 31, "#fff3c6");
      oval(g, e.x - 5, e.y, 6, 8, "#dda34c");
      ring(g, e.x, e.y, 35, "#ff8e67", 1 - e.age / (8 - level * 0.24));
    }
    if (respawn <= 0) {
      if (shield || hero.safe > 0) ring(g, hero.x, hero.y - 23, 61, hero.safe > 0 ? "#fffff5" : "#74ffed88");
      wing(g, hero, true);
      textArrow(g, hero.x, hero.y - 95);
      const rival = rivals
        .filter((p) => age >= p.arrival)
        .sort((a, b) => Math.abs(gap(a.x, hero.x)) - Math.abs(gap(b.x, hero.x)))[0];
      if (rival)
        say(g, rival.y > hero.y + 12 ? "más alto" : rival.y < hero.y - 12 ? "más bajo" : "igual", 360, 262, 21);
      if (timer > 3.8) say(g, timer > 4.5 ? "caliente" : "🖐️", clamp(troll, 60, 660), 820, timer > 4.5 ? 21 : 74);
      if (dragon >= -65 && dragon < 830) {
        say(g, "🦖", dragon, dy, 69);
        ring(g, dragon + 27, dy, 14, "#ffdf54");
      }
    }
    slab(g, 0, 173, 720, 68, "#131634");
    say(g, "◆ " + wave + " / " + waves, 103, 206);
    say(g, "⚔ " + duels, 342, 206);
    say(g, "◉ " + collected, 579, 206);
    if (power > 0) slab(g, 100, 230, (520 * power) / 5.8, 7, "#58ffdd");
    if (notice) say(g, notice > 0 ? "+ ⬡" : "− ⬡", 360, 282, 32);
    if (wind)
      wind.options.forEach((w, i) => {
        const x = nest(i);
        oval(g, x, 769, 58, 56, "#40396c");
        c.item(g, w, wind!.mode, x, 769, 84, { box: 95, hl: +(c.hintOn && w === wind!.target) });
        if (Math.abs(hero.x - x) <= 85) textArrow(g, x, 700);
      });
    if (ready || won) say(g, "✦ ✓ ✦", 360, 444, 37);
  }
  function textArrow(g: G, x: number, y: number) {
    g.fillStyle = "#7fffee";
    g.beginPath();
    g.moveTo(x - 11, y - 9);
    g.lineTo(x, y + 6);
    g.lineTo(x + 11, y - 9);
    g.fill();
  }
  function plan(index: number) {
    if (read || respawn > 0 || ready || won) return;
    const goal = index >= 0 ? { x: nest(index), y: 558 } : (eggs[0] ?? rivals.find((p) => age >= p.arrival));
    if (!goal) return { ax: 0, up: hero.y > 550 && hero.vy > 0, down: false };
    const dx = gap(goal.x, hero.x),
      y = index >= 0 ? 560 : eggs.length ? goal.y + 28 : Math.min(450, goal.y - 76);
    const error = dx - hero.vx * 0.23;
    return {
      ax: Math.abs(error) < 14 ? 0 : Math.sign(error),
      up: hero.y + hero.vy * 0.19 > y && hero.vy > -110,
      down:
        index >= 0 ? Math.abs(dx) < 72 && hero.y < 690 : !wind && !!eggs.length && goal.y > hero.y + 62 && dive <= 0,
    };
  }
  navigate(c, (word) => {
    const i = wind?.options.indexOf(word) ?? -1;
    if (i >= 0) travelTo(i);
  });
  function pilot() {
    travelTo(wind ? wind.options.indexOf(wind.target) : -1);
  }
  function travelTo(goal: number) {
    const p = plan(goal);
    if (!p) return;
    steer = p.ax;
    hold = 0.24;
    if (p.down) plunge();
    else if (p.up) flap();
  }
  onSurge(c, () => {
    power = 5.8;
    hero.safe = Math.max(hero.safe, power);
    shield = 1;
  });
  return {
    update: tick,
    draw: paint,
    solve: pilot,
    down(p: Pt) {
      if (p.y > 895 && Math.abs(p.x - 360) < 100) {
        plunge();
        return;
      }
      point(p);
      flap();
    },
    move(p: Pt) {
      if (c.ptr.down) point(p);
    },
    plan,
    act: flap,
    dir(d: string) {
      if (d === "down") {
        plunge();
      }
      if (d === "up") flap();
    },
    destroy: remove,
    dbg: () => ({
      read,
      dragon,
      troll,
      skid,
      ordinal,
      power,
      notice,

      target: wind ? wind.options.indexOf(wind.target) : -1,
      hero,
      eggs,
      rivals,
      wave,
      duels,
      hatched,
      collected,
      won,
      time,
      shield,
    }),
  };
}
