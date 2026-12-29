import { POSES } from "../hero";
import { art, fill, floor as soil, post, scene } from "./paint";
import { extra, first, stage as glass } from "../stage";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import { axes } from "./thumbs";
const records: number[] = [];
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { line, oval, slab, ring, runner, retain, type G } from "./field";
export const selva: GameDef = {
  id: "selva",
  mechanic: "canopy-dash",
  name: { es: "Vigías de la selva", en: "Canopy Watch" },
  icon: "🌿",
  theme: "meadow",
  goal: 8,
  howto: {
    es: "Recoge el paquete indicado. Esquiva los rayos y apaga la tormenta.",
    en: "Grab named supplies, dodge beams and shut down the storm.",
  },
  make: (c) => guided(c, "selva", () => canopy(c, true)),
};
type Platform = { x: number; end: number; y: number };
type Cloud = Pt & { home: number; hp: number; timer: number; kind: number };
type Pulse = Pt & { dx: number; dy: number };
type Beacon = { x: number; time: number; done: boolean };
const floor = 753,
  section = 2380;
function label(g: G, t: string, x: number, y: number, size = 26, color = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function canopy(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "selva", ["↑", "↓"]);
  let read = 0, reveal = 0, aimedCrate = false;
  const sounds = new Map<string, number>();
  function cue(key: Parameters<GameCtx["sfx"]>[0], x = 360, vol = 0.46, gap = 140) {
    const now = performance.now();
    if (now - (sounds.get(key) ?? -Infinity) < gap) return;
    sounds.set(key, now);
    c.sfx(key, { pan: clamp((x - 360) / 520, -1, 1), vol });
  }
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const biome = Math.floor((level - 1) / 2);
  const [backdrop, groundSkin, ledgeSkin, pool, scout, sentry, guardian, drone] = [
    ["jungle","meadow","platgrass","river","hoverer","robot2","robotguard","e-beetle"],
    ["camp","wood","platwood","water","wasp1","robot1","e-beetle","beeplane"],
    ["ruins","castle","platstone","river","bat","robotguard","statue","shipviolet"],
    ["sunset","brick","platwood","water","owlred1","robot2","bossalien","jetred"],
    ["lagoon","wood","platgrass","water","jellyfish","crab","crab","jetblue"],
    ["peaks","snow","platsnow","clouds","jetwhite","robot1","dragonblue","jetred"],
    ["volcano","cave","platlava","lava","bat","robot2","dragonred","shipviolet"],
    ["mine","metal","platstone","lava","hoverer","robotguard","mothship1","jetblue"],
    ["night","cave","platwood","river","owlred1","e-beetle","dragonviolet","beeplane"],
    ["r37","meadow","platstone","lava","alien3a","robot1","dragonred","jetwhite"],
  ][level-1];
  const fullLives = c.lives;
  let shift = 0, lastSlot = -1, repeats = 0, repairs = 0, heart = 0;
  let salute = 0, idle = 0, footstep = 0;
  const jungle = [
    ["#23536a", "#438780", "#245e59", "#15443f"],
    ["#453463", "#686299", "#404888", "#293562"],
    ["#60213c", "#bd6b48", "#954135", "#502641"],
    ["#1b2648", "#3c747f", "#304260", "#1e244b"],
    ["#591d29", "#944453", "#542540", "#311a37"],
  ][biome];
  const symbols = ["⋔", "━", "♨", "»"];
  let convoy = 0,
    formation = 0,
    battery = 0,
    boost = 0;
  let anchor: Pt | undefined;
  const hero = { x: 148, y: floor, v: 0, face: 1, duck: false };
  const land: Platform[] = [],
    pits: Platform[] = [],
    clouds: Cloud[] = [],
    drops: Pulse[] = [],
    pulses: Pulse[] = [],
    gates: Beacon[] = [],
    logs: Pt[] = [],
    stars: Pt[] = [];
  let clock = 0,
    camera = 0,
    ground = 0.1,
    hold = 0,
    tap = 0,
    step = 0,
    leap = 0,
    prone = 0,
    fall = 0,
    rapid = 0,
    aim = 0,
    cool = 0,
    check = 0,
    blink = 2.5,
    retry = 0,
    clear = 0,
    hits = 0,
    dodged = 0;
  const end = section * 3 + 350,
    boss = { x: end, y: floor - 51, hp: 24 + level * 2, timer: 2, stage: 0 };
  const guns = [T.fanC, T.slotLaser, T.fireL, T.quickC];
  let gun = -1,
    heat = 0,
    overheat = 0,
    score = 0,
    refund = false,
    stage = 0,
    zone = 0,
    climb = 0,
    foot = 0,
    vy = 0,
    px = 360,
    age = 0,
    room = 0,
    core = 0,
    fired = 0,
    flash = 0;
  const pods = Array.from({ length: 8 }, (_, i) => ({
    x: 560 + i * 811,
    y: floor - 55,
    k: i % 4,
    open: false,
    gone: false,
  }));
  function interlude(dt: number) {
    age += dt;
    step -= dt;
    prone -= dt;
    flash -= dt;
    const dir = +c.held("right") - +c.held("left") || hold || (step > 0 ? tap : 0);
    if (dir) hero.face = dir;
    px = clamp(px + dir * dt * 354, 65, 655);
    if (zone === 1) {
      if (leap > 0 && climb === foot * 130) {
        vy = 685;
        c.sfx("jump");
      }
      leap = 0;
      const prev = climb;
      vy -= dt * 1400;
      climb += vy * dt;
      if (vy <= 0)
        for (let i = foot + 1; i >= foot; i--)
          if (prev >= i * 130 && climb <= i * 130 && Math.abs(px - ledge(i)) < 132 && (i !== foot || age < 4.6)) {
            if (i > foot) {
              age = 0;
              cue("landwood", px);
              score += 300;
            }
            climb = i * 130;
            vy = 0;
            foot = i;
            break;
          }
      if (age >= 3.2 && age - dt < 3.2 && radio) c.say(T.jetUp);
      if (climb < foot * 130 - 176) {
        damage(true);
        foot = climb = vy = age = 0;
        px = 360;
      }
      if (Math.hypot(px - 360, 704 - foot * 130 + climb - (232 + (age % 2) * 327)) < 30) damage();
      if (foot === 6) {
        zone = 0;
        blink = 3;
        coat = true;
      }
    } else {
      hero.duck = prone > 0 || c.held("down");
      if (age > 1.25 && age - dt <= 1.25 && radio) c.say(T.canopyLow);
      if (age > 2 && age < 2.32 && !hero.duck) damage();
      if (age > 2.45 && flash <= 0 && !hero.duck) {
        flash = 0.2;
        const index = Math.round((px - 150) / 210);
        if (Math.abs(px - 150 - index * 210) < 66) {
          if (index === (room + level) % 3) {
            core++;
            cue("metal", px);
          } else if (++fired % 4 === 0) {
            damage();
            cue("ratchet", px);
          }
        }
      }
      if (core === 4) {
        core = age = 0;
        room++;
        score += 650;
        cue("gate", px);
        if (room === 3) {
          zone = 0;
          blink = 3;
          hero.duck = false;
          coat = true;
        } else if (radio) c.say(guns[(room + level) % 3]);
      }
    }
  }
  const ledge = (i: number) => {
    if (!i) return 360;
    const span = 78 + level * 5;
    const side = level % 2 ? 1 : -1;
    return 360 + side * (i%2 ? -span : span) * (level >= 4 && i%3 === 0 ? 0.35 : 1);
  };
  function special(g: G) {
    if (!scene(g, zone === 1 ? backdrop : level >= 8 ? "cyber" : "station", zone === 1 ? 2 : 0, { bottom: 881 })) slab(g, 0, 219, 720, 662, zone === 1 ? "#174c6a" : "#161730");
    if (zone === 1) {
      for (let i = 0; i < 16; i++)
        line(
          g,
          40 + i * 43,
          240 + ((i * 181 + clock * 432) % 490),
          40 + i * 43,
          381 + ((i * 181 + clock * 432) % 490),
          "#4dd6f34d",
          22,
        );
      for (let i = foot; i <= 6; i++) {
        const y = 755 + foot * 130 - i * 130;
        if (y < 260) continue;
        if (!fill(g, ledgeSkin, ledge(i) - 134, y - 7, 268, 62, { alpha: i === foot && age > 3 ? 0.65 : 1 })) slab(g, ledge(i) - 132, y, 264, 24, i === foot && age > 3 ? "#ff7067" : "#72cca6");
        if (i === foot + 1) label(g, "↑", ledge(i), y - 42, 54);
      }
      oval(g, 360, 232 + (age % 2) * 327, 14, 14, "#ff9756");
      g.save();
      g.translate(px,755 + foot * 130 - climb);
      g.scale(hero.face,1);
      runner(g, 0, 0, clock, "#ffb15d", { at: px, vy: -vy });
      g.restore();
    } else {
      for (let j = 0; j < 7; j++) {
        const u = (j + (age % 1)) / 7;
        g.strokeStyle = "#655b9c";
        g.lineWidth = 4;
        g.strokeRect(230 * u, 237 + 135 * u, 720 - 460 * u, 610 - 270 * u);
      }
      label(g, symbols[(room + level) % 3] + "   " + core + "/4", 360, 279, 46);
      for (let i = 0; i < 3; i++) {
        if (art(g, sentry, 150 + i * 210, 440, 168)) oval(g, 150 + i * 210, 450, 38, 38, "#2a1c4ed0"); else oval(g, 150 + i * 210, 450, 64, 64, "#614498");
        label(g, symbols[i], 150 + i * 210, 450, 50);
      }
      if (age > 1.25 && age < 2.32) {
        label(g, "↓", 360, 602, 66);
        line(g, 0, 730, 720, 730, "#ff636f", age > 2 ? 22 : 3);
      }
      if (flash > 0.1) line(g, px, 735, px, 450, "#aaffff", 6);
      g.save();
      g.translate(px, 759);
      if (hero.duck) g.scale(1, 0.62);
      runner(g, 0, 0, 0, "#ffb15d", { pose: hero.duck ? POSES.crouch : undefined });
      g.restore();
    }
  }
  let prev = 0;
  for (let j = 0; j < 3; j++) {
    const base = section * j,
      shift = ((j + level) % 4) * 43;
    const spans = level === 1 && !j ? [base+840] :
      level % 2 ? [base + 712 + shift, base + 1680 - shift] : [base + 665 + shift, base + 1810 - shift];
    for (const pos of spans) {
      land.push({ x: prev, end: pos, y: floor });
      prev = pos + 97 + j * 10 + level * 4;
      pits.push({ x: pos, end: prev, y: floor });
      const rise = 96 + (level+j)%4 * 18;
      land.push({ x: pos - (level%2 ? 260 : 176), end: pos + 64, y: floor - rise });
      land.push({ x: prev - 35, end: prev + 172, y: floor - rise - 124 });
      stars.push({ x: prev + 60, y: floor - rise - 163 });
    }
    if (level > 1 || j) gates.push({ x: base + 1240, time: -1, done: false });
    logs.push({ x: base + 405, y: floor }, { x: base + 2040, y: floor });
    for (let i = 0; i < 6; i++) {
      const x = base + [578, 922, 1072, 1473, 1852, 2217][i];
      if (level === 1 && !j && i < 2) continue;
      const kind = (i + j + level) % 3;
      clouds.push({ home: x, x, y: floor - 46 - kind * 92, hp: kind === 0 ? 3 : 2, kind, timer: 1.8 + (i % 3) * 0.6 });
    }
  }
  land.push({ x: prev, end: end + 210, y: floor });
  let coat = true;
  const caches: number[] = [];
  // Space drops along the route so there is always a stretch of combat between orders.
  for (let i = 0; i < c.goal; i++) {
    let trigger = 64 + (i * (section * 3 - 777)) / Math.max(1, c.goal - 1);
    for (const pit of pits)
      if (trigger >= pit.x - 65 && trigger < pit.end + 37) {
        trigger = trigger < (pit.x + pit.end) / 2 ? pit.x - 66 : pit.end + 38;
      }
    // Hold one payload for the last joint assault, after the first warning.
    caches.push(i === c.goal - 1 ? end - 60 : trigger + 407);
  }
  let signal: Round | undefined,
    box = 0,
    called = -1;
  const packY = (i: number) => floor - 42 - i * 174;
  let focus = 0;
  function supplies() {
    if (!radio || signal || box >= caches.length || c.progress >= c.goal) return;
    if (box === caches.length - 1) {
      if (boss.stage < 1 || boss.hp > 1 || hero.x < end - 465) return;
      // Keep the final radio between the convoy and the guardian, also after a miss.
      caches[box] = hero.x + 124;
    }
    if (!c.cruising && caches[box] - hero.x < 407) {
      // A sprint may carry the player beyond the authored trigger. Keep
      // running to solid ground and put the cache ahead, never behind.
      if (pits.some(p => hero.x >= p.x - 65 && hero.x < p.end + 37)) return;
      if (box < caches.length - 1) caches[box] = hero.x + 399;
      pulses.length = 0;
      anchor = undefined;
      hold = 0;
      signal = c.round(3);
      shift = !signal.sides && repeats >= 2 && signal.options.indexOf(signal.target) === lastSlot ? 1 + box % 2 : 0;
      read = 3.2;
      focus = 0;
      aimedCrate = false;
    }
  }
  function openCrate(i: number) {
    if (!signal || reveal || read || retry || c.over) return;
    const x = caches[box] - camera,
      y = packY(i);
    const ok = signal.options[(i+3-shift)%3] === signal.target;
    if (ok && c.combo === 2 && repairs < 2 && c.lives < fullLives) {
      c.lives++;
      heart = 1;
      repairs++;
    }
    c.answer(ok, x, y);
    coat = ok;
    rapid = ok ? 8 : 0;
    if (ok) {
      signal = undefined;
      repeats = lastSlot === i ? repeats+1 : 1;
      lastSlot = i;
      formation = i;
      if (c.progress >= c.goal) {
        salute = 1.15;
        drops.length = pulses.length = 0;
        cue("jet", hero.x-camera,0.65);
      }
      convoy = Math.min(3, convoy + 1);
      battery = 0.05;
      boost = 0.68;
      step = hold = 0;
      heat = overheat = 0;
      blink = Math.max(1.5, blink);
      c.fx.burst(x, y, "#80faff", 24);
      if (c.progress >= Math.floor(((box + 1) * c.goal) / caches.length)) box++;
    }
    if (!ok) {
      reveal = 1.25;
      convoy = 0;
      blink = 2;
      c.fx.burst(x, y, "#ff732e", 28);
    }
    if (ok && !c.over) supplies();
  }
  function damage(pit = false) {
    if (retry || clear || c.over || (!pit && blink > 0)) return;
    if (!pit && coat) {
      coat = false;
      blink = 1.6;
      effect(c, "guard", hero.x - camera, hero.y - 40);
      cue("guard", hero.x - camera);
      return;
    }
    if (score >= 10000 && !refund) {
      if (pit) respawn();
      refund = true;
      effect(c, "guard", hero.x - camera, Math.min(815, hero.y - 32));
      cue("power", hero.x - camera);
      blink = 3;
      return;
    }
    c.hurt(hero.x - camera, Math.min(815, hero.y - 32));
    retry = 0.82;
    rapid = 0;
  }
  function respawn() {
    boost = 0;
    hero.x = check * section + 148;
    // Knocked down by the guardian: up again at its gate, not a whole valley back (eight seconds of running, up to five minutes for a small
    // player), and every charge it spends on him wears it down.
    if (boss.stage > 0 && boss.hp > 0) {
      hero.x = Math.max(hero.x, end - 690);
      for (const p of pits) if (hero.x >= p.x - 65 && hero.x < p.end + 37) hero.x = p.end + 60;
      if (boss.hp > 1) boss.hp = Math.max(1, boss.hp - 5);
      boss.timer = Math.max(boss.timer, 1.6);
    }
    hero.v = 0;
    hero.y = floor;
    hero.face = 1;
    camera = hero.x - 148;
    blink = 3;
    ground = 0.1;
    leap = step = hold = prone = fall = 0;
    drops.length = pulses.length = 0;
  }
  function command(d: Dir) {
    if (signal) {
      aimedCrate = true;
      cue("servo", caches[box] - camera);
      focus = (focus + (d === "up" || d === "right" ? 1 : 2)) % 3;
      return;
    }
    if (d === "up") {
      leap = 0.2;
      prone = 0;
    } else if (d === "down") {
      prone = 0.38;
      if (hero.y < floor - 10 && ground > 0) {
        fall = 0.23;
        ground = 0;
      }
    } else {
      step = 0.23;
      hero.face = tap = d === "left" ? -1 : 1;
    }
  }
  function shoot() {
    if (signal || zone || overheat > 0 || cool > 0 || retry || clear || c.over) return;
    const v = hero.duck ? 0 : aim;
    const x = hero.x + hero.face * 22,
      y = hero.y - (hero.duck ? 21 : 52);
    cue(rapid > 0 ? "zap" : "blow", x - camera, 0.34, 230);
    pulses.push({ x, y, dx: Math.abs(v) === 2 ? 0 : hero.face * (gun === 1 ? 978 : 643), dy: v * 485 });
    if (rapid > 0) pulses.push({ x, y, dx: hero.face * 643, dy: v ? 0 : -320 });
    if (gun === 0 && rapid <= 0) for (const dy of [-207, 207]) pulses.push({ x, y, dx: hero.face * 643, dy });
    cool = rapid > 0 || gun === 3 ? 0.13 : 0.23;
  }
  function move(dt: number) {
    step -= dt;
    leap -= dt;
    fall -= dt;
    prone -= dt;
    ground -= dt;
    // The convoy may pull the runner forward, never across the lip of a pit.
    if (boost > 0 && pits.some((p) => hero.x >= p.x - 64 && hero.x < p.end)) boost = 0;
    const d = Number(c.held("right")) - Number(c.held("left")) || hold || (step > 0 ? tap : boost > 0 ? 1 : 0);
    if (d) hero.face = d;
    idle = d ? 0 : idle + dt;
    if (d && ground > 0 && !hero.duck && !leap) {
      footstep += dt;
      if (footstep >= 0.32) {
        cue(groundSkin === "snow" ? "stepsnow" : groundSkin === "wood" ? "stepwood" :
          groundSkin === "meadow" ? "stepgrass" : "stepstone", hero.x-camera,0.3);
        footstep = 0;
      }
    }
    hero.duck = ground > 0 && (prone > 0 || c.held("down"));
    if (leap > 0 && ground > 0) {
      ground = leap = 0;
      hero.duck = false;
      hero.v = -730;
      c.sfx("pop");
    }
    hero.x = clamp(hero.x + d * (hero.duck ? 85 : 238) * dt, 38, end - 340);
    if (signal) hero.x = clamp(hero.x, caches[box] - 409, caches[box] - 117);
    const old = hero.y;
    hero.v += dt * 1390;
    hero.y += hero.v * dt;
    if (hero.v >= 0)
      for (const a of land)
        if ((a.y === floor || fall <= 0) && hero.x >= a.x && hero.x <= a.end && old <= a.y && hero.y >= a.y) {
          if (hero.v > 130) cue(a.y === floor ? "land" : "landwood", hero.x - camera);
          hero.y = a.y;
          hero.v = 0;
          ground = 0.1;
        }
    for (const b of pits)
      if (hero.x >= b.x && hero.x <= b.end && hero.y >= floor && old <= floor && hero.v >= 0) {
        const bridge = b as Platform & { expires?: number };
        if (!bridge.expires) cue("creak", hero.x - camera);
        bridge.expires ??= clock + 0.4;
        if (clock < bridge.expires) {
          hero.y = floor;
          ground = 0.1;
          hero.v = 0;
        }
      }
    if (hero.y > 952) {
      damage(true);
      return;
    }
    const pan = clamp((hero.x - (end - 670)) / 205, 0, 1);
    camera = clamp(hero.x - 208 + pan * 78, 0, end - 533);
    const next = Math.min(2, Math.floor(hero.x / section));
    if (next > check) {
      check = next;
      coat = true;
      cue("bell");
      blink = 1.5;
    }
    for (const a of stars)
      if (a.y && Math.hypot(a.x - hero.x, a.y - hero.y + 36) < 57) {
        a.y = 0;
        rapid = 6;
        c.extraCoins++;
        cue("coin", hero.x - camera);
      }
  }
  function sweep(a: Beacon, dt: number) {
    if (a.done || (hero.x < a.x - 285 && a.time < 0)) return;
    if (a.time < 0) {
      a.time = 1.65;
      if (radio && (box >= caches.length || caches[box] - hero.x > 900)) c.say(T.canopyLow);
      else c.sfx("tick");
    }
    a.time -= dt;
    if (a.time <= 0.24 && !hero.duck && Math.abs(hero.y - floor) < 55 && Math.abs(hero.x - a.x) < 330) damage();
    if (a.time <= 0) {
      a.done = true;
      dodged++;
      cue("field", a.x - camera);
      c.fx.burst(a.x - camera, floor - 62, "#94ffe9", 9);
    }
  }
  function droneHeight(i: number) {
    return formation === 0 ? i * 23 : formation === 1 ? Math.sin(clock * 7 + i * 1.5) * 36 : 104 - i * 34;
  }
  function finishTower() {
    check = 3;
    boss.hp = 0;
    cue("boombig", boss.x-camera, 0.95);
    records.push(score + (refund ? 0 : 2500));
    records.sort((a, b) => b - a);
    records.length = Math.min(records.length, 3);
    clear = 2.8;
    for (let i = 0; i < 5; i++) c.fx.burst(boss.x - camera - 30 + i * 12, boss.y - i * 62, "#ffae34", 20);
    c.fx.burst(boss.x - camera, boss.y, "#afffe5", 32);
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (heart > 0) {
      if (heart > 0.65 && heart-dt <= 0.65) cue("bell");
      heart = Math.max(0,heart-dt);
    }
    if (salute > 0) {
      salute = Math.max(0,salute-dt);
      if (salute < 0.58 && salute+dt >= 0.58) cue("zapbig",boss.x-camera,0.74);
      if (!salute) finishTower();
      return;
    }
    if (reveal > 0) {
      reveal = Math.max(0, reveal - dt);
      if (!reveal) {
        signal = undefined;
        supplies();
      }
      return;
    }
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    if (signal) return;
    clock += dt;
    boost -= dt;
    battery -= dt;
    blink -= dt;
    cool -= dt;
    rapid -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) c.finish(c.progress >= c.goal);
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        respawn();
      }
      return;
    }
    if (zone) {
      interlude(dt);
      return;
    }
    if (check > stage && stage < 2) {
      zone = ++stage;
      foot = climb = age = vy = 0;
      px = 360;
      leap = 0;
      if (radio) c.say(zone === 1 ? T.jetUp : guns[level % 3]);
      return;
    }
    overheat -= dt;
    heat = Math.max(0, heat - dt * 0.35);
    move(dt);
    if (retry) return;
    supplies();
    if (signal) return;
    if (convoy && rapid > 0 && battery <= 0) {
      cue("whip", hero.x - camera, 0.35);
      battery = formation === 2 ? 0.56 : 0.41;
      for (let i = 0; i < convoy; i++) {
        const x = hero.x + 42 + i * 39,
          y = hero.y - 112 - droneHeight(i);
        let nearest: Cloud | undefined;
        for (const f of clouds)
          if (f.hp > 0 && f.x > hero.x && f.x < hero.x + 505 && (!nearest || f.x < nearest.x)) nearest = f;
        const angle = Math.atan2((nearest?.y ?? boss.y) - y, (nearest?.x ?? boss.x) - x);
        pulses.push({ x, y, dx: Math.cos(angle) * 633, dy: Math.sin(angle) * 633 });
      }
    }
    for (const a of pods)
      if (!a.gone) {
        if (!a.open) {
          a.y = floor - 66 + Math.sin(clock * 3) * 30;
          if (pulses.some((p) => Math.hypot(p.x - a.x, p.y - a.y) < 36)) {
            a.open = true;
            c.sfx("flip");
          }
        } else {
          a.y = floor - 32;
          if (Math.hypot(hero.x - a.x, hero.y - a.y - 32) < 48) {
            gun = a.k;
            a.gone = true;
            score += 350;
            if (gun === check % 4) {
              coat = true;
              blink = 3;
              cue("power");
            } else cue("lever");
          }
        }
      }
    // A spoken shield countdown can still occupy the radio when a drop arrives.
    // Show the remaining shield time on the ring instead.
    shoot();
    for (const a of gates) sweep(a, dt);
    for (const a of clouds) {
      if (a.hp <= 0 || a.home < camera - 100 || a.home > camera + 770) continue;
      if (biome >= 2 && a.kind === 2) a.y = floor - 215 + Math.sin(clock * 2 + a.home) * 76;
      if (a.kind) a.x = a.home + Math.cos(clock * 2 + a.home) * 90;
      a.timer -= dt;
      if (a.timer <= 0) {
        cue("swoop", a.x - camera, 0.36);
        const theta = Math.atan2(hero.y - 44 - a.y, hero.x - a.x);
        drops.push({ x: a.x, y: a.y, dx: Math.cos(theta) * 207, dy: Math.sin(theta) * 207 });
        if (biome >= 3 && a.kind === 1)
          drops.push({ x: a.x, y: a.y, dx: Math.cos(theta + 0.34) * 188, dy: Math.sin(theta + 0.34) * 188 });
        a.timer = 3.2;
      }
      if (Math.abs(hero.x - a.x) < 44 && Math.abs(hero.y - 44 - a.y) < 45) damage();
    }
    if (hero.x > boss.x - 560 && (!radio || boss.stage === 0 || boss.hp > 1)) {
      boss.timer -= dt;
      if (radio && boss.timer < 0.92 && called !== boss.stage) {
        called = boss.stage;
        c.say(boss.stage % 2 ? T.canopyLow : T.canopyJump);
      }
      if (boss.timer <= 0) {
        cue("fire", boss.x - camera, 0.7);
        const low = boss.stage % 2 === 0;
        drops.push({ x: boss.x - 30, y: floor - (low ? 18 : 67), dx: -267, dy: 0 });
        boss.timer = boss.hp > 12 ? 1.65 : 1.18;
        boss.stage++;
        if (boss.stage % 3 === 0) {
          for (const dy of [-43, 42]) drops.push({ x: boss.x, y: boss.y, dx: -221, dy });
          clouds.push({ x: end - 98, home: end - 98, y: floor - 50, hp: 2, kind: 0, timer: 2 });
        }
      }
    }
    for (const a of pulses) {
      a.x += dt * a.dx;
      a.y += dt * a.dy;
      for (const f of clouds)
        if (f.hp > 0 && Math.hypot(a.x - f.x, a.y - f.y) < 45) {
          a.y = 0;
          f.hp -= gun === 2 ? 2 : 1;
          if (f.hp > 0) cue("tin", f.x - camera);
          if (f.hp <= 0) {
            score += 800;
            hits++;
            cue(f.kind === 2 ? "glass" : f.kind ? "boom" : "popbig", f.x - camera);
            c.fx.burst(f.x - camera, f.y, "#8dffce", 12);
          }
          break;
        }
      if ((!radio || (c.progress >= c.goal - 1 && boss.hp > 1)) && a.x >= boss.x - 50 && Math.abs(a.y - boss.y) < 57 && boss.hp > 0) {
        if (boss.timer < 0.48) {
          a.y = 0;
          cue("metalsmall", boss.x - camera);
          heat += 0.42;
          if (heat >= 1) {
            overheat = 0.65;
            heat = 0;
          }
          continue;
        }
        boss.hp--;
        if (radio && boss.hp === 1) {
          drops.length = 0;
          cue("gate", boss.x-camera);
        }
        cue(boss.hp ? "anvil" : "boombig", boss.x - camera, boss.hp ? 0.52 : 0.95);
        score += 110;
        a.y = 0;
        c.fx.burst(boss.x - camera - 34, boss.y, "#ffe085", 4);
        if (!boss.hp) {
          finishTower();
        }
      }
    }
    retain(pulses, (a) => a.y > 174 && a.y < 855 && a.x > camera - 30 && a.x < camera + 760);
    for (const p of drops) {
      p.x += p.dx * dt;
      p.y += p.dy * dt;
      for (const log of logs) if (Math.abs(p.x - log.x) < 35 && p.y >= log.y - 58) p.y = 0;
      if (Math.abs(p.x - hero.x) < 28 && p.y > hero.y - (hero.duck ? 35 : 82) && p.y < hero.y + 7) {
        damage();
        p.y = 0;
      }
    }
    retain(drops, (a) => a.y > 173 && a.y < 862 && a.x > camera - 50 && a.x < camera + 770);
  }
  function pilot() {
    if (clear || retry || read) return;
    if (signal) {
      openCrate((signal.options.indexOf(signal.target)+shift)%3);
      return;
    }
    if (zone) {
      const delta = (zone === 1 ? ledge(foot + 1) : 150 + 210 * ((room + level) % 3)) - px;
      if (Math.abs(delta) > 35) command(delta > 0 ? "right" : "left");
      else step = 0;
      if (zone === 1 && climb === foot * 130) command("up");
      if (zone === 2 && age > 1.6 && age < 2.3) command("down");
      return;
    }
    aim = 0;
    for (const a of clouds)
      if (a.hp > 0 && a.x > hero.x + 18 && a.x < hero.x + 343) {
        const dy = a.y - hero.y + 52;
        if (Math.abs(Math.abs(dy) - 0.75 * (a.x - hero.x - 22)) < 55) aim = Math.sign(dy);
      }
    if (hero.x < end - 393) command("right");
    else step = 0;
    if (ground > 0) {
      for (const a of pits) if (a.x - hero.x < 48 && a.x - hero.x > -20) command("up");
      for (const a of gates)
        if (!a.done && a.time > 0 && a.time < 0.45 && Math.abs(a.x - hero.x) < 326) command("down");
      for (const p of drops)
        if (
          !signal &&
          !pits.some((a) => a.x > hero.x - 10 && a.x < hero.x + 340) &&
          p.dx < 0 &&
          p.x - hero.x < 112 &&
          p.x > hero.x - 30 &&
          p.y > hero.y - 98
        ) {
          if (p.y < hero.y - 45 && Math.abs(p.dy) < 25) command("down");
          else command("up");
        }
    }
  }
  navigate(
    c,
    (word) => {
      const i = signal?.options.indexOf(word) ?? -1;
      if (i >= 0) openCrate((i+shift)%3);
    },
    () => {
      read = reading(c, 0);
    },
  );
  function draw(g: G) {
    g.fillStyle = jungle[0];
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, backdrop, 0, { scroll: camera * 0.12, bottom: 900 });
    if (!painted) oval(g, 515 - biome * 74, 353, 104, 104, biome % 2 ? "#aadfff" : "#ffdb8e");
    for (let k = 0; !painted && k < 3; k++)
      for (let i = 0; i < 9 + Math.ceil(extra() / 121); i++) {
        const span = 1090 + Math.ceil(extra() / 121) * 121;
        const x = glass.l + ((i * 121 + span - ((camera * (0.08 + k * 0.11)) % span)) % span) - 152;
        const v = 425 + 135 * k + 64 * Math.sin(i * 3 + k);
        const color = jungle[k + 1];
        slab(g, x, v, 39, 640, color);
        oval(g, x + 23, v, 104, 82, color);
        oval(g, x + 37, v - 56, 67, 47, color);
        for (let l = 0; l < 3; l++) line(g, x + l * 34, v, x + l * 34, v + 80 + 40 * l, color, 6);
      }
    g.save();
    const view = axes(c).wide;
    const behind = (view - 1) * 163;
    g.scale(1 / view, 1);
    g.translate(behind - camera, 0);
    for (const a of land)
      if (a.end > camera - behind + glass.l && a.x < camera + 720 * view - behind + extra()) {
        const w = a.end - a.x;
        if (a.y === floor) {
          if (soil(g, "earth", a.x, a.y, w, 220, { size: 300 })) {
            soil(g, groundSkin, a.x, a.y - 5, w, 24, { size: 300 });
            g.fillStyle = "#00000042"; g.fillRect(a.x, a.y + 19, w, 6);
            continue;
          }
        } else {
          const parts = Math.max(1, Math.round(w / 190));
          let paintedAll = true;
          for (let i = 0; i < parts; i++) if (!fill(g, ledgeSkin, a.x + (i*w)/parts - 1, a.y - 8, w/parts + 2, 58)) paintedAll = false;
          if (paintedAll) continue;
        }
        slab(g, a.x, a.y, w, a.y === floor ? 170 : 39, "#53384a");
        slab(g, a.x, a.y - 5, w, 20, "#58c980");
        line(g, a.x + 8, a.y, a.end - 8, a.y, "#afeb79", 6);
        for (let x = a.x + 14; x < a.end; x += 51) line(g, x, a.y + 20, x, a.y + 27, "#38935b", 9);
      }
    for (const a of logs) {
      if (fill(g, "crate", a.x - 35, a.y - 60, 70, 64)) continue;
      slab(g, a.x - 33, a.y - 58, 66, 59, "#b26e41");
      oval(g, a.x, a.y - 55, 33, 9, "#ecaf67");
    }
    for (const a of stars) if (a.y && !art(g, "star", a.x, a.y, 48)) label(g, "✦", a.x, a.y, 46, "#ffed86");
    for (const a of gates)
      if (!a.done) {
        for (const x of [a.x - 330, a.x + 330]) if (!post(g, "column", x, floor - 100, 46, 102, { cap: 0.27 })) slab(g, x - 6, floor - 86, 12, 85, "#dea653");
        if (a.time > 0) {
          line(
            g,
            a.x - 330,
            floor - 62,
            a.x + 330,
            floor - 62,
            a.time > 0.24 ? "#ffb57299" : "#ff5245",
            a.time > 0.24 ? 4 : 16,
          );
          label(g, "↓", a.x, floor - 139, 54, "#ffe882");
        }
      }
    for (const a of clouds)
      if (a.hp > 0 && a.x >= camera - behind - 45 + glass.l && a.x <= camera + 720 * view + 50 - behind + extra()) {
        const x = a.x,
          v = a.y;
        if (art(g, a.kind ? scout : sentry, x, a.kind ? v : v + 46, a.kind ? 74 : 98, { at: a.kind ? 0.5 : 1, flip: !a.kind })) continue;
        oval(g, x, v, 37, 29, a.kind ? "#764fa5" : "#c55763");
        for (const k of [-1, 1]) oval(g, x + k * 26, v - 12, 18, 19, "#a993cd");
        slab(g, x - 27, v - 8, 54, 18, "#241b40");
        oval(g, x - 8, v, 8, 7, "#ffc466");
      }
    if (boss.hp > 0) {
      const x = boss.x,
        v = boss.y;
      if (art(g, guardian, x, v - 62, 267)) {
        ring(g, x, v, 66, "#8dffea", boss.hp / (24 + level * 2));
        oval(g, x, v, 26, 26, "#ffc557"); oval(g, x, v, 13, 13, "#fff3b0");
      } else {
      slab(g, x - 44, v - 212, 106, 260, "#311e54");
      for (let i = 0; i < 4; i++) oval(g, x + 12, v - 175 + i * 43, 69, 16, "#8862b6");
      oval(g, x, v, 61, 60, "#b74974");
      oval(g, x, v, 37, 37, "#ffc557");
      ring(g, x, v, 66, "#8dffea", boss.hp / (24 + level * 2));
      }
      if (boss.timer < 0.8 && !signal && !salute && (boss.hp > 1 || !boss.stage))
        label(
          g,
          boss.stage % 2 ? "↓" : "↑",
          x,
          v - 260,
          49,
        );
    }
    for (const a of pods)
      if (!a.gone && Math.abs(a.x - hero.x) < 630) {
        if (!art(g, "capsule", a.x, a.y, 92, { wide: true, alpha: a.open ? 0.6 : 1 })) oval(g, a.x, a.y, 41, 22, a.open ? "#317663" : "#473987");
        label(g, symbols[a.k], a.x, a.y, 31);
      }
    for (const p of pits) if (soil(g, pool, p.x, floor + 12, p.end - p.x, 182, { size: 280, ox: -clock * 20 })) { g.fillStyle = biome === 3 ? "#ff7a2c" : "#d9fbffaa"; g.fillRect(p.x, floor + 10, p.end - p.x, 5); for (const [u, d] of [[p.x, 1], [p.end, -1]]) { const s = g.createLinearGradient(u, 0, u + d * 30, 0); s.addColorStop(0, "rgba(20,10,16,.6)"); s.addColorStop(1, "rgba(20,10,16,0)"); g.fillStyle = s; g.fillRect(Math.min(u, u + d * 30), floor, 30, 116); } } // (the cut earth throws its shadow on it)
    for (const p of pits)
      if (hero.x > p.x - 235 && hero.x < p.end + 180) {
        label(g, "!", p.x + 48, floor - 42, 40, "#ffcd44");
        for (let i = 0; i < 4; i++)
          if (clock < ((p as Platform & { expires?: number }).expires ?? Infinity) && hero.x < p.x + i * 36 + 19)
            slab(g, p.x + i * 36, floor, 34, 15, "#fc7a52");
      }
    if (!signal && rapid > 0)
      for (let i = 0; i < convoy; i++) {
        const x = hero.x + 42 + i * 39,
          v = hero.y - 112 - droneHeight(i);
        if (salute > 0) {
          const f = Math.min(1,(1.15-salute)*1.8);
          line(g,x,v,x+(boss.x-x)*f,v+(boss.y-v)*f,"#67d9ff77",28);
          line(g,x,v,x+(boss.x-x)*f,v+(boss.y-v)*f,"#fff8ae",8);
        }
        if (art(g, drone, x, v, 58, { rot: Math.PI / 2 + 0.1 * Math.sin(clock * 9 + i) })) continue;
        for (const side of [-1, 1]) {
          oval(g, x + side * 18, v + 6, 10, 8, "#ffc444");
          oval(g, x + side * 19, v - 9, 16, 3 + Math.cos(clock * 32) * 2, "#baffff");
        }
        oval(g, x, v, 21, 15, "#14334a");
        oval(g, x + 8, v, 10, 8, "#87fffe");
        line(g, x - 21, v - 15, x + 21, v - 15, "#f0ffaf", 5);
        line(g, x - 22, v, x - 40 - Math.sin(clock * 24) * 9, v, "#ffb243", 6);
      }
    if (!signal)
      for (const a of pulses) {
        line(g, a.x, a.y, a.x - a.dx * 0.041, a.y - a.dy * 0.041, "#54ffff70", 14);
        line(g, a.x, a.y, a.x - a.dx * 0.036, a.y - a.dy * 0.036, "#e8ffff", 5);
      }
    for (const a of drops) {
      oval(g, a.x, a.y, 15, 15, "#f97242");
      oval(g, a.x, a.y, 8, 8, "#ffea94");
    }
    if (!retry && !signal && !clear && !salute && idle > 0.6 && hero.x < end - 470) {
      const edge = pits.some(p => hero.x > p.x-112 && hero.x < p.x);
      label(g,edge ? "↑" : "→", hero.x + 94 + 8*Math.sin(clock*5),hero.y-53,58,"#fff6bb");
    }
    if (!retry) {
      g.save();
      g.translate(hero.x, hero.y);
      const zoom = glass.wide ? .86 : 1.34;
      g.scale(hero.face * zoom, zoom);
      runner(g, 0, 0, step > 0 || boost > 0 || hold || c.held("left") || c.held("right") ? clock : 0, "#fca746", { vy: hero.v, pose: hero.duck ? POSES.crouch : undefined });
      slab(g, 6, -65, 40, 15, "#89f6f2");
      g.restore();
      if (blink > 0 || coat)
        ring(g, hero.x, hero.y - 54*zoom, 61*zoom, coat ? "#ffdc78" : "#b8fff596", coat ? 1 : Math.min(1, blink / 2.5));
    }
    if (signal)
      for (let i = 0; i < signal.options.length; i++) {
        const x = caches[box],
          v = packY(i),
          w = signal.options[(i+3-shift)%3];
        if (reveal && w !== signal.target) continue;
        if (reveal || (aimedCrate && i === focus)) ring(g, x, v, 65, reveal ? "#78ffbe" : "#ffcf57");
        slab(g, x - 52, v + 38, 104, 14, "#105650", 6);
        line(g, x - 47, v + 38, x + 47, v + 38, "#f5cb5b", 5);
        c.item(g, w, signal.mode, x, v, 98, { box: 105, hl: +(c.hintOn && signal.target === w) });
      }
    g.restore();
    if (soil(g, pool, glass.l - 20, 868, glass.r - glass.l + 40, glass.b - 848, { size: 280, ox: -camera - clock * 20 })) { g.fillStyle = biome === 3 ? "#ffd06a" : "#d9fbff88"; g.fillRect(glass.l - 20, 866, glass.r - glass.l + 40, 4); }
    else for (let x = first(40), j = 0; x < glass.r + 40; x += 40, j++) oval(g, x, 874 + Math.sin(clock * 5 + j) * 6, 38, 21, "#25b5c5");
    slab(g, 0, 160, 720, 59, "#123448", 0);
    label(g, "⚑ " + check + " / 3", 90, 190);
    slab(g, 189, 183, 328, 14, "#406572");
    slab(g, 189, 183, clear ? 328 : (328 * hero.x) / end, 14, "#83eac3");
    label(g, rapid > 0 ? "✦ " + Math.ceil(rapid) : "◉ " + hits, 613, 190);
    if (zone) special(g);
    if (heart > 0 && !signal) art(g, "pwheart", 112+130*heart, 231+355*heart, 50+32*Math.sin(heart*Math.PI));

    // Let the detonation clear before showing the score.
    if (clear && clear < 1.42) label(g, String(score), 360, 550, 37);
    if ((clear && clear < 1.42) || retry) {
      slab(g, 108, 430, 504, 86, "#162943");
      label(g, clear ? "★ ✓ ★" : "⚑", 360, 474, 34);
    }
  }
  function angle() {
    if (signal) {
      openCrate(focus);
      return;
    }
    aim = aim === 0 ? -1 : aim === -1 ? 1 : aim === 1 ? -2 : aim === -2 ? 2 : 0;
    cool = 0;
    shoot();
  }
  onSurge(c, () => {
    heat = overheat = 0;
    rapid = 10;
    coat = true;
  });
  return {
    draw,
    update,
    solve: pilot,
    act: angle,
    dir: command,
    move(p: Pt) {
      if (!anchor || signal) return;
      // Keep a stationary tap for aiming. Use relative displacement so a
      // horizontal drag near the top cannot accidentally jump every landing.
      const dx = p.x - anchor.x, dy = p.y - anchor.y;
      if (Math.abs(dx) > 24) {
        hold = hero.face = tap = Math.sign(dx);
        anchor.x = p.x;
      }
      if (Math.abs(dy) > 52) {
        command(dy < 0 ? "up" : "down");
        anchor.y = p.y;
      }
    },
    down(p: Pt) {
      anchor = undefined;
      if (signal) {
        if (p.y >= 880) angle();
        else if (Math.abs(p.x - caches[box] + camera) < 82)
          for (let i = 0; i < 3; i++)
            if (Math.abs(p.y - packY(i)) < 71) {
              openCrate(i);
              break;
            }
        return;
      }
      if (p.y < 880) {
        anchor = { x: p.x, y: p.y };
        hero.face = (p.x - 163) * axes(c).wide + 163 > hero.x - camera ? 1 : -1;
        aim = Math.abs(p.y - hero.y + 50) < 72 ? 0 : p.y < hero.y - 50 ? -1 : 1;
        return;
      }
      angle();
    },
    cancel() { anchor = undefined; hold = 0; },
    up() {
      anchor = undefined;
      if (hold && ground <= 0) step = 0.6;
      hold = 0;
    },
    destroy: remove,
    dbg: () => ({
      read,
      focus,
      ground,
      clear,
      drops,
      end,
      ledgeX: ledge(foot + 1),
      hero,
      zone,
      climb,
      foot,
      core,
      room,
      px,
      score,
      age,
      gun,
      clouds,
      boss,
      check,
      camera,
      hits,
      gates,
      pits,
      stars,
      dodged,
      aim,
      rapid,
      retry,
      land,
      coat,
      signal,
      shift,
      box,
      caches,
    }),
  };
}
