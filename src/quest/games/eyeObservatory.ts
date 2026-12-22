import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";

export const observatoryOrders = [
  "Bomb the called receiver, then shoot down both airborne mirrors",
  "Bomb the called floodgate and fly through its moving channel",
  "Bomb the called receiver and both ground locks, then shoot the open iris",
] as const;

const aqua = "#abffef", gold = "#ffe59c";
const sights = 185, bombTravel = .26;
const normalize = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const cycle = (time: number, length: number) => time % length;
const widths = [124, 134] as const;
const irisLanes = [182, 542, 360] as const;
const mirrorX = (time: number, side: number) => 360 + Math.sin(time * (side ? 1.52 : 1.27) + side * .81) * 66 + (side ? 148 : -148);
const irisX = (time: number) => 360 + 146 * Math.sin(time * 1.13);
const irisOpen = (time: number) => cycle(time, 3.75) > 1.0 && cycle(time, 3.75) < 2.67;
const laneCenter = (time: number, lane: number) => 360 + (lane ? 72 : -72) + Math.sin((time - .38) * 1.13) * 87;

type Projectile = Pt & { vx: number; vy: number; live: boolean };
const pool = (size: number) => Array.from({ length: size }, (): Projectile =>
  ({ x: 0, y: 0, vx: 0, vy: 0, live: false }));
type Outcome = "none" | "receiver" | "door" | "air" | "wrong" | "wall" | "hurt" | "strike";

function caption(g: G, text: string, x: number, y: number, color: string, size = 22) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(text, x, y);
}
function metal(g: G, x: number, y: number, fit: number, open: boolean, wide = 98) {
  g.save();
  g.translate(x, y);
  g.scale(fit, 1);
  slab(g, -wide / 2, -34, wide, 72, "#181b2d", 13);
  slab(g, -wide / 2 + 6, -33, wide - 12, 54, "#5c6374", 11);
  slab(g, -wide / 2 + 9, -28, wide - 18, 22, "#9da799", 8);
  line(g, -wide / 2 + 11, 10, wide / 2 - 11, 10, open ? aqua : "#c8818e", 5);
  g.restore();
}
function aircraft(g: G, color: string, burning: number) {
  g.fillStyle = "#292f50";
  g.beginPath();
  g.moveTo(0, -36); g.lineTo(46, 18); g.lineTo(22, 18);
  g.lineTo(15, 30); g.lineTo(-15, 30); g.lineTo(-22, 18); g.lineTo(-46, 18);
  g.closePath(); g.fill();
  line(g, -44, 15, 0, -34, color, 5);
  line(g, 0, -34, 44, 15, color, 5);
  oval(g, 0, -10, 7, 14, "#ecfff2");
  oval(g, 0, 27, 7, burning, "#a379f5b7");
  line(g, 0, 22, 0, 32 + burning / 2, aqua, 5);
}

