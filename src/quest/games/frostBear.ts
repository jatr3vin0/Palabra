import { clamp } from "../draw";
import type { Dir, GameCtx, Pt } from "../engine";
import { T } from "../spoken";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";
import { wordCards } from "./wordCards";

export const bearOrders = [
  "Bury the called creature. Kick it downhill into the bear.",
  "Freeze the penguin to block hail. Ride a named snowball and jump through the gate.",
  "Roll from three shelves to break the armor, then climb above the avalanche.",
] as const;

export type FrostKit = { shield: boolean; strength: number; flight: number };
type Result = "none" | "wrong" | "hurt" | "armor" | "buried" | "kick" | "chain" | "cover" | "ride" | "break" | "block" | "strike";
type Creature = Pt & { home: number; snow: number; thaw: number; angry: number; gone: boolean };
type Flake = Pt & { vx: number; ttl: number; before: number };
type Roll = Pt & { vx: number; vy: number; ttl: number; mount: number; hits: number };
const groundY = 851;
const shelves = [
  [[25, 696, groundY], [55, 510, 697], [293, 675, 543], [61, 298, 389]],
  [[27, 693, groundY], [51, 674, 697], [305, 650, 543], [168, 414, 389]],
  [[28, 692, groundY], [230, 688, 697], [29, 501, 543], [183, 620, 389]],
] as const;
const keys = ["←", "→", "↓", "↑", "NIEVE"] as const;
const pads: readonly (Dir | "fire")[] = ["left", "right", "down", "up", "fire"];
const forecasts = [T.windF, T.hailF, T.snowStorm] as const;
const palette = ["#b4e8ff", "#b3fff1", "#ffe0b2"] as const;
const warningTime = 1.38, gateX = 475, gateY = 543, exitX = 424;
const emptyFlake = (): Flake => ({ x: 0, y: 0, vx: 0, ttl: 0, before: 0 });
const rollTargets = [[607, groundY], [600, 697], [627, 697], [117, groundY], [586, groundY]] as const;

function text(g: G, line: string, x: number, y: number, size: number, color: string) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(line, x, y, 670);
}

function ursine() {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 198;
  canvas.height = 177;
  const g = canvas.getContext("2d");
  if (!g) return;
  const fur = g.createLinearGradient(33, 12, 160, 158);
  fur.addColorStop(0, "#ffeddb");
  fur.addColorStop(.32, "#d9c9d5");
  fur.addColorStop(.72, "#7d829f");
  fur.addColorStop(1, "#3f4f72");
  g.fillStyle = fur;
  g.strokeStyle = "#f1e3e8";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(96, 17);
  g.bezierCurveTo(129, 14, 165, 58, 180, 100);
  g.bezierCurveTo(198, 169, 137, 173, 109, 174);
  g.bezierCurveTo(29, 180, -10, 158, 13, 97);
  g.bezierCurveTo(32, 53, 58, 18, 96, 17);
  g.fill();
  g.stroke();
  oval(g, 52, 25, 21, 22, "#c4adbf");
  oval(g, 145, 26, 21, 22, "#b09ab4");
  oval(g, 53, 26, 12, 13, "#79627f");
  oval(g, 144, 27, 12, 13, "#79627f");
  oval(g, 99, 63, 59, 42, "#dfcfd8");
  line(g, 57, 52, 79, 58, "#60516d", 6);
  line(g, 140, 52, 117, 58, "#60516d", 6);
  oval(g, 78, 64, 8, 11, "#3c354e");
  oval(g, 119, 64, 8, 11, "#3c354e");
  oval(g, 98, 83, 36, 20, "#eddcdb");
  oval(g, 99, 77, 15, 8, "#43344c");
  line(g, 85, 88, 111, 88, "#715970", 4);
  return canvas;
}

