import { canopyRoute, canopyScenery } from "./canopyRoutes";
import { mobile } from "./screen";
import { onSurge } from "./surge";
import { guided, secondsUntil } from "./coach";
import { timedCue } from "./radio";
import { thumbs, axes } from "./thumbs";
// Session records are local to this arcade tab.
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
  goal: 3,
  howto: {
    es: "Recoge el paquete indicado. Esquiva los rayos y apaga la tormenta.",
    en: "Grab named supplies, dodge beams and shut down the storm.",
  },
  make: (c) => guided(c, "selva", () => thumbs(c, "selva", canopy(c, true))),
};
type Platform = { x: number; end: number; y: number };
type Bridge = Platform & { fuse: number; lost: number; warned: boolean };
type Cloud = Pt & { home: number; hp: number; timer: number; kind: number };
type Pulse = Pt & { dx: number; dy: number };
type StormDrop = Pulse & { wave?: "ground" | "air" };
type Beacon = { x: number; time: number; done: boolean };
const floor = 807,
  section = 2380,
  runSpeed = 238,
  bridgeNotice = 480,
  bridgeTrigger = 76,
  bridgeFuse = 0.67,
  scannerNotice = 0.25,
  scannerLive = 2,
  beamFlash = 0.24,
  bossReach = 560,
  bossClearance = 114,
  stormSpeed = 267;
