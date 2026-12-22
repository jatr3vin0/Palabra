import { lagoonBackdrop, lagoonShelf, lagoonVenues } from "./lagoonVenues";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import { thumbs } from "./thumbs";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Dir, Round } from "../engine";
import { glass, oval, slab, ring, runner, line, retain, type G } from "./field";
import { clamp } from "../draw";
export const pompas: GameDef = {
  id: "pompas",
  mechanic: "bubble-capture",
  name: { es: "Pompas de luna", en: "Moon Bubbles" },
  theme: "night",
  icon: "🌀",
  goal: 3,
  howto: {
    es: "Atrapa criaturas. Revienta la burbuja indicada para crear una reacción en cadena.",
    en: "Trap creatures. Burst the named bubble to trigger a chain reaction.",
  },
  make: (c) => guided(c, "pompas", () => thumbs(c, "pompas", lagoon(c, true))),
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
  rune?: number;
  moon?: boolean;
  element?: number;
  color?: number;
  caught?: Critter;
  gone: boolean;
};
type Spark = Pt & { fruit?: number; vx: number; vy: number };
function text(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 26,
  color = "#e2fbff",
) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function lagoon(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const venue = lagoonVenues[Math.min(lagoonVenues.length - 1, Math.max(0, level - 1))];
  const lagoonArt = lagoonBackdrop(venue, level);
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
    armor = false,
    moonRide = false,
    moonOpen = false,
    liftGuard = false;
  let hazard = "";
  let caught = 0,
    freed = 0,
    popped = 0,
    bounces = 0,
    chain = 0,
    loot = 0,
    wind = 0;
  const floor = 853,
    rooms = 6;
  const moorings = [360, 252, 468, 144, 576, 55, 665];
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
  // A burst launches its prisoner. Only contact with the exposed core counts.
  const volleys: (Pt & { color: number })[] = [];
  const tones = ["#ff5961", "#54c8ff"];
  let coreX = 360,
    recoil = 0,
    call = 0,
    runes = 0,
    awarded = 0,
    pending = false;
  function flight(dt: number) {
    recoil = Math.max(0, recoil - dt);
    coreX = 360 + 133 * Math.sin(age * 1.35);
    call -= dt;
    if (call <= 0) {
      if (radio) c.say(colors[color]);
      call = 5;
    }
    for (let i = volleys.length - 1; i >= 0; i--) {
      const v = volleys[i],
        dx = coreX - v.x,
        dy = 266 - v.y,
        r = Math.hypot(dx, dy);
      if (r > 46) {
        v.x += (dt * 780 * dx) / r;
        v.y += (dt * 780 * dy) / r;
        continue;
      }
      volleys.splice(i, 1);
      if (!hp) continue;
      if (v.color !== color) {
        c.fx.burst(v.x, v.y, tones[color], 10);
        c.fx.popup(coreX, 325, colors[color], tones[color]);
        continue;
      }
      hp--;
      recoil = 0.42;
      c.fx.burst(coreX, 266, tones[color], hp ? 28 : 54);
      c.fx.popup(coreX, 318, hp ? "−1" : "★ +5", "#fff4aa");
      c.sfx(hp ? "pop" : "win");
      if (!hp) {
        c.extraCoins += 5;
        volleys.length = 0;
        break;
      }
      color = 1 - color;
      call = 0;
    }
  }
  function reset(recover = false) {
    let x = 360;
    if (recover) {
      let best = -Infinity;
      for (const position of moorings) {
        let clearance = 220;
        for (const a of beasts) {
          if (a.trapped || a.gone || a.bar !== bars[0]) continue;
          const approach = a.x + a.dir * a.speed * (a.angry ? 1.68 : 1) * 0.52;
          clearance = Math.min(clearance, Math.abs(position - a.x), Math.abs(position - approach));
        }
        const score = clearance - Math.abs(position - 360) * 0.13;
        if (score > best) {
          best = score;
          x = position;
        }
      }
      // Clear incoming fire at the landing so respawning is safe even
      // when the floor patrol happens to be following the old lane.
      retain(sparks, (a) => Math.hypot(a.x - x, a.y - floor + 35) > 160);
      c.fx.burst(x, floor - 35, "#a2faff", 26);
    }
    moonRide = false;
    Object.assign(hero, { x, y: floor, vx: 0, vy: 0, face: x > 360 ? -1 : 1 });
    blink = 2.95;
    ground = 0.12;
    hold = step = jump = drop = 0;
    shots = false;
  }
  let signal: Round | undefined,
    carriers: Critter[] = [],
    source: Critter | undefined,
    wave = 0,
    wx = 0,
    wy = 0;
  function resolve(a: Critter, x: number, y: number) {
    if (!signal || !carriers.includes(a)) return false;
    const ok = source === a;
    const w = signal.target;
    c.answer(ok, x, y, undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (!ok) {
      pending = true;
      return true;
    }
    liftGuard = true;
    wave = 1.35;
    wx = x;
    wy = y;
    sparks.length = 0;
    armor = true;
    pending = false;
    signal = source = undefined;
    return false;
  }
  function cargo(g: G, a: Critter, x: number, y: number) {
    if (!signal) return;
    const i = carriers.indexOf(a);
    if (i < 0 || !signal.options[i]) return;
    const w = signal.options[i];
    c.item(g, w, signal.mode, clamp(x, 76, 644), y, 64, {
      hl: +(c.hintOn && a === source),
    });
  }
  function setup() {
    room++;
    liftGuard = false;
    hp = room === rooms ? 3 : 0;
    moonOpen = false;
    pending = false;
    volleys.length = 0;
    call = 1.9;
    color = level % 2;
    recoil = 0;
    clean = true;
    ghost = { x: 10, y: 300 };
    age = 0;
    reset();
    bars.length =
      beasts.length =
      bubbles.length =
      sparks.length =
      pearls.length =
        0;
    const plan = (room + level) % 6;
    wind = plan % 2 ? 1 : -1;
    bars.push({ left: 16, right: 704, y: floor });
    for (let r = 1; r <= 3; r++) {
      const shelf = lagoonShelf(venue, level, room, r);
      bars.push({ ...shelf, y: floor - r * 134 });
    }
    bars.push({
      left: venue.moon ? venue.moon - 95 : wind < 0 ? 44 : 482,
      right: venue.moon ? venue.moon + 95 : wind < 0 ? 238 : 676,
      y: 260,
    });
    for (let i = 0; i < 5 + Number(level >= 5) + Number(level >= 9); i++) {
      const bar = bars[i % 4],
        dir = i % 2 ? 1 : -1;
      const x =
        i === 0
          ? 650
          : i === 4
            ? 75
            : bar.left +
              40 +
              ((bar.right - bar.left - 80) * ((i * 7 + plan * 5) % 13)) / 13;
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
    if (radio && c.progress < c.goal) {
      signal = c.round(3);
      carriers = [beasts[0], beasts[2], beasts[3]];
      source = carriers[signal.options.indexOf(signal.target)];
    }
    pearls.push({ x: venue.moon || (wind < 0 ? 132 : 588), y: 226, vx: 0, vy: 0 });
  }
  setup();
  function blow() {
    if (cool > 0 || retry || clear || c.over) return;
    serial++;
    bubbles.push({
      rune: serial % 4 === 1 ? undefined : runes++ % 4,
      moon: serial % 4 === 1,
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
  function pop(b: Bubble, n = 1, star = b.caught === source) {
    if (b.gone || !b.caught) return;
    b.gone = b.caught.gone = true;
    popped++;
    if ((n === 1 || b.caught === source) && resolve(b.caught, b.x, b.y)) return;
    if (hp) volleys.push({ x: b.x, y: b.y, color: b.color ?? 0 });
    if (n > 1) {
      c.extraCoins += star ? 2 * n : n;
      if (star) fast = 5;
      if (radio)
        c.say(n >= 4 ? T.bubbleFour : n === 3 ? T.chargeThree : T.chargeTwo);
    }
    if (b.element !== undefined) {
      kind = b.element;
      light = 0.46;
      ax = b.x;
      ay = b.y;
      const glow = kind === 0 ? "#ffb68b" : kind === 1 ? "#9df5ff" : "#fff494";
      c.fx.burst(b.x, b.y, glow, 59);
      c.fx.popup(b.x, b.y - 54, elements[kind], glow);
      if (radio) c.say(elements[kind]);
      for (const a of beasts)
        if (
          !a.gone &&
          !a.trapped &&
          a !== source &&
          (kind === 0
            ? a.bar === b.caught.bar
            : kind === 1
              ? a.y > ay && Math.abs(a.x - ax) < 130
              : Math.abs(a.y - ay) < 64)
        ) {
          a.trapped = true;
          bubbles.push({
            x: a.x,
            y: a.y,
            age: 0,
            vx: 0,
            caught: a,
            gone: false,
            color,
          });
        }
    }
    c.fx.burst(b.x, b.y, "#82ffff", 15);
    c.sfx("good");
    pearls.push({ x: b.x, y: b.y, vx: 0, vy: 40 });
    for (const a of bubbles)
      if (
        a.caught &&
        !a.gone &&
        Math.hypot(a.x - b.x, a.y - b.y) < (wave > 0 ? 420 : 142)
      ) {
        chain++;
        pop(a, n + 1, star || a.caught === source);
      }
  }
  function hit(cause = "") {
    // A recovered word shields the ascent through the next occupied ledge.
    if (liftGuard && hero.vy < 0) {
      if (blink <= 0) c.fx.burst(hero.x, hero.y - 44, "#8ffffb", 8);
      blink = Math.max(blink, 0.18);
      return;
    }
    if (wave > 0 || blink > 0 || retry || clear || c.over) return;
    clean = false;
    blink = 2;
    if (armor) {
      armor = false;
      c.sfx("bad");
      return;
    }
    hazard = cause;
    const before = c.lives;
    c.hurt(hero.x, hero.y - 36);
    if (radio && cause && c.lives < before)
      effect(c, "loss", hero.x, hero.y - 36, "−1 ♥   " + cause);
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
          (bar !== bars[4] || moonRide || moonOpen) &&
          (bar.y === floor || drop <= 0) &&
          old <= bar.y &&
          hero.y >= bar.y &&
          hero.x >= bar.left &&
          hero.x <= bar.right
        ) {
          if (bar === bars[4] && !moonOpen) {
            moonOpen = true;
            c.extraCoins += venue.coins;
            fast = Math.max(fast, venue.rapid);
            if (venue.wave) {
              wave = Math.max(wave, venue.wave);
              wx = hero.x;
              wy = bar.y;
              sparks.length = 0;
            }
            c.fx.burst(hero.x, bar.y, "#ffea72", 57);
            c.fx.popup(hero.x, bar.y + 52, venue.perk + "  +" + venue.coins, "#ffea72");
            c.sfx("win");
          }
          moonRide = false;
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
          moonRide = !!b.moon;
          if (b.moon) {
            armor = true;
            if (radio && !signal) c.say(T.moonL);
            c.extraCoins += 2;
          }
          ground = 0;
          bounces++;
          if (b.rune === letters) {
            c.fx.popup(b.x, b.y, "LUNA"[letters], "#ffe784");
            if (++letters === 4) {
              awarded++;
              c.fx.burst(hero.x, hero.y, "#fbd460", 36);
              c.sfx("win");
              letters = 0;
              const max = (c as GameCtx & { maxLives?: number }).maxLives ?? 3;
              if (c.lives < max) {
                c.lives++;
                c.fx.popup(360, 380, "LUNA +1 ♥", "#fff18a");
              } else {
                armor = true;
                c.fx.popup(360, 380, "LUNA ◆", "#fff18a");
              }
              if (radio) c.say(T.moonL);
            }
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
      if (b.gone) continue;
      b.age += dt;
      if (!b.caught && b.age < 0.42) b.x += b.vx * dt;
      else {
        b.y = Math.max(247, b.y - dt * (b.caught ? 49 : b.moon ? 155 : 88));
        b.x += dt * (wind * 42 + 21 * Math.sin(clock * 2 + b.y * 0.01));
      }
      b.x = clamp(b.x, 40, 680);
      if (!b.caught) {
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
    clock += dt;
    wave -= dt;
    cool -= dt;
    blink -= dt;
    if (clear) {
      move(dt);
      for (const a of pearls)
        if (a.fruit !== undefined) {
          if (a.y > floor) continue;
          a.y = Math.min(floor - 31, a.y + a.vy * dt);
          if (Math.hypot(hero.x - a.x, hero.y - a.y - 30) < 54) {
            c.fx.popup(a.x, a.y, a.fruit === room % 2 ? "◆" : "+1", "#ffef86");
            if (a.fruit === room % 2) armor = true;
            else c.extraCoins++;
            a.y = 2000;
            c.sfx("tick");
          }
        }
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (room === rooms) c.finish(true);
        else setup();
      }
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        reset(true);
      }
      return;
    }
    const before = age;
    age += dt;
    if (radio && before < 0.12 && age >= 0.12) {
      // Queue the spelling bonus behind the opening prisoner target.
      (c.say as (text: string, ended: () => void) => void)(T.moonL, () => {});
    }
    fast -= dt;
    light -= dt;
    if (age > 22) {
      if (age - dt <= 22 && radio) c.say(T.bubbleHurry);
      const d = Math.hypot(hero.x - ghost.x, hero.y - 35 - ghost.y);
      if (d < 40) hit("Ghost");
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
      if (Math.hypot(a.x - hero.x, a.y - hero.y + 35) < 39) hit("Creature");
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
        hit("Spark");
        a.x = -90;
      }
    }
    retain(sparks, (a) => a.x >= 0 && a.x <= 720 && a.y > 170 && a.y <= 880);
    for (const a of pearls) {
      if (!a.vy && !moonRide && !moonOpen) continue;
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
    if (hp) flight(dt);
    if (!beasts.length && !volleys.length && (hp || pending)) {
      for (const x of pending ? [80, 360, 640] : [100, 620])
        beasts.push({
          x,
          y: bars[pending ? beasts.length + 1 : 0].y - 31,
          bar: bars[pending ? beasts.length + 1 : 0],
          dir: x < 360 ? 1 : -1,
          speed: 90,
          angry: false,
          trapped: false,
          gone: false,
          charge: 3,
        });
      if (pending) {
        if (!signal) signal = c.round(3);
        carriers = beasts.slice();
        source = carriers[signal.options.indexOf(signal.target)];
        pending = false;
        for (const a of beasts)
          a.x = clamp(a.x, a.bar.left + 35, a.bar.right - 35);
        blink = Math.max(blink, 1.3);
      } else if (radio) c.say(colors[color]);
    }
    if (!beasts.length && !hp && !pending && !signal) {
      clear = 2.4;
      if (clean) c.extraCoins += 2;
      if (radio) c.say(fruit[room % 2]);
      for (let i = 0; i < 7; i++)
        pearls.push({
          x: 60 + i * 100,
          y: 300 + i * 33,
          vx: 0,
          vy: 342,
          fruit: i % 2,
        });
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
  function evade(dyToTarget: number) {
    if (blink > 0 || armor || wave > 0 || (liftGuard && hero.vy < 0)) return false;
    const ahead = 0.17;
    const futureX = hero.x + hero.vx * ahead;
    const futureY = Math.min(floor, hero.y + (hero.vy + 740 * ahead) * ahead) - 35;
    let threat: Critter | undefined;
    let nearest = 54;
    for (const a of beasts) {
      if (a.trapped || a.gone) continue;
      const x = a.x + a.dir * a.speed * (a.angry ? 1.68 : 1) * ahead;
      const distance = Math.hypot(x - futureX, a.y - futureY);
      if (distance >= nearest) continue;
      threat = a;
      nearest = distance;
    }
    if (!threat) return false;
    const side = threat.x < hero.x ? -1 : 1;
    if (Math.abs(threat.y - hero.y + 35) < 40 && cool <= 0 &&
        (!signal || threat === source || !carriers.includes(threat))) {
      hero.face = side;
      blow();
    }
    if (ground > 0 && dyToTarget < 65) command("up");
    command(side === 1 ? "left" : "right");
    return true;
  }
  function pilot() {
    if (retry) return;
    if (clear) {
      if (armor) return;
      let dist = Infinity;
      for (const a of pearls)
        if (
          a.fruit === room % 2 &&
          a.y <= floor &&
          Math.abs(a.x - hero.x) < Math.abs(dist)
        )
          dist = a.x - hero.x;
      if (Number.isFinite(dist) && Math.abs(dist) > 20)
        command(dist < 0 ? "left" : "right");
      if (ground > 0 && hero.y < floor) command("down");
      return;
    }
    let best = Infinity,
      tx = 0,
      ty = 0,
      prison = false;
    for (const b of bubbles)
      if (b.caught) {
        const score =
          Math.abs(b.x - hero.x) +
          Math.abs(b.y - hero.y + 35) * 1.4 -
          235 -
          (b.caught === source ? 2000 : 0);
        if (score < best) {
          best = score;
          tx = b.x;
          ty = b.y;
          prison = true;
        }
      }
    for (const a of beasts)
      if (!a.trapped) {
        const score =
          Math.abs(a.x - hero.x) +
          Math.abs(a.y - hero.y + 35) * 1.4 -
          (a === source ? 2000 : 0);
        if (score < best) {
          best = score;
          tx = a.x;
          ty = a.y;
          prison = false;
        }
      }
    // Approach intermediate ledges before chasing a high target across a gap.
    const dy = ty - hero.y + 35;
    if (evade(dy)) return;
    if (dy < -165 && hero.y > floor - 268) {
      const next = bars[hero.y > floor - 134 ? 1 : 2];
      tx = clamp(tx, next.left + 38, next.right - 38);
    }
    const shotDx = tx - hero.x;
    if (!prison && Math.abs(dy) < 49) {
      // Fire from a useful stand-off distance. Running into a creature
      // while a bubble reloads leaves no room to recover.
      const side = shotDx < 0 ? -1 : 1;
      const lane = tx - side * 92;
      if (lane > 28 && lane < 692) tx = lane;
      else tx = tx + side * 92;
    }
    const dx = tx - hero.x;
    if (Math.abs(dx) > 17) command(dx < 0 ? "left" : "right");
    else step = 0;
    if (dy < -45 && ground > 0) command("up");
    if (dy > 65 && ground > 0) command("down");
    if (!prison && Math.abs(dy) < 49) {
      hero.face = shotDx < 0 ? -1 : 1;
      blow();
    }
  }
  function draw(g: G) {
    if (lagoonArt) g.drawImage(lagoonArt, 0, 0);
    else {
      g.fillStyle = venue.deep;
      g.fillRect(0, 0, 720, 1000);
      horizon(g, c);
    }
    text(g, venue.name, 360, 230, 23, venue.glow);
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
      if (a === bars[4] && !moonOpen) {
        const mid = (a.left + a.right) / 2;
        const glow = moonRide ? "#72fff4" : "#ffe073";
        const y = a.y - 25 + Math.sin(clock * 4) * 4;
        oval(g, mid - 48, y, 16, 16, glow);
        oval(g, mid - 41, y - 5, 13, 13, "#273575");
        text(g, "+" + venue.coins + " ◆", mid + 24, y, 25, glow);
        if (!moonRide) {
          for (let x = a.left; x < a.right - 9; x += 21)
            line(g, x, a.y, x + 10, a.y, glow, 5);
          continue;
        }
      }
      slab(g, a.left, a.y, a.right - a.left, 23, "#36488f");
      slab(g, a.left, a.y, a.right - a.left, 8, "#77eee7");
      for (let x = a.left + 19; x < a.right - 12; x += 35)
        line(g, x, a.y + 13, x + 6, a.y + 13, "#8495f7", 4);
    }
    for (const a of pearls) {
      if (!a.vy && !moonOpen) continue;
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
        for (const k of [-1, 1])
          oval(
            g,
            x + k * 24,
            y - 9,
            9,
            13 + 6 * Math.sin(clock * 14),
            "#d5d6ff",
          );
        oval(g, x, y, 26, 24, a.angry ? "#ff633d" : "#d9459a");
        for (const k of [-1, 1]) {
          oval(g, x + k * 9, y - 4, 8, 10, "#ffeef1");
          oval(g, x + k * 9 + a.dir * 3, y - 4, 4, 6, "#1c1539");
        }
        g.restore();
        cargo(g, a, x, y - 53);
        if (a.charge < 0.8 && (a.angry || a.bar === bars[3] || age > 19)) {
          ring(g, x, y, 33, "#ff9253");
          const dx = hero.x - x, dy = hero.y - 35 - y;
          const reach = Math.min(0.79, 162 / Math.max(1, Math.hypot(dx, dy)));
          line(g, x, y, x + dx * reach, y + dy * reach, "#ff9a6166", 3);
        }
      }
    for (const b of bubbles) {
      const r = b.caught ? 39 : 29;
      if (b.caught && b.age > 5) text(g, T.flyFast, b.x, b.y - 52, 18);
      else if (b.element !== undefined)
        text(g, elements[b.element], b.x, b.y - 41, 18);
      if (hp) ring(g, b.x, b.y, r + 4, b.color ? "#42aaff" : "#ff4e5c");

      oval(g, b.x, b.y, r, r, b.caught ? "#7154b7" : "#378cb590");
      ring(
        g,
        b.x,
        b.y,
        r,
        b.caught && b.age > 5 ? "#ff7d46" : "#87f9ff",
        b.caught ? 1 - b.age / 6.5 : 1,
      );
      oval(g, b.x - 13, b.y - 16, 9, 5, "#fff");
      if (!b.caught && b.rune !== undefined)
        text(
          g,
          "LUNA"[b.rune],
          b.x,
          b.y,
          28,
          b.rune === letters ? "#ffef69" : "#fff",
        );
      if (!b.caught && b.moon) {
        oval(g, b.x, b.y, 15, 15, "#ffe984");
        oval(g, b.x + 6, b.y - 5, 13, 13, "#325fa2");
      }
      if (b.caught) {
        if (signal && carriers.includes(b.caught)) cargo(g, b.caught, b.x, b.y);
        else text(g, "••", b.x, b.y + 4, 34);
      }
    }
    for (const a of sparks) {
      line(g, a.x - a.vx * 0.14, a.y - a.vy * 0.14, a.x, a.y, "#ff704888", 7);
      oval(g, a.x, a.y, 14, 14, "#ff603b");
      oval(g, a.x, a.y, 7, 7, "#ffe7ad");
    }
    if (wave > 0) ring(g, wx, wy, 420 * (1 - wave / 1.35), "#fef691");
    if (age > 22) {
      oval(g, ghost.x, ghost.y, 28, 33, "#f6f6ffbd");
      for (const k of [-1, 1])
        oval(g, ghost.x + k * 10, ghost.y - 3, 5, 10, "#33215a");
    }
    if (light > 0) {
      if (kind === 1) line(g, ax, ay, ax, 853, "#44dcffaa", 110);
      else line(g, 0, ay, 720, ay, kind === 0 ? "#ff842599" : "#ffff99", 22);
    }
    if (hp) {
      const x = coreX,
        y = 266 + recoil * 22,
        hue = tones[color];
      for (const k of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          oval(
            g,
            x + k * (49 + j * 17),
            y + Math.sin(clock * 6 + j) * 12,
            14,
            31 - 5 * j,
            j % 2 ? hue : "#945ecc",
          );
        oval(g, x + k * 25, y - 27, 11, 20, "#fff4ae");
      }
      oval(g, x, y, 50, 41, "#322166");
      oval(g, x, y, 42, 35, recoil ? "#fff" : hue);
      oval(g, x, y, 27, 20, "#201644");
      oval(g, x, y, 10, 17, "#fff");
      slab(g, x - 75, 311, 150, 32, "#171339");
      text(g, colors[color] + " ×" + hp, x, 327, 22, hue);
      for (const v of volleys) {
        line(
          g,
          v.x,
          v.y,
          v.x + (v.x - x) * 0.11,
          v.y + (v.y - y) * 0.11,
          tones[v.color],
          10,
        );
        oval(g, v.x, v.y, 21, 21, tones[v.color]);
        oval(g, v.x - 4, v.y - 5, 10, 10, "#fff");
      }
    }
    for (const a of pearls)
      if (a.fruit !== undefined) {
        oval(g, a.x, a.y, 18, 17, a.fruit ? "#c1da42" : "#f24c64");
        if (a.fruit) oval(g, a.x, a.y - 11, 11, 15, "#c1da42");
        oval(g, a.x + 7, a.y - 21, 9, 4, "#69f485");
        oval(g, a.x - 7, a.y - 6, 4, 5, "#ffffcc");
      }
    if (!retry) {
      g.save();
      g.translate(hero.x, hero.y);
      g.scale(hero.face * 0.78, 0.78);
      runner(g, 0, 0, hero.vx ? clock : 0, "#24d2ce");
      ring(g, 31, -47, 10, "#fbbe5f");
      g.restore();
      if (liftGuard && hero.vy < 0) {
        ring(g, hero.x, hero.y - 41, 53, "#61eadc");
        ring(g, hero.x, hero.y - 41, 47, "#affff5");
      }
      if (blink > 0 || armor)
        ring(g, hero.x, hero.y - 36, 43, armor ? "#ffeb84" : "#bafaff77");
    }
    slab(g, 0, 161, 720, 44, "#181538", 0);
    text(g, "☾ " + room + " / " + rooms, 95, 183);
    text(g, wind < 0 ? "‹ ‹ ‹" : "› › ›", 266, 182);
    text(g, "◉ " + beasts.length, 441, 183);
    const nextLetter = letters % 4;
    for (let i = 0; i < 4; i++) {
      const x = 571 + i * 26;
      const found = i < letters;
      const active = i === nextLetter;
      if (active) {
        const edge = age < 2 && Math.floor(age * 4) % 2 === 0 ? "#65421e" : "#433456";
        slab(g, x - 11, 166, 22, 32, edge, 6);
      }
      text(g, "LUNA"[i], x, 183, 22, found ? "#ffdf77" : active ? "#fff1c2" : "#8d879f");
    }
    const keys = ["←", "→", "↓", "↑", "○"];
    for (let i = 0; i < 5; i++) {
      glass(
        g,
        7 + 142 * i,
        885,
        135,
        108,
        i === 4 ? "#75eedc" : i === 3 ? "#956dcc" : "#343f77",
      );
      text(g, keys[i], 74 + i * 142, 936, 53, i === 4 ? "#124660" : "#ffffff");
    }
    if (clear || (retry && !radio)) {
      slab(g, 120, 221, 480, 68, "#172351");
      text(
        g,
        clear ? "✓  " + fruit[room % 2] + "  ◆" : "TRY AGAIN",
        360,
        254,
        32,
      );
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
    act: blow,
    lagoonKit: () => ({ armor, moon: moonRide || moonOpen, rapid: Math.max(0, fast) }),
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
      const i = Math.min(4, Math.floor(p.x / 142));
      if (i === 4) {
        blow();
        shots = true;
      } else {
        command((["left", "right", "down", "up"] as Dir[])[i]);
        if (i < 2) step = 999;
      }
    },
    up() {
      anchor = undefined;
      shots = false;
      step = Math.min(step, 0.16);
    },
    dbg: () => ({
      hp,
      color,
      coreX,
      volleys,
      letters,
      awarded,
      pending,
      clear,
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
      source,
      hazard,
      venue: venue.name,
      perk: venue.perk,
    }),
  };
}