export function frostBear(c: GameCtx) {
  const bank = arenaWords(c), words: Word[] = [], card = wordCards(c), costume = ursine();
  const hero = { x: 360, y: groundY, vx: 0, vy: 0, face: -1, deck: 0 };
  const point = { x: 360, y: 500 };
  const animals: Creature[] = [0, 1].map(() => ({ x: 0, y: 0, home: 0, snow: 0, thaw: 0, angry: 0, gone: false }));
  const bird: Creature = { x: 502, y: 697, home: 502, snow: 0, thaw: 0, angry: 0, gone: false };
  const trail = [0, 1].map(i => ({ x: 0, y: 0, active: false, kind: i }));
  const thrown: Flake[] = Array.from({ length: 4 }, emptyFlake);
  const hail: Flake = emptyFlake();
  const ball: Roll = { x: 0, y: 0, vx: 0, vy: 0, ttl: 0, mount: 0, hits: 0 };
  const flask = { x: 0, y: 0, life: 0, type: 0 };
  let kit: FrostKit | undefined;
  let phase = 0, worldOrder = 0, time = 0, layers = 0, gate = false, escaped = false, done = false;
  let correct = 0, wordIndex = 0, decoy = 1, order = 0, announced = false, heard = false, cue = 0, played = 0;
  let armor = false, safety = 0, quick = 0, strength = 0, flight = 0, cooldown = 0, recoil = 0, resupply = 0;
  let jump = 0, drop = 0, push = 0, keep = 0, firing = false, steerId = -1, fireId = -1, anchorX = 0, anchorY = 0;
  let weather = 0, nextWeather = 0, swell = 0, stampX = 0, weatherCode = 0, weatherOrder = 0, forecast = false;
  let weatherStarted = false, snowline = 1001, escapeWait = 0, escapeShelf = 0;
  let shieldHits = 0, hits = 0, freezes = 0, kicks = 0, thaws = 0, rides = 0, leaves = 0, chains = 0, faults = 0;
  let event: Result = "none", riding = false, exitLeap = false, queuedKick = -1;
  const deck = () => shelves[phase];
  const objective = () => phase < 2 ? 1 : Math.max(0, 2 - layers);
  const baseY = () => deck()[objective()][2];
  const goalCount = () => phase === 2 ? 3 : 1;
  const bearing = () => rollTargets[phase < 2 ? phase : Math.min(2, layers) + 2];
  const bearX = () => bearing()[0] + Math.sin(time * (phase === 2 ? 2.22 : 1.5) + layers) * (phase === 2 ? 24 : 23);
  const word = () => words[wordIndex].es;
  const readable = () => heard && time - played >= .29 || time - cue >= 1.38;
  const rollSide = () => phase === 2 && layers === 1 ? -1 : 1;
  const shutter = () => phase !== 2 || layers < 2 || (time + .45) % 3.3 >= .81;
  let hintUntil = 0;
  let descentX = -1;
  function at(x: number, y: number) { point.x = x; point.y = y; }
  function call(next: boolean) {
    if (next) {
      const n = bank.deal(words, Math.max(0, worldOrder - phase + layers));
      wordIndex = phase % n;
      decoy = (wordIndex + 1) % n;
      correct = layers % 2;
      const id = words[wordIndex].id;
      for (let i = 0; i < id.length; i++) correct ^= id.charCodeAt(i) & 1;
    }
    order++;
    cue = time;
    announced = true;
    heard = false;
    c.setPrompt({ say: word(), sub: "Congela al indicado" });
  }
  function stock() {
    const [left, right, y] = deck()[objective()];
    animals[0].home = left + (right - left) * (rollSide() > 0 ? .27 : .54);
    animals[1].home = left + (right - left) * (rollSide() > 0 ? .55 : .76);
    if (phase === 1) {
      animals[0].home = 174;
      animals[1].home = 286;
    }
    for (const a of animals) {
      a.x = a.home;
      a.y = y;
      a.snow = a.thaw = a.angry = 0;
      a.gone = false;
    }
    const [x, land] = bearing();
    trail[0].x = clamp(x - rollSide() * 137, 44, 674);
    trail[0].y = baseY();
    trail[1].x = clamp(x - rollSide() * 52, 45, 674);
    trail[1].y = land;
    for (const b of trail) b.active = phase !== 1;
  }
  function resetRoom(stage: number, index: number, earned: boolean) {
    phase = stage;
    worldOrder = index;
    time = layers = recoil = cooldown = nextWeather = weather = swell = resupply = snowline = 0;
    hintUntil = escapeWait = escapeShelf = 0;
    descentX = -1;
    escaped = gate = done = exitLeap = riding = false;
    event = "none";
    stampX = 360;
    weather = stage === 1 ? 1 : stage === 2 ? 2 : 0;
    nextWeather = stage === 1 ? 4.1 : stage === 2 ? 4.85 : 6.2;
    forecast = weatherStarted = false;
    weatherOrder++;
    safety = 2.65;
    dodge = -1;
    if (!stage) {
      armor = earned || !!kit?.shield;
      strength = kit?.strength ?? 0;
      flight = kit?.flight ?? 0;
    }
    for (const p of thrown) p.ttl = 0;
    hail.ttl = ball.ttl = ball.mount = flask.life = 0;
    bird.snow = bird.thaw = bird.angry = 0;
    place(0);
    cancel();
    stock();
    call(true);
  }
  function place(level: number) {
    const [left, right, y] = deck()[level];
    hero.x = (left + right) / 2;
    hero.y = y;
    hero.vx = hero.vy = 0;
    hero.face = -1;
    hero.deck = level;
    descentX = -1;
  }
  function cancel() {
    push = keep = jump = drop = 0;
    firing = false;
    steerId = fireId = -1;
    queuedKick = -1;
  }
  function hurt(x: number, y: number, wrong = false): Result {
    if ((!wrong && safety > 0) || done) return "none";
    at(x, y);
    if (!wrong && armor) {
      armor = false;
      safety = 1.58;
      return "armor";
    }
    faults++;
    safety = 2.7;
    const rescue = escaped ? Math.min(2, escapeShelf) : wrong ? objective() : Math.max(0, hero.deck);
    place(rescue);
    if (escaped) { snowline = hero.y + 218; escapeWait = 1.45; }
    riding = exitLeap = false;
    push = keep = jump = drop = 0;
    queuedKick = -1;
    if (wrong) {
      ball.ttl = 0;
      for (const p of thrown) p.ttl = 0;
      stock();
      call(false);
      return "wrong";
    }
    return "hurt";
  }
  function frozenAtFeet() {
    let closest = -1, distance = 76;
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i], gap = Math.abs(a.x - hero.x);
      if (a.gone || a.snow < 3 || gap >= distance || Math.abs(a.y - hero.y) >= 51) continue;
      closest = i;
      distance = gap;
    }
    return closest;
  }
  function pressFire() {
    if (cooldown > 0) queuedKick = frozenAtFeet();
    else shoot();
  }
  function shoot() {
    if (cooldown > 0 || done || escaped || riding || event !== "none") return;
    const closest = frozenAtFeet();
    if (closest >= 0) {
      const a = animals[closest];
      if (!readable() || phase === 1 && !gate) return;
      if (closest !== correct) { event = hurt(a.x, a.y - 38, true); return; }
      a.gone = true;
      for (const foe of animals) foe.gone = true;
      const side = hero.face;
      ball.x = a.x;
      ball.y = a.y;
      ball.vx = side * (phase === 1 ? 262 : strength > 0 ? 522 : 475);
      ball.vy = 0;
      ball.ttl = phase === 1 ? 3.4 : 4.45;
      ball.mount = phase === 1 ? .74 : 0;
      ball.hits = 0;
      resupply = .58;
      cooldown = .23;
      kicks++;
      at(a.x, a.y - 30);
      event = "kick";
      return;
    }
    throwSnow();
  }
  function throwSnow() {
    if (cooldown > 0 || done || escaped || riding) return;
    for (const p of thrown) if (p.ttl <= 0) {
      p.x = p.before = hero.x + hero.face * 22;
      p.y = hero.y - 38;
      p.vx = hero.face * 564;
      p.ttl = strength > 0 ? .88 : .61;
      cooldown = quick > 0 ? .145 : .205;
      c.sfx("tick");
      return;
    }
  }
  function approach(x: number, margin = 12) {
    const distance = x - hero.x - hero.vx * .056;
    push = Math.abs(distance) < margin ? 0 : clamp(distance / 64, -1, 1);
    keep = .28;
  }
  function move(dt: number): Result {
    const arrow = Number(c.held("right")) - Number(c.held("left"));
    const side = arrow || (keep > 0 || steerId >= 0 ? push : 0);
    if (side) hero.face = side < 0 ? -1 : 1;
    if (riding) {
      if (ball.ttl <= 0 || jump > 0 || drop > 0) {
        riding = false;
        leaves++;
        exitLeap = jump > 0 && ball.ttl > 0;
        hero.vy = exitLeap ? -826 : -126;
        hero.deck = -1;
        jump = 0;
        c.sfx("jump");
      } else {
        hero.x = ball.x;
        hero.y = ball.y - 55;
        hero.vx = ball.vx;
        hero.vy = 0;
        hero.deck = -1;
        return "none";
      }
    }
    if (phase === 1 && jump > 0 && ball.mount > 0 && ball.ttl > 0 &&
        Math.abs(ball.x - hero.x) < 137 && Math.abs(ball.y - hero.y) < 63) {
      riding = true;
      rides++;
      jump = 0;
      hero.y = ball.y - 55;
      hero.x = ball.x;
      hero.deck = -1;
      at(hero.x, hero.y);
      return "ride";
    }
    hero.vx += (side * (quick > 0 ? 337 : 289) - hero.vx) *
      Math.min(1, dt * (hero.deck >= 0 ? 22 : 13));
    hero.x = clamp(hero.x + hero.vx * dt, 28, 692);
    if (hero.deck >= 0 && jump > 0) {
      hero.vy = flight > 0 ? -790 : -729;
      hero.deck = -1;
      jump = 0;
      c.sfx("jump");
    }
    if (hero.deck >= 0) {
      const [l, r] = deck()[hero.deck];
      if (hero.x >= l && hero.x <= r && !(drop > 0 && hero.deck > 0)) return "none";
      hero.deck = -1;
      hero.vy = Math.max(hero.vy, 48);
    }
    const old = hero.y;
    hero.vy += 1510 * dt;
    hero.y += hero.vy * dt;
    if (hero.y > groundY + 5) { hero.y = groundY; hero.deck = 0; hero.vy = 0; }
    if (hero.vy >= 0) for (let i = deck().length - 1; i >= 0; i--) {
      const [l, r, y] = deck()[i];
      if (hero.x < l || hero.x > r || old > y || hero.y < y || i > 0 && drop > 0) continue;
      hero.y = y;
      hero.vy = 0;
      hero.deck = i;
      descentX = -1;
      if (escaped && i > escapeShelf) {
        escapeShelf = i;
        at(hero.x, hero.y);
        c.fx.burst(hero.x, hero.y - 46, "#f8ffcc", 46);
        c.sfx("good");
      }
      break;
    }
    return "none";
  }
  function snowHit(a: Creature, p: Flake): Result {
    if (a.gone || a.snow >= 3 || Math.abs(a.y - 37 - p.y) > 36 ||
        a.x < Math.min(p.x, p.before) - 27 || a.x > Math.max(p.x, p.before) + 27) return "none";
    p.ttl = 0;
    a.snow = Math.min(3, a.snow + (strength > 0 ? 2 : 1));
    a.thaw = a.snow === 3 ? (a === bird ? 5.8 : 4.3) : 3.25;
    if (a.snow < 3) { c.sfx("tick"); return "none"; }
    freezes++;
    at(a.x, a.y - 36);
    return "buried";
  }
  function drift(dt: number): Result {
    for (const a of animals) {
      if (a.gone) continue;
      a.thaw -= dt;
      a.angry -= dt;
      if (a.snow && a.thaw <= 0) {
        if (a.snow === 3) {
          thaws++;
          a.angry = 2.5;
          c.fx.popup(a.x, a.y - 68, "SE DERRITE", "#ffdcae");
        }
        a.snow = 0;
      }
      if (a.snow < 3) {
        const phaseNoise = a === animals[0] ? 0 : 1.3;
        a.x = a.home + Math.sin(time * (a.angry > 0 ? 3.1 : 1.62) + phaseNoise) * (a.snow ? 22 : 36);
        if (Math.abs(a.x - hero.x) < 31 && Math.abs(a.y - hero.y) < 27 && safety <= 0)
          return hurt(a.x, a.y - 34);
      }
    }
    if (bird.snow) {
      bird.thaw -= dt;
      if (bird.thaw <= 0) bird.snow = 0;
    }
    for (const p of thrown) if (p.ttl > 0) {
      p.ttl -= dt;
      p.before = p.x;
      p.x += p.vx * dt;
      if (phase === 1 && !gate) {
        const outcome = snowHit(bird, p);
        if (outcome !== "none") return outcome;
      }
      for (const a of animals) if (p.ttl > 0) {
        const outcome = snowHit(a, p);
        if (outcome !== "none") return outcome;
      }
    }
    return "none";
  }
  function roll(dt: number): Result {
    if (ball.ttl <= 0) return "none";
    ball.ttl -= dt;
    ball.mount -= dt;
    if (phase === 1 && Math.abs(ball.vx) < 472) {
      const pace = Math.abs(ball.vx);
      ball.vx = Math.sign(ball.vx) * (pace + (475 - pace) * Math.min(1, 4 * dt));
    }
    ball.x += ball.vx * dt;
    if (ball.x < 30 || ball.x > 690) {
      ball.x = clamp(ball.x, 30, 690);
      ball.vx *= -1;
    }
    const was = ball.y;
    ball.vy += dt * 1540;
    ball.y += ball.vy * dt;
    for (const [l, r, y] of deck()) if (was <= y && ball.y >= y && ball.x >= l && ball.x <= r) {
      ball.y = y;
      ball.vy = 0;
      break;
    }
    if (phase === 1) return "none";
    for (const a of trail) if (a.active && Math.abs(ball.x - a.x) < 52 && Math.abs(ball.y - a.y) < 42) {
      a.active = false;
      ball.hits++;
      chains++;
      flask.x = a.x;
      flask.y = a.y;
      flask.type = a.kind;
      flask.life = 5;
      if (ball.hits >= 2) armor = true;
      at(a.x, a.y - 32);
      c.extraCoins += ball.hits;
      return "chain";
    }
    const x = bearX(), y = bearing()[1];
    if (Math.abs(ball.x - x) >= 58 || Math.abs(ball.y - y) >= 49) return "none";
    at(x, y - 54);
    ball.ttl = 0;
    if (!shutter()) {
      resupply = .36;
      return "block";
    }
    hits++;
    layers++;
    recoil = .64;
    safety = Math.max(1.5, safety);
    if (!phase) {
      done = true;
      return "strike";
    }
    if (layers >= goalCount()) {
      escaped = true;
      forecast = false;
      weatherOrder++;
      snowline = groundY + 90;
      escapeWait = 1.45;
      escapeShelf = Math.max(0, hero.deck);
      hail.ttl = swell = 0;
      armor = true;
      return "break";
    }
    resupply = 0;
    stock();
    call(true);
    return "break";
  }

  function storm(dt: number): Result {
    if (escaped) return "none";
    const until = nextWeather;
    nextWeather -= dt;
    swell -= dt;
    if (until > warningTime && nextWeather <= warningTime) {
      stampX = clamp(hero.x, 75, 645);
      weatherStarted = false;
      forecast = true;
      weatherCode = weather;
      weatherOrder++;
      c.sfx("tick");
    }
    if (nextWeather <= 0 && (weatherStarted || nextWeather <= -.76)) {
      nextWeather = phase === 1 && !gate ? 4.1 : phase === 2 ? 3.6 : 5;
      if (weather === 1) {
        hail.x = hail.before = phase === 1 || hero.x < 340 ? 698 : 22;
        hail.y = phase === 1 && !gate ? bird.y - 36 : hero.y - 36;
        hail.vx = hail.x > 360 ? -540 : 540;
        hail.ttl = 1.54;
      } else {
        swell = weather === 0 ? .49 : .68;
      }
      if (phase !== 1 || gate) weather = (weather + 1) % 3;
    }
    if (hail.ttl > 0) {
      hail.ttl -= dt;
      hail.before = hail.x;
      hail.x += hail.vx * dt;
      if (phase === 1 && bird.snow === 3 && Math.abs(hail.y - bird.y + 38) < 40 &&
          bird.x > Math.min(hail.before, hail.x) - 54 && bird.x < Math.max(hail.before, hail.x) + 54) {
        hail.ttl = 0;
        gate = true;
        shieldHits++;
        armor = true;
        bird.thaw = Math.max(bird.thaw, 3.7);
        safety = Math.max(1.45, safety);
        nextWeather = Math.max(3.9, nextWeather);
        at(bird.x, bird.y - 39);
        return "cover";
      }
      if (Math.abs(hero.x - hail.x) < 42 && Math.abs(hero.y - 38 - hail.y) < 41) {
        hail.ttl = 0;
        return hurt(hero.x, hero.y - 36);
      }
    }
    if (swell > 0 && Math.abs(hero.x - stampX) < (weatherCode === 2 ? 60 : 51))
      return hurt(hero.x, hero.y - 38);
    return "none";
  }
  function step(dt: number): Result {
    if (done) return "none";
    time += dt;
    safety -= dt; cooldown -= dt; resupply -= dt; keep -= dt; jump -= dt; drop -= dt;
    recoil -= dt; quick -= dt; strength -= dt; flight -= dt; flask.life -= dt;
    if (event !== "none") {
      const pending = event;
      event = "none";
      return pending;
    }
    const motion = move(dt);
    if (motion !== "none") return motion;
    if (phase === 1 && gate && exitLeap && !riding && hero.deck === 2 && Math.abs(hero.x - gateX) < 45) {
      at(gateX, gateY - 49);
      done = true;
      return "strike";
    }
    if (escaped) {
      escapeWait -= dt;
      if (escapeWait <= 0) snowline -= dt * 86;
      if (hero.deck === 3 && Math.abs(hero.x - exitX) < 45) {
        at(exitX, hero.y - 51);
        done = true;
        return "strike";
      }
      return hero.y > snowline + 6 ? hurt(hero.x, hero.y - 28) : "none";
    }
    if (flask.life > 0 && Math.abs(hero.x - flask.x) < 36 && Math.abs(hero.y - flask.y) < 37) {
      flask.life = 0;
      if (flask.type === 0) quick = 5.3;
      else strength = 5.3;
      c.fx.burst(hero.x, hero.y - 37, "#e2fff8", 38);
      c.sfx("flip");
    }
    if (queuedKick >= 0 && cooldown <= 0) {
      const chosen = queuedKick;
      queuedKick = -1;
      if (frozenAtFeet() === chosen) shoot();
    } else if (firing) shoot();
    if (event !== "none") {
      const pending = event;
      event = "none";
      return pending;
    }
    const hazard = storm(dt);
    if (hazard !== "none") return hazard;
    const capture = drift(dt);
    if (capture !== "none") return capture;
    const landing = roll(dt);
    if (landing !== "none") return landing;
    if (ball.ttl <= 0 && resupply <= 0 && animals[correct].gone && !riding && !exitLeap) stock();
    return "none";
  }

  function seek(level: number, x: number) {
    if (hero.deck < 0 && descentX >= 0) { approach(descentX); return; }
    if (hero.deck === level) { approach(x); return; }
    if (hero.deck >= 0) {
      const next = hero.deck + Math.sign(level - hero.deck);
      const [l, r] = deck()[next];
      if (level < hero.deck) {
        const [ownL, ownR] = deck()[hero.deck];
        const low = Math.max(l + 35, ownL + 15), high = Math.min(r - 35, ownR - 15);
        let landing = clamp(x, low, high);
        if (next === objective()) {
          let best = Infinity;
          for (let i = 0; i <= 8; i++) {
            const p = low + (high - low) * i / 8;
            let risk = Math.abs(p - hero.x) + Math.abs(p - x) * .14;
            for (const a of animals) if (!a.gone && a.snow < 3 && Math.abs(a.y - deck()[next][2]) < 38) {
              const gap = Math.min(Math.abs(p - a.x), Math.abs(p - a.home) - 28);
              if (gap < 74) risk += Math.max(0, 74 - gap) * 5;
            }
            if (risk < best) { best = risk; landing = p; }
          }
        }
        approach(landing);
        if (Math.abs(hero.x - landing) < 25) {
          descentX = landing;
          drop = .29;
        }
      } else {
        const [ownL, ownR] = deck()[hero.deck];
        const crossing = clamp(x, Math.max(l + 38, ownL + 12), Math.min(r - 38, ownR - 12));
        approach(crossing);
        if (hero.x >= l + 21 && hero.x <= r - 21 && Math.abs(hero.x - crossing) < 71) jump = .23;
      }
      return;
    }
    let next = 0;
    for (let i = 1; i < deck().length; i++) if (deck()[i][2] >= hero.y - 25) next = i;
    const [l, r] = deck()[Math.min(next, level)];
    approach(clamp(x, l + 33, r - 33));
  }
  let dodge = -1;
  function refuge() {
    const [left, right] = deck()[hero.deck < 0 ? objective() : hero.deck];
    let best = -1, bestCost = Infinity;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1;
      const candidate = clamp(stampX + side * (103 + Math.floor(i / 2) * 49), left + 15, right - 15);
      if (Math.abs(candidate - stampX) < 76) continue;
      let cost = Math.abs(candidate - hero.x);
      for (const a of animals) if (!a.gone && a.snow < 3 && Math.abs(a.y - hero.y) < 55) {
        const distance = Math.min(Math.abs(candidate - a.x), Math.abs(candidate - a.home) - 28);
        if (distance < 75) cost += (75 - distance) * 4.5;
      }
      if (cost >= bestCost) continue;
      bestCost = cost;
      best = candidate;
    }
    return best;
  }
  function guide() {
    if (done) return;
    if (escaped) {
      seek(3, exitX);
      return;
    }
    if (phase === 1 && exitLeap) {
      seek(2, gateX);
      return;
    }
    if (phase === 1 && riding) {
      if (ball.vx > 0 && ball.x >= gateX - 92 && ball.x < gateX + 16) {
        approach(gateX);
        jump = .24;
      }
      return;
    }
    if (phase === 1 && gate && ball.ttl > 0) {
      approach(clamp(ball.x, 56, 651));
      if (ball.mount > 0 && Math.abs(hero.x - ball.x) < 130) jump = .23;
      return;
    }
    if (hail.ttl > 0 && Math.abs(hero.y - 37 - hail.y) < 47 &&
        Math.abs(hero.x - hail.x) < 221 && (hero.x - hail.x) * hail.vx > 0 && safety < .52 &&
        !(phase === 1 && bird.snow === 3 && hero.x < bird.x && hail.x > bird.x)) {
      if (hero.deck >= 0) jump = .23;
      return;
    }
    if (nextWeather > warningTime && swell <= 0) dodge = -1;
    if ((swell > 0 || nextWeather < warningTime && weatherCode !== 1) && safety < Math.max(swell, nextWeather + .68)) {
      const upcoming = hero.x + hero.vx * .14;
      if (dodge < 0 && Math.abs(upcoming - stampX) < 135) dodge = refuge();
      if (dodge >= 0) {
        approach(dodge);
        for (const a of animals) if (!a.gone && a.snow < 3 && hero.deck >= 0 &&
            Math.abs(a.y - hero.y) < 43 && Math.abs(a.x - hero.x) < 57 && safety < .3) {
          jump = .24;
          break;
        }
        return;
      }
    }
    if (phase === 1 && !gate) {
      const x = bird.x - 102;
      seek(1, x);
      if (hero.deck === 1 && Math.abs(hero.x - x) < 47 && bird.snow < 3) {
        hero.face = 1;
        throwSnow();
      }
      return;
    }
    if (ball.ttl > 0) {
      approach(356);
      return;
    }
    const a = animals[correct], blocker = animals[1 - correct];
    const [l, r] = deck()[objective()];
    const direction = a.x < hero.x ? -1 : 1;
    const between = (blocker.x - hero.x) * direction;
    if (hero.deck === objective() && blocker.snow < 3 && between > 0 &&
        between < (a.x - hero.x) * direction && between < 220) {
      approach(clamp(blocker.x - direction * 99, l + 18, r - 18));
      hero.face = direction;
      throwSnow();
      return;
    }
    if (a.snow < 3) {
      const stand = clamp(a.x - direction * 116, l + 22, r - 22);
      seek(objective(), stand);
      const dx = a.x - hero.x;
      if (hero.deck === objective() && Math.abs(dx) > 42 && Math.abs(stand - hero.x) < 30) {
        hero.face = dx < 0 ? -1 : 1;
        throwSnow();
      }
    } else {
      seek(objective(), a.x - rollSide() * 49);
      const close = Math.abs(hero.x - a.x);
      if (hero.deck === objective() && close < 72 && readable() &&
          (blocker.snow < 3 || close < Math.abs(hero.x - blocker.x))) {
        hero.face = rollSide();
        push = keep = 0;
        shoot();
        if (phase === 1 && ball.mount > 0) jump = .25;
      }
    }
  }

  function dir(key: Dir) {
    if (key === "up") jump = .25;
    else if (key === "down") drop = .24;
    else {
      hero.face = push = key === "left" ? -1 : 1;
      keep = .22;
    }
  }
  function down(p: Pt) {
    if (p.y >= 892) {
      const button = pads[Math.min(4, Math.floor(p.x / 144))];
      if (button === "fire") { firing = true; pressFire(); }
      else {
        dir(button);
        if (button === "left" || button === "right") keep = 999;
      }
    } else if (p.y >= 282) {
      dir(p.x < hero.x ? "left" : "right");
      keep = 999;
    }
  }
  function up() {
    if (steerId < 0) push = keep = 0;
    if (fireId < 0) firing = false;
  }
  function listen(canvas: HTMLCanvasElement | undefined, live: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const events = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    function touch(e: TouchEvent) {
      if (!live() && steerId < 0 && fireId < 0) return;
      const r = surface.getBoundingClientRect();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i], id = t.identifier;
        const x = (t.clientX - r.left) * 720 / r.width, y = (t.clientY - r.top) * 1000 / r.height;
        if (e.type === "touchstart" && live() && y >= 282) {
          if (y >= 892 && x >= 576) {
            if (fireId < 0) { fireId = id; firing = true; pressFire(); }
          } else if (steerId < 0) {
            steerId = id;
            anchorX = x; anchorY = y;
            down({ x, y });
          } else if (y >= 892 && x >= 288) dir(x < 432 ? "down" : "up");
        } else if (e.type === "touchmove" && id === steerId) {
          const dx = x - anchorX, dy = y - anchorY;
          if (Math.abs(dy) >= 42 && Math.abs(dy) > Math.abs(dx)) {
            dir(dy < 0 ? "up" : "down");
            anchorY = y;
          } else if (Math.abs(dx) > 28) dir(dx < 0 ? "left" : "right");
        } else if (e.type === "touchend" || e.type === "touchcancel") {
          if (id === steerId) { steerId = -1; push = keep = 0; }
          if (id === fireId) { fireId = -1; firing = false; }
        }
      }
      if (e.cancelable) e.preventDefault();
    }
    for (const name of events) surface.addEventListener(name, touch, { capture: true, passive: false });
    return () => {
      for (const name of events) surface.removeEventListener(name, touch, true);
      cancel();
    };
  }

  function snowball(g: G, x: number, y: number, r: number, reduced: boolean) {
    oval(g, x, y, r, r, "#6f96c1");
    oval(g, x - r * .12, y - r * .13, r * .84, r * .84, "#c9f4ff");
    oval(g, x - r * .35, y - r * .43, r * .46, r * .22, "#ffffff");
    if (!reduced) {
      const a = time * 10;
      oval(g, x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72, r * .15, r * .15, "#6691c2");
      oval(g, x - Math.cos(a) * r * .44, y - Math.sin(a) * r * .44, r * .11, r * .13, "#83b3d8");
    }
  }
  function drawCreature(g: G, a: Creature, penguin: boolean, reduced: boolean) {
    const x = a.x, y = a.y - 34;
    if (penguin) {
      oval(g, x, y + 5, 24, 28, "#252e54");
      oval(g, x, y + 11, 15, 18, "#e6f6ff");
      oval(g, x, y - 18, 18, 15, "#414571");
      oval(g, x - 6, y - 19, 3, 4, "#fffbdd");
      oval(g, x + 6, y - 19, 3, 4, "#fffbdd");
      oval(g, x, y - 12, 8, 4, "#f8bc77");
    } else {
      oval(g, x - 13, y - 20, 11, 15, "#a593af");
      oval(g, x + 13, y - 20, 11, 15, "#a593af");
      oval(g, x, y, 24, 25, a.angry > 0 ? "#e78986" : "#c3b5c8");
      oval(g, x, y + 9, 18, 13, "#f7dbe1");
      oval(g, x - 8, y - 5, 4, 4, "#434663");
      oval(g, x + 8, y - 5, 4, 4, "#434663");
    }
    if (a.snow === 3) {
      snowball(g, x, y, penguin ? 39 : 33, reduced);
      if (a.thaw < 1.3) {
        line(g, x + 5, y - 23, x - 7, y + 1, "#6b88af", 4);
        line(g, x - 7, y + 1, x + 11, y + 22, "#6b88af", 4);
      }
    } else for (let i = 0; i < a.snow; i++)
      oval(g, x - 13 + i * 23, y - 10, 14, 12, "#d8f6ff");
  }
  function paint(g: G, title: string, transition: boolean, won: boolean, reduced: boolean) {
    g.fillStyle = phase === 0 ? "#183a60" : phase === 1 ? "#243d56" : "#312b52";
    g.fillRect(0, 0, 720, 1000);
    const ink = palette[phase];
    for (let i = 0; i < 10; i++) {
      const x = 24 + i * 83, top = 355 + (i * 127) % 242;
      g.fillStyle = phase === 2 ? "#493d67" : "#315373";
      g.beginPath();
      g.moveTo(x - 104, 932);
      g.lineTo(x - 15, top);
      g.lineTo(x + 119, 929);
      g.fill();
      line(g, x - 15, top, x + 29, top + 188, "#b6daf278", 5);
      if (!reduced) oval(g, x + 8 * Math.sin(time * 2 + i), 300 + (i * 79 + time * 42) % 548, 3 + i % 3, 3, "#edffff91");
    }
    for (const [l, r, y] of deck()) {
      slab(g, l, y, r - l, 22, "#4b6894", 7);
      line(g, l + 5, y + 3, r - 5, y + 3, ink, 6);
      for (let x = l + 23; x < r - 4; x += 43) {
        line(g, x, y + 8, x + 5, y + 26, "#b8d9ef82", 5);
      }
    }
    if (phase === 1 || escaped) {
      const x = escaped ? exitX : gateX, y = escaped ? 389 : gateY;
      slab(g, x - 43, y - 106, 86, 108, "#254059", 23);
      slab(g, x - 33, y - 97, 66, 97, gate || escaped ? "#a8eeba" : "#77839e", 23);
      slab(g, x - 23, y - 86, 46, 87, "#293d61", 20);
      text(g, escaped ? "SALIDA" : "LA PUERTA", x, y - 119, 22, gate || escaped ? "#d8ffd6" : "#def2ff");
      if (gate || escaped) ring(g, x, y - 45, 38, "#adf5d7", .9);
    }
    if (!escaped) {
      const x = bearX(), y = bearing()[1] - 38, scale = Math.min(1, g.canvas.height * 720 / Math.max(1, g.canvas.width * 1000));
      const angry = nextWeather <= warningTime || swell > 0;
      g.save();
      g.translate(x, y);
      g.scale(scale, 1);
      const paws = reduced ? 0 : Math.sin(time * 6) * (angry ? 24 : 7);
      line(g, -39, 0, -91, -24 - paws, "#9c93ae", 27);
      line(g, 38, 0, 89, -24 + paws, "#9c93ae", 27);
      oval(g, -93, -26 - paws, 21, 14, "#e0d9e0");
      oval(g, 90, -26 + paws, 21, 14, "#e0d9e0");
      if (costume) g.drawImage(costume, -99, -134, 198, 157);
      if (angry) {
        oval(g, -19, -78, 5, 8, "#ff986e");
        oval(g, 19, -78, 5, 8, "#ff986e");
      }
      if (phase === 2) for (let i = 0; i < 3; i++) {
        const p = -41 + i * 41;
        slab(g, p - 14, -38, 29, i < layers ? 23 : 37, i < layers ? "#6e627a" : "#86c8e8", 8);
        if (i >= layers) line(g, p - 7, -31, p + 5, -31, "#f4fcff", 3);
      }
      if (recoil > 0) ring(g, 0, -28, 46 + (1 - recoil) * 61, "#f3faffaa", recoil);
      g.restore();
      if (phase === 2 && !shutter()) text(g, "ARMADURA", x, y - 151, 18, "#ffb2ae");
    }
    if (!escaped && (nextWeather <= warningTime || swell > 0)) {
      if (weatherCode === 1) {
        const y = phase === 1 && !gate ? bird.y - 39 : hero.y - 39;
        line(g, 12, y, 709, y, "#ffadb080", 6);
        text(g, "¡GRANIZO!", 360, y - 23, 19, "#ffe5bd");
      } else {
        g.fillStyle = swell > 0 ? "#bc92ef91" : "#e1c3fa35";
        g.fillRect(stampX - 57, 289, 114, 571);
        line(g, stampX - 57, 290, stampX - 57, 860, "#e7ccff", 3);
        line(g, stampX + 57, 290, stampX + 57, 860, "#e7ccff", 3);
        text(g, weatherCode === 0 ? "¡VIENTO!" : "¡TORMENTA!", clamp(stampX, 90, 630), 317, 19, "#fff1c8");
      }
    }
    if (escaped && snowline < 995) {
      g.fillStyle = "#cce4f4d0";
      g.fillRect(0, snowline, 720, 1000 - snowline);
      for (let i = 0; i < 16; i++) {
        const x = 13 + i * 46;
        oval(g, x, snowline + (reduced ? 0 : Math.sin(time * 6 + i) * 8), 33, 14, "#f1f4ff");
      }
    }
    if (hail.ttl > 0) {
      line(g, hail.x - Math.sign(hail.vx) * 122, hail.y - 4, hail.x, hail.y, "#a9ecffb0", 15);
      snowball(g, hail.x, hail.y, 22, reduced);
    }
    if (!escaped) for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      if (a.gone) continue;
      drawCreature(g, a, false, reduced);
      if (readable()) card(g, words[i === correct ? wordIndex : decoy], "w2p",
        clamp(a.x, 55, 665), a.y - 93, 53, +(i === correct && time < hintUntil));
    }
    if (phase === 1) {
      drawCreature(g, bird, true, reduced);
      if (bird.snow === 3)
        ring(g, bird.x, bird.y - 38, 44, "#bafffe", Math.max(.20, Math.min(1, bird.thaw / 5.8)));
    } else for (const a of trail) if (a.active) {
      oval(g, a.x, a.y - 11, 22, 14, "#427299");
      oval(g, a.x + 6, a.y - 18, 12, 11, "#9cdae4");
      oval(g, a.x + 11, a.y - 18, 2, 3, "#364a67");
    }
    if (flask.life > 0) {
      const color = flask.type ? "#8aceff" : "#ffb4c0";
      oval(g, flask.x, flask.y - 13, 15, 14, color);
      slab(g, flask.x - 5, flask.y - 36, 10, 13, "#eadcc5", 2);
    }
    for (const p of thrown) if (p.ttl > 0) snowball(g, p.x, p.y, 9, reduced);
    if (ball.ttl > 0) snowball(g, ball.x, ball.y - 33, 42 + ball.hits * 5, reduced);
    runner(g, hero.x, hero.y, hero.vx ? time : 0, "#70e4d5");
    if (armor) ring(g, hero.x, hero.y - 41, 43, "#fff1ad", .9);
    glass(g, 13, 172, 694, 104, "#192949ed", 13);
    text(g, title, 360, 195, 28, "#fff2df");
    const task = won ? "ALUD SUPERADO" : escaped ? "Avalanche! Jump up to the exit"
      : phase === 1 && !gate ? "Freeze the penguin to block hail"
        : riding ? "Jump off the snowball at the gate"
          : phase === 1 && exitLeap ? "Land at the raised gate" : "Freeze the called creature, then kick the snowball";
    text(g, task, 360, 229, 20, ink);
    text(g, phase === 1 ? gate ? "GRANIZO BLOQUEADO   ·   LA PUERTA" : "PINGÜINO   ·   COBERTURA"
      : "ARMADURA " + Math.min(layers, goalCount()) + "/" + goalCount(), 360, 253, 17, "#ffecd4");
    if (readable() && !escaped && (!heard || time - played > 2.4 || hintUntil > time))
      text(g, word(), 360, 289, 21, "#effbff");
    for (let i = 0; i < keys.length; i++) {
      glass(g, 7 + i * 142, 898, 135, 78, i === 4 ? "#37658bdc" : "#344a72c2", 15);
      text(g, keys[i], 74 + i * 142, 937, i === 4 ? 25 : 38, "#f6fcff");
    }
    if (transition) {
      slab(g, 24, 439, 672, 74, "#142845ed", 15);
      text(g, bearOrders[phase], 360, 476, 20, "#fff1da");
    }
  }

  return {
    reset: resetRoom, step, guide, paint, dir, listen, cancel, down, up, word, mark: () => point, act: pressFire,
    hint() { hintUntil = time + 3.1; c.hintOn = c.assisted = true; },
    carry(loadout?: FrostKit) { kit = loadout; },
    takeCall() { const pending = announced; announced = false; return pending; },
    version: () => order,
    acknowledge(token: number) { if (token === order) { heard = true; played = time; } },
    caption(token: number) { if (token === order) cue = time - 1.38; },
    takeForecast() { const pending = forecast; forecast = false; return pending ? forecasts[weatherCode] : undefined; },
    forecastVersion: () => weatherOrder,
    forecastReady(token: number) { if (token === weatherOrder) weatherStarted = true; },
    remember: bank.remember,
    gap: () => escaped ? "Salida" : phase === 1 ? "La puerta" : "Oso " + layers + "/" + goalCount(),
    debug: () => ({ phase, time, hero: { ...hero }, ball: { ...ball }, hail: { ...hail }, bird: { ...bird },
      animals: animals.map(a => ({ ...a })), layers, escaped, snowline, gate, exitLeap, safety, armor,
      heard, word: word(), correct, readable: readable(), weather: weatherCode, weatherClock: nextWeather,
      weatherOrder, swell, column: stampX, riding, freezes, kicks, hits, thaws, rides, leaves,
      chains, shieldHits, faults, steerId, fireId, shots: thrown.filter(p => p.ttl > 0).length, done, exitX, gateX, targetY: baseY() }),
  };
}
