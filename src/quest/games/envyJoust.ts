import { clamp } from "../draw";
import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";
import { envyWing, wing } from "./joustWing";
import { wordCards } from "./wordCards";

export const joustOrders = [
  "Get your lance above the sentry twice and catch the called egg",
  "Unseat both outriders, catch the called egg and land at the signal tower",
  "Touch the called banner, dodge the marked dive and strike from above",
] as const;

export type JoustKit = { shield: number; rescue: number };
type Flight = Pt & { vx: number; vy: number; dir: number; flap: number; mind: number };
type Rider = Flight & { hp: number; delay: number; lane: number };
type Egg = Flight & { life: number; good: boolean };
type Result = "none" | "wrong" | "hurt" | "guard" | "lance" | "egg" | "hatch" | "reserve" | "exit" | "strike";

const aqua = "#9dffe6", gold = "#ffdaa0", red = "#ff8b82";
const edge = 720;
const wrapped = (x: number) => (x + edge) % edge;
const gap = (a: number, b: number) => (a - b + 1080) % edge - 360;
const flight = (x: number, y: number, mind = 0): Flight => ({
  x, y, vx: 0, vy: 0, dir: 1, flap: 0, mind,
});
const colors = [
  ["#1a253e", "#5e5362", "#c5887d"],
  ["#222546", "#55577d", "#eaa88b"],
  ["#1c1838", "#654071", "#cd636d"],
] as const;
const ledges = [
  [[360, 759, 177], [105, 604, 123], [610, 526, 115]],
  [[360, 759, 166], [121, 546, 118], [591, 661, 122]],
  [[360, 771, 140], [101, 624, 113], [612, 715, 116]],
] as const;

function text(g: G, s: string, x: number, y: number, size: number, tint = aqua) {
  g.fillStyle = tint;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "800 " + size + "px system-ui";
  g.fillText(s, x, y, 666);
}