export function eyeObservatory(c: GameCtx) {
  const vocab = arenaWords(c), words: Word[] = [];
  const cards = new Map<string, HTMLCanvasElement>(), pictures: (HTMLCanvasElement | undefined)[] = [];
  const plane = { x: 360, y: 806 }, aim = { ...plane }, mark = { ...plane }, bomb = { ...plane };
  const air = new Uint8Array(2), locks = new Uint8Array(2);
  const rounds = pool(42), fire = pool(31);
  let phase = 0, time = 0, slots = 2, named = 0, version = 0, issued = 0, called = false, heard = false;
  let armed = false, wake = false, moving = false, onButton = false, keySteer = false;
  let cool = 0, torpedo = 0, explosion = 0, shoot = 0, guard = 0, retry = 0, hintClock = 0;
  let nextShot = 0, barrage = 0, crossing = 0, savedLane = 0, wallTests = 0, heart = 0, blocked = 0;
  let drops = 0, aerialHits = 0, groundHits = 0, faults = 0, shotWarning = false;
  let bombsInAir = false;

  const word = () => words[named].es;
  const orderReady = () => time >= .55 && (heard || time - issued >= 1.4);
  const current = () => phase === 1 ? Math.sin(time * 1.36) * (armed ? 49 : 68) : phase === 2 ? -26 * Math.sin(time * 2) : 0;
  const receiverY = (t = time) => phase === 1 ? 540 + 21 * Math.sin(t * 1.23) : 540 + ((t + .17) % 3.8) * 30;
  const receiverX = (i: number, t = time) => slots < 2 ? 360 : (i ? 539 : 180) + Math.sin(t * 1.32 + i * 1.54) * 45;
  const lockX = (i: number, t = time) => (i ? 537 : 183) + Math.sin(t * 1.43 + i) * 48;
  const lockY = (i: number, t = time) => 519 + 38 * i + 13 * Math.sin(t * 1.63);
  const opening = (i: number) => cycle(time + i * 1.18, 3.24) < 2.07;
  const markAt = (x: number, y: number) => { mark.x = x; mark.y = y; };
  const gap = () => laneCenter(time, savedLane);
  function laneY() { return 482 + (crossing - 1.18) * 430; }

  function tile(w: Word) {
    const prior = cards.get(w.id);
    if (prior || typeof document === "undefined") return prior;
    const canvas = document.createElement("canvas");
    canvas.width = 104;
    canvas.height = 79;
    const g = canvas.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 52, 39, 54);
    cards.set(w.id, canvas);
    return canvas;
  }
  function announce() {
    version++;
    called = true;
    heard = false;
    issued = time;
    c.setPrompt({ say: word(), es: word(), en: phase === 1 ? "Bomb the named floodgate" : "Bomb the named ground receiver" });
  }
  function reset(stage: number, order: number) {
    phase = stage;
    const side = order % 2;
    slots = Math.min(2, vocab.deal(words, stage + 1 - side));
    named = side % slots;
    for (let i = 0; i < slots; i++) pictures[i] = tile(words[i]);
    time = cool = torpedo = explosion = shoot = guard = retry = hintClock = barrage = crossing = wallTests =
      drops = aerialHits = groundHits = faults = blocked = 0;
    nextShot = phase === 2 ? 2.45 : 2.8;
    savedLane = named;
    armed = wake = moving = onButton = keySteer = bombsInAir = shotWarning = false;
    air.fill(phase === 0 ? 5 : 0);
    locks.fill(phase === 2 ? 2 : 0);
    heart = phase === 2 ? 13 : 0;
    for (const p of rounds) p.live = false;
    for (const p of fire) p.live = false;
    plane.x = aim.x = 360;
    plane.y = aim.y = 826;
    announce();
  }
  function ready() { const queued = called; called = false; return queued; }
  function heardOrder(order: number) { if (order === version) heard = true; }

  function steer(x: number, y: number) {
    aim.x = normalize(x, 39, 681);
    aim.y = normalize(y, 480, 932);
  }
  function drop() {
    if (retry > 0 || cool > 0 || bombsInAir) return;
    bomb.x = plane.x + current();
    bomb.y = plane.y - sights;
    torpedo = bombTravel;
    bombsInAir = true;
    cool = phase === 2 ? .54 : .64;
    drops++;
    c.sfx("pop");
  }
  function down(p: Pt) {
    onButton = p.y >= 885 && p.x > 551;
    moving = !onButton;
    if (onButton) drop();
    else steer(p.x, p.y);
  }
  function move(p: Pt) { if (moving) steer(p.x, p.y); }
  function up(p: Pt) {
    move(p);
    if (moving) drop();
    moving = onButton = false;
  }
  function cancel() {
    moving = onButton = keySteer = false;
    steer(plane.x, plane.y);
  }
  function arrow(d: Dir) {
    steer(plane.x + (d === "left" ? -59 : d === "right" ? 59 : 0),
      plane.y + (d === "up" ? -57 : d === "down" ? 57 : 0));
  }
  function emit(items: Projectile[], x: number, y: number, vx: number, vy: number) {
    for (const p of items) {
      if (p.live) continue;
      p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.live = true;
      return;
    }
  }

  function land(): Outcome {
    explosion = .39;
    markAt(bomb.x, bomb.y);
    if (!armed && orderReady()) {
      for (let i = 0; i < slots; i++) {
        if (Math.hypot(bomb.x - receiverX(i), bomb.y - receiverY()) > 65) continue;
        if (i !== named) {
          faults++;
          guard = Math.max(1.1, guard);
          retry = .49;
          announce();
          return "wrong";
        }
        armed = true;
        guard = Math.max(.8, guard);
        if (phase === 1) {
          crossing = .03;
          savedLane = named;
          shotWarning = true;
        }
        c.setPrompt({ say: word(), es: word(), en: observatoryOrders[phase] });
        return "receiver";
      }
    } else if (armed && phase === 2) {
      for (let i = 0; i < locks.length; i++) {
        if (!locks[i] || Math.hypot(bomb.x - lockX(i), bomb.y - lockY(i)) >= 64) continue;
        if (!opening(i)) { blocked++; c.sfx("flip"); return "none"; }
        groundHits++;
        locks[i]--;
        markAt(lockX(i), lockY(i));
        return "door";
      }
    }
    return "none";
  }

  function hostile() {
    if (phase === 0) {
      const edge = barrage % 2 ? 557 : 163;
      for (let k = -2; k <= 2; k++) emit(fire, edge + k * 17, 408, k * 49, 261);
    } else if (phase === 1) {
      const offset = barrage % 2 ? 160 : -160;
      for (let k = -1; k <= 1; k++) emit(fire, 360 + offset + k * 71, 400, -offset * .23, 232);
    } else {
      const shelter = irisLanes[barrage % irisLanes.length];
      for (let lane = 0; lane < 10; lane++) {
        const x = 36 + lane * 72;
        if (Math.abs(x - shelter) < 108) continue;
        emit(fire, x, 419, 0, 300);
        if (lane % 2 === barrage % 2) emit(fire, x, 369, 0, 271);
      }
    }
    barrage++;
  }
  function step(dt: number): Outcome {
    time += dt;
    guard = Math.max(0, guard - dt);
    explosion = Math.max(0, explosion - dt);
    hintClock = Math.max(0, hintClock - dt);
    cool -= dt;
    shoot -= dt;
    if (retry > 0) { retry = Math.max(0, retry - dt); return "none"; }
    if (!moving) {
      const horizontal = +c.held("right") - +c.held("left");
      const vertical = +c.held("down") - +c.held("up");
      if (horizontal || vertical) {
        keySteer = true;
        steer(plane.x + horizontal * 65, plane.y + vertical * 65);
      } else if (keySteer) {
        keySteer = false;
        steer(plane.x, plane.y);
      }
    }
    plane.x += normalize(aim.x - plane.x, -dt * 561, dt * 561);
    const before = plane.y;
    plane.y += normalize(aim.y - plane.y, -dt * 561, dt * 561);
    let outcome: Outcome = "none";
    if (bombsInAir && (torpedo -= dt) <= 0) {
      bombsInAir = false;
      outcome = land();
      if (outcome === "wrong") return outcome;
    }
    if (phase === 1 && armed) {
      const previousWallY = laneY();
      crossing += dt;
      const wall = laneY();
      if (!wake && crossing >= 1.18 && previousWallY < before && wall >= plane.y) {
        wake = true;
        wallTests++;
        if (Math.abs(plane.x - gap()) <= widths[savedLane] * .5) {
          markAt(plane.x, plane.y);
          return "strike";
        }
        guard = Math.max(1.2, guard);
        markAt(plane.x, plane.y);
        outcome = "wall";
      }
      if (crossing >= 2.52) {
        crossing = .01;
        wake = false;
      }
    }
    if (time >= nextShot) {
      hostile();
      nextShot += phase === 2 ? 2.82 : 3.6;
    }
    if (shoot <= 0) {
      emit(rounds, plane.x, plane.y - 32, 0, 882);
      if (phase === 2 && armed) emit(rounds, plane.x - 18, plane.y - 24, -25, 858);
      shoot = armed ? .13 : .2;
    }
    for (const p of fire) {
      if (!p.live) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > 975 || p.x < -23 || p.x > 743) p.live = false;
      if (!guard && Math.hypot(p.x - plane.x, p.y - plane.y) < 30) {
        p.live = false;
        guard = 1.13;
        markAt(plane.x, plane.y);
        return "hurt";
      }
    }
    for (const p of rounds) {
      if (!p.live) continue;
      const from = p.y;
      p.x += p.vx * dt;
      p.y -= p.vy * dt;
      if (p.y < 246) { p.live = false; continue; }
      if (phase === 0 && from >= 405 && p.y < 405) {
        for (let i = 0; i < air.length; i++) {
          const x = mirrorX(time, i);
          if (!air[i] || Math.abs(p.x - x) >= 41) continue;
          p.live = false;
          if (!armed) { blocked++; break; }
          aerialHits++;
          if (--air[i] > 0) break;
          markAt(x, 405);
          return !air[0] && !air[1] ? "strike" : "air";
        }
      } else if (phase === 2 && from >= 392 && p.y < 392 && Math.abs(p.x - irisX(time)) < 41) {
        p.live = false;
        if (locks[0] || locks[1] || !armed || !irisOpen(time)) { blocked++; continue; }
        aerialHits++;
        if (heart && --heart === 0) {
          markAt(irisX(time), 392);
          return "strike";
        }
      }
    }
    return outcome;
  }

  function clearance(x: number, y: number) {
    let distance = 720;
    for (const b of fire) {
      if (!b.live || b.y > Math.max(y, plane.y) + 29) continue;
      const until = (y - b.y) / b.vy;
      if (until > .73 || until < -.11) continue;
      const reach = Math.max(0, until) * 548;
      const expected = plane.x + normalize(x - plane.x, -reach, reach);
      distance = Math.min(distance, Math.abs(expected - b.x - b.vx * Math.max(0, until)));
    }
    return distance;
  }
  function guide() {
    if (retry > 0) return;
    if (!armed) {
      const x = receiverX(named, time + bombTravel), y = receiverY(time + bombTravel);
      steer(x - current(), y + sights);
      if (orderReady() && Math.hypot(plane.x + current() - x, plane.y - sights - y) < 34) drop();
      return;
    }
    if (phase === 1) {
      steer(laneCenter(time + .15, savedLane), 784);
      return;
    }
    let desired: number, y = 788;
    if (phase === 0) {
      desired = mirrorX(time + .55, air[0] ? 0 : 1);
    } else if (locks[0] || locks[1]) {
      const i = locks[0] ? 0 : 1;
      const x = lockX(i, time + bombTravel), surface = lockY(i, time + bombTravel);
      desired = x - current();
      y = surface + sights;
      if (opening(i) && Math.hypot(plane.x + current() - x, plane.y - sights - surface) < 36) drop();
    } else desired = irisX(time + .51);
    if (clearance(desired, y) < 48) {
      let cost = Infinity, safe = desired, room = 0;
      for (let x = 49; x < 689; x += 29) {
        const open = clearance(x, y);
        const weight = Math.abs(desired - x) + .6 * Math.abs(x - plane.x);
        if (open >= 48 && weight < cost) {
          cost = weight;
          safe = x;
        } else if (open > room && !Number.isFinite(cost)) {
          room = open;
          safe = x;
        }
      }
      desired = safe;
    }
    steer(desired, y);
  }
  function takeWarning() { const waiting = shotWarning; shotWarning = false; return waiting; }
  function hint() { hintClock = 3.15; if (!armed) announce(); }
  function instruction() {
    if (!armed) return orderReady() ? "Bomb the picture named in Spanish" : "Listen for the target";
    if (phase === 0) return "Fly below both mirrors and shoot";
    if (phase === 1) return "Fly through the moving gap";
    return locks[0] || locks[1] ? "Bomb both lit ground locks" : "Shoot the open airborne iris";
  }

  function paint(g: G, fit: number, reduced: boolean) {
    for (let i = 0; i < 8; i++) {
      const x = 55 + i * 88, y = 482 + ((i * 47 + time * 83) % 411);
      line(g, x, y, x - 18, y + 36, phase === 1 ? "#7dcbea63" : "#819cb847", 3);
    }
    if (phase === 1 && armed) {
      const center = gap(), half = widths[savedLane] * .5;
      const y = crossing < 1.18 ? 493 : laneY();
      const lit = crossing >= 1.18;
      if (y < 965) {
        line(g, 0, y, center - half, y, lit ? "#f88374" : "#c8659a", lit ? 22 : 8);
        line(g, center + half, y, 720, y, lit ? "#f88374" : "#c8659a", lit ? 22 : 8);
        for (let j = -1; j <= 1; j += 2) {
          const x = center + half * j;
          line(g, x, y - 18, x - j * 27, y, aqua, 5);
          line(g, x - j * 27, y, x, y + 18, aqua, 5);
        }
        line(g, center - half + 18, y, center + half - 18, y, "#96ffd172", 2);
      }
    }
    if (phase === 0) {
      for (let i = 0; i < air.length; i++) {
        if (!air[i]) continue;
        const x = mirrorX(time, i);
        g.save();
        g.translate(x, 405); g.scale(fit, 1);
        g.rotate(reduced ? 0 : Math.sin(time * 2 + i) * .23);
        g.fillStyle = "#57496b";
        g.beginPath(); g.moveTo(-58, -10); g.lineTo(0, -48); g.lineTo(58, -10);
        g.lineTo(28, 43); g.lineTo(-30, 43); g.closePath(); g.fill();
        line(g, -57, -10, 0, -47, "#d59be0", 6);
        line(g, 0, -47, 57, -10, "#ffd1ba", 6);
        oval(g, 0, 0, 24, 25, armed ? "#85e1dc" : "#8c657e");
        ring(g, 0, 0, 32, armed ? aqua : "#d68e91", air[i] / 5);
        g.restore();
      }
    }
    if (phase === 2) {
      if (nextShot - time < .91) {
        const shelter = irisLanes[barrage % irisLanes.length];
        for (let lane = 0; lane < 10; lane++) {
          const x = 36 + lane * 72;
          if (Math.abs(x - shelter) >= 108) line(g, x, 457, x, 888, "#ff8d6f70", 3);
        }
        line(g, shelter - 49, 875, shelter + 49, 875, aqua, 6);
      }
      for (let i = 0; i < locks.length; i++) {
        if (!locks[i]) continue;
        const x = lockX(i), y = lockY(i);
        metal(g, x, y, fit, opening(i));
        oval(g, x, y - 6, (13 + locks[i] * 4) * fit, 16, opening(i) ? gold : "#825b6e");
      }
      const open = !locks[0] && !locks[1] && irisOpen(time);
      const x = irisX(time);
      g.save();
      g.translate(x, 392); g.scale(fit, 1);
      oval(g, 0, 0, 64, 43, "#2a2542");
      oval(g, 0, 0, 55, 33, open ? "#a2e6db" : "#ad7895");
      oval(g, 0, 0, open ? 18 : 5, 23, "#221931");
      if (open) oval(g, 5, -8, 8, 8, "#fffdd1");
      ring(g, 0, 0, 66, open ? aqua : "#eb8d8e", heart / 13);
      g.restore();
    }
    if (!armed) {
      for (let i = 0; i < slots; i++) {
        const x = receiverX(i), y = receiverY(), image = pictures[i];
        metal(g, x, y, fit, hintClock > 0 && i === named, 103);
        g.save();
        g.translate(x, y); g.scale(fit, 1);
        if (image) g.drawImage(image, -52, -39);
        if (hintClock > 0 && i === named) ring(g, 0, 0, 58, gold);
        g.restore();
      }
    }
    for (const p of rounds)
      if (p.live) line(g, p.x, p.y, p.x - p.vx * .04, p.y + 30, "#c4ffed", 5 * fit);
    for (const p of fire)
      if (p.live) {
        line(g, p.x, p.y, p.x - p.vx * .13, p.y - p.vy * .12, "#e75978", 12 * fit);
        oval(g, p.x, p.y, 7 * fit, 11, "#ffcb9a");
      }
    const x = plane.x + current(), y = plane.y - sights;
    g.save();
    g.translate(x, y); g.scale(fit, 1);
    const color = bombsInAir || cool > 0 ? "#bbc4d3" : gold;
    ring(g, 0, 0, 30, color);
    line(g, -45, 0, -19, 0, color, 4);
    line(g, 45, 0, 19, 0, color, 4);
    line(g, 0, -45, 0, -19, color, 4);
    line(g, 0, 45, 0, 19, color, 4);
    if (phase === 1 && Math.abs(current()) > 25) {
      line(g, 0, 44, current() > 0 ? 31 : -31, 44, aqua, 7);
    }
    g.restore();
    if (bombsInAir) {
      const progress = 1 - torpedo / bombTravel, y = bomb.y + (1 - progress) * 117;
      oval(g, bomb.x, y, (9 + 6 * progress) * fit, 11, gold);
      line(g, bomb.x, y, bomb.x, y + 39 * (1 - progress), "#fff399", 7 * fit);
    }
    if (explosion > 0) {
      const radius = reduced ? 48 : 21 + (1 - explosion / .39) * 87;
      g.save();
      g.translate(bomb.x, bomb.y); g.scale(fit, 1);
      g.globalAlpha = Math.min(1, explosion * 3.1);
      oval(g, 0, 0, radius * .57, radius * .55, "#ffad5970");
      ring(g, 0, 0, radius, gold);
      g.restore();
    }
    g.save();
    g.translate(plane.x, plane.y); g.scale(fit, 1);
    g.rotate(normalize((aim.x - plane.x) * .0026, -.21, .21));
    aircraft(g, armed ? aqua : "#ccafff", reduced ? 15 : 15 + 7 * Math.sin(time * 35));
    if (guard > 0 || retry > 0) ring(g, 0, 0, 51, "#b7ffff9c");
    g.restore();
  }

  function controls(g: G, fit: number) {
    glass(g, 557, 888, 144, 88, "#58477b", 21);
    g.save();
    g.translate(629, 929); g.scale(fit, 1);
    caption(g, "Bomb", 0, 0, cool > 0 ? "#c6c9d7" : gold, 31);
    g.restore();
  }

  return {
    reset, step, guide, hint, down, up, move, arrow, cancel, drop, paint, controls, ready, word, heardOrder, takeWarning,
    instruction, remember: vocab.remember, version: () => version, position: () => plane, impact: () => mark,
    debug: () => ({ time, phase, x: plane.x, y: plane.y, sightX: plane.x + current(), sightY: plane.y - sights,
      targetX: receiverX(named), targetY: receiverY(), decoyX: slots > 1 ? receiverX(1 - named) : null,
      armed, heard, orderReady: orderReady(), drops, aerialHits, groundHits, faults, blocked, heart,
      mirrorLeft: air[0], mirrorRight: air[1], lockLeft: locks[0], lockRight: locks[1],
      mirrorLeftX: mirrorX(time, 0), mirrorRightX: mirrorX(time, 1),
      lockLeftX: lockX(0), lockRightX: lockX(1), lockLeftY: lockY(0), lockRightY: lockY(1),
      irisX: irisX(time), irisOpen: irisOpen(time), crossing, gap: gap(), wallY: laneY(), wallTests,
      drift: current(), word: word(), bombsInAir,
    }),
  };
}

