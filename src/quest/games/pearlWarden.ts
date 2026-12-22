import { clamp } from "../draw";
import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";
import { wordCards } from "./wordCards";

export const pearlOrders = [
  "Trap the called creature. Reach its bubble to send it through the opening.",
  "Bounce on the moon bubble, then break both nacre chains with captive shots.",
  "Crack three pearl shutters, then ride the moon bubble up to the exit.",
] as const;

export type LagoonKit = { armor: boolean; moon: boolean; rapid: number };
type Outcome = "none" | "wrong" | "hurt" | "armor" | "catch" | "launch" | "block" | "crack" | "lift" | "strike";
type Captive = Pt & { home: number; phase: number; state: 0 | 1 | 2; age: number };
type Shot = Pt & { vx: number; ttl: number; px: number; py: number };
const floor = 850, shelfHeight = 657, exitHeight = 500;
const moonY = 734, warningLength = 1.19;
const pad: readonly (Dir | "fire")[] = ["left", "right", "down", "up", "fire"];
const buttons = ["←", "→", "↓", "↑", "BURBUJA"] as const;
const water = ["#7ceafd", "#e3bcff", "#a5ffe2"] as const;
const sky = ["#121c47", "#23204e", "#112f48"] as const;
const stone = ["#313c78", "#55467b", "#235667"] as const;
const floodLine = [695, 677, 513] as const;
const shelves = [
  [[29, 278, 701], [442, 685, 555]],
  [[71, 649, shelfHeight], [257, 463, exitHeight]],
  [[122, 598, shelfHeight], [76, 644, exitHeight]],
] as const;
const attackTargets = [
  [[360, 495]],
  [[183, 466], [534, 466]],
  [[104, 449], [611, 405], [358, 375]],
] as const;

function label(g: G, value: string, x: number, y: number, size: number, color: string) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(value, x, y, 664);
}

