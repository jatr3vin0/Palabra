import { curb, token } from "./relief";
import { across, first, stage } from "../stage";
import { art, fill, scene } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";


import { clamp } from "../draw";
import { line, oval, slab, ring, rider, runner, retain, type G } from "./field";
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
/** Shortest way round: the sky is as wide as the screen and joins at its two edges. */
const gap = (a: number, b: number) => { const w = stage.r - stage.l; return ((((a - b + w / 2) % w) + w) % w) - w / 2; };
function wing(g: G, p: Flyer, ally: boolean) {
  g.save();
  g.translate(p.x, p.y);
  const m = g.getTransform();
  g.scale(p.dir * 0.78 * Math.min(1.12, Math.hypot(m.b, m.d) / Math.hypot(m.a, m.c)), 0.78);
  if (art(g, ally ? (p.flap > 0 ? "ride2" : "ride1") : (p.flap > 0 ? "rideenemy2" : "rideenemy1"), 0, -14, ally ? 142 : p.mind === 2 ? 164 : 148)) {
    if (ally) { g.beginPath(); g.rect(-90, -190, 180, 192); g.clip(); runner(g, -9, 30, 0, "#075972"); } // (in the saddle: the legs are behind the bird)
    g.restore();
    return;
  }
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
  if (ally) runner(g, -4, -3, 0, dark);
  else rider(g, -4, -3, 0, dark);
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
  const heard = new Map<string, number>();
  function cue(name: Parameters<GameCtx["sfx"]>[0], x: number, vol = 0.45) {
    const now = performance.now();
    if (now - (heard.get(name) ?? -Infinity) < 135) return;
    heard.set(name, now);
    c.sfx(name, { vol, pan: clamp((x - 360) / 420, -1, 1) });
  }
  const level = c.level;
  const [skyName, stone, hazard, crown] = [
    ["sunset", "platgrass", "cloudy", "dove1"],
    ["r28", "platwood", "r-bigwave", "r-windmill"],
    ["snow", "platsnow", "r-snowheap", "ice"],
    ["lagoon", "platcloud", "r-bigwave", "e-wave"],
    ["castle", "platbrass", "campfire", "dragonblue"],
    ["peaks", "platcloud", "cloudy", "r-springbox"],
    ["night", "platstone", "r-bigwave", "bat"],
    ["cyber", "platsteel", "bolt", "portal"],
    ["r30", "platsnow", "r-snowheap", "dragonviolet"],
    ["volcano", "platlava", "campfire", "dragonred"],
  ][level - 1];
  const water = hazard === "r-bigwave", ice = stone === "platsnow";
  const boss = level === 5 || level === 10;
  const maxLives = c.lives;
  const scorched = [false, false, false];
  let breeze = false, freeze = 0, swoosh = 0, crashX = 0, crashY = 0;
  let warningY = 0;
  let hunt: Egg | undefined, restore = 0, broken = -1, lastDive = 0;
  const spring = level === 2 || level === 4 || level === 6 || level >= 9;
  const ledgeLayout = [
    [595,595,462,360], [533,628,403,250], [670,489,569,388],
    [450,660,534,479], [550,550,423,360], [620,413,513,280],
    [538,655,402,504], [447,447,600,360], [645,492,386,245], [499,622,422,454],
  ][level - 1];
  const zone = Math.floor((level - 1) / 2);
  let launch = 0,
    swoop = 0,
    lock: Flyer | undefined,
    gust = 0,
    buffer = 0,
    pressed = 0;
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
    helper=false,shield = 1,
    won = 0,
    hatched = 0,
    collected = 0,
    dive = 0,
    duels = 0;
  let wind: Round | undefined,
    power = 0,
    notice = 0;

  let troll = 0,
    timer = 0,
    skid = 0,
    dragon = -200,
    dy = 0,
    next = 19,
    ordinal = 1,
    perfect = true,
    rescue = 0;
  const nestSpacing = 172, nestY = 682;
  const showdown = () => wave === waves && c.progress === c.goal - 1;
  const crownX = () => 360 + Math.sin(time * 1.36) * 202;
  const crownY = () => 365 + Math.sin(time * 2.1) * 35;
  const nest = (i: number) => 360 + (i - 1) * nestSpacing;
  function mark() {
    if (c.cruising || !radio || wind || c.progress >= Math.floor((wave * c.goal) / waves) || respawn > 0) return;
    if (launch > 0 || swoop > 0 || age < 1.35 || lastDive) return;
    // The last thermal is reserved for the decisive dive.
    if (showdown() && (rivals.length || eggs.length)) return;
    hunt = undefined;
    if (hero.y > nestY - 145) {
      hero.y = nestY - 145;
      hero.vy = -285;
    }
    buffer = 0;
    wind = c.round(3);
    read = 4;
  }
  function closest() {
    let best: Flyer | undefined,
      dist = Infinity;
    for (const r of rivals)
      if (!r.dead && age >= r.arrival) {
        const d = Math.abs(gap(r.x, hero.x));
        if (d < dist) {
          best = r;
          dist = d;
        }
      }
    return best;
  }
  function plunge() {
    if (read || respawn > 0 || ready || won || c.over) return;
    if (launch > 0) {
      buffer = 0.8;
      return;
    }
    if (!wind && power > 0 && closest()) {
      lock = closest();
      swoop = 0.64;
      dive = 0.64;
      c.sfx("flip");
      return;
    }
    dive = 0.43;
    hero.vy = 246;
    if (!wind) return;
    if (hero.y > 710) {
      hero.vy = -430;
      dive = 0;
      buffer = 0.52;
      return;
    }
    const i = clamp(Math.round((hero.x - nest(0)) / nestSpacing), 0, 2);
    if (Math.abs(hero.x - nest(i)) > 86) {
      steer = Math.sign(nest(i) - hero.x);
      hold = 0.25;
      buffer = 0.36;
      return;
    }
    const ok = wind.options[i] === wind.target;
    c.answer(ok, nest(i), nestY);
    if (ok) {
      if(c.combo>=2)helper=true;
      if (c.progress === c.goal) lastDive = .94;
      // A clean crosswind from another thermal can cool a burned nest.
      if (scorched.some(Boolean) && !scorched[i]) breeze = true;
      if (breeze && c.combo >= 3) {
        breeze = false;
        scorched[scorched.indexOf(true)] = false;
        restore = 1.3;
        if (c.lives < maxLives) c.lives++;
        cue("harp", hero.x);
      }
      shield = 1;
      power = 5.8;
      launch = 0.58;
      gust = i;
      lock = closest();
      hero.vy = -750;
      dive = 0;
      hero.safe = Math.max(hero.safe, power);
      notice = 1.35;
      c.fx.burst(nest(i), nestY, "#7fffe6", 13);
    } else {
      breeze = false;
      broken = i;
      const repeated = scorched[i];
      scorched[i] = true;
      if ((repeated || scorched.every(Boolean)) && !c.over) {
        hero.vy = 380;
        c.fx.burst(hero.x, hero.y, "#ff9530", 56);
        c.finish(false);
      }
      shield = 0;
      power = 0;
      notice = -1.5;
      hero.vy = -435;
      hero.safe = 1.8;
      dive = 0;
      c.fx.burst(hero.x, hero.y, "#ff5031", 34);
    }
    wind = undefined;
    c.setPrompt({ say: "" });
  }
  const waves = 5 + Math.floor((level - 1) / 4);
  function round() {
    wave++;
    if (wave > 1) cue("bell", 360);
    perfect = true;
    warningY = 0;
    next = level === 1 ? Infinity : wave === waves ? 3 : boss || level >= 7 ? 2.7 : 18 - zone * 2;
    dragon = -200;
    timer = 0;
    ordinal = 1;
    age = 0;
    ledges.length = 0;
    const offset = (wave + level) % 3;
    for (const [a, b, w] of [
      [360, 770, 240],
      [105, ledgeLayout[0], 165],
      [615, ledgeLayout[1], 165],
      [360, ledgeLayout[2], 140],
    ]) {
      const x = b === ledgeLayout[2] ? ledgeLayout[3] + (offset - 1) * 55 : a;
      ledges.push({
        x,
        home: x,
        wood: b === ledgeLayout[2] || a === 105,
        end: wave < 2 || b === 770 ? undefined : b === ledgeLayout[2] ? 7 : a === 105 ? 12 : 19,
        y: b + (a === 105 ? offset * 30 : a === 615 ? -offset * 24 : 0),
        w: w - level * 3,
        phase: b,
      });
    }
    if (wave === 3) {
      for (let i = 0; i < 3; i++)
        eggs.push({ x: 185 + i * 175, y: 322 + i * 24, vx: 0, vy: -50, age: -i * 0.7, gone: false, order: i + 1 });
      cue("tin", 360);
      return;
    }
    const n = wave === 1 ? 2 : wave === 2 ? 3 : wave === waves ? 5 : 4;
    for (let i = 0; i < n; i++) {
      const p = flyer(
        (105 + Math.floor(i / 2) * 122) * (i % 2 ? -1 : 1) + 720 * (i % 2),
        370 + 65 * i,
        1 + ((wave + i + level) % 3),
      );
      p.safe = 0.65;
      p.arrival = 0.7 + i * (wave === waves ? 1.3 : 2.2);
      rivals.push(p);
    }
    hero.safe = Math.max(hero.safe, level === 1 && wave === 1 ? 6 : 3.2);
  }
  round();
  function flap() {
    if (read || hero.flap > 0 || respawn > 0 || won || c.over) return;
    if (skid > 0 && hero.vx * (+c.held("right") - +c.held("left") || steer) < 0) {
      hero.vx *= -0.22;
      skid = 0;
      c.sfx("tick");
    }
    hero.flap = 0.195;
    hero.vy = Math.max(-525, Math.min(0, hero.vy) - 382);
    cue("jump", hero.x);
  }
  function point(p: Pt) {
    steer = clamp((p.x - 360) / 170, -1, 1);
    hold = 0.38;
  }
  function hit() {
    if (hero.safe > 0 || respawn > 0 || lastDive || wind) return;
    freeze = .055;
    hero.safe = 1.6;
    hero.vy = -335;
    hero.vx *= -0.5;
    if(helper){helper=false;hero.safe=2;effect(c,"guard",hero.x,hero.y);c.sfx("power");return;}
    if (shield > 0) {
      shield--;
      effect(c, "guard", hero.x, hero.y);
      c.sfx("bad");
    } else {
      if (rescue) {
        rescue = 0;
        hero.safe = 1.8;
        effect(c, "guard", hero.x, hero.y);
        c.sfx("bad");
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
    p.x = across(p.x + dt * p.vx);
    p.y += p.vy * dt;
    if (p.y < 351) {
      p.y = 351;
      p.vy = Math.max(44, p.vy);
    }
    if (p.vy > 0 && (p !== hero || dive <= 0))
      for (const b of ledges)
        if (Y + 20 <= b.y && p.y + 20 >= b.y && Math.abs(p.x - b.x) < b.w / 2 + 8) {
          if (p.vy > 115) cue("age" in p ? "tin" : b.wood ? "landwood" : zone < 2 ? "land" : "landstone", p.x, p === hero ? 0.5 : 0.3);
          p.y = b.y - 20;
          p.vy = 0;
          if (p === hero && spring && b.home === 105 && Y + 21 < b.y && !wind) {
            hero.vy = -574;
            hero.flap = .18;
            cue("boing", b.x);
            c.fx.burst(b.x, b.y, "#8ceeff", 12);
          } else if (p === hero && (b.wood || ice) && Math.abs(hero.vx) > (ice ? 64 : 160)) {
            skid = ice ? .76 : .42;
            p.vx *= 0.998;
          } else p.vx *= 0.94;
        }
  }
  function tick(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    dt *= c.speed;
    restore -= dt;
    swoosh -= dt;
    if (lastDive > 0) {
      lastDive = Math.max(0, lastDive - dt);
      hero.dir = crownX() < hero.x ? -1 : 1;
      hero.x += (crownX() - hero.x) * Math.min(1, dt * 8);
      hero.y += ((lastDive > .45 ? 290 : crownY()) - hero.y) * Math.min(1, dt * 12);
      if (!lastDive) {
        launch = power = hero.vx = hero.vy = 0;
        cue(boss ? "thunder" : "bigdrum", hero.x, .8);
        freeze = .07;
        c.fx.burst(hero.x, hero.y, "#ffdf83", 60);
        duels++;
        won = .01;
        cue("confetti", 360, .65);
      }
      return;
    }
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    time += dt;
    buffer = Math.max(0, buffer - dt);
    pressed = Math.max(0, pressed - dt);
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
    retain(ledges, (b) => {
      if (!b.end || age < b.end) return true;
      cue(b.wood ? "plank" : "stone", b.x);
      c.fx.burst(b.x, b.y, "#edbd84", 9);
      return false;
    });
    timer -= dt;
    if (timer <= 0) {
      timer = 6;
      troll = hero.x;
    }
    if (timer < 4.5 && timer + dt >= 4.5 && level > 1) cue(water ? "splash" : ice ? "glass" : hazard === "bolt" ? "zap" : hazard === "cloudy" ? "wind" : "fire", troll);
    if (!warningY && next - age < 1.35 && !wind) {
      warningY = clamp(hero.y, 376, 619);
      cue("whistle", stage.l, .34);
    }
    if (wind && next - age < 1.35) next += dt;
    if (age > next && !wind && warningY) {
      cue("wind", stage.l);
      dragon = -65;
      dy = warningY;
      warningY = 0;
      next += 12;

    }
    if (dragon >= -65 && dragon < 830) {
      dragon += dt * (boss ? 248 : 288) * c.calm;
      if (respawn <= 0 && Math.hypot(hero.x - dragon, hero.y - dy) < 65) {
        if (hero.dir < 0 && Math.abs(hero.y - dy) < 19 && hero.x > dragon) {
          c.extraCoins += 3;
          hero.safe = 3;
          cue("coins", hero.x);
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
      if (launch > 0) {
        launch = Math.max(0, launch - dt);
        hero.vy = -680;
        if (lock) hero.vx = clamp(gap(lock.x, hero.x) * 6, -590, 590);
        if (!launch) {
          if (lock && !lock.dead) {
            swoop = 0.68;
            dive = swoop;
          } else hero.vy = -80;
        }
      } else if (swoop > 0 && lock && !lock.dead) {
        swoop = Math.max(0, swoop - dt);
        hero.vx = clamp(gap(lock.x, hero.x) * 14, -765, 765);
        hero.vy = clamp((lock.y - hero.y) * 8, -340, 610);
      } else {
        swoop = 0;
        if (hunt?.gone || (hunt && (c.held("left") || c.held("right")))) hunt = undefined;
        if (hunt && !wind) {
          const d = gap(hunt.x, hero.x);
          steer = clamp((d - hero.vx * .16) / 70, -1, 1);
          hold = .18;
          if (hero.y > hunt.y + 33 && hero.vy > -100) flap();
          if (hunt.y > hero.y + 48) { dive = .25; hero.vy = 350; }
        }
        if (buffer > 0) {
          if (hero.y < 700 && hero.x >= 102 && hero.x <= 618) {
            buffer = 0;
            plunge();
          } else if (hero.y > 720) flap();
        } else if ((pressed > 0 || c.held("up")) && hero.flap <= 0 && hero.vy > -140) {
          pressed = 0;
          flap();
        }
        const dir = +c.held("right") - +c.held("left") || (hold > 0 ? steer : 0);
        hero.vx = clamp(hero.vx + dir * dt * 977, -354, 354) * Math.pow(skid > 0 ? 0.999 : dir ? 0.98 : 0.78, dt * 10);
        if (zone >= 2 && hero.y < 535) hero.vx += dt * Math.sin(age * 2) * 135;
      }
      if (Math.abs(hero.vx) > 24) hero.dir = Math.sign(hero.vx);
      slide(hero, dt);
      if (wind) { hero.y = Math.min(hero.y, nestY - 145); hero.safe = Math.max(hero.safe, .4); }
      if (level > 1 && timer < 4.5 && timer > 3.8 && hero.y > 774 && Math.abs(gap(hero.x, troll)) < 60) {
        hit();
        hero.vy = -430;
      }
      if (hero.y > 859) {
        cue(water ? "splash" : ice ? "glass" : hazard === "cloudy" ? "wind" : "sizzle", hero.x);
        hit();
        hero.y = 828;
        hero.vy = -422;
      }
    }
    for (const p of rivals) {
      if (age < p.arrival) continue;
      if (age - p.arrival < dt) {
        cue(p.mind === 1 ? "bird" : p.mind === 2 ? "whoosh" : "swish", p.x);

      }
      p.safe -= dt;
      p.flap -= dt;
      const d = gap(hero.x, p.x);
      const altitude =
        hero.y +
        (p.mind === 1 ? -61 : p.mind === 2 ? 33 : Math.sin(age * 4) * 76 - 20) +
        Math.sin(age * 2 + p.mind) * 46;
      const cap = (98 + level * 6 + wave * 11 + p.mind * 9) * c.calm;
      if (level >= 7 && p.mind === 2 && p.y < 525 && Math.abs(d) < 86 && p.vy > 0 && p.vy < 185) {
        p.vy = 316 * c.calm;
        cue("swoop", p.x, .31);
      }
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
      if (height > 12 || (swoop > 0 && p === lock)) {
        swoop = dive = 0;
        lock = undefined;
        cue(wave === waves ? "bigdrum" : "pop", p.x, 0.65);
        duels++;
        freeze = .052;
        swoosh = .45;
        crashX = p.x;
        crashY = p.y;
        if (height > 40) {
          c.extraCoins++;
          c.fx.popup(hero.x, hero.y - 70, "+1", "#fce579");
        }
        p.dead = true;
        hero.vy = -247;
        hero.safe = Math.max(1.6, hero.safe);
        eggs.push({ x: p.x, y: p.y, vx: p.vx * 0.42, vy: -81, age: 0, gone: false });
        c.fx.burst(p.x, p.y, "#ffe18b", 32);
      } else {
        p.safe = 0.55;
        p.vx = -Math.sign(d || 1) * 264;
        hero.vx = -p.vx;
        // Meeting level or from below loses the joust. Only a hair above bounces apart.
        if (height < 4) hit();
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
      if (power > 0 && !egg.order && egg.age > 0.2 && Math.abs(gap(hero.x, egg.x)) < 225) {
        egg.vx = gap(hero.x, egg.x) * 7;
        egg.vy = clamp((hero.y - egg.y) * 6, -510, 510);
        egg.y += egg.vy * dt;
        egg.x = across(egg.x + egg.vx * dt);
      } else slide(egg, dt);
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

          if (ordinal === 4) {
            c.extraCoins += perfect ? 9 : 3;
            if (perfect) rescue = 1;
          }
        }
        cue(egg.order && perfect && ordinal === 4 ? "power" : "coin", egg.x);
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
        cue("glass", egg.x);
      }
    }
    retain(eggs, (e) => !e.gone);
    if (notice === 0) mark();
    if (!lastDive && !rivals.length && !eggs.length && (!radio || c.progress >= Math.floor((wave * c.goal) / waves))) {
      if (wave === waves) {
        won = 0.01;
        cue("confetti", 360, 0.7);
        for (let i = 1; i < 7; i++) c.fx.burst(100 * i, 340 + 80 * (i % 3), "#ffcc33", 25);
      } else {
        ready = 2.6;
        shield = 1;
      }
    }
  }
  function wrappedWing(g: G, p: Flyer, ally: boolean) {
    const drawWing = () => {
      wing(g, p, ally);
      // Match the height thresholds in the collision test. A locked
      // swoop always wins and has its own targeting ring.
      if (ally || wind || won || lastDive || respawn > 0 || p.safe > 0 ||
          (swoop > 0 && lock === p) || Math.abs(gap(hero.x, p.x)) > 210 ||
          Math.abs(hero.y - p.y) > 155) return;
      const height = p.y - hero.y;
      const color = height > 12 ? "#76ffcb" : height < 4 ? "#ff794e" : "#ffdf88";
      // Point up to gain altitude, down for a winning approach.
      const tip = height > 12 ? 10 : height < 4 ? -10 : 0;
      for (const d of [-1, 1]) {
        line(g, p.x + d * 23, p.y + 21, p.x, p.y + 21 + tip, "#26172e", 12);
        line(g, p.x + d * 23, p.y + 21, p.x, p.y + 21 + tip, color, 7);
      }
    };
    drawWing();
    if (p.x < stage.l + 68 || p.x > stage.r - 68) {
      g.save();
      g.translate(p.x < stage.l + 68 ? stage.r - stage.l : stage.l - stage.r, 0);
      drawWing();
      g.restore();
    }
  }
  function paint(g: G) {
    const sky = g.createLinearGradient(0, 200, 0, 978);
    sky.addColorStop(0, ["#293763", "#185680", "#443566", "#081635", "#5d142b"][zone]);
    sky.addColorStop(0.55, ["#ae6383", "#52bcb1", "#d579af", "#4a69a0", "#ed6430"][zone]);
    sky.addColorStop(1, "#ffa95c");
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, skyName, 0, { bottom: 960 });
    if (!painted) oval(g, 478 - zone * 65, 535, 129, 129, "#ffda91");
    if (zone >= 3 && !painted) oval(g, 478 - zone * 65 + 29, 510, 116, 116, "#332147");
    if (zone >= 2)
      for (let i = 0; i < 14; i++) slab(g, stage.l + ((i * 67 + time * 113) % (stage.r - stage.l + 60)) - 58, 297 + i * 17, 53, 3, "#ffffff52", 2);
    for (let j = 0; !painted && j < 3; j++) {
      g.fillStyle = ["#b05a74", "#743967", "#482951"][j];
      g.beginPath();
      g.moveTo(stage.l, 970);
      for (let i = stage.l; i <= stage.r + 24; i += 24)
        g.lineTo(i, 620 + 78 * j + Math.cos(i / 83 + j * 4) * 65 + Math.sin(i / 38 + j * 7) * 29);
      g.lineTo(stage.r + 24, 980);
      g.fill();
    }
    g.save();
    if (freeze > 0) g.translate(4 * Math.sin(c.t * 106), -3);
    // Keep the horizon and danger boundary fixed during a call.
    if (hazard === "campfire") fill(g, "edge-lava", stage.l, 868, stage.r - stage.l, stage.b - 850);
    else for (let x = first(156); x < stage.r + 156; x += 156)
      art(g, water ? "wave-front" : ice ? "r-snowheap" : level === 8 ? "platsteel" : "cloudy",
        x, 924 + 7 * Math.sin(time * 2 + x), 235, { wide:true });
    if (wind) {
      g.beginPath();
      g.rect(stage.l, 238, stage.r - stage.l, nestY - 310);
      g.clip();
    }
    for (const b of ledges) {
      if (spring && b.home === 105) art(g, "r-springbox", b.x, b.y - 22, 50);
      if (b.end && b.end - age < 2.3) ring(g, b.x, b.y, 32, "#ff593f", 1 - (b.end - age) / 2.3);
      const X = b.x - b.w / 2;
      if (fill(g, b.wood && !ice ? "platwood" : stone, X, b.y - 5, b.w, 50)) {curb(g,X,b.y,b.w,b.wood?0:5);continue;}
      slab(g, X + 12, b.y, b.w - 24, 42, "#302147", 16);
      slab(g, X, b.y, b.w, 24, "#523659", 7);
      slab(g, X, b.y, b.w, 9, b.wood ? "#affeef" : "#fac579", 5);
      for (let j = 24; j < b.w - 12; j += 27) oval(g, X + j, b.y + 21, 4, 4, "#dc8374");
    }
    if ((wave === 1 && boss && age < 2.6) || showdown() || lastDive || won) {
      const fade = Math.max(0, 1 - won * 1.6);
      if (fade > 0) art(g, boss ? crown : "mdstar", crownX() + Math.sin(won * 4) * 59,
        crownY() + 146 * won, (boss ? 155 : 81) * fade, { rot: won * 5 + .1 * Math.sin(5 * time) });
      if (wave === waves && !won) ring(g, crownX(), crownY(), 82, "#ffe077");
    }
    if (swoosh > 0) art(g, "e-boom", crashX, crashY, 184 - swoosh * 170, { alpha: Math.min(1, swoosh * 4) });
    if (notice < 0) art(g, "e-comet", nest(broken), 812 + notice * 140, 142, {rot: 2.3});
    for (const p of rivals) {
      if (age >= p.arrival) {
        wrappedWing(g, p, false);
        if (lock === p || power > 0) {
          ring(g, p.x, p.y - 12, 64 + 5 * Math.cos(time * 9), "#ffdb66");
          textArrow(g, p.x, p.y - 91);
        }
      } else if (p.arrival - age < 1) ring(g, p.x, p.y, 42, "#ffb396", 1 - (p.arrival - age));
    }
    for (const e of eggs) {
      if (hunt === e) ring(g, e.x, e.y, 50, "#65fcd5");
      if (e.order) say(g, String(e.order), e.x, e.y - 50, 30);
      if (!token(g,22,e.x,e.y,73) && !art(g, "eggsteel", e.x, e.y, 66)) {
      oval(g, e.x, e.y, 22, 31, "#fff3c6");
      oval(g, e.x - 5, e.y, 6, 8, "#dda34c");
      }
      ring(g, e.x, e.y, 35, "#ff8e67", 1 - e.age / (8 - level * 0.24));
    }
    if (respawn <= 0) {
      if(helper)token(g,35,hero.x+57*Math.cos(time*4),hero.y-66+23*Math.sin(time*4),61);
      if (shield || hero.safe > 0) ring(g, hero.x, hero.y - 23, 61, hero.safe > 0 ? "#fffff5" : "#74ffed88");
      if (launch > 0 || swoop > 0 || power > 0) {
        for (let k = 1; k < 8; k++)
          oval(g, hero.x - hero.vx * 0.017 * k, hero.y - hero.vy * 0.017 * k, 22 - k * 2, 14 - k, "#ffec8899");
      }
      wrappedWing(g, hero, true);
      textArrow(g, hero.x, hero.y - 95);
      if (!won && !lastDive && level > 1 && timer > 3.8) {
        for (let i = -1; i <= 1; i++) {
          const x = troll + i * (stage.r - stage.l);
          if (x < stage.l - 65 || x > stage.r + 65) continue;
          ring(g, x, 856, 54 + Math.cos(time * 11) * 6, "#ffbc45");
          if (timer < 4.5) {
            // Let just the flame break through the lava surface.
            g.save();
            g.beginPath();
            g.rect(x - 60, 770, 120, 105);
            g.clip();
            art(g, hazard, x, 884 + Math.sin(time * 12) * 5, 218);
            g.restore();
          }
        }
      }
      if (!lastDive && !won && dragon >= -65 && dragon < 830) {
        if (art(g, crown, dragon, dy, 126, { wide: true })) ring(g, dragon + 27, dy, 14, "#ffdf54");
        else {
        oval(g, dragon, dy, 47, 22, "#671e37");
        for (let i = 0; i < 5; i++)
          oval(g, dragon - 15 - i * 14, dy - Math.sin(time * 9 + i) * 11, 22 - i * 3, 17 - i * 2, "#ee4632");
        oval(g, dragon + 15, dy - 8, 7, 7, "#ffec47");
        ring(g, dragon + 27, dy, 14, "#ffdf54");
        }
      }
    }
    if (warningY && !wind && !lastDive && !won) {
      art(g, crown, 46, warningY, 77, { alpha:.8 });
      ring(g, 46, warningY, 52, "#ffc767", clamp(1 - (next - age) / 1.35, 0, 1));
    }
    g.restore();
    slab(g, 0, 173, 720, 68, "#131634");
    say(g, "◆ " + wave + " / " + waves, 103, 206);
    for (let i = 0; i < 3; i++)
      art(g, scorched[i] ? "r-crack" : "eggsteel", 316 + 44 * i, 207, 42 + (restore > 0 ? 6 * restore : 0));
    say(g, "◉ " + collected, 579, 206);
    if (power > 0) slab(g, 100, 230, (520 * power) / 5.8, 7, "#58ffdd");
    if (launch > 0)
      for (let i = 0; i < 7; i++) {
        const u = (launch * 1.5 + i / 7) % 1;
        oval(g, nest(gust) + (hero.x - nest(gust)) * (1 - u), hero.y + u * (nestY - hero.y), 44 * u + 9, 10, "#88ffde9c");
      }
    if (wind)
      wind.options.forEach((w, i) => {
        const x = nest(i);
        if (scorched[i]) art(g, "r-crack", x, nestY + 87, 43);
        for (let j = 0; j < 3; j++) oval(g, x, nestY - 43 - ((c.t * 57 + j * 14) % 42), 43 - j * 6, 5, "#81fff6aa");
        oval(g, x, nestY, 67, 66, "#40396c");
        c.item(g, w, wind!.mode, x, nestY, 112, { box: 114, hl: +(c.hintOn && w === wind!.target) });
        if (Math.abs(hero.x - x) <= 85) textArrow(g, x, nestY - 75);
      });
    if (won) art(g, "bigshield", 360, 483 - 29 * Math.sin(won * 2), Math.min(208, won * 540));
    else if (ready) art(g, "mdstar", 360, 433, 94, {rot:ready * 2});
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
  navigate(
    c,
    (word) => {
      const i = wind?.options.indexOf(word) ?? -1;
      if (i >= 0) travelTo(i);
    },
    () => {
      buffer = 0;
      read = reading(c, 0);
    },
  );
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
      if (!wind) {
        for (const egg of eggs) if (Math.hypot(gap(p.x, egg.x), egg.y - p.y) < 75) {
          hunt = egg;
          c.sfx("tick");
          return;
        }
      }
      if (!wind && power > 0)
        for (const r of rivals)
          if (r.arrival <= age && Math.hypot(gap(p.x, r.x), p.y - r.y) < 85) {
            lock = r;
            swoop = dive = 0.85;
            c.sfx("flip");
            return;
          }
      point(p);
      if (read || hero.flap > 0) pressed = 0.4;
      else flap();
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
      if (d === "up") {
        if (hero.flap > 0) pressed = 0.34;
        else flap();
      }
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