export function paintObservatory(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const glow = hit > 0 ? "#fff4c3" : phase === 0 ? "#e7b3ff" : phase === 1 ? aqua : gold;
  const a = reduced ? 0 : time * (.43 + .19 * phase);
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.rotate(Math.sin(a) * .16);
    g.fillStyle = "#343252";
    g.beginPath(); g.moveTo(17, -55); g.lineTo(139, -80);
    g.lineTo(158, -10); g.lineTo(139, 53); g.lineTo(51, 65); g.closePath(); g.fill();
    g.fillStyle = "#72607f";
    g.beginPath(); g.moveTo(21, -55); g.lineTo(139, -80);
    g.lineTo(153, -28); g.lineTo(68, -18); g.closePath(); g.fill();
    line(g, 33, -53, 125, -71, "#d3a6d9", 7);
    line(g, 57, 44, 132, 30, glow, 6);
    for (let j = 0; j < 4; j++) oval(g, 74 + j * 19, -2 + 11 * Math.sin(a * 4 + j), 7, 13, glow);
    g.restore();
  }
  oval(g, 0, -1, 89, 73, "#2a2947");
  oval(g, 0, -14, 82, 58, "#886b8f");
  ring(g, 0, -11, 70, glow, .93);
  oval(g, 0, -13, 52, 29, "#dfadda");
  oval(g, 11 * Math.sin(a * 3), -13, phase === 2 ? 19 : 11, 25, "#332846");
  oval(g, 1 + 11 * Math.sin(a * 3), -24, 7, 8, "#fffade");
}
