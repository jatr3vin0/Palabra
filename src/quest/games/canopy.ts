import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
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
const floor = 807,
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
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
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
    warning = 0,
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
            c.sfx("tick");
          } else if (++fired % 4 === 0) {
            damage();
            c.sfx("bad");
          }
        }
      }
      if (core === 4) {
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
  const ledge = (i: number) => (i === 0 ? 360 : i % 2 ? 235 : 485);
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
        slab(g, ledge(i) - 132, y, 264, 24, i === foot && age > 3 ? "#ff7067" : "#72cca6");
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
      label(g, "NÚCLEO  " + guns[(room + level) % 3] + "  " + core + "/4", 360, 279, 29);
      for (let i = 0; i < 3; i++) {
        oval(g, 150 + i * 210, 450, 64, 64, "#614498");
        label(g, guns[i], 150 + i * 210, 450, 21);
      }
      if (age > 1.25 && age < 2.32) {
        label(g, T.canopyLow, 360, 602);
        line(g, 0, 730, 720, 730, "#ff636f", age > 2 ? 22 : 3);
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
    const base = section * j,
      shift = ((j + level) % 4) * 43;
    for (const pos of [base + 712 + shift, base + 1680 - shift]) {
      land.push({ x: prev, end: pos, y: floor });
      prev = pos + 119 + j * 14 + (level % 3) * 8;
      pits.push({ x: pos, end: prev, y: floor });
      land.push({ x: pos - 260, end: pos + 64, y: floor - 144 });
      land.push({ x: prev - 35, end: prev + 172, y: floor - 269 });
      stars.push({ x: prev + 60, y: floor - 308 });
    }
    gates.push({ x: base + 1240, time: -1, done: false });
    logs.push({ x: base + 405, y: floor }, { x: base + 2040, y: floor });
    for (let i = 0; i < 6; i++) {
      const x = base + [578, 922, 1072, 1473, 1852, 2217][i];
      const kind = (i + j + level) % 3;
      clouds.push({ home: x, x, y: floor - 46 - kind * 92, hp: kind === 0 ? 3 : 2, kind, timer: 1.8 + (i % 3) * 0.6 });
    }
  }
  land.push({ x: prev, end: end + 210, y: floor });
  let coat = true;
  const caches: number[] = [];
  for (let j = 0; j < 3; j++) {
    caches.push(section * j + 413);
    caches.push(section * j + 2090);
  }
  let signal: Round | undefined,
    box = 0,
    called = -1;
  const packY = (i: number) => floor - 42 - i * 174;
  let focus = 0;
  function supplies() {
    if (!radio || signal || box >= caches.length || c.progress >= c.goal) return;
    if (caches[box] - hero.x < 407) {
      signal = c.round(3);
      read = 3.2;
      focus = 0;
    }
  }
  function openCrate(i: number) {
    if (!signal || read || retry || c.over) return;
    const x = caches[box] - camera,
      y = packY(i);
    const ok = signal.options[i] === signal.target;
    signal = undefined;
    c.answer(ok, x, y);
    coat = ok;
    rapid = ok ? 8 : 0;
    if (ok) {
      heat = overheat = 0;
      blink = Math.max(1.5, blink);
      c.fx.burst(x, y, "#80faff", 24);
      if (c.progress >= Math.floor(((box + 1) * c.goal) / caches.length)) box++;
    }
    if (!c.over) supplies();
  }
  function damage(pit = false) {
    if (retry || clear || c.over || (!pit && blink > 0)) return;
    if (!pit && coat) {
      coat = false;
      blink = 2.25;
      c.fx.burst(hero.x - camera, hero.y - 40, "#ffe758", 14);
      return;
    }
    if (score >= 10000 && !refund) {
      refund = true;
      if (radio) c.say(T.tenC);
      blink = 3;
      return;
    }
    c.hurt(hero.x - camera, Math.min(815, hero.y - 32));
    retry = 0.82;
    rapid = 0;
  }
  function respawn() {
    hero.x = check * section + 148;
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
    if (signal && (d === "up" || d === "down")) {
      focus = (focus + (d === "up" ? 1 : 2)) % 3;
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
    if (zone || overheat > 0 || cool > 0 || retry || clear || c.over) return;
    const v = hero.duck ? 0 : aim;
    const x = hero.x + hero.face * 22,
      y = hero.y - (hero.duck ? 21 : 52);
    pulses.push({ x, y, dx: Math.abs(v) === 2 ? 0 : hero.face * (gun === 1 ? 978 : 643), dy: v * 485 });
    if (rapid > 0) pulses.push({ x, y, dx: hero.face * 643, dy: v ? 0 : -320 });
    if (gun === 0) for (const dy of [-207, 207]) pulses.push({ x, y, dx: hero.face * 643, dy });
    cool = rapid > 0 || gun === 3 ? 0.13 : 0.23;
  }
  function move(dt: number) {
    step -= dt;
    leap -= dt;
    fall -= dt;
    prone -= dt;
    ground -= dt;
    const d = Number(c.held("right")) - Number(c.held("left")) || hold || (step > 0 ? tap : 0);
    if (d) hero.face = d;
    hero.duck = ground > 0 && (prone > 0 || c.held("down"));
    if (leap > 0 && ground > 0) {
      ground = leap = 0;
      hero.duck = false;
      hero.v = -730;
      c.sfx("pop");
    }
    hero.x = clamp(hero.x + d * (hero.duck ? 85 : 238) * dt, 38, end - 114);
    if (signal) hero.x = clamp(hero.x, caches[box] - 409, caches[box] - 117);
    const old = hero.y;
    hero.v += dt * 1390;
    hero.y += hero.v * dt;
    if (hero.v >= 0)
      for (const a of land)
        if ((a.y === floor || fall <= 0) && hero.x >= a.x && hero.x <= a.end && old <= a.y && hero.y >= a.y) {
          hero.y = a.y;
          hero.v = 0;
          ground = 0.1;
        }
    for (const b of pits)
      if (hero.x >= b.x && hero.x <= b.end && hero.y >= floor && old <= floor && hero.v >= 0) {
        const bridge = b as Platform & { expires?: number };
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
    camera = clamp(hero.x - 208, 0, end - 540);
    const next = Math.min(3, Math.floor(hero.x / section));
    if (next > check) {
      check = next;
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
      a.time = 1.65;
      if (radio) c.say(T.canopyLow);
    }
    a.time -= dt;
    if (a.time <= 0.24 && !hero.duck && Math.abs(hero.y - floor) < 55 && Math.abs(hero.x - a.x) < 330) damage();
    if (a.time <= 0) {
      a.done = true;
      dodged++;
      c.fx.burst(a.x - camera, floor - 62, "#94ffe9", 9);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    clock += dt;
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
      if (radio && !signal) c.say([T.chargeOne, T.chargeTwo, T.chargeThree][warning - 1]);
    }
    shoot();
    for (const a of gates) sweep(a, dt);
    for (const a of clouds) {
      if (a.hp <= 0 || a.home < camera - 100 || a.home > camera + 770) continue;
      if (a.kind) a.x = a.home + Math.cos(clock * 2 + a.home) * 90;
      a.timer -= dt;
      if (a.timer <= 0) {
        const theta = Math.atan2(hero.y - 44 - a.y, hero.x - a.x);
        drops.push({ x: a.x, y: a.y, dx: Math.cos(theta) * 207, dy: Math.sin(theta) * 207 });
        a.timer = 3.2;
      }
      if (Math.abs(hero.x - a.x) < 44 && Math.abs(hero.y - 44 - a.y) < 45) damage();
    }
    if (hero.x > boss.x - 560) {
      boss.timer -= dt;
      if (radio && boss.timer < 0.92 && called !== boss.stage) {
        called = boss.stage;
        c.say(boss.stage % 2 ? T.canopyLow : T.canopyJump);
      }
      if (boss.timer <= 0) {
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
          if (f.hp <= 0) {
            score += 800;
            hits++;
            c.fx.burst(f.x - camera, f.y, "#8dffce", 12);
            c.sfx("tick");
          }
          break;
        }
      if ((!radio || c.progress >= c.goal) && a.x >= boss.x - 50 && Math.abs(a.y - boss.y) < 57 && boss.hp > 0) {
        if (boss.timer < 0.48) {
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
          records.push(score + (refund ? 0 : 2500));
          records.sort((a, b) => b - a);
          records.length = Math.min(records.length, 3);
          clear = 2.8;
          c.sfx("good");
          c.fx.burst(boss.x - camera, boss.y, "#afffe5", 32);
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
      openCrate(signal.options.indexOf(signal.target));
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
  navigate(c, (word) => {
    const i = signal?.options.indexOf(word) ?? -1;
    if (i >= 0) openCrate(i);
  });
  function draw(g: G) {
    g.fillStyle = "#23536a";
    g.fillRect(0, 0, 720, 1000);
    oval(g, 515, 353, 104, 104, "#ffdb8e");
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 9; i++) {
        const x = ((i * 121 + 1090 - ((camera * (0.08 + k * 0.11)) % 1090)) % 1090) - 152;
        const v = 425 + 135 * k + 64 * Math.sin(i * 3 + k);
        const color = ["#438780", "#245e59", "#15443f"][k];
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
      if (a.end > camera - behind && a.x < camera + 720 * view - behind) {
        const w = a.end - a.x;
        slab(g, a.x, a.y, w, a.y === floor ? 170 : 39, "#53384a");
        slab(g, a.x, a.y - 5, w, 20, "#58c980");
        line(g, a.x + 8, a.y, a.end - 8, a.y, "#afeb79", 6);
        for (let x = a.x + 14; x < a.end; x += 51) line(g, x, a.y + 20, x, a.y + 27, "#38935b", 9);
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
        if (i === focus) ring(g, x, v, 61, "#ffcf57");
        slab(g, x - 41, v - 39, 82, 78, "#197f80");
        line(g, x - 37, v - 37, x + 37, v - 37, "#f5cb5b", 6);
        c.item(g, w, signal.mode, x, v, 75, { box: 90, hl: +(c.hintOn && signal.target === w) });
      }
    for (const a of stars) if (a.y) label(g, "✦", a.x, a.y, 46, "#ffed86");
    for (const a of gates)
      if (!a.done) {
        for (const x of [a.x - 330, a.x + 330]) slab(g, x - 6, floor - 86, 12, 85, "#dea653");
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
          label(g, radio ? T.canopyLow : "↓", a.x, floor - 139, radio ? 33 : 54, "#ffe882");
        }
      }
    for (const a of clouds)
      if (a.hp > 0 && a.x >= camera - behind - 45 && a.x <= camera + 720 * view + 50 - behind) {
        const x = a.x,
          v = a.y;
        oval(g, x, v, 37, 29, a.kind ? "#764fa5" : "#c55763");
        for (const k of [-1, 1]) oval(g, x + k * 26, v - 12, 18, 19, "#a993cd");
        slab(g, x - 27, v - 8, 54, 18, "#241b40");
        oval(g, x - 8, v, 8, 7, "#ffc466");
      }
    if (boss.hp > 0) {
      const x = boss.x,
        v = boss.y;
      slab(g, x - 44, v - 212, 106, 260, "#311e54");
      for (let i = 0; i < 4; i++) oval(g, x + 12, v - 175 + i * 43, 69, 16, "#8862b6");
      oval(g, x, v, 61, 60, "#b74974");
      oval(g, x, v, 37, 37, "#ffc557");
      ring(g, x, v, 66, "#8dffea", boss.hp / (24 + level * 2));
      if (boss.timer < 0.8)
        label(
          g,
          radio ? (boss.stage % 2 ? T.canopyLow : T.canopyJump) : boss.stage % 2 ? "↓" : "↑",
          x,
          v - 260,
          radio ? 31 : 49,
        );
    }
    for (const a of pods)
      if (!a.gone && Math.abs(a.x - hero.x) < 630) {
        oval(g, a.x, a.y, 41, 22, a.open ? "#317663" : "#473987");
        label(g, guns[a.k], a.x, a.y, 16);
      }
    for (const p of pits)
      if (hero.x > p.x - 235 && hero.x < p.end + 180) {
        label(g, T.fallingBridge, p.x, floor + 44, 20);
        for (let i = 0; i < 4; i++)
          if (clock < ((p as Platform & { expires?: number }).expires ?? Infinity) && hero.x < p.x + i * 36 + 19)
            slab(g, p.x + i * 36, floor, 34, 15, "#fc7a52");
      }
    label(g, T.canopyLow, 420, floor - 283, 23);
    label(g, "apunta arriba", 740, floor - 326, 23);
    if (hero.x > end - 650)
      label(g, (boss.timer < 0.48 ? T.closeC : T.openC) + " " + Math.round(heat * 100) + "%", end - 50, 465, 24);
    for (const a of pulses) line(g, a.x, a.y, a.x - hero.face * 22, a.y, "#b5fff0", 9);
    for (const a of drops) {
      oval(g, a.x, a.y, 15, 15, "#f97242");
      oval(g, a.x, a.y, 8, 8, "#ffea94");
    }
    if (!retry) {
      g.save();
      g.translate(hero.x, hero.y);
      g.scale(hero.face * 0.86, hero.duck ? 0.33 : 0.86);
      runner(g, 0, 0, step > 0 || hold || c.held("left") || c.held("right") ? clock : 0, "#fca746");
      slab(g, 6, -65, 40, 15, "#89f6f2");
      g.restore();
      if (blink > 0 || coat) ring(g, hero.x, hero.y - 39, 46, coat ? "#ffdc78" : "#b8fff596");
    }
    g.restore();
    for (let j = 0; j < 19; j++) oval(g, j * 40, 874 + Math.sin(clock * 5 + j) * 6, 38, 21, "#25b5c5");
    slab(g, 0, 160, 720, 59, "#123448", 0);
    label(g, "⚑ " + check + " / 3", 90, 190);
    slab(g, 189, 183, 328, 14, "#406572");
    slab(g, 189, 183, (328 * hero.x) / end, 14, "#83eac3");
    label(g, rapid > 0 ? "✦ " + Math.ceil(rapid) : "◉ " + hits, 613, 190);
    if (zone) special(g);
    label(g, String(score) + "  " + (refund ? "" : "+1 ≥ 10000"), 360, 235, 17);
    if (clear) label(g, records.join("  •  "), 360, 550);
    if (clear || retry) {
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
      if (!hold) return;
      if (p.y < 811 && leap <= 0 && ground > 0) command("up");
      if (p.y >= 880 && p.x > 290 && p.x < 415) command("down");
    },
    down(p: Pt) {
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
        hero.face = (p.x - 163) * axes(c).wide + 163 > hero.x - camera ? 1 : -1;
        aim = Math.abs(p.y - hero.y + 50) < 72 ? 0 : p.y < hero.y - 50 ? -1 : 1;
        return;
      }
      angle();
    },
    up() {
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
      box,
      caches,
    }),
  };
}