const stormWord = (stage: number) => stage % 2 ? T.canopyLow : T.canopyJump;
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 26,
  color = "#fff",
) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function canopy(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const route = canopyRoute(level), scenery = canopyScenery(level), touch = mobile();
  const stormLabels = radio ? ["↑   " + T.canopyJump, "↓   " + T.canopyLow] : ["↑", "↓"];
  const hero = { x: 148, y: floor, v: 0, face: 1, duck: false };
  const land: Platform[] = [],
    pits: Bridge[] = [],
    clouds: Cloud[] = [],
    drops: StormDrop[] = [],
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
  const extraLives = [5000, 15000];
  const extraLifeCalls = [T.pairCount5, T.pairCount15];
  let nextExtraLife = 0, reserveLives = 0;
  let gun = -1,
    heat = 0,
    overheat = 0,
    score = 0,
    refund = false,
    rescue = false,
    deaths = 0,
    opened = false,
    decoy = -1,
    checkpointX = 148,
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
    warning = 0,
    flash = 0;
  const pods = Array.from({ length: 8 }, (_, i) => ({
    x: 560 + i * 811,
    y: floor - 55,
    k: i % 4,
    open: false,
    gone: false,
  }));
  const guards: Pt[] = [];
  const nativeSpeech = () => boss.hp > 0 && !c.over;
  function milestone() {
    if (!refund && score >= 10000) {
      refund = rescue = true;
      if (radio) c.say(T.tenC);
      c.fx.burst(360, 313, "#f6d758", 30);
      c.fx.popup(360, 313, "10 000   +1 ◆", "#fff381");
      c.sfx("win");
    }
    while (nextExtraLife < extraLives.length && score >= extraLives[nextExtraLife]) {
      const index = nextExtraLife++;
      const cap = (c as GameCtx & { maxLives?: number }).maxLives ?? 3;
      if (c.lives < cap) c.lives++;
      else reserveLives++;
      if (radio) {
        const say = c.say as (text: string, ended: () => void, valid: () => boolean) => void;
        say.call(c, extraLifeCalls[index], () => {
          say.call(c, T.templeClipMil, () => {}, nativeSpeech);
        }, nativeSpeech);
      }
      c.fx.burst(360, 390, "#ff6c95", 45);
      c.fx.popup(360, 390, (extraLives[index] / 1000) + " 000   +1 ♥", "#ffcfdd");
      c.sfx("win");
    }
  }
  function bridgeTick(dt: number) {
    for (const b of pits) {
      if (b.lost === 4) continue;
      if (radio && !b.warned && hero.x >= b.x - bridgeNotice) {
        b.warned = true;
        const life = deaths;
        timedCue(c, T.fallingBridge, () => {
          if (c.over || retry || clear || zone || deaths !== life || b.lost || hero.x < b.x - bridgeNotice) return 0;
          const lead = b.fuse < 0
            ? bridgeFuse + Math.max(0, b.x - bridgeTrigger - hero.x) / runSpeed
            : b.fuse;
          return secondsUntil(c, lead);
        });
      }
      if (hero.x < b.x - bridgeTrigger) continue;
      if (b.fuse < 0) b.fuse = bridgeFuse;
      b.fuse -= dt;
      if (b.fuse <= 0) {
        const x = b.x + ((b.lost + 0.5) * (b.end - b.x)) / 4;
        b.lost++;
        b.fuse = 0.16;
        c.fx.burst(x - camera, floor, "#ff833b", 18);
        c.sfx("pop");
      }
    }
  }
  function interlude(dt: number) {
    age += dt;
    step -= dt;
    prone -= dt;
    flash -= dt;
    const dir =
      +c.held("right") - +c.held("left") || hold || (step > 0 ? tap : 0);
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
          if (
            prev >= i * 130 &&
            climb <= i * 130 &&
            Math.abs(px - ledge(i)) < 132 &&
            (i !== foot || age < 4.6)
          ) {
            if (i > foot) {
              age = 0;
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
      if (
        Math.hypot(
          px - 360,
          704 + foot * 130 - climb - (232 + (age % 2) * 327),
        ) < 30
      )
        damage();
      if (foot === 6) {
        zone = 0;
        blink = 3;
        coat = true;
      }
    } else {
      hero.duck = prone > 0 || c.held("down");
      if (age > scannerNotice && age - dt <= scannerNotice && radio) {
        const sector = room, life = deaths;
        timedCue(c, T.canopyLow, () => !c.over && !retry && zone === 2 && room === sector && deaths === life
          ? secondsUntil(c, scannerLive - age) : 0);
      }
      if (age > scannerLive && age < 2.32 && !hero.duck) damage();
      if (age > 2.45 && flash <= 0 && !hero.duck) {
        flash = 0.2;
        const index = Math.round((px - 150) / 210);
        if (Math.abs(px - 150 - index * 210) < 66) {
          if (index === (room + level) % 3) {
            core++;
            c.sfx("tick");
          } else if (decoy !== index || ++fired % 5 === 0) {
            decoy = index;
            guards.push({ x: 150 + index * 210, y: 510 });
            c.sfx("bad");
          }
        }
      }
      for (let i = guards.length - 1; i >= 0; i--) {
        const a = guards[i];
        a.y += 215 * dt;
        if (a.y >= 762) {
          if (Math.abs(px - a.x) < 52) damage();
          guards.splice(i, 1);
        }
      }
      if (core === 4) {
        guards.length = 0;
        decoy = -1;
        core = age = 0;
        room++;
        score += 650;
        c.sfx("good");
        if (room === 3) {
          zone = 0;
          blink = 3;
          hero.duck = false;
          coat = true;
        } else if (radio) c.say(guns[(room + level) % 3]);
      }
    }
  }
  const ledge = (i: number) => route.ledges[Math.min(i, 6)];
  function special(g: G) {
    slab(g, 0, 219, 720, 662, zone === 1 ? "#174c6a" : "#161730");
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
        slab(
          g,
          ledge(i) - 132,
          y,
          264,
          24,
          i === foot && age > 3 ? "#ff7067" : "#72cca6",
        );
        if (i === foot) label(g, T.jetUp, ledge(i), y + 38, 20);
      }
      oval(g, 360, 232 + (age % 2) * 327, 14, 14, "#ff9756");
      runner(g, px, 755 + foot * 130 - climb, clock, "#ffb15d");
    } else {
      for (let j = 0; j < 7; j++) {
        const u = (j + (age % 1)) / 7;
        g.strokeStyle = "#655b9c";
        g.lineWidth = 4;
        g.strokeRect(230 * u, 237 + 135 * u, 720 - 460 * u, 610 - 270 * u);
      }
      label(
        g,
        "NÚCLEO  " + guns[(room + level) % 3] + "  " + core + "/4",
        360,
        279,
        29,
      );
      for (let i = 0; i < 3; i++) {
        oval(g, 150 + i * 210, 450, 64, 64, "#614498");
        label(g, guns[i], 150 + i * 210, 450, 21);
      }
      if (age > scannerNotice && age < 2.32) {
        label(g, T.canopyLow, 360, 602);
        line(g, 0, 730, 720, 730, "#ff636f", age > 2 ? 22 : 3);
      }
      for (const a of guards) {
        oval(g, a.x, a.y, 22, 27, "#ee5256");
        slab(g, a.x - 17, a.y - 7, 34, 12, "#291542");
        oval(g, a.x, a.y, 6, 5, "#ffcc54");
      }
      if (flash > 0.1) line(g, px, 735, px, 450, "#aaffff", 6);
      g.save();
      g.translate(px, 795);
      g.scale(1, hero.duck ? 0.38 : 1);
      runner(g, 0, 0, clock, "#ffb15d");
      g.restore();
    }
  }
  let prev = 0;
  for (let j = 0; j < 3; j++) {
    const base = section * j;
    for (let bridge = j * 2; bridge < j * 2 + 2; bridge++) {
      const pos = base + route.pits[bridge];
      land.push({ x: prev, end: pos, y: floor });
      prev = pos + route.widths[bridge];
      pits.push({ x: pos, end: prev, y: floor, fuse: -1, lost: 0, warned: false });
      land.push({ x: pos - 260, end: pos + 64, y: floor - 144 });
      land.push({ x: prev - 35, end: prev + 172, y: floor - 269 });
      stars.push({ x: prev + 60, y: floor - 308 });
    }
    gates.push({ x: base + 1240, time: -1, done: false });
    logs.push({ x: base + 405, y: floor }, { x: base + 2040, y: floor });
    for (let i = 0; i < 6; i++) {
      const x = base + [578, 922, 1072, 1473, 1852, 2217][i];
      const kind = (i + j + level) % 3;
      clouds.push({
        home: x,
        x,
        y: floor - 46 - kind * 92,
        hp: kind === 0 ? 3 : 2,
        kind,
        timer: 1.8 + (i % 3) * 0.6,
      });
    }
  }
  land.push({ x: prev, end: end + 210, y: floor });
  let coat = true;
  const caches: number[] = [];
  for (let j = 0; j < 3; j++) {
    caches.push(section * j + 413);
    if (j < c.goal - 3) caches.push(section * j + 2090);
  }
  const packArt: HTMLCanvasElement[] = [];
  let paintedPack: Round | undefined, paintedHint = false;
  let signal: Round | undefined,
    box = 0,
    called = -1;
  const packY = (i: number) => floor - 42 - i * 174;
  function paintPacks(order: Round) {
    if (typeof document === "undefined" || (paintedPack === order && paintedHint === c.hintOn)) return;
    paintedPack = order;
    paintedHint = c.hintOn;
    for (let i = 0; i < order.options.length; i++) {
      let tile = packArt[i];
      if (!tile) {
        tile = document.createElement("canvas");
        tile.width = tile.height = 180;
        packArt[i] = tile;
      }
      const g = tile.getContext("2d");
      if (!g) continue;
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.clearRect(0, 0, 90, 90);
      const word = order.options[i];
      c.item(g, word, order.mode, 45, 45, 71, { hl: +(paintedHint && order.target === word) });
    }
  }
  // Return to the approach, never to a point beyond the unresolved order.
  function backToPack() {
    checkpointX = caches[box] - 220;
    retry = 0.72;
    rapid = 0;
  }
  function supplies() {
    if (!radio || box >= caches.length || c.progress >= c.goal) return;
    const x = caches[box];
    if (!signal && x - hero.x < 440) signal = c.round(2);
    if (!signal) return;
    paintPacks(signal);
    if (hero.x > x + 70) {
      backToPack();
      return;
    }
    for (let i = 0; i < signal.options.length; i++) {
      if (Math.abs(x - hero.x) > 38 || Math.abs(hero.y - 41 - packY(i)) > 51)
        continue;
      const w = signal.target,
        ok = w === signal.options[i];
      c.answer(ok, x - camera, packY(i), undefined, true);
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
      if (ok) {
        box++;
        checkpointX = check * section + 148;
        coat = true;
        rapid = 8;
        heat = overheat = 0;
        blink = Math.max(1.5, blink);
        c.fx.burst(x - camera, packY(i), "#80faff", 13);
      } else {
        deaths++;
        coat = false;
        backToPack();
      }
      signal = undefined;
      break;
    }
  }

  function damage(pit = false) {
    if (retry || clear || c.over || (!pit && blink > 0)) return;
    if (!pit && coat) {
      coat = false;
      blink = 2.25;
      c.fx.burst(hero.x - camera, hero.y - 40, "#ffe758", 14);
      return;
    }
    deaths++;
    if (rescue) {
      rescue = false;
      retry = 0.82;
      blink = 3;
      c.fx.popup(hero.x - camera, hero.y - 85, "◆ −1", "#ffd963");
      return;
    }
    if (reserveLives > 0) {
      reserveLives--;
      blink = 3;
      retry = 0.82;
      rapid = 0;
      c.fx.popup(hero.x - camera, hero.y - 85, "♥ −1", "#ff9dbc");
      return;
    }
    c.hurt(hero.x - camera, Math.min(815, hero.y - 32));
    retry = 0.82;
    rapid = 0;
  }
  function respawn() {
    called = -1;
    hero.x = checkpointX;
    for (const b of pits)
      if (b.end >= hero.x) {
        b.fuse = -1;
        b.lost = 0;
        b.warned = false;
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
    if (zone || overheat > 0 || cool > 0 || retry || clear || c.over) return;
    const v = hero.duck ? 0 : aim;
    const x = hero.x + hero.face * 22,
      y = hero.y - (hero.duck ? 21 : 52);
    pulses.push({
      x,
      y,
      dx: Math.abs(v) === 2 ? 0 : hero.face * (gun === 1 ? 978 : 643),
      dy: v * 485,
    });
    if (rapid > 0) pulses.push({ x, y, dx: hero.face * 643, dy: v ? 0 : -320 });
    if (gun === 0)
      for (const dy of [-207, 207])
        pulses.push({ x, y, dx: hero.face * 643, dy });
    cool = rapid > 0 || gun === 3 ? 0.13 : 0.23;
  }
  function move(dt: number) {
    step -= dt;
    leap -= dt;
    fall -= dt;
    prone -= dt;
    ground -= dt;
    const d =
      Number(c.held("right")) - Number(c.held("left")) ||
      hold ||
      (step > 0 ? tap : 0);
    if (d) hero.face = d;
    hero.duck = ground > 0 && (prone > 0 || c.held("down"));
    if (leap > 0 && ground > 0) {
      ground = leap = 0;
      hero.duck = false;
      hero.v = -730;
      c.sfx("pop");
    }
    hero.x = clamp(hero.x + d * (hero.duck ? 85 : runSpeed) * dt, 38, end - bossClearance);
    const old = hero.y;
    hero.v += dt * 1390;
    hero.y += hero.v * dt;
    if (hero.v >= 0)
      for (const a of land)
        if (
          (a.y === floor || fall <= 0) &&
          hero.x >= a.x &&
          hero.x <= a.end &&
          old <= a.y &&
          hero.y >= a.y
        ) {
          hero.y = a.y;
          hero.v = 0;
          ground = 0.1;
        }
    bridgeTick(dt);
    for (const b of pits)
      if (
        hero.x >= b.x &&
        hero.x <= b.end &&
        hero.y >= floor &&
        old <= floor &&
        hero.v >= 0
      ) {
        if (hero.x >= b.x + (b.lost * (b.end - b.x)) / 4 && b.lost < 4) {
          hero.y = floor;
          ground = 0.1;
          hero.v = 0;
        }
      }
    if (hero.y > 952) {
      damage(true);
      return;
    }
    camera = clamp(hero.x - 208, 0, end - 540);
    const next = Math.min(3, Math.floor(hero.x / section));
    if (next > check) {
      check = next;
      checkpointX = check * section + 148;
      coat = true;
      c.sfx("good");
      blink = 1.5;
    }
    for (const a of stars)
      if (a.y && Math.hypot(a.x - hero.x, a.y - hero.y + 36) < 57) {
        a.y = 0;
        rapid = 6;
        c.extraCoins++;
        c.sfx("good");
      }
  }
  function sweep(a: Beacon, dt: number) {
    if (a.done || (hero.x < a.x - 285 && a.time < 0)) return;
    if (a.time < 0) {
      a.time = 1.96;
      if (radio) {
        const life = deaths;
        timedCue(c, T.canopyLow, () =>
          !c.over && !retry && !zone && !a.done && deaths === life && Math.abs(hero.x - a.x) < 380
            ? secondsUntil(c, a.time - beamFlash) : 0);
      }
    }
    a.time -= dt;
    if (
      a.time <= beamFlash &&
      !hero.duck &&
      Math.abs(hero.y - floor) < 55 &&
      Math.abs(hero.x - a.x) < 330
    )
      damage();
    if (a.time <= 0) {
      a.done = true;
      dodged++;
      c.fx.burst(a.x - camera, floor - 62, "#94ffe9", 9);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    milestone();
    clock += dt;
    blink -= dt;
    cool -= dt;
    rapid -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) c.finish(true);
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
    if (retry || c.over) return;
    for (const a of pods)
      if (!a.gone) {
        if (!a.open) {
          a.y = floor - 66 + Math.sin(clock * 3) * 30;
          if (pulses.some((p) => Math.hypot(p.x - a.x, p.y - a.y) < 36)) {
            a.open = true;
            if (radio) c.say(guns[check % 4]);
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
              if (radio) c.say(T.slotShield);
            }
          }
        }
      }
    if (blink > 0 && blink < 3 && Math.ceil(blink) !== warning) {
      warning = Math.ceil(blink);
      if (radio && !signal)
        c.say([T.chargeOne, T.chargeTwo, T.chargeThree][warning - 1]);
    }
    shoot();
    for (const a of gates) sweep(a, dt);
    for (const a of clouds) {
      if (a.hp <= 0 || a.home < camera - 100 || a.home > camera + 770) continue;
      if (a.kind) a.x = a.home + Math.cos(clock * (a.kind === 1 ? 1.55 : 2.34) + a.home) * route.drift;
      a.timer -= dt;
      if (a.timer <= 0) {
        const theta = Math.atan2(hero.y - 44 - a.y, hero.x - a.x);
        drops.push({
          x: a.x,
          y: a.y,
          dx: Math.cos(theta) * 207,
          dy: Math.sin(theta) * 207,
        });
        if (a.kind === 0) {
          const spread = 0.24 + level * 0.009;
          for (let k = -1; k <= 1; k += 2) {
            const angle = theta + k * spread;
            drops.push({
              x: a.x,
              y: a.y,
              dx: Math.cos(angle) * 190,
              dy: Math.sin(angle) * 190,
            });
          }
        }
        a.timer = 3.2;
      }
      if (Math.abs(hero.x - a.x) < 44 && Math.abs(hero.y - 44 - a.y) < 45)
        damage();
    }
    if (boss.hp > 0 && hero.x > boss.x - bossReach) {
      boss.timer -= dt;
      opened = boss.timer >= 0.48;
      if (radio && called !== boss.stage) {
        const turn = called = boss.stage, life = deaths;
        timedCue(c, stormWord(turn), () => {
          if (!nativeSpeech() || retry || zone || deaths !== life ||
            boss.stage !== turn || hero.x <= boss.x - bossReach) return 0;
          // Even at the approach limit, the shot travels before contact.
          return secondsUntil(c, boss.timer + (bossClearance - 30 - 28) / stormSpeed);
        });
      }
      if (boss.timer <= 0) {
        const low = boss.stage % 2 === 0;
        drops.push({
          x: boss.x - 30,
          y: floor - (low ? 18 : 67),
          dx: -stormSpeed,
          dy: 0,
          wave: low ? "ground" : "air",
        });
        boss.timer = boss.hp > 12 ? 1.98 : 1.68;
        boss.stage++;
        if (boss.stage % 3 === 0) {
          for (const dy of [-43, 42])
            drops.push({ x: boss.x, y: boss.y, dx: -221, dy });
          clouds.push({
            x: end - 98,
            home: end - 98,
            y: floor - 50,
            hp: 2,
            kind: 0,
            timer: 2,
          });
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
          if (f.hp <= 0) {
            score += 800;
            hits++;
            c.fx.burst(f.x - camera, f.y, "#8dffce", 12);
            c.sfx("tick");
          }
          break;
        }
      if (a.x >= boss.x - 50 && Math.abs(a.y - boss.y) < 57 && boss.hp > 0) {
        if (boss.timer < 0.48 || (radio && c.progress < c.goal)) {
          a.y = 0;
          heat += 0.42;
          if (heat >= 1) {
            overheat = 0.65;
            heat = 0;
          }
          continue;
        }
        boss.hp--;
        score += 110;
        a.y = 0;
        c.fx.burst(boss.x - camera - 34, boss.y, "#ffe085", 4);
        if (!boss.hp) {
          milestone();
          if (!deaths) {
            score += 2500;
            c.fx.popup(360, 392, "+2500 ★", "#ffd876");
          }
          milestone();
          records.push(score);
          records.sort((a, b) => b - a);
          records.length = Math.min(records.length, 3);
          clear = 2.8;
          c.sfx("good");
          c.fx.burst(boss.x - camera, boss.y, "#afffe5", 32);
        }
      }
    }
    retain(
      pulses,
      (a) => a.y > 174 && a.y < 855 && a.x > camera - 30 && a.x < camera + 760,
    );
    for (const p of drops) {
      p.x += p.dx * dt;
      p.y += p.dy * dt;
      for (const log of logs)
        if (Math.abs(p.x - log.x) < 35 && p.y >= log.y - 58) p.y = 0;
      if (
        Math.abs(p.x - hero.x) < 28 &&
        p.y > hero.y - (hero.duck ? 35 : 82) &&
        p.y < hero.y + 7
      ) {
        damage();
        p.y = 0;
      }
    }
    retain(
      drops,
      (a) => a.y > 173 && a.y < 862 && a.x > camera - 50 && a.x < camera + 770,
    );
  }
  function pilot() {
    if (clear || retry) return;
    if (zone) {
      const delta =
        (zone === 1 ? ledge(foot + 1) : 150 + 210 * ((room + level) % 3)) - px;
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
        if (Math.abs(Math.abs(dy) - 0.75 * (a.x - hero.x - 22)) < 55)
          aim = Math.sign(dy);
      }
    if (hero.x < end - 393) command("right");
    else step = 0;
    if (ground > 0) {
      if (
        signal &&
        signal.options[1] === signal.target &&
        caches[box] - hero.x < 153 &&
        caches[box] > hero.x
      )
        command("up");
      for (const a of pits)
        if (a.x - hero.x < 48 && a.x - hero.x > -20) command("up");
      for (const a of gates)
        if (
          !a.done &&
          a.time > 0 &&
          a.time < 0.45 &&
          Math.abs(a.x - hero.x) < 326
        )
          command("down");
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
  function draw(g: G) {
    scenery(g, camera);
    g.save();
    const view = axes(c).wide;
    const behind = (view - 1) * 163;
    g.scale(1 / view, 1);
    g.translate(behind - camera, 0);
    for (const a of land)
      if (a.end > camera - behind && a.x < camera + 720 * view - behind) {
        const w = a.end - a.x;
        slab(g, a.x, a.y, w, a.y === floor ? 170 : 39, "#53384a");
        slab(g, a.x, a.y - 5, w, 20, route.color[3]);
        line(g, a.x + 8, a.y, a.end - 8, a.y, route.color[4], 6);
        for (let x = a.x + 14; x < a.end; x += 51)
          line(g, x, a.y + 20, x, a.y + 27, "#38935b", 9);
      }
    for (const a of logs) {
      slab(g, a.x - 33, a.y - 58, 66, 59, "#b26e41");
      oval(g, a.x, a.y - 55, 33, 9, "#ecaf67");
    }
    if (signal)
      for (let i = 0; i < signal.options.length; i++) {
        const x = caches[box],
          v = packY(i),
          w = signal.options[i];
        slab(g, x - 41, v - 39, 82, 78, "#197f80");
        line(g, x - 37, v - 37, x + 37, v - 37, "#f5cb5b", 6);
        const tile = packArt[i];
        if (tile && paintedPack === signal && paintedHint === c.hintOn)
          g.drawImage(tile, x - 45, v - 45, 90, 90);
        else c.item(g, w, signal.mode, x, v, 71, { hl: +(c.hintOn && signal.target === w) });
      }
    for (const a of stars) if (a.y) label(g, "✦", a.x, a.y, 46, "#ffed86");
    for (const a of gates)
      if (!a.done) {
        for (const x of [a.x - 330, a.x + 330])
          slab(g, x - 6, floor - 86, 12, 85, "#dea653");
        if (a.time > 0) {
          line(
            g,
            a.x - 330,
            floor - 62,
            a.x + 330,
            floor - 62,
            a.time > beamFlash ? "#ffb57299" : "#ff5245",
            a.time > beamFlash ? 4 : 16,
          );
          label(
            g,
            radio ? T.canopyLow : "↓",
            a.x,
            floor - 139,
            radio ? 33 : 54,
            "#ffe882",
          );
        }
      }
    for (const a of clouds)
      if (
        a.hp > 0 &&
        a.x >= camera - behind - 45 &&
        a.x <= camera + 720 * view + 50 - behind
      ) {
        const x = a.x,
          v = a.y;
        oval(g, x, v, 37, 29, a.kind ? "#764fa5" : "#c55763");
        for (const k of [-1, 1]) oval(g, x + k * 26, v - 12, 18, 19, "#a993cd");
        slab(g, x - 27, v - 8, 54, 18, "#241b40");
        oval(g, x - 8, v, 8, 7, "#ffc466");
        if (a.kind === 0) {
          const angle = Math.atan2(hero.y - 44 - v, hero.x - x);
          line(
            g,
            x,
            v,
            x + Math.cos(angle) * 46,
            v + Math.sin(angle) * 46,
            a.timer < 0.55 ? "#ff8d54" : "#81c5da",
            13,
          );
          if (a.timer < 0.55) ring(g, x, v, 42, "#ffc96e");
        }
      }
    if (boss.hp > 0) {
      const x = boss.x,
        v = boss.y;
      slab(g, x - 44, v - 212, 106, 260, "#311e54");
      for (let i = 0; i < 4; i++)
        oval(g, x + 12, v - 175 + i * 43, 69, 16, "#8862b6");
      oval(g, x, v, 61, 60, "#b74974");
      oval(g, x, v, 37, 37, "#ffc557");
      ring(g, x, v, 66, "#8dffea", boss.hp / (24 + level * 2));
      if (hero.x > boss.x - bossReach) {
        const warningY = floor - (boss.stage % 2 ? 67 : 18);
        const color = boss.stage % 2 ? "#d9a4ff" : "#ffd073";
        const left = Math.max(camera - behind, x - 700);
        for (let mark = x - 28; mark > left; mark -= 44)
          line(g, mark - 28, warningY, mark, warningY, color, boss.timer < 0.45 ? 5 : 2);
      }
    }
    for (const a of pods)
      if (!a.gone && Math.abs(a.x - hero.x) < 630) {
        oval(g, a.x, a.y, 41, 22, a.open ? "#317663" : "#473987");
        label(g, guns[a.k], a.x, a.y, 16);
      }
    for (const p of pits)
      if (hero.x > p.x - bridgeNotice && hero.x < p.end + 180) {
        if (p.lost < 4)
          label(
            g,
            T.fallingBridge,
            p.x + 55,
            floor + 38,
            21,
            p.fuse >= 0 ? "#ffce5c" : "#fff",
          );
        const width = (p.end - p.x) / 4;
        for (let i = p.lost; i < 4; i++) {
          slab(
            g,
            p.x + i * width,
            floor,
            width - 1,
            18,
            i === p.lost && p.fuse >= 0 ? "#ffd966" : "#ed6c43",
          );
          oval(g, p.x + (i + 0.5) * width, floor + 9, 5, 5, "#873c48");
        }
      }
    label(g, T.canopyLow, 420, floor - 283, 23);
    label(g, "apunta arriba", 740, floor - 326, 23);
    if (hero.x > end - 650)
      label(
        g,
        (boss.timer < 0.48 ? T.closeC : T.openC) +
          " " +
          Math.round(heat * 100) +
          "%",
        end - 50,
        465,
        24,
      );
    for (const a of pulses)
      line(g, a.x, a.y, a.x - hero.face * 22, a.y, "#b5fff0", 9);
    for (const a of drops) {
      if (a.wave === "ground") {
        oval(g, a.x + 19, a.y + 8, 39, 8, "#f05d484d");
        oval(g, a.x, a.y, 21, 15, "#f97242");
        oval(g, a.x - 4, a.y + 4, 11, 7, "#ffea94");
      } else if (a.wave === "air") {
        line(g, a.x, a.y, a.x + 54, a.y, "#d9a4ff7d", 8);
        ring(g, a.x, a.y, 15, "#f3d5ff", 4);
        oval(g, a.x, a.y, 7, 7, "#fbebff");
      } else {
        oval(g, a.x, a.y, 15, 15, "#f97242");
        oval(g, a.x, a.y, 8, 8, "#ffea94");
      }
    }
    if (!retry) {
      g.save();
      g.translate(hero.x, hero.y);
      g.scale(hero.face * 0.86, hero.duck ? 0.33 : 0.86);
      runner(
        g,
        0,
        0,
        step > 0 || hold || c.held("left") || c.held("right") ? clock : 0,
        "#fca746",
      );
      slab(g, 6, -65, 40, 15, "#89f6f2");
      g.restore();
      if (blink > 0 || coat)
        ring(g, hero.x, hero.y - 39, 46, coat ? "#ffdc78" : "#b8fff596");
    }
    g.restore();
    for (let j = 0; j < 19; j++)
      oval(g, j * 40, 874 + Math.sin(clock * 5 + j) * 6, 38, 21, "#25b5c5");
    slab(g, 0, 160, 720, 59, "#123448", 0);
    label(g, "⚑ " + check + " / 3", 90, 190);
    slab(g, 189, 183, 328, 14, "#406572");
    slab(g, 189, 183, (328 * hero.x) / end, 14, "#83eac3");
    label(g, rapid > 0 ? "✦ " + Math.ceil(rapid) : "◉ " + hits, 613, 190);
    for (let i = 0; !touch && i < 5; i++) {
      slab(
        g,
        7 + 142 * i,
        886,
        135,
        108,
        i === 3 ? "#198c7a" : i === 4 ? "#916237" : "#22475a",
      );
      label(
        g,
        [
          "←",
          "→",
          "↓",
          "↑",
          aim === -2
            ? "↑"
            : aim === 2
              ? "↓"
              : aim < 0
                ? "↗"
                : aim > 0
                  ? "↘"
                  : "→",
        ][i],
        74 + 142 * i,
        936,
        47,
      );
    }
    if (zone) special(g);
    else if (!clear && !retry && boss.hp > 0 && hero.x > boss.x - bossReach) {
      const duck = boss.stage % 2 !== 0;
      const color = duck ? "#d9a4ff" : "#ffd073";
      slab(g, 219, 258, 282, 66, "#24172fea", 13);
      label(g, stormLabels[boss.stage % 2], 360, 283, 27, color);
      slab(g, 246, 304, 228 * clamp(boss.timer / 2, 0, 1), 5, color, 2);
    }
    label(
      g,
      String(score) + "   " + (rescue ? "◆ ×1" : refund ? "◆ ×0" : "◆ 10 000") +
        (reserveLives ? "   ♥ ×" + reserveLives : nextExtraLife < extraLives.length ? "   ♥ " + extraLives[nextExtraLife] : ""),
      360,
      235,
      17,
    );
    if (clear)
      label(g, (deaths ? "" : "★ +2500   ") + records.join("  •  "), 360, 550);
    if (clear || retry) {
      slab(g, 108, 430, 504, 86, "#162943");
      label(g, clear ? "STORM CLEARED" : "CHECKPOINT", 360, 474, 34);
    }
  }
  function angle() {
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
    hint() {
      if (signal) c.say(signal.target.es);
      else if (!zone && !clear && !retry && boss.hp > 0 && hero.x > boss.x - bossReach) {
        const turn = boss.stage, life = deaths, open = boss.timer >= 0.48;
        timedCue(c, open ? T.openC : T.closeC, () => {
          if (!nativeSpeech() || retry || zone || deaths !== life ||
            boss.stage !== turn || (boss.timer >= 0.48) !== open) return 0;
          return secondsUntil(c, boss.timer - (open ? 0.48 : 0));
        });
      } else c.sfx("flip");
    },
    act: angle,
    dir: command,
    move(p: Pt) {
      if (!hold) return;
      if (p.y < 811 && leap <= 0 && ground > 0) command("up");
      if (p.y >= 880 && p.x > 290 && p.x < 415) command("down");
    },
    down(p: Pt) {
      if (p.y < 880) {
        hero.face = (p.x - 163) * axes(c).wide + 163 > hero.x - camera ? 1 : -1;
        aim = Math.abs(p.y - hero.y + 50) < 72 ? 0 : p.y < hero.y - 50 ? -1 : 1;
        return;
      }
      const i = Math.min(4, Math.floor(p.x / 142));
      if (i === 4) angle();
      else {
        command((["left", "right", "down", "up"] as Dir[])[i]);
        if (i < 2) hold = tap;
      }
    },
    up() {
      if (hold && ground <= 0) step = 0.6;
      hold = 0;
    },
    dbg: () => ({
      route: route.name,
      hero,
      rescue,
      reserveLives,
      deaths,
      guards,
      opened,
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
      box,
      caches,
    }),
  };
}