export function envyJoust(c: GameCtx) {
  const words = arenaWords(c), options: Word[] = [], cards = wordCards(c);
  const hero = flight(360, 717), mark = { ...hero };
  const riders: Rider[] = Array.from({ length: 3 }, () => ({
    ...flight(0, 0, 1), hp: 0, delay: 0, lane: 0,
  }));
  const eggs: Egg[] = Array.from({ length: 2 }, () => ({
    ...flight(0, 0), life: 0, good: false,
  }));
  const banner = [147, 571], land = { x: 592, y: 661 };
  const modeArt = typeof document === "undefined" ? [] : colors.map(([dark, middle, light], phase) => {
    const surface = document.createElement("canvas");
    surface.width = 720;
    surface.height = 1000;
    const g = surface.getContext("2d");
    if (!g) return surface;
    const sky = g.createLinearGradient(0, 0, 0, 900);
    sky.addColorStop(0, dark);
    sky.addColorStop(.57, middle);
    sky.addColorStop(1, light);
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const moonX = 510 - phase * 130;
    const halo = g.createRadialGradient(moonX, 440, 24, moonX, 440, 246);
    halo.addColorStop(0, "#ffdfad77");
    halo.addColorStop(.48, "#ffbe9f35");
    halo.addColorStop(1, "#ffbe9f00");
    g.fillStyle = halo;
    g.fillRect(0, 175, 720, 580);
    oval(g, 510 - phase * 130, 440, 111 - phase * 14, 111 - phase * 14, "#ffdda283");
    for (let band = 0; band < 3; band++) {
      g.fillStyle = band ? dark : middle;
      g.globalAlpha = .58 + band * .15;
      g.beginPath();
      g.moveTo(0, 1000);
      for (let x = 0; x <= 720; x += 18)
        g.lineTo(x, 611 + band * 92 + Math.sin(x / 88 + band + phase) * 52 +
          Math.cos(x / 32 + band) * 36);
      g.lineTo(720, 1000);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 9; i++) {
      const x = (i * 151 + phase * 59) % 720, y = 577 + (i * 173) % 342;
      slab(g, x - 13, y, 26, 1030 - y, dark, 7);
      slab(g, x - 25, y, 50, 12, middle, 4);
      line(g, x - 7, y + 19, x - 7, y + 62, "#ffd08965", 3);
    }
    return surface;
  });

  let phase = 0, time = 0, named = 0, decoy = 1;
  let call = false, heard = false, version = 0, calledAt = 0, heardAt = 0;
  let safe = 0, shield = 0, rescue = 0, reserve = 0, recovering = 0;
  let steer = 0, hold = 0, dive = 0, bright = 0, hintAt = 0, touchFlight = -1, touchFlap = -1, touchStart = 0;
  let routed = false, open = false, went = false, dropping = false;
  let warning = 0, attack = 0, target = 360, hits = 0, errors = 0, hatches = 0, ties = 0, wraps = 0;
  let feint = 0;
  const diveSpan = () => riders[0].hp > 1 ? 1.24 : 1.44;
  const dangerX = (lane: number) => wrapped(target + (lane === 0 ? 0 : lane === 1 ? feint * 126 : -feint * 126));
  const dangerCount = () => riders[0].hp === 3 ? 1 : riders[0].hp === 2 ? 2 : 3;
  const diveY = () => 406 + (1 - Math.max(0, attack) / diveSpan()) * 404;
  let kit: JoustKit | undefined;
  const word = () => options[named].es;
  const ready = () => heard && time - heardAt >= .42 || time - calledAt >= 1.55;
  const direction = (dir: number) => { steer = dir; hold = .23; };
  const aim = (x: number) => direction(clamp((x - 360) / 156, -1, 1));
  const touchedSide = () => named % 2;
  function at(x: number, y: number) { mark.x = x; mark.y = y; }
  function announce() {
    call = true;
    heard = false;
    calledAt = time;
    version++;
    const sub = phase === 2 ? "Toca el estandarte anunciado"
      : dropping ? "Recoge el huevo anunciado" : "Gana con la lanza más alta";
    c.setPrompt({ say: word(), sub });
  }
  function rider(i: number, x: number, y: number, hp: number, lane: number) {
    Object.assign(riders[i], flight(x, y, i === 2 ? 2 : phase === 2 ? 3 : i + 1), {
      hp, lane, delay: time + .8,
    });
  }
  function reset(stage: number, index: number, earned: boolean) {
    phase = stage;
    const n = words.deal(options, Math.max(0, index - stage));
    named = stage % n;
    decoy = (named + 1) % n;
    time = hold = dive = recovering = bright = hintAt = attack = 0;
    routed = open = went = dropping = false;
    warning = 2.6;
    target = 360;
    feint = 1;
    safe = 3.3;
    touchFlight = touchFlap = -1;
    Object.assign(hero, flight(360, 717));
    for (const r of riders) r.hp = 0;
    for (const egg of eggs) egg.life = 0;
    if (!stage) {
      shield = Math.min(2, (kit?.shield ?? 0) + Number(earned));
      rescue = kit?.rescue ?? 0;
      reserve = 0;
      rider(0, 142, 523, 2, 0);
    } else if (stage === 1) {
      rider(0, 119, 525, 1, 0);
      rider(1, 590, 471, 1, 1);
    } else {
      rider(0, 360, 507, 3, 2);
    }
    announce();
  }
  function flap() {
    if (hero.flap > 0 || dive > 0) return;
    hero.flap = .18;
    hero.vy = Math.max(-480, Math.min(hero.vy, 0) - 270);
    c.sfx("jump");
  }
  function plunge() {
    if (dive > 0) return;
    dive = .40;
    hero.vy = 318;
    c.sfx("tick");
  }
  function drive(p: Flight, dt: number, landing: boolean) {
    const before = p.y;
    p.vy = Math.min(535, p.vy + 710 * dt);
    p.y += p.vy * dt;
    const raw = p.x + dt * p.vx;
    p.x = wrapped(raw);
    if (p === hero && (raw < 0 || raw >= 720)) wraps++;
    if (p.y < 313) {
      p.y = 313;
      p.vy = Math.max(p.vy, 20);
    }
    if (!landing || p.vy <= 0) return;
    for (const [x, y, width] of ledges[phase])
      if (before <= y - 19 && p.y >= y - 19 && Math.abs(gap(x, p.x)) < width / 2) {
        p.y = y - 19;
        p.vy = 0;
        p.vx *= .92;
        return;
      }
  }
  function dropEggs(x: number, y: number) {
    const side = touchedSide(), center = clamp(x, 234, 485);
    for (let i = 0; i < 2; i++) {
      const egg = eggs[i];
      egg.good = side === i;
      egg.x = center + (i ? 118 : -118);
      egg.y = Math.min(621, y + 32);
      egg.vx = i ? 36 : -36;
      egg.vy = -68;
      egg.life = 7.2;
    }
    dropping = true;
    announce();
  }
  function restoreX() {
    hero.x = 360;
    hero.y = 700;
    hero.vy = -185;
    hero.vx = 0;
    dive = 0;
  }
  function bounceAway(x: number, y: number, wrong = false): Result {
    if (safe > 0 && !wrong) return "none";
    at(x, y);
    safe = 2.15;
    hero.vy = -235;
    hero.vx *= -.48;
    if (wrong) {
      errors++;
      if (phase < 2) dropEggs(x, y - 27);
      else announce();
      restoreX();
      return "wrong";
    }
    if (shield || reserve || rescue) {
      if (shield) shield--;
      else if (reserve) reserve--;
      else rescue--;
      return "guard";
    }
    restoreX();
    return "hurt";
  }
  function completeDuel(r: Rider): Result {
    hits++;
    r.hp--;
    r.delay = time + .98;
    if (phase === 2) recovering = 0;
    hero.vy = -193;
    hero.vx *= .71;
    safe = Math.max(safe, .72);
    bright = .45;
    at(r.x, r.y);
    if (r.hp === 0 && !riders.some(other => other.hp > 0)) {
      if (phase < 2) {
        if (!routed) dropEggs(r.x, r.y);
      } else {
        open = true;
        c.setPrompt({ say: word(), sub: "Aterriza en la torre encendida" });
        return "exit";
      }
    }
    return "lance";
  }
  function driveRider(r: Rider, dt: number): Result {
    const swing = phase === 2 ? .7 : phase === 1 ? 1.1 : .82;
    const center = r.lane === 2 ? 360 : r.lane ? 555 : 169;
    const height = r.lane === 2 ? 509 : r.lane ? 427 : 514;
    const x = phase === 2 && attack > 0
      ? target : center + Math.sin(time * swing + r.lane * 2) * (r.lane === 2 ? 141 : 133);
    const y = phase === 2 && attack > 0 ? 682 : height + Math.cos(time * .90 + r.lane) * 52;
    const ax = phase === 2 && attack > 0 ? 620 : 300;
    r.vx += clamp(gap(x, r.x) * 2.1 - r.vx, -ax * dt, ax * dt);
    r.vy += clamp((y - r.y) * 3.5 - r.vy, -dt * 530, dt * 530);
    r.x = wrapped(r.x + r.vx * dt);
    r.y += r.vy * dt;
    r.dir = Math.abs(r.vx) > 12 ? Math.sign(r.vx) : r.dir;
    r.flap = .05 + .043 * Math.sin(time * 9 + r.lane);
    if (r.delay > time || Math.abs(gap(r.x, hero.x)) > 60 || Math.abs(r.y - hero.y) > 53) return "none";
    const heightGap = r.y - hero.y;
    const armed = phase < 2 || routed && attack <= 0 && recovering > 0;
    if (heightGap > 16 && armed) return completeDuel(r);
    if (heightGap < -16 || attack > 0) return bounceAway(r.x, r.y);
    if (Math.abs(heightGap) < 16) {
      ties++;
      hero.vx = -Math.sign(gap(r.x, hero.x) || 1) * 186;
      hero.vy = -140;
      r.delay = time + .57;
      c.sfx("tick");
    }
    return "none";
  }
  function step(dt: number): Result {
    time += dt;
    safe -= dt;
    hold -= dt;
    dive -= dt;
    hero.flap -= dt;
    bright -= dt;
    warning -= dt;
    if (phase === 2 && !open) {
      if (attack > 0) {
        attack -= dt;
        if (attack <= 0) recovering = 2.55;
      } else if (warning <= 0) {
        attack = diveSpan();
        warning = 5.6;
      } else if (warning < 1.05 && warning + dt >= 1.05) {
        target = hero.x;
        feint = hero.vx < 0 ? -1 : 1;
      }
      recovering -= dt;
    }
    const key = +c.held("right") - +c.held("left");
    if (c.held("up") || touchFlap > -1) flap();
    const dir = key || (hold > 0 || touchFlight > -1 ? steer : 0);
    hero.vx = clamp(hero.vx + dir * dt * 970, -345, 345) * Math.pow(dir ? .97 : .76, dt * 10);
    if (Math.abs(hero.vx) > 21) hero.dir = Math.sign(hero.vx);
    drive(hero, dt, dive <= 0);
    if (hero.y > 865) {
      const result = bounceAway(hero.x, 866);
      if (result === "none" || result === "guard") {
        hero.y = 837;
        hero.vy = -342;
      }
      if (result !== "none") return result;
    }
    if (phase === 2 && attack > 0 && Math.abs(hero.y - diveY()) < 29)
      for (let i = 0; i < dangerCount(); i++) {
        const x = dangerX(i);
        if (Math.abs(gap(hero.x, x)) < 36) {
          const result = bounceAway(x, hero.y);
          if (result !== "none") return result;
        }
      }
    for (const r of riders) if (r.hp) {
      const result = driveRider(r, dt);
      if (result !== "none") return result;
    }
    if ((phase === 1 && routed || phase === 2 && open) &&
      Math.abs(gap(land.x, hero.x)) < 48 &&
      Math.abs(hero.y - (phase === 1 ? land.y - 19 : 696)) < 13 && Math.abs(hero.vy) < 35) {
      at(hero.x, hero.y);
      went = true;
      if (phase === 1) reserve = 1;
      return "strike";
    }
    if (phase === 2 && !routed && ready()) {
      for (let i = 0; i < 2; i++)
        if (Math.hypot(gap(banner[i], hero.x), 607 - hero.y) < 45) {
          if (i !== touchedSide()) return bounceAway(banner[i], 607, true);
          routed = true;
          at(banner[i], 607);
          c.setPrompt({ say: word(), sub: "Esquiva la picada y ataca desde arriba" });
          return "reserve";
        }
    }
    for (const egg of eggs) if (egg.life > 0) {
      egg.life -= dt;
      drive(egg, dt, true);
      if (egg.y > 823) {
        egg.y = 823;
        egg.vy = -177;
        egg.vx *= .68;
      }
      if (ready() && Math.hypot(gap(egg.x, hero.x), egg.y - hero.y) < 46) {
        if (!egg.good) {
          const result = bounceAway(egg.x, egg.y, true);
          return result;
        }
        for (const e of eggs) e.life = 0;
        at(egg.x, egg.y);
        routed = true;
        if (!phase) return "strike";
        c.setPrompt({ say: word(), sub: "Lleva el huevo a la torre" });
        return "egg";
      }
      if (egg.life <= 0 && egg.good) {
        at(egg.x, egg.y);
        hatches++;
        for (const e of eggs) e.life = 0;
        rider(2, egg.x, Math.min(599, egg.y), 1, 0);
        return "hatch";
      }
    }
    return "none";
  }

  function guide() {
    let x = 360, y = 478;
    const landing = phase === 1 && routed || phase === 2 && open;
    if (landing) {
      x = land.x;
      y = phase === 1 ? 643 : 697;
    } else if (phase === 2 && !routed) {
      x = banner[touchedSide()];
      y = 608;
    } else {
      const egg = eggs.find(e => e.good && e.life > 0);
      const r = riders.find(rival => rival.hp > 0);
      if (egg) {
        x = egg.x + egg.vx * .18;
        y = Math.min(810, egg.y + 13);
        if (Math.abs(gap(x, hero.x)) < 54 && y - hero.y > 105 && dive <= 0) plunge();
      } else if (r) {
        x = r.x + r.vx * .20;
        y = r.y - 35;
        if (hero.y > r.y - 23 && Math.abs(gap(x, hero.x)) < 127) {
          x += Math.sign(gap(hero.x, x) || 1) * 111;
          y = r.y - 85;
        }
        if (phase === 2 && attack > 0) {
          x = target + (gap(hero.x, target) < 0 ? -210 : 210);
          y = 365;
        }
      }
    }
    const dx = gap(x, hero.x);
    direction(clamp(dx * .014 - hero.vx * .0038, -1, 1));
    if (landing && Math.abs(dx) < 38 && hero.y <= y + 2) return;
    if (hero.y + hero.vy * .18 > y && hero.vy > -120) flap();
    if (Math.abs(dx) < 40 && hero.y < y - 90 && hero.vy < 100 &&
      (phase === 1 && routed || phase === 2 && (open || !routed))) plunge();
  }

  function paint(g: G, title: string, transition: boolean, finished: boolean, reduced: boolean) {
    const sky = modeArt[phase];
    if (sky) g.drawImage(sky, 0, 0);
    else {
      g.fillStyle = colors[phase][0];
      g.fillRect(0, 0, 720, 1000);
    }
    if (!reduced) for (let i = 0; i < 12; i++) {
      const x = wrapped(i * 179 + time * (34 + i));
      const y = 332 + (i * 111) % 476;
      line(g, x, y, x + 32, y - 6, "#ffe4ce31", 2);
    }
    for (const [x, y, width] of ledges[phase]) {
      slab(g, x - width / 2 + 4, y, width - 8, 32, "#28223c", 10);
      slab(g, x - width / 2, y, width, 13, "#e8ab8c", 7);
      slab(g, x - width / 2 + 5, y + 9, width - 10, 6, "#805679", 3);
    }
    if (phase === 2 && !open && (warning < 1.05 || attack > 0)) {
      for (let i = 0; i < dangerCount(); i++) {
        const lane = dangerX(i);
        g.fillStyle = attack > 0 ? "#ff4a5361" : "#ff737632";
        g.fillRect(lane - 36, 335, 72, 524);
        line(g, lane - 36, 335, lane - 36, 860, red, 3);
        line(g, lane + 36, 335, lane + 36, 860, red, 3);
        if (attack > 0) {
          const front = diveY();
          line(g, lane, Math.max(335, front - 126), lane, front, "#ffd08f", 9);
          oval(g, lane, front, 30, 21, "#ff8276");
          oval(g, lane, front, 15, 11, "#ffe9a0");
        }
        const textX = clamp(lane, 40, 680);
        text(g, "PICA", textX, 812, 21, red);
      }
    }
    if (phase === 2 && !routed && ready()) {
      for (let i = 0; i < 2; i++) {
        const x = banner[i], w = options[i === touchedSide() ? named : decoy];
        line(g, x - 38, 551, x - 38, 663, gold, 5);
        slab(g, x - 33, 554, 72, 37, "#a84f77", 5);
        text(g, w.es, x, 607, 24, hintAt > time && i === touchedSide() ? aqua : gold);
      }
    }
    for (const egg of eggs) if (egg.life > 0) {
      oval(g, egg.x, egg.y + 9, 23, 29, "#854f56");
      oval(g, egg.x - 4, egg.y + 3, 19, 24, "#fff3c7");
      ring(g, egg.x, egg.y, 37, egg.life < 2.3 ? red : gold, Math.min(1, egg.life / 4));
      if (ready()) cards(g, options[egg.good ? named : decoy], "w2p", egg.x, egg.y - 43, 62, +(hintAt > time && egg.good));
    }
    if ((phase === 1 && routed) || open) {
      const y = phase === 1 ? land.y : 715;
      glass(g, land.x - 48, y - 82, 96, 80, "#184352da", 13);
      line(g, land.x - 40, y - 20, land.x + 40, y - 20, aqua, 4);
      text(g, "ATERRIZA", land.x, y - 48, 17);
    }
    for (const r of riders) if (r.hp) {
      if (r.lane === 2) {
        const tint = attack > 0 ? red : recovering > 0 && routed ? aqua : gold;
        ring(g, r.x, r.y, 57, tint, 1);
        if (!reduced && attack > 0) {
          for (let i = 1; i <= 5; i++)
            line(g, r.x - r.vx * i * .042, r.y - i * 17, r.x + 30 - r.vx * i * .05, r.y - 42 - i * 17, "#ff957566", 6 - i);
        }
        envyWing(g, r, attack > 0 ? -1 : recovering > 0 ? 1 : 0);
        text(g, recovering > 0 && routed ? "¡AHORA!" : attack > 0 ? "¡CUIDADO!" : "JINETE", r.x, r.y - 112, 19, tint);
      } else wing(g, r, false);
      for (let h = 0; h < r.hp; h++) oval(g, r.x + (h - (r.hp - 1) / 2) * 17, r.y - 49, 5, 5, gold);
    }
    if (safe > 0) ring(g, hero.x, hero.y, 48, aqua, .42);
    wing(g, hero, true);
    line(g, hero.x, hero.y - 17, hero.x + hero.dir * 60, hero.y - 42, aqua, 4);
    if (bright > 0 && !reduced) ring(g, mark.x, mark.y, 43 + (1 - bright) * 59, gold, bright * 2);
    glass(g, 19, 174, 682, 111, "#121833ed", 14);
    text(g, title, 360, 199, 28, gold);
    const task = finished ? "CIELO LIBERADO" : went || open || phase === 1 && routed ? "Land at the lit tower"
      : phase === 2 ? routed ? "Leave the red lane and strike during recovery" : "Touch the called banner"
      : dropping ? "Catch the called egg before it hatches"
      : phase === 0 ? "Get above the sentry and strike twice" : "Unseat both outriders";
    text(g, task, 360, 231, 19);
    text(g, "ARMADURA " + shield + "     RESERVA " + (reserve + rescue), 360, 261, 17);
    if (ready() && !routed && (!heard || time - heardAt >= 3 || hintAt > time)) {
      glass(g, 184, 291, 352, 38, "#172540c9", 8);
      text(g, word(), 360, 311, 22, gold);
    }
    glass(g, 25, 906, 224, 69, "#172749af", 18);
    glass(g, 292, 906, 136, 69, "#172749af", 18);
    glass(g, 471, 906, 224, 69, "#172749af", 18);
    const stickFit = Math.min(1.12, g.canvas.height * .72 / Math.max(1, g.canvas.width));
    oval(g, 137, 939, 28 * stickFit, 28, "#131d37a8");
    oval(g, 137 + (hold > 0 || touchFlight > -1 ? steer * 20 * stickFit : 0), 939, 13 * stickFit, 13, aqua);
    text(g, "‹", 76, 939, 23);
    text(g, "›", 199, 939, 23);
    text(g, "DIVE", 360, 939, 18, gold);
    text(g, "FLAP   ↑", 583, 939, 20);
    if (transition) {
      slab(g, 84, 429, 552, 87, "#13172de8", 14);
      text(g, "Get above the lance before you collide", 360, 464, 24);
      text(g, "Drag or use ← →  ·  Hold FLAP or ↑  ·  ↓ dives", 360, 493, 17, gold);
    }
  }

  function down(p: Pt) {
    if (p.y > 890 && p.x > 465) flap();
    else if (p.y > 890 && p.x > 265) plunge();
    else { aim(p.x); flap(); }
  }
  function cancel() {
    touchFlight = touchFlap = -1;
    hold = 0;
  }
  function listen(canvas: HTMLCanvasElement|undefined, live: () => boolean) {
    if (!canvas) return;
    function input(event: TouchEvent) {
      if (!live() && touchFlight < 0 && touchFlap < 0) return;
      const b = canvas!.getBoundingClientRect();
      for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i], id = touch.identifier;
        const x = (touch.clientX - b.left) * 720 / b.width;
        const y = (touch.clientY - b.top) * 1000 / b.height;
        if (event.type === "touchstart" && live()) {
          if (y > 888 && x > 466) {
            if (touchFlap < 0) touchFlap = id;
            flap();
          } else if (y > 890 && x > 265) plunge();
          else if (touchFlight < 0) {
            touchFlight = id;
            touchStart = x;
            direction(0);
            if (y < 890) flap();
          }
        } else if (event.type === "touchmove" && id === touchFlight) {
          direction(clamp((x - touchStart) / 68, -1, 1));
        } else if (event.type === "touchend" || event.type === "touchcancel") {
          if (id === touchFlight) { touchFlight = -1; hold = 0; }
          if (id === touchFlap) touchFlap = -1;
        }
      }
      if (event.cancelable) event.preventDefault();
    }
    const events = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    for (const type of events) canvas.addEventListener(type, input, { passive: false, capture: true });
    return () => {
      for (const type of events) canvas.removeEventListener(type, input, true);
      cancel();
    };
  }
  return {
    reset, step, guide, paint, down, listen, cancel, word, mark: () => mark,
    move(p: Pt) { if (p.y < 892) aim(p.x); },
    up() { hold = 0; },
    act: flap,
    dir(d: string) { if (d === "up") flap(); else if (d === "down") plunge(); },
    hint() { hintAt = time + 3.5; c.hintOn = true; c.assisted = true; },
    carry(load?: JoustKit) { kit = load; },
    takeCall() { const pending = call; call = false; return pending; },
    version: () => version,
    acknowledge(token: number) { if (token === version) { heard = true; heardAt = time; } },
    caption(token: number) { if (token === version) calledAt = time - 1.55; },
    remember: words.remember,
    debug: () => ({ phase,time,word: word(),ready: ready(),heard,routed,open,went,warning,attack,recovering,target,dive,dangerCount: dangerCount(),dangerY: diveY(),touchFlight,touchFlap,
      shield,rescue,reserve,hits,errors,hatches,ties,wraps,dropping,safe,...hero,
      riders: riders.map(r => ({ ...r })), eggs: eggs.map(e => ({ ...e })), banner: banner.slice(), side: touchedSide() }),
  };
}
