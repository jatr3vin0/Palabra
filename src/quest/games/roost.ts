import { wing } from "./joustWing";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { thumbs } from "./thumbs";
import { T } from "../spoken";
import { clamp } from "../draw";
import { line, oval, slab, ring, retain, type G } from "./field";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
export const justa: GameDef = {
  id: "justa",
  mechanic: "aerial-joust",
  name: { es: "Justa del cielo", en: "Sky Tilt" },
  theme: "sunset",
  icon: "🪶",
  goal: 3,
  howto: {
    es: "Ataca desde arriba y recoge los huevos antes de que nazcan.",
    en: "Strike from above and grab eggs before they hatch.",
  },
  make: (c) => guided(c, "justa", () => thumbs(c, "justa", roost(c, true))),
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
type Egg = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  gone: boolean;
  order?: number;
};
type Ledge = {
  x: number;
  y: number;
  w: number;
  phase: number;
  home: number;
  end?: number;
  wood?: boolean;
};
const gap = (a: number, b: number) => ((a - b + 1080) % 720) - 360;
const routes = [
  { shelf: [[105, 595, 165], [615, 595, 165], [360, 462, 140]], sky: ["#293763", "#ae6383", "#ffa95c"], winds: 0 },
  { shelf: [[136, 655, 192], [579, 557, 141], [259, 454, 108]], sky: ["#233249", "#557b91", "#ffcf9b"], winds: -24 },
  { shelf: [[104, 548, 133], [601, 662, 177], [435, 494, 154]], sky: ["#242c4d", "#665d9b", "#fabb85"], winds: 28 },
  { shelf: [[185, 590, 179], [598, 530, 146], [320, 419, 134]], sky: ["#293958", "#528a92", "#a9d4bb"], winds: 37 },
  { shelf: [[146, 682, 181], [559, 650, 167], [379, 503, 160]], sky: ["#383059", "#686c8f", "#f0a28b"], winds: -37 },
  { shelf: [[114, 559, 141], [618, 585, 140], [465, 419, 132]], sky: ["#292d59", "#5c5294", "#d096c6"], winds: 45 },
  { shelf: [[204, 622, 180], [547, 541, 145], [119, 427, 130]], sky: ["#303052", "#a05a78", "#f6b99d"], winds: -52 },
  { shelf: [[115, 619, 167], [604, 660, 183], [267, 494, 108]], sky: ["#2d3957", "#497c91", "#8dd8c3"], winds: 58 },
  { shelf: [[162, 543, 143], [574, 480, 138], [392, 635, 136]], sky: ["#313957", "#8b6296", "#caaaef"], winds: -66 },
  { shelf: [[107, 680, 176], [609, 578, 138], [468, 443, 140]], sky: ["#2c234a", "#a55675", "#ed8e82"], winds: 78 },
] as const;
const foothills = ["#b05a74", "#743967", "#482951"];
const baseShelf = [360, 770, 240] as const;