function shell() {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 184;
  const g = canvas.getContext("2d");
  if (!g) return;
  const glaze = g.createLinearGradient(67, 15, 181, 168);
  glaze.addColorStop(0, "#ffefd4");
  glaze.addColorStop(.29, "#d3b6fa");
  glaze.addColorStop(.66, "#6ba7ce");
  glaze.addColorStop(1, "#302654");
  for (let i = -4; i <= 4; i++) {
    g.save();
    g.translate(128, 150);
    g.rotate(i * .24);
    g.fillStyle = glaze;
    g.strokeStyle = "#d8daff";
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(0, -61, 22, 66, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
  }
  oval(g, 128, 141, 72, 37, "#24214d");
  oval(g, 128, 137, 62, 29, "#65508b");
  oval(g, 128, 134, 52, 24, "#342048");
  return canvas;
}

function queen(g: G, x: number, y: number, tilt: number, charged: boolean, spent: boolean) {
  const shadow = spent ? "#3a3b65" : "#43346b";
  oval(g, x, y + 93, 88, 34, "#17243e81");
  oval(g, x, y + 54, 77, 53, shadow);
  oval(g, x + tilt * 5, y + 31, 61, 62, "#b5a5c8");
  oval(g, x + tilt * 5, y + 25, 52, 51, "#8173a7");
  oval(g, x, y + 10, 37, 40, "#e5c5e3");
  oval(g, x - 15, y + 3, 9, 7, "#362b50");
  oval(g, x + 15, y + 3, 9, 7, "#362b50");
  oval(g, x - 13 + tilt * 2, y + 2, 4, 4, charged ? "#fdafaa" : "#bff8fc");
  oval(g, x + 14 + tilt * 2, y + 2, 4, 4, charged ? "#fdafaa" : "#bff8fc");
  line(g, x - 11, y + 23, x + 11, y + 23, "#7f658e", 4);
  for (let k = -2; k <= 2; k++) {
    const top = y - 54 + Math.abs(k) * 8, tip = x + k * 18;
    line(g, tip - 7, y - 28, tip, top, "#eddaae", 9);
    oval(g, tip, top, 7, 9, spent ? "#9a9cbe" : "#fff1dc");
  }
  oval(g, x, y + 57, 16, 19, "#3c365e");
  oval(g, x, y + 54, 11, 13, charged ? "#ffa9ae" : "#faedb4");
  for (let side = -1; side <= 1; side += 2) {
    const wrist = y + 45 + (charged ? -19 : tilt * 14 * side);
    line(g, x + side * 49, y + 47, x + side * 86, wrist, "#8b7ba6", 13);
    oval(g, x + side * 88, wrist, 13, 10, "#d5c6e5");
    if (charged) ring(g, x + side * 88, wrist, 20, "#ffd19d", .76);
  }
}

export function pearlWarden(c: GameCtx) {
  const bank = arenaWords(c), words: Word[] = [], card = wordCards(c), nacre = shell();
  const swimmers: Captive[] = [
    { x: 135, y: 800, home: 135, phase: 0, state: 0, age: 0 },
    { x: 585, y: 800, home: 585, phase: 1.8, state: 0, age: 0 },
  ];
  const player = { x: 360, y: floor, vx: 0, vy: 0, face: -1, ground: true };
  const bullet: Shot = { x: 0, y: 0, vx: 0, ttl: 0, px: 0, py: 0 };
  const volley: Shot = { x: 0, y: 0, vx: 0, ttl: 0, px: 0, py: 0 };
  const point = { x: 360, y: 500 };
  const tide = { x: 0, y: floor + 28 };
  let kit: LagoonKit | undefined;
  let stage = 0, time = 0, order = 0, wordIndex = 0, decoy = 0, correct = 0;
  let lit = 0, openFor = 0, enemyGrace = 0, moonReady = false, bounced = false, doorOpen = false;
  let announced = false, heard = false, calledAt = 0, playedAt = 0, hintUntil = 0;
  let jump = 0, drop = 0, shoot = 0, launch = 0, boost = 0, armor = false, safe = 0, done = false;
  let move = 0, nudge = 0, fire = false, stick = -1, trigger = -1, anchorX = 0, anchorY = 0;
  let warn = 0, current = 0, lane = 0, waveCount = 0, recoil = 0;
  let catches = 0, bursts = 0, blocks = 0, lifts = 0, injuries = 0;

  const word = () => words[wordIndex].es;
  const ready = () => heard && time - playedAt >= .32 || time - calledAt >= 1.4;
  const moonX = () => stage === 1 ? 360 : 274 + Math.sin(time * 1.08) * 53;
  const targets = () => attackTargets[stage];
  const target = () => targets()[Math.min(lit, targets().length - 1)];
  const captiveHeight = () => stage === 1 && bounced ? shelfHeight - 45 : floor - 45;
  const shutter = () => openFor > 0 || (time + stage * .55 + lit * .68) % (stage === 2 ? 3.52 : 3.8) > 1.27;
  const radius = () => stage === 2 ? 58 : 49;
  const hotLane = (x: number) => Math.abs(x - lane) <= radius();
  const canOverfly = () => player.y < floodLine[stage];
  function at(x: number, y: number) { point.x = x; point.y = y; }
  function call() {
    order++;
    heard = false;
    announced = true;
    calledAt = time;
    c.setPrompt({ say: word(), sub: "Atrapa la criatura" });
  }
  function restoreSwimmers() {
    for (const a of swimmers) {
      a.x = a.home;
      a.y = captiveHeight();
      a.state = 0;
      a.age = 0;
    }
  }
  function reset(phase: number, index: number, earned: boolean) {
    stage = phase;
    const n = bank.deal(words, Math.max(0, index - phase));
    wordIndex = phase % n;
    decoy = (wordIndex + 1) % n;
    correct = phase % 2;
    const id = words[wordIndex].id;
    for (let i = 0; i < id.length; i++) correct ^= id.charCodeAt(i) & 1;
    time = lit = openFor = hintUntil = recoil = waveCount = current = 0;
    warn = phase === 0 ? 5.9 : phase === 1 ? 4.9 : 4.4;
    moonReady = phase === 1;
    bounced = doorOpen = done = false;
    safe = 2.65;
    enemyGrace = 1.5;
    move = nudge = jump = drop = shoot = launch = 0;
    stick = trigger = -1;
    fire = false;
    bullet.ttl = volley.ttl = 0;
    player.x = 360;
    player.y = floor;
    player.vx = player.vy = 0;
    player.ground = true;
    if (!phase) {
      armor = !!kit?.armor || earned;
      boost = kit?.rapid ?? 0;
      if (kit?.moon) openFor = 2.5;
    }
    restoreSwimmers();
    call();
  }
  function useBubble() {
    if (shoot > 0 || bullet.ttl > 0 || volley.ttl > 0 || launch > 0 || done || doorOpen) return;
    bullet.x = bullet.px = player.x + player.face * 29;
    bullet.y = bullet.py = player.y - 43;
    bullet.vx = player.face * (boost > 0 ? 532 : 452);
    bullet.ttl = .83;
    shoot = boost > 0 ? .26 : .44;
    c.sfx("tick");
  }
  function landOn(y: number, min: number, max: number, old: number) {
    if (player.x < min || player.x > max || old > y || player.y < y) return false;
    player.y = y;
    player.vy = 0;
    player.ground = true;
    return true;
  }
  function motion(dt: number): Outcome {
    const held = Number(c.held("right")) - Number(c.held("left"));
    const direction = held || (nudge > 0 || stick >= 0 ? move : 0);
    const speed = boost > 0 ? 338 : 294;
    player.vx += (direction * speed - player.vx) * Math.min(1, dt * (player.ground ? 21 : 13));
    if (direction) player.face = direction;
    player.x = clamp(player.x + player.vx * dt, 26, 694);
    if (player.ground && jump > 0) {
      player.vy = -700;
      jump = 0;
      c.sfx("pop");
    }
    let bearing = player.y === floor;
    if (drop <= 0) for (const [left, right, y] of shelves[stage])
      if (player.y === y && player.x >= left && player.x <= right) bearing = true;
    const old = player.y;
    player.ground = false;
    player.vy += dt * 1510;
    player.y += player.vy * dt;
    if (player.vy >= 0) {
      if (moonReady && drop <= 0 && Math.abs(player.x - moonX()) < 50 &&
          old <= moonY && player.y >= moonY) {
        moonReady = false;
        bounced = true;
        lifts++;
        player.y = moonY;
        player.vy = -923;
        enemyGrace = 1.65;
        safe = Math.max(safe, 1.3);
        at(player.x, moonY);
        if (stage === 1) restoreSwimmers();
        return "lift";
      }
      if (drop <= 0) for (const [left, right, y] of shelves[stage])
        if (landOn(y, left, right, old)) return "none";
      if (!landOn(floor, 0, 720, old) && bearing) player.ground = true;
    }
    return "none";
  }
  function hit(x: number, y: number, isWrong = false): Outcome {
    if (done || !isWrong && safe > 0) return "none";
    at(x, y);
    safe = 2.65;
    if (!isWrong && armor) {
      armor = false;
      return "armor";
    }
    injuries++;
    if (isWrong) {
      bullet.ttl = 0;
      restoreSwimmers();
      call();
    }
    player.x = x > 360 ? 328 : 392;
    player.y = floor;
    player.vx = player.vy = move = 0;
    player.ground = true;
    enemyGrace = 1.45;
    if (stage === 1 && bounced) moonReady = true;
    if (stage === 2 && doorOpen) moonReady = true;
    return isWrong ? "wrong" : "hurt";
  }
  function drift(dt: number): Outcome {
    for (let i = 0; i < swimmers.length; i++) {
      const a = swimmers[i];
      if (a.state === 2) continue;
      if (a.state === 1) {
        a.age += dt;
        a.x = clamp(a.x + dt * (stage === 1 ? 26 : stage === 2 ? -32 : 19), 40, 680);
        a.y -= (a.age < .65 ? 33 : 14) * dt;
        if (a.age > 4.1) {
          a.state = 0;
          a.age = 0;
          at(a.x, a.y);
          c.fx.popup(a.x, a.y - 40, "ESCAPÓ", "#ffcfbf");
          c.sfx("tick");
        } else if (a.age > .10 && ready() && Math.hypot(player.x - a.x, player.y - 43 - a.y) < 51) {
          if (i !== correct) return hit(a.x, a.y, true);
          at(a.x, a.y);
          a.state = 2;
          for (const other of swimmers) other.state = 2;
          volley.x = volley.px = a.x;
          volley.y = volley.py = a.y;
          volley.ttl = 3.5;
          bursts++;
          return "launch";
        }
      }
      if (a.state === 0) {
        a.x = a.home + (stage === 1 ? 35 : 64) * Math.sin(time * (stage === 2 ? 2.35 : 1.7) + a.phase);
        a.y = captiveHeight() + 8 * Math.sin(time * 3.1 + a.phase);
        if (enemyGrace <= 0 && Math.hypot(player.x - a.x, player.y - 42 - a.y) < 31)
          return hit(a.x, a.y);
      }
    }
    if (bullet.ttl > 0) {
      bullet.ttl -= dt;
      bullet.px = bullet.x;
      bullet.py = bullet.y;
      bullet.x += bullet.vx * dt;
      bullet.y -= 10 * dt;
      if (bullet.x < 16 || bullet.x > 704) bullet.ttl = 0;
      for (const a of swimmers) if (a.state === 0 &&
        a.x >= Math.min(bullet.px, bullet.x) - 29 && a.x <= Math.max(bullet.px, bullet.x) + 29 &&
        Math.abs(a.y - bullet.y) < 36) {
        a.state = 1;
        a.age = 0;
        bullet.ttl = 0;
        catches++;
        at(a.x, a.y);
        return "catch";
      }
    }
    return "none";
  }
  function strike(dt: number): Outcome {
    if (volley.ttl <= 0) return "none";
    volley.ttl -= dt;
    const [tx, ty] = target(), dx = tx - volley.x, dy = ty - volley.y;
    const range = Math.hypot(dx, dy);
    if (range > 22 && volley.ttl > 0) {
      const speed = stage === 0 ? 360 : 406;
      volley.px = volley.x;
      volley.py = volley.y;
      volley.x += dx / range * speed * dt;
      volley.y += (dy / range * speed + Math.sin(time * 6) * 27) * dt;
      return "none";
    }
    at(tx, ty);
    volley.ttl = 0;
    if (range > 26 || !shutter() || stage === 1 && !bounced) {
      blocks++;
      launch = .54;
      restoreSwimmers();
      enemyGrace = .72;
      return "block";
    }
    lit++;
    recoil = .57;
    if (lit < targets().length) {
      armor = true;
      boost = 3.7;
      launch = .71;
      restoreSwimmers();
      enemyGrace = 1.2;
      return "crack";
    }
    if (stage < 2) {
      done = true;
      return "strike";
    }
    doorOpen = moonReady = true;
    warn = 2.9;
    current = 0;
    safe = 1.65;
    tide.x = player.x > 360 ? 28 : 692;
    tide.y = floor + 28;
    return "crack";
  }
  function step(dt: number): Outcome {
    if (done) return "none";
    time += dt;
    safe -= dt; boost -= dt; openFor -= dt; enemyGrace -= dt; recoil -= dt;
    jump -= dt; drop -= dt; shoot -= dt; launch -= dt; nudge -= dt;
    if (!doorOpen) {
      const before = warn;
      warn -= dt;
      current -= dt;
      if (warn <= warningLength && before > warningLength) {
        lane = clamp(player.x + (stage === 2 && waveCount % 3 === 1 ? 82 * player.face : 0), 50, 670);
        c.sfx("tick");
      }
      if (warn <= 0) {
        waveCount++;
        current = stage === 0 ? .56 : .79;
        warn = stage === 0 ? 4.7 : stage === 1 ? 4.4 : 3.56;
      }
    }
    const motionEvent = motion(dt);
    if (motionEvent !== "none") return motionEvent;
    if (doorOpen) {
      if (player.ground && player.y === exitHeight && Math.abs(player.x - 360) < 38) {
        at(360, exitHeight - 64);
        done = true;
        return "strike";
      }
      const dx = player.x - tide.x, dy = player.y - 42 - tide.y;
      const range = Math.max(1, Math.hypot(dx, dy));
      tide.x += dx / range * 148 * dt;
      tide.y += dy / range * 128 * dt;
      if (range < 48) {
        const result = hit(player.x, player.y - 43);
        if (result !== "none") return result;
      }
      if (!moonReady && player.ground && player.y === floor) moonReady = true;
      return "none";
    }
    if (stage === 1 && bounced && player.ground && player.y === floor) moonReady = true;
    if (current > 0 && hotLane(player.x) && !canOverfly()) {
      const result = hit(player.x, player.y - 40);
      if (result !== "none") return result;
    }
    if (fire) useBubble();
    const capture = drift(dt);
    return capture === "none" ? strike(dt) : capture;
  }

  function toward(x: number, margin = 12) {
    const anticipated = player.x + player.vx * .049;
    move = Math.abs(x - anticipated) < margin ? 0 : x < anticipated ? -1 : 1;
    nudge = .28;
  }
  function guide() {
    if (done) return;
    const approach = player.x + player.vx * .13;
    if (!doorOpen && !canOverfly() && (current > 0 || warn < warningLength) &&
        Math.abs(approach - lane) < radius() + 75 && safe < (current > 0 ? current : warn + .80)) {
      toward(lane > 360 ? lane - radius() - 42 : lane + radius() + 42);
      return;
    }
    if (doorOpen || stage === 1 && (!bounced || player.y > shelfHeight + 3)) {
      const x = moonX();
      const onMiddle = player.ground && player.y === shelfHeight;
      if (doorOpen && onMiddle) {
        toward(360);
        jump = .18;
      } else if (player.y < shelfHeight - 1 || doorOpen && player.ground && player.y === exitHeight) {
        toward(360);
      } else {
        toward(x, 9);
        if (Math.abs(player.x - x) < 24 && player.ground) jump = .21;
      }
      return;
    }
    if (volley.ttl > 0 || launch > 0) {
      toward(stage === 1 ? 360 : 349);
      return;
    }
    const a = swimmers[correct];
    if (player.ground && a.y - (player.y - 43) > 52) dir("down");
    if (a.state === 1) {
      if (player.y - 43 - a.y > 37 && player.ground) jump = .19;
      toward(a.x, 12);
      return;
    }
    const side = correct ? -1 : 1;
    const x = clamp(a.x + side * 148, stage === 1 ? 99 : 45, stage === 1 ? 622 : 675);
    toward(x, 15);
    const dx = a.x - player.x;
    if (Math.abs(dx) > 43 && Math.abs(dx) < 300 && Math.abs(a.y - (player.y - 43)) < 38) {
      player.face = dx < 0 ? -1 : 1;
      useBubble();
    }
  }

  function dir(key: Dir) {
    if (key === "up") jump = .24;
    else if (key === "down") {
      drop = .33;
      player.ground = false;
      if (player.y < floor) player.vy = Math.max(90, player.vy);
    } else {
      move = key === "left" ? -1 : 1;
      nudge = .27;
    }
  }
  function down(p: Pt) {
    if (p.y >= 890) {
      const button = pad[Math.min(4, Math.floor(p.x / 144))];
      if (button === "fire") { fire = true; useBubble(); }
      else {
        dir(button);
        if (button === "left" || button === "right") nudge = 999;
      }
    } else if (p.y >= 281) {
      dir(p.x < player.x ? "left" : "right");
      nudge = 999;
    }
  }
  function cancel() { stick = trigger = -1; move = nudge = 0; fire = false; }
  function up() {
    if (stick < 0) { move = nudge = 0; }
    if (trigger < 0) fire = false;
  }
  function listen(canvas: HTMLCanvasElement | undefined, live: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const events = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    function touch(event: TouchEvent) {
      if (!live() && stick < 0 && trigger < 0) return;
      const r = surface.getBoundingClientRect();
      for (let i = 0; i < event.changedTouches.length; i++) {
        const t = event.changedTouches[i], id = t.identifier;
        const x = (t.clientX - r.left) * 720 / r.width, y = (t.clientY - r.top) * 1000 / r.height;
        if (event.type === "touchstart" && live() && y >= 281) {
          if (y >= 890 && x >= 576) {
            if (trigger < 0) { trigger = id; fire = true; useBubble(); }
          } else if (stick < 0) {
            stick = id;
            anchorX = x; anchorY = y;
            down({ x, y });
          } else if (y >= 890 && x >= 288) {
            dir(x < 432 ? "down" : "up");
          }
        } else if (event.type === "touchmove" && id === stick) {
          const dx = x - anchorX, dy = y - anchorY;
          if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx)) {
            dir(dy < 0 ? "up" : "down");
            anchorY = y;
          } else if (Math.abs(dx) > 30) dir(dx < 0 ? "left" : "right");
        } else if (event.type === "touchend" || event.type === "touchcancel") {
          if (id === stick) { stick = -1; move = nudge = 0; }
          if (id === trigger) { trigger = -1; fire = false; }
        }
      }
      if (event.cancelable) event.preventDefault();
    }
    for (const event of events) surface.addEventListener(event, touch, { capture: true, passive: false });
    return () => {
      for (const event of events) surface.removeEventListener(event, touch, true);
      cancel();
    };
  }
  function ledge(g: G, x: number, y: number, right: number) {
    slab(g, x, y, right - x, 20, stone[stage], 7);
    line(g, x + 5, y + 3, right - 5, y + 3, water[stage], 4);
    for (let p = x + 19; p < right - 8; p += 39)
      line(g, p, y + 11, p + 6, y + 15, "#d5e3f377", 3);
  }
  function swirls(g: G, x: number, y: number, color: string, reduced: boolean) {
    oval(g, x, y, 27, 25, "#2e426dbb");
    ring(g, x, y, 27, color, .95);
    oval(g, x - 8, y - 12, 10, 5, "#efffff");
    if (!reduced) {
      const angle = time * 4;
      oval(g, x + Math.cos(angle) * 24, y + Math.sin(angle) * 24, 4, 3, "#fff7ce");
    }
  }
  function paint(g: G, title: string, transition: boolean, won: boolean, reduced: boolean) {
    g.fillStyle = sky[stage];
    g.fillRect(0, 0, 720, 1000);
    const hue = water[stage];
    for (let i = 0; i < 8; i++) {
      const x = 43 + i * 92;
      oval(g, x, 683, 74, 382, "#16304c77");
      oval(g, x - 14, 519, 28, 246, "#52679b36");
      line(g, x - 23, 412, x - 23, 830, "#8bc1e921", 5);
    }
    for (let i = 0; i < 30; i++) {
      const x = (i * 109 + (reduced ? 0 : time * (stage + 1) * 9)) % 720;
      const y = 281 + i * 31 % 548;
      oval(g, x, y, 2 + i % 4, 3 + i % 3, "#bfdfff66");
    }
    if (stage === 2 || stage === 1) {
      const x = stage === 2 ? 360 : 355, y = stage === 2 ? 336 : 396;
      const charged = !doorOpen && (warn <= warningLength || current > 0);
      const aspect = Math.min(1, g.canvas.height * 720 / Math.max(1, g.canvas.width * 1000));
      g.save();
      g.translate(x, 0);
      g.scale(aspect, 1);
      g.translate(-x, 0);
      queen(g, x, y + (reduced ? 0 : Math.sin(time * 3) * 7), reduced ? 0 : Math.sin(time * 4.8), charged, doorOpen);
      g.restore();
      if (charged) line(g, x, y + 55, lane, floodLine[stage] - 15, "#ffbdbe4f", current > 0 ? 9 : 4);
    }
    for (const [left, right, y] of shelves[stage]) ledge(g, left, y, right);
    ledge(g, 12, floor, 708);
    if (!doorOpen && (current > 0 || warn <= warningLength)) {
      const reach = radius(), start = floodLine[stage], height = floor - start;
      g.fillStyle = current > 0 ? "#f4708881" : "#f4708833";
      g.fillRect(lane - reach, start, reach * 2, height);
      line(g, lane - reach, start, lane - reach, floor, "#ffc3a4", 3);
      line(g, lane + reach, start, lane + reach, floor, "#ffc3a4", 3);
      label(g, "¡CORRIENTE!", clamp(lane, 93, 627), start - 21, 18, "#ffe9ba");
      for (let i = 0; i < 7; i++) {
        const y = 842 - (i * 46 + (reduced ? 0 : time * (current > 0 ? 228 : 43))) % (height - 29);
        line(g, lane - reach + 12, y, lane + reach - 12, y - 15, "#ffb67b91", current > 0 ? 7 : 3);
      }
    }
    if (moonReady) {
      const x = moonX(), y = moonY + 16;
      swirls(g, x, y, "#ffe6a2", reduced);
      oval(g, x, y, 13, 16, "#ffcb72");
      oval(g, x + 6, y - 5, 11, 12, "#273d6a");
      label(g, "LUNA", x, y + 43, 19, "#fff3b7");
    }
    if (doorOpen) {
      slab(g, 316, exitHeight - 93, 88, 94, "#222651", 26);
      slab(g, 325, exitHeight - 86, 70, 86, "#5dc6c5", 24);
      slab(g, 337, exitHeight - 75, 46, 74, "#233556", 16);
      label(g, "SALIDA", 360, exitHeight - 112, 24, "#ffe8ab");
      if (!reduced) ring(g, 360, exitHeight - 45, 47 + Math.sin(time * 6) * 5, "#a9ffdd82");
      const x = tide.x, y = tide.y;
      oval(g, x, y, 36, 28, "#ff96ad70");
      oval(g, x - 9, y - 4, 24, 20, "#58264fcc");
      oval(g, x - 12, y - 8, 8, 4, "#ffeaae");
      oval(g, x + 12, y - 8, 8, 4, "#ffeaae");
      if (!reduced) for (let i = 1; i <= 5; i++) {
        const offset = 14 * i;
        oval(g, x + Math.sin(time * 7 + i) * offset * .42, y + offset, 23 - i * 3, 6, "#ffd2ca58");
      }
    } else {
      for (let i = 0; i < targets().length; i++) {
        const [x, y] = targets()[i], active = i === lit;
        if (stage === 1) {
          for (let j = 0; j < 5; j++) ring(g, x, 317 + 24 * j, 11, i < lit ? "#645a7c" : "#cab7ee");
        }
        if (nacre) {
          const shellW = active && stage === 0 ? 222 : 147;
          g.drawImage(nacre, x - shellW / 2, y - 95 + (active && !reduced ? Math.sin(time * 5) * 3 : 0), shellW, 120);
        }
        oval(g, x, y, active ? 29 : 21, active ? 25 : 16,
          i < lit ? "#566588" : active && shutter() ? "#fbefad" : "#dc8eb4");
        if (active && shutter()) {
          oval(g, x - 8, y - 9, 9, 5, "#ffffff");
          ring(g, x, y, 38, "#fdffbf", .94);
        } else if (active) {
          line(g, x - 32, y - 20, x + 33, y + 17, "#382653", 8);
          line(g, x + 32, y - 20, x - 33, y + 17, "#382653", 8);
        }
        if (recoil > 0 && i === lit - 1) ring(g, x, y, 38 + (1 - recoil) * 70, "#e7ffedb9", recoil);
      }
    }
    for (let i = 0; i < swimmers.length; i++) {
      const a = swimmers[i];
      if (a.state === 2) continue;
      if (a.state === 1) swirls(g, a.x, a.y, a.age > 3.3 ? "#ffbc89" : hue, reduced);
      else {
        oval(g, a.x, a.y, 25, 19, "#352d5c");
        oval(g, a.x - 16, a.y + 8, 16, 7, "#915ca9");
        oval(g, a.x + 16, a.y + 8, 16, 7, "#915ca9");
        oval(g, a.x, a.y - 4, 19, 15, "#d198c9");
        oval(g, a.x - 7, a.y - 8, 3, 5, "#2b2148");
        oval(g, a.x + 7, a.y - 8, 3, 5, "#2b2148");
      }
      if (ready()) card(g, words[i === correct ? wordIndex : decoy], "w2p",
        clamp(a.x, 47, 672), a.y - 46, 52, +(i === correct && time < hintUntil));
    }
    if (bullet.ttl > 0) swirls(g, bullet.x, bullet.y, "#b3f9ef", reduced);
    if (volley.ttl > 0) {
      line(g, volley.px, volley.py, volley.x, volley.y, "#fff89d", 22);
      oval(g, volley.x, volley.y, 23, 23, "#fff3b696");
      oval(g, volley.x, volley.y, 11, 11, "#ffffff");
    }
    runner(g, player.x, player.y, player.vx ? time : 0, "#6be6d2");
    if (armor) ring(g, player.x, player.y - 42, 42, "#fff3a1", .88);
    glass(g, 13, 172, 694, 99, "#141c43e5", 12);
    label(g, title, 360, 192, 28, "#fff2ca");
    const task = won ? "LAGUNA LIBRE" : doorOpen ? "Outrun the tide. Bounce up to the exit."
      : stage === 1 && !bounced ? "Jump onto the moon bubble"
        : volley.ttl > 0 ? "Watch the pearl gate" : "Trap, chase, then burst the called prisoner";
    label(g, task, 360, 223, 21, hue);
    label(g, "PERLAS " + lit + " / " + targets().length + (armor ? "   ◆" : ""), 360, 250, 18, "#ffeab7");
    if (!doorOpen && ready() && (!heard || time - playedAt >= 2.35 || hintUntil > time))
      label(g, word(), 360, 288, 20, "#fff4d3");
    for (let i = 0; i < buttons.length; i++) {
      glass(g, 7 + 142 * i, 898, 135, 77, i === 4 ? "#365b76da" : "#33396cbf", 15);
      label(g, buttons[i], 74 + i * 142, 936, i === 4 ? 22 : 37, "#f4faff");
    }
    if (transition) {
      slab(g, 27, 393, 666, 82, "#17203de9", 16);
      label(g, pearlOrders[stage], 360, 433, 21, "#fff1ca");
    }
  }

  return {
    reset, step, guide, paint, down, up, dir, listen, cancel, word, mark: () => point, act: useBubble,
    hint() { hintUntil = time + 3.2; c.hintOn = c.assisted = true; },
    carry(newKit?: LagoonKit) { kit = newKit; },
    takeCall() { const pending = announced; announced = false; return pending; },
    version: () => order,
    acknowledge(token: number) { if (token === order) { heard = true; playedAt = time; } },
    caption(token: number) { if (token === order) calledAt = time - 1.4; },
    remember: bank.remember,
    gap: () => doorOpen ? "Salida" : "Perlas " + lit + "/" + targets().length,
    debug: () => ({ stage, time, lit, armor, moonReady, bounced, doorOpen, warning: warn, current, lane,
      shutter: shutter(), word: word(), ready: ready(), heard, player: { ...player },
      bullet: { ...bullet }, volley: { ...volley }, swimmers: swimmers.map(a => ({ ...a })),
      catches, bursts, blocks, lifts, injuries, target: target(), tide: { ...tide }, correct, stick, trigger, done }),
  };
}