function say(
  g: G,
  str: string,
  x: number,
  y: number,
  size = 27,
  color = "#fff8db",
  width = 650,
) {
  g.fillStyle = color;
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(str, x, y, width);
}
export function roost(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const route = routes[Math.min(9, Math.max(0, level - 1))];
  const skies = new WeakMap<G, CanvasGradient>();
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
    marked: Egg | undefined,
    icon = 0,
    chain = 0,
    decoy = -1,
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
  let caught = 0,
    multiplier = 1,
    bonus = 0,
    lastBonus = 0;
  const festival = () => wave % 3 === 0;
  let cueAt = 0, cueHeard = -1;
  function callOrdinal() {
    const currentWave = wave, currentOrdinal = ordinal;
    cueAt = age;
    cueHeard = -1;
    if (!radio) return;
    const valid = () => wave === currentWave && ordinal === currentOrdinal && !c.over && !ready;
    (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void) => void)(
      order[ordinal - 1], () => {}, valid, () => { cueHeard = age; },
    );
  }
  function canCatch(egg: Egg) {
    return !egg.order || !radio || cueHeard >= 0 && age >= cueHeard + .25 || age >= cueAt + 1.25;
  }
  function take(n: number) {
    if (n !== ordinal) {
      perfect = false;
      c.fx.popup(hero.x, hero.y - 86, "×1", "#ff9873");
      c.sfx("bad");
    }
    caught |= 1 << (n - 1);
    while (ordinal <= 3 && caught & (1 << (ordinal - 1))) ordinal++;
    if (ordinal <= 3) {
      callOrdinal();
      return;
    }
    multiplier = perfect ? 3 : 1;
    lastBonus = 3 * multiplier;
    bonus = 1.8;
    c.extraCoins += lastBonus;
    if (perfect) {
      rescue = 1;
      shield = 1;
    }
    c.fx.burst(
      hero.x,
      hero.y,
      perfect ? "#ffe272" : "#92eeff",
      perfect ? 36 : 18,
    );
    c.fx.popup(
      hero.x,
      hero.y - 85,
      "×" + multiplier + "  +" + lastBonus,
      "#ffe49d",
    );
  }
  function mark() {
    if (
      eggs[0]?.order ||
      !radio ||
      c.progress >= c.goal ||
      !eggs.length ||
      marked ||
      eggs[0].age > 2.6
    )
      return;
    marked = eggs[0];
    if (!wind) wind = c.round(2);
    else c.say(wind.target.es);
    const desired = wind.options.indexOf(wind.target);
    if (chain % 4 === 0) decoy = Math.floor(Math.random() * 4);
    icon =
      wind.options.length === 2 && chain % 4 === decoy ? 1 - desired : desired;
    chain++;
  }
  function plunge() {
    if (respawn > 0 || ready || won || c.over) return;
    dive = 0.43;
    hero.vy = 246;
    if (
      !marked ||
      !wind ||
      Math.abs(gap(marked.x, hero.x)) > 121 ||
      hero.y > marked.y + 41
    )
      return;
    const w = wind.target,
      ok = wind.options[icon] === w;
    c.answer(ok, hero.x, hero.y, undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      shield = 1;
      power = 5.8;
      hero.safe = Math.max(hero.safe, power);
      notice = 1.35;
      c.fx.burst(marked.x, marked.y, "#7fffe6", 13);
    } else {
      shield = 0;
      power = 0;
      notice = -1.5;
    }
    wind = undefined;
    marked = undefined;
  }
  const waves = 5 + Math.floor((level - 1) / 4);
  function round() {
    wave++;
    perfect = true;
    next = 19;
    dragon = -200;
    timer = 0;
    ordinal = 1;
    caught = 0;
    multiplier = 1;
    lastBonus = 0;
    age = 0;
    ledges.length = 0;
    const offset = (wave + level) % 3;
    for (let i = 0; i < 4; i++) {
      const [a, b, w] = i === 0 ? baseShelf : route.shelf[i - 1];
      const wood = i === 1 || i === 3;
      const x = a + (i === 3 ? (offset - 1) * 38 : 0);
      ledges.push({
        x,
        home: x,
        wood,
        end: wave < 2 || i === 0 ? undefined : i === 3 ? 7 : i === 1 ? 12 : 19,
        y: b + (i === 1 ? offset * 16 : i === 2 ? -offset * 13 : 0),
        w: w - level * 2,
        phase: b,
      });
    }
    if (festival()) {
      for (let i = 0; i < 3; i++)
        eggs.push({
          x: 185 + ((i + ((level + wave) % 3)) % 3) * 175,
          y: 322 + i * 24,
          vx: wave > 3 ? (i % 2 ? 52 : -52) : 0,
          vy: -50,
          age: -i * 0.86,
          gone: false,
          order: i + 1,
        });
      callOrdinal();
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
    if (hero.flap > 0 || respawn > 0 || won || c.over) return;
    if (
      skid > 0 &&
      hero.vx * (+c.held("right") - +c.held("left") || steer) < 0
    ) {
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
        if (
          Y + 20 <= b.y &&
          p.y + 20 >= b.y &&
          Math.abs(p.x - b.x) < b.w / 2 + 8
        ) {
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
    time += dt;
    bonus = Math.max(0, bonus - dt);
    power -= dt;
    notice -= Math.sign(notice) * Math.min(Math.abs(notice), dt);
    age += dt;
    if (won) {
      won += dt;
      if (won >= 1.45) c.finish(true);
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
        b.x =
          b.home +
          Math.sin(time * 1.25 + b.phase) * Math.min(62, 24 + level * 4);
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0) {
        Object.assign(hero, flyer(360, 712, 0));
        hero.safe = 3;
        shield = 1;
      }
    } else {
      if (c.held("up") && dive <= 0) flap();
      const dir = +c.held("right") - +c.held("left") || (hold > 0 ? steer : 0);
      const wind = hero.y < 585 ? route.winds * Math.max(0, Math.sin(age * 1.1)) : 0;
      hero.vx =
        clamp(hero.vx + (dir * 977 + wind) * dt, -354, 354) *
        Math.pow(skid > 0 ? 0.999 : dir ? 0.98 : 0.78, dt * 10);
      if (Math.abs(hero.vx) > 24) hero.dir = Math.sign(hero.vx);
      slide(hero, dt);
      if (
        timer < 4.5 &&
        timer > 3.8 &&
        hero.y > 774 &&
        Math.abs(gap(hero.x, troll)) < 60
      ) {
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
      if (age - p.arrival < dt && radio && !marked) c.say(colors[p.mind]);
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
        (p.y > Math.max(430 + 25 * Math.sin(age * 1.4 + p.mind), altitude) ||
          p.y > 733) &&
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
      if (
        respawn > 0 ||
        p.safe > 0 ||
        Math.abs(d) > 63 ||
        Math.abs(p.y - hero.y) > 51
      )
        continue;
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
        eggs.push({
          x: p.x,
          y: p.y,
          vx: p.vx * 0.42,
          vy: -81,
          age: 0,
          gone: false,
        });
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
      if (egg.age < 0) continue;
      slide(egg, dt);
      if (
        egg === marked &&
        egg.age > 2.6 &&
        wind?.options[icon] !== wind?.target
      ) {
        marked = undefined;
      }
      if (egg.y > 838) {
        egg.y = 838;
        egg.vy = -168;
        egg.vx *= 0.86;
      }
      if (
        egg.age > (egg === marked ? 1.3 : 0.28) &&
        canCatch(egg) &&
        respawn <= 0 &&
        Math.hypot(gap(egg.x, hero.x), egg.y - hero.y) < 61
      ) {
        egg.gone = true;
        collected++;
        if (egg.order) take(egg.order);
        c.sfx("good");
        c.fx.burst(egg.x, egg.y, "#fffad1", 12);
      } else if (egg.age > 8 - level * 0.24) {
        egg.gone = true;
        hatched++;
        if (egg.order) {
          c.fx.burst(egg.x, egg.y, "#ff694f", 24);
          c.fx.popup(egg.x, egg.y - 55, "×0", "#ff8a78");
        }
        perfect = false;
        const p = flyer(egg.x, egg.y, 3);
        p.vy = -390;
        rivals.push(p);
        c.sfx("bad");
      }
    }
    retain(eggs, (e) => !e.gone);
    if (marked?.gone) marked = undefined;
    if (!marked && notice === 0) mark();
    if (!rivals.length && !eggs.length) {
      if (wave === waves && radio && c.progress < c.goal) {
        // Another rider supplies a real dive opportunity after a missed clutch.
        const p = flyer(hero.x < 360 ? 620 : 100, 418, 3);
        p.arrival = age + 1;
        rivals.push(p);
      } else if (wave === waves) won = 0.01;
      else {
        ready = 2.6;
        shield = 1;
      }
    }
  }
  function paint(g: G) {
    let sky = skies.get(g);
    if (!sky) {
      sky = g.createLinearGradient(0, 200, 0, 978);
      sky.addColorStop(0, route.sky[0]);
      sky.addColorStop(.55, route.sky[1]);
      sky.addColorStop(1, route.sky[2]);
      skies.set(g, sky);
    }
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    oval(g, 478, 556, 129, 129, "#ffda91");
    for (let j = 0; j < 3; j++) {
      g.fillStyle = foothills[j];
      g.beginPath();
      g.moveTo(0, 970);
      for (let i = 0; i <= 720; i += 24)
        g.lineTo(
          i,
          620 +
            78 * j +
            Math.cos(i / 83 + j * 4) * 65 +
            Math.sin(i / 38 + j * 7) * 29,
        );
      g.lineTo(720, 980);
      g.fill();
    }
    if (route.winds && Math.sin(age * 1.1) > .2)
      for (let i = 0; i < 9; i++) {
        const x = (7200 + route.winds * time + i * 109) % 720;
        const y = 333 + (i * 79) % 227;
        line(g, x, y, x + Math.sign(route.winds) * 38, y + 4, "#fff8cb50", 2);
      }
    for (const b of ledges) {
      if (b.end && b.end - age < (b.wood ? 2.3 : 4))
        say(g, b.wood ? "madera" : "piedra", b.x, b.y - 20, 20);
      else if (b.wood) say(g, "resbaloso", b.x, b.y + 36, 17);
      const X = b.x - b.w / 2;
      slab(g, X + 12, b.y, b.w - 24, 42, "#302147", 16);
      slab(g, X, b.y, b.w, 24, "#523659", 7);
      slab(g, X, b.y, b.w, 9, "#fac579", 5);
      for (let j = 24; j < b.w - 12; j += 27)
        oval(g, X + j, b.y + 21, 4, 4, "#dc8374");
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
      } else if (p.arrival - age < 1)
        ring(g, p.x, p.y, 42, "#ffb396", 1 - (p.arrival - age));
    }
    for (const e of eggs) {
      if (e.order) {
        if (e.age < 0) {
          say(g, "↓", e.x, 316, 32, "#ffd46a");
          continue;
        }
        if (e.order === ordinal)
          ring(g, e.x, e.y, 43 + 4 * Math.sin(time * 6), "#7affa8");
        say(
          g,
          order[e.order - 1],
          e.x,
          e.y - 53,
          21,
          e.order === ordinal ? "#96ffbe" : "#fff7d9",
        );
      }
      if (marked === e && wind) {
        c.item(g, wind.options[icon], wind.mode, clamp(e.x, 60, 660), e.y, 77, {
          hl: +(c.hintOn && wind.options[icon] === wind.target),
        });
        ring(
          g,
          clamp(e.x, 60, 660),
          e.y,
          48,
          "#ffb960",
          1 - e.age / (8 - level * 0.24),
        );
        continue;
      }
      oval(g, e.x, e.y, 22, 31, "#fff3c6");
      oval(g, e.x - 5, e.y, 6, 8, "#dda34c");
      ring(g, e.x, e.y, 35, "#ff8e67", 1 - e.age / (8 - level * 0.24));
    }
    if (respawn <= 0) {
      if (shield || hero.safe > 0)
        ring(
          g,
          hero.x,
          hero.y - 23,
          61,
          hero.safe > 0 ? "#fffff5" : "#74ffed88",
        );
      wing(g, hero, true);
      textArrow(g, hero.x, hero.y - 95);
      let rival: Flyer | undefined;
      let distance = Infinity;
      for (const p of rivals) if (age >= p.arrival) {
        const dx = Math.abs(gap(p.x, hero.x));
        if (dx < distance) {
          distance = dx;
          rival = p;
        }
      }
      if (rival)
        say(
          g,
          rival.y > hero.y + 12
            ? "más alto"
            : rival.y < hero.y - 12
              ? "más bajo"
              : "igual",
          360,
          262,
          21,
        );
      if (timer > 4.5) say(g, "caliente", clamp(troll, 60, 660), 820, 21);
      else if (timer > 3.8) {
        for (let i = 0; i < 5; i++) {
          const px = troll + (i - 2) * 18;
          line(g, px, 880, px + Math.sin(time * 11 + i) * 14, 796 + Math.abs(i - 2) * 16, "#ff5b52", 12);
          line(g, px, 879, px + 5, 822 + Math.abs(i - 2) * 13, "#ffd477", 5);
        }
      }
      if (dragon >= -65 && dragon < 830) {
        for (let i = 5; i >= 0; i--) {
          const px = dragon - i * 22, py = dy + Math.sin(time * 9 - i) * 15;
          oval(g, px, py, 22 - i * 2, 16 - i, "#763550");
          line(g, px - 8, py, px, py - 18 + i, "#ff877c", 4);
        }
        oval(g, dragon + 24, dy, 24, 16, "#ff9676");
        oval(g, dragon + 29, dy - 6, 5, 4, "#fff3b8");
        line(g, dragon + 25, dy + 12, dragon + 61, dy + 6, "#401b3a", 5);
        ring(g, dragon + 27, dy, 17, "#ffdf54");
      }
    }
    slab(g, 0, 173, 720, 68, "#131634");
    say(g, "◆ " + wave + " / " + waves, 103, 206);
    say(g, "⚔ " + duels, 342, 206);
    say(g, "◉ " + collected, 579, 206);
    if (bonus > 0) {
      slab(g, 187, 326, 346, 60, "#174741", 12);
      say(
        g,
        "×" + multiplier + "  +" + lastBonus + (multiplier === 3 ? "  ♥" : ""),
        360,
        355,
        33,
        "#ffdf7b",
      );
    } else if (
      festival() &&
      ordinal <= 3 &&
      eggs.some((e) => e.order === ordinal)
    ) {
      say(
        g,
        order[ordinal - 1] + "  ×" + (perfect ? 3 : 1),
        360,
        265,
        26,
        "#ffdc7a",
      );
    }
    if (power > 0) slab(g, 100, 230, (520 * power) / 5.8, 7, "#58ffdd");
    if (notice) say(g, notice > 0 ? "+ ⬡" : "− ⬡", 360, 282, 32);
    if (age < 1.35 || ready || won) {
      slab(g, 87, 404, 546, 66, "#181538dc", 16);
      say(
        g,
        won
          ? "SKY SECURED"
          : ready
            ? "WAVE CLEAR"
            : wave === 1
              ? "FLAP ABOVE YOUR RIVALS"
              : festival()
                ? "1 → 2 → 3"
                : "WAVE " + wave,
        360,
        439,
        31,
      );
    }
    say(g, "◀    FLAP", 118, 950, 28);
    say(g, "FLAP    ▶", 596, 950, 28);
    say(g, "↓ DIVE", 360, 949, 27, "#67eadc");
  }
  function textArrow(g: G, x: number, y: number) {
    g.fillStyle = "#7fffee";
    g.beginPath();
    g.moveTo(x - 11, y - 9);
    g.lineTo(x, y + 6);
    g.lineTo(x + 11, y - 9);
    g.fill();
  }
  function pilot() {
    if (respawn > 0 || ready || won) return;
    const goal = eggs[0] ?? rivals.find((p) => age >= p.arrival);
    if (!goal) {
      if (hero.y > 550 && hero.vy > 0) flap();
      return;
    }
    const dx = gap(goal.x, hero.x);
    steer = clamp(dx * 0.012 - hero.vx * 0.003, -1, 1);
    hold = 0.25;
    const y = eggs.length ? goal.y + 28 : Math.min(450, goal.y - 76);
    if (
      wind &&
      marked &&
      wind.options[icon] === wind.target &&
      Math.abs(gap(marked.x, hero.x)) <= 120 &&
      hero.y <= marked.y + 40
    )
      plunge();
    else if (
      eggs.length &&
      goal.y > hero.y + 62 &&
      (!marked || Math.abs(dx) > 126) &&
      dive <= 0
    )
      plunge();
    if (hero.y + hero.vy * 0.19 > y && hero.vy > -110) flap();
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
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    act: flap,
    joustKit: () => ({ shield, rescue }),
    dir(d: string) {
      if (d === "down") {
        plunge();
      }
      if (d === "up") flap();
    },
    dbg: () => ({
      signal: rivals.length ? colors[rivals[0].mind] : "",
      ordinalBonus: lastBonus,
      perfect,
      caught,
      rescue,
      wind,
      age,
      dive,
      ready,
      dragon,
      troll,
      skid,
      ordinal,
      cueAt,
      cueHeard,
      power,
      notice,
      marked,
      icon,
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
