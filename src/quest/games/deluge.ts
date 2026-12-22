import { clamp } from "../draw";
import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";
import { wordCards } from "./wordCards";

export const delugeOrders = [
  "Cast at the called gem to freeze the tide. Walk up an arc and jump to the ledges.",
  "Reach the gem shelf, then collapse a charged arc onto the moving sluice.",
  "Free three sluices with named gems and falling arcs. Race the flood to the summit.",
] as const;

export type PrismKit = { freeze: number; streak: number; spring: boolean };
type Outcome = "none" | "wrong" | "hurt" | "guard" | "freeze" | "break" | "miss" | "strike";
type Bridge = { x: number; h: number; span: number; rise: number; life: number; fall: number; previous: number; powered: boolean };
const tiers = [
  [[66, 654, 0], [252, 646, 171], [67, 438, 349], [246, 645, 532], [96, 544, 714]],
  [[68, 653, 0], [63, 453, 171], [262, 648, 346], [114, 497, 523], [254, 639, 705]],
  [[64, 656, 0], [231, 651, 163], [71, 484, 339], [241, 651, 511], [102, 465, 687], [258, 657, 874], [151, 544, 1058]],
] as const;
const pads: readonly (Dir | "cast")[] = ["left", "right", "down", "up", "cast"];
const signs = ["←", "→", "↓", "↑", "ARCO"] as const;
const hued = ["#83f3ed", "#c7a8ff", "#ffcc88"] as const;
const walls = ["#142f56", "#253052", "#272142"] as const;
const radius = 65, notice = 1.17, cameraLine = 741;
const surface = (a: Bridge, x: number) => {
  const f = (x - a.x) / a.span;
  return f < 0 || f > 1 ? -Infinity : a.h - a.fall + a.rise * Math.sin(Math.PI * f);
};

function label(g: G, value: string, x: number, y: number, size: number, tint: string) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = tint;
  g.fillText(value, x, y, 671);
}

function gateSprite() {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 150;
  const g = canvas.getContext("2d");
  if (!g) return;
  const brass = g.createLinearGradient(34, 6, 158, 149);
  brass.addColorStop(0, "#ffe8a6");
  brass.addColorStop(.30, "#c9a9b8");
  brass.addColorStop(.70, "#79608b");
  brass.addColorStop(1, "#312745");
  g.fillStyle = brass;
  g.strokeStyle = "#edd7bc";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(110, 5);
  g.lineTo(143, 17);
  g.lineTo(189, 38);
  g.lineTo(204, 65);
  g.lineTo(214, 103);
  g.lineTo(170, 118);
  g.lineTo(146, 145);
  g.lineTo(74, 145);
  g.lineTo(48, 119);
  g.lineTo(6, 103);
  g.lineTo(15, 66);
  g.lineTo(34, 38);
  g.lineTo(77, 15);
  g.closePath();
  g.fill();
  g.stroke();
  oval(g, 110, 79, 62, 34, "#40324c");
  oval(g, 110, 80, 50, 27, "#b47794");
  oval(g, 110, 80, 41, 19, "#291f3e");
  for (let i = 0; i < 5; i++) {
    const x = 63 + i * 24;
    oval(g, x, 37 + Math.abs(i - 2) * 5, 5, 5, "#ffedbe");
    line(g, x, 114, x, 133 - Math.abs(i - 2) * 4, "#432f57", 5);
  }
  return canvas;
}

export function deluge(c: GameCtx) {
  const bank = arenaWords(c), words: Word[] = [], card = wordCards(c), gate = gateSprite();
  const arcs: Bridge[] = Array.from({ length: 5 }, () => ({
    x: 0, h: 0, span: 280, rise: 118, life: 0, fall: 0, previous: 0, powered: false,
  }));
  const hero = { x: 360, h: 0, vx: 0, vy: 0, face: 1, deck: 0, arc: -1 };
  const mark = { x: 360, y: cameraLine };
  let kit: PrismKit | undefined;
  let phase = 0, time = 0, stageIndex = 0, shutters = 0, high = 0, freeze = 0, passage = 0, sea = -190;
  let camera = 0, carriedSpring = false, guard = false, safe = 0, cooldown = 0, recoil = 0;
  let slots = 0, jump = 0, axis = 0, moveFor = 0, aimed = -1, stick = -1, action = -1;
  let anchorX = 0, anchorY = 0, warned = 0, burst = 0, column = 0, beat = 0, evade = -1;
  let wordIndex = 0, falseIndex = 1, correct = 0, announced = false, heard = false, cue = 0, playedAt = 0, order = 0;
  let hintUntil = 0, charged = false, ridden = false, escaped = false, done = false;
  let raises = 0, drops = 0, floats = 0, impacts = 0, misses = 0, damages = 0;

  const decks = () => tiers[phase];
  const lip = () => decks().length - 1;
  const gemDeck = () => phase === 0 ? 0 : phase === 1 ? 2 : Math.min(3, shutters + 1);
  const goalLocks = () => phase === 2 ? 3 : phase === 1 ? 1 : 0;
  const gateHeight = () => decks()[gemDeck()][2] - 42;
  const gateX = (when = time) => {
    const [left, right] = decks()[gemDeck()];
    return (left + right) / 2 + (phase === 2 ? 91 : 83) * Math.sin(when * (phase === 2 ? 1.98 + shutters * .31 : 1.56) + shutters);
  };
  const shieldOpen = (when = time) => phase !== 2 || shutters < 2 || (when + shutters * .59) % 3.55 > 1.16;
  const word = () => words[wordIndex].es;
  const y = (h: number) => cameraLine + camera - h;
  const canRead = () => heard && time - playedAt >= .34 || time - cue >= 1.35;
  const gemX = (slot: number) => {
    const [left, right] = decks()[gemDeck()];
    return slot ? right - 49 : left + 49;
  };
  const locked = (deck: number) => phase === 0 ? !charged && deck > 0
    : deck > gemDeck() && shutters < goalLocks();
  const summitX = () => (decks()[lip()][0] + decks()[lip()][1]) / 2;
  const submerged = (height: number) => height < sea - 19;
  function point(x: number, h: number) { mark.x = x; mark.y = y(h); }
  function announce(next: boolean) {
    if (next) {
      const cycle = stageIndex - phase + shutters;
      const n = bank.deal(words, Math.max(0, cycle));
      wordIndex = phase % n;
      falseIndex = (wordIndex + 1) % n;
      correct = shutters % 2;
      const id = words[wordIndex].id;
      for (let i = 0; i < id.length; i++) correct ^= id.charCodeAt(i) & 1;
    }
    order++;
    announced = true;
    heard = false;
    cue = time;
    c.setPrompt({ say: word(), sub: "Encuentra la gema" });
  }
  function cancel() {
    axis = moveFor = jump = 0;
    aimed = stick = action = -1;
  }
  function place(deck: number, fresh: boolean) {
    const [left, right, h] = decks()[deck];
    hero.x = (left + right) / 2;
    hero.h = h;
    hero.vx = hero.vy = 0;
    hero.face = 1;
    hero.deck = deck;
    hero.arc = -1;
    for (const a of arcs) a.life = 0;
    if (fresh) camera = h;
  }
  function reset(stage: number, index: number, earned: boolean) {
    phase = stage;
    stageIndex = index;
    time = shutters = high = passage = recoil = beat = burst = cooldown = 0;
    evade = -1;
    freeze = stage === 0 ? Math.min(2.8, kit?.freeze ?? 0) : 0;
    sea = -192;
    warned = stage === 0 ? 6.9 : stage === 1 ? 6.4 : 5.55;
    safe = 2.95;
    charged = ridden = escaped = done = false;
    cancel();
    inputEvent = "none";
    if (!stage) {
      guard = earned || (kit?.streak ?? 0) > 2;
      carriedSpring = !!kit?.spring;
      if (carriedSpring) freeze = Math.max(1.85, freeze);
    }
    place(0, true);
    announce(true);
  }
  function select(slot: number): Outcome {
    if (charged || hero.deck !== gemDeck() || !canRead()) return "none";
    point(gemX(slot), decks()[gemDeck()][2] + 75);
    aimed = -1;
    if (slot !== correct) {
      damages++;
      axis = moveFor = 0;
      cooldown = .36;
      safe = Math.max(safe, 2.1);
      freeze = Math.max(freeze, 2.25);
      announce(false);
      return "wrong";
    }
    charged = true;
    freeze = Math.max(freeze, phase === 0 ? 7 : phase === 1 ? 6.5 : 6.0);
    sea = Math.min(sea - 65, hero.h - 138);
    safe = Math.max(safe, .8);
    floatEffect();
    return "freeze";
  }
  function floatEffect() { floats++; recoil = .43; }
  function aimSlot() {
    if (hero.deck !== gemDeck() || charged || !canRead()) return -1;
    const dx = (gemX(0) - hero.x) * hero.face, right = (gemX(1) - hero.x) * hero.face;
    if (dx >= 26 && dx < 191 && (right <= 0 || dx < right)) return 0;
    return right >= 26 && right < 191 ? 1 : -1;
  }
  function castBridge() {
    if (cooldown > 0 || hero.deck < 0 && hero.arc < 0 || done) return;
    const i = slots++ % arcs.length, a = arcs[i];
    a.x = hero.x;
    a.h = hero.h;
    a.span = hero.face * (charged ? 310 : 283);
    a.rise = charged ? 131 : 110;
    a.life = 6.7;
    a.fall = a.previous = 0;
    a.powered = charged;
    hero.arc = i;
    hero.deck = -1;
    hero.vx *= .28;
    hero.vy = 0;
    cooldown = .29;
    raises++;
    c.sfx("pop");
  }
  let inputEvent: Outcome = "none";
  function act() {
    if (cooldown > 0 || done || inputEvent !== "none") return;
    const slot = aimSlot();
    if (slot >= 0) {
      inputEvent = select(slot);
      return;
    }
    aimed = -1;
    castBridge();
  }
  function collapse() {
    aimed = -1;
    for (const a of arcs) if (a.life > 0 && !a.fall) {
      a.fall = .001;
      drops++;
    }
    if (hero.arc >= 0) hero.arc = -1;
    c.sfx("flip");
  }
  function dir(key: Dir) {
    aimed = -1;
    if (key === "up") jump = .22;
    else if (key === "down") collapse();
    else {
      axis = key === "left" ? -1 : 1;
      moveFor = .22;
      hero.face = axis;
    }
  }
  function toward(x: number, tolerance = 11) {
    const offset = x - hero.x - hero.vx * .056;
    axis = Math.abs(offset) < tolerance ? 0 : clamp(offset / 64, -1, 1);
    moveFor = .28;
  }
  function motion(dt: number) {
    if (aimed >= 0) {
      if (charged || hero.deck !== gemDeck()) aimed = -1;
      else {
        const x = gemX(aimed), side = aimed ? -1 : 1;
        const stop = x + side * 87;
        toward(stop, 12);
        if (Math.abs(hero.x - stop) < 21) {
          const chosen = aimed;
          hero.face = chosen ? 1 : -1;
          if (canRead() && cooldown <= 0) inputEvent = select(chosen);
        }
      }
    }
    const keys = Number(c.held("right")) - Number(c.held("left"));
    const d = keys || (moveFor > 0 || stick >= 0 ? axis : 0);
    if (d) hero.face = d < 0 ? -1 : 1;
    hero.vx += (d * 271 - hero.vx) * Math.min(1, dt * (hero.deck >= 0 || hero.arc >= 0 ? 22 : 12));
    hero.x = clamp(hero.x + hero.vx * dt, 25, 695);
    if (jump > 0 && (hero.deck >= 0 || hero.arc >= 0)) {
      hero.vy = hero.arc >= 0 ? 625 + (carriedSpring ? 29 : 0) : 417;
      hero.deck = hero.arc = -1;
      jump = 0;
      c.sfx("jump");
    }
    if (hero.arc >= 0) {
      const a = arcs[hero.arc], h = Math.abs(hero.x - a.x) < 8 ? a.h : surface(a, hero.x);
      if (!a.fall && a.life > 0 && Number.isFinite(h)) {
        hero.h = h;
        if (a.powered && h > a.h + 65) ridden = true;
        return;
      }
      hero.arc = -1;
    }
    if (hero.deck >= 0) {
      const [l, r] = decks()[hero.deck];
      if (hero.x >= l && hero.x <= r) return;
      hero.deck = -1;
    }
    const before = hero.h;
    hero.vy -= 1450 * dt;
    hero.h += hero.vy * dt;
    if (hero.vy > 0) return;
    for (let i = decks().length - 1; i >= 0; i--) {
      const [l, r, h] = decks()[i];
      if (locked(i) || hero.x < l || hero.x > r || before < h || hero.h > h) continue;
      hero.h = h;
      hero.vy = 0;
      hero.deck = i;
      if (i > high) {
        high = i;
        safe = Math.max(.78, safe);
        if (phase === 2 && escaped) {
          const [left, right] = decks()[i];
          c.fx.burst((left + right) * .5, y(h), "#a1fff2", 43);
          c.sfx("good");
        }
      }
      return;
    }
    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i];
      if (a.life <= 0 || a.fall) continue;
      const h = surface(a, hero.x);
      if (Number.isFinite(h) && before >= h - 3 && hero.h <= h) {
        hero.h = h;
        hero.arc = i;
        hero.vy = 0;
        return;
      }
    }
  }
  function breakGate(): Outcome {
    shutters++;
    impacts++;
    recoil = .7;
    freeze = Math.max(phase === 2 ? 3.7 : 4.3, freeze);
    safe = Math.max(safe, 1.5);
    sea = Math.min(sea - 90, hero.h - 190);
    if (phase === 2 && shutters < goalLocks()) {
      charged = false;
      announce(true);
    }
    if (shutters === goalLocks()) {
      escaped = true;
      passage = phase === 2 ? 3.3 : 0;
      burst = 0;
      warned = phase === 2 ? 3.95 : 4.6;
      if (phase === 2) guard = true;
    }
    return "break";
  }
  function sink(dt: number): Outcome {
    for (const a of arcs) if (a.life > 0) {
      a.life -= dt;
      if (a.life <= 0) continue;
      if (!a.fall) continue;
      a.previous = a.fall;
      a.fall += dt * 450;
      if (!phase || !charged || !a.powered || shutters >= goalLocks()) continue;
      const x = gateX(), h = gateHeight(), contact = surface(a, x);
      if (!Number.isFinite(contact) || contact > h || contact + a.fall - a.previous < h - 3) continue;
      point(x, h);
      a.powered = false;
      if (shieldOpen()) return breakGate();
      misses++;
      return "miss";
    }
    return "none";
  }
  function hit(pressure: boolean): Outcome {
    if (safe > 0 || done) return "none";
    point(hero.x, hero.h + 36);
    if (pressure && guard) {
      guard = false;
      safe = 1.6;
      return "guard";
    }
    damages++;
    place(high, false);
    sea = hero.h - 192;
    safe = 2.8;
    freeze = Math.max(freeze, 1.25);
    cancel();
    return "hurt";
  }
  function step(dt: number): Outcome {
    if (done) return "none";
    time += dt;
    safe -= dt; moveFor -= dt; cooldown -= dt; jump -= dt; freeze -= dt; recoil -= dt; passage -= dt;
    const before = warned;
    warned -= dt;
    burst -= dt;
    if (warned <= notice && before > notice) {
      column = clamp(hero.x + (phase === 2 && beat % 3 === 2 ? hero.face * 72 : 0), 57, 663);
      c.sfx("tick");
    }
    if (warned <= 0) {
      beat++;
      burst = phase === 0 ? .53 : .76;
      warned = phase === 2 ? 3.25 : phase === 1 ? 4.27 : 5.38;
    }
    if (freeze <= 0 && passage <= 0) sea += dt * (escaped && phase === 2 ? 108 : phase === 2 ? 68 : phase === 1 ? 58 : 47);
    motion(dt);
    camera += clamp(hero.h - camera, -625 * dt, 625 * dt);
    if (inputEvent !== "none") {
      const e = inputEvent;
      inputEvent = "none";
      return e;
    }
    if (submerged(hero.h) || burst > 0 && Math.abs(hero.x - column) < radius &&
      Math.abs(hero.h - camera) < 325) {
      const e = hit(!submerged(hero.h));
      if (e !== "none") return e;
    }
    const impact = sink(dt);
    if (impact !== "none") return impact;
    if (hero.deck === lip() && Math.abs(hero.x - summitX()) < 39 &&
        (phase === 0 ? charged && ridden : escaped)) {
      point(hero.x, hero.h + 54);
      done = true;
      return "strike";
    }
    return "none";
  }

  function guide() {
    if (done) return;
    const deck = hero.deck >= 0 ? hero.deck : high;
    const [left, right, h] = decks()[deck];
    const inundating = burst > 0 || warned < notice;
    if (!inundating) evade = -1;
    if (inundating && safe <= (burst > 0 ? burst : warned + .76)) {
      const approach = hero.x + hero.vx * .16;
      if (evade < 0 && Math.abs(approach - column) < radius + 83) {
        const exit = column - left > right - column ? column - radius - 36 : column + radius + 36;
        evade = clamp(exit, left + 16, right - 16);
      }
      if (evade >= 0) {
        aimed = -1;
        toward(evade);
        return;
      }
    }
    if (!charged && hero.deck === gemDeck() && (phase === 0 || shutters < goalLocks())) {
      if (aimed < 0) aimed = correct;
      return;
    }
    const attacking = phase > 0 && charged && shutters < goalLocks() &&
      (hero.deck === gemDeck() || hero.arc >= 0 && high === gemDeck());
    if (attacking) {
      if (hero.arc >= 0) {
        const a = arcs[hero.arc];
        const low = Math.min(a.x, a.x + a.span), top = Math.max(a.x, a.x + a.span);
        const forecast = gateX(time + .29);
        if (forecast > low + 12 && forecast < top - 12 && shieldOpen(time + .29)) collapse();
        axis = moveFor = 0;
        return;
      }
      if (arcs.some(a => a.life > 0 && a.powered && a.fall > 0 && a.fall < 190)) return;
      const side = (phase + shutters) % 2 ? -1 : 1;
      const near = side > 0 ? left + 53 : right - 53;
      toward(near, 13);
      if (Math.abs(hero.x - near) < 26 && cooldown <= 0) {
        hero.face = side;
        axis = moveFor = 0;
        castBridge();
      }
      return;
    }
    if (hero.deck === lip()) { toward(summitX()); return; }
    const above = Math.min(lip(), deck + 1);
    const next = decks()[above], center = (next[0] + next[1]) / 2;
    if (hero.deck >= 0 && !locked(above)) {
      const preferred = hero.x < center ? 1 : -1;
      const low = next[0] + 32, top = next[1] - 32;
      const near = hero.x + preferred * 110;
      if (near >= low && near <= top) {
        hero.face = preferred;
        axis = moveFor = 0;
        castBridge();
      } else {
        const other = hero.x - preferred * 110;
        if (other >= low && other <= top) {
          hero.face = -preferred;
          axis = moveFor = 0;
          castBridge();
        } else toward(clamp(center, left + 18, right - 18), 12);
      }
      return;
    }
    if (hero.arc >= 0) {
      const a = arcs[hero.arc], sign = Math.sign(a.span);
      const f = (hero.x - a.x) / a.span;
      if (f > .33 && hero.h > h + 78) {
        jump = .19;
        toward(center);
      } else toward(a.x + sign * 122);
      return;
    }
    const target = locked(above) || hero.h < h - 12 ? (left + right) / 2 : center;
    toward(target, 12);
  }

  function down(p: Pt) {
    if (p.y >= 892) {
      const button = pads[Math.min(4, Math.floor(p.x / 144))];
      if (button === "cast") act();
      else {
        dir(button);
        if (button === "left" || button === "right") moveFor = 999;
      }
      return;
    }
    if (p.y < 274) return;
    const row = gemDeck();
    if (!charged && hero.deck === row && canRead() &&
        Math.abs(p.y - y(decks()[row][2] + 87)) < 51) {
      for (let i = 0; i < 2; i++) if (Math.abs(gemX(i) - p.x) < 61) {
        aimed = i;
        return;
      }
    }
    dir(p.x < hero.x ? "left" : "right");
    moveFor = 999;
  }
  function up() { if (stick < 0) axis = moveFor = 0; }
  function listen(canvas: HTMLCanvasElement | undefined, live: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const events = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    function touch(event: TouchEvent) {
      if (!live() && stick < 0 && action < 0) return;
      const r = surface.getBoundingClientRect();
      for (let i = 0; i < event.changedTouches.length; i++) {
        const t = event.changedTouches[i], id = t.identifier;
        const x = (t.clientX - r.left) * 720 / r.width, py = (t.clientY - r.top) * 1000 / r.height;
        if (event.type === "touchstart" && live() && py >= 274) {
          if (py >= 892 && x >= 576) {
            if (action < 0) { action = id; act(); }
          } else if (stick < 0) {
            stick = id;
            anchorX = x;
            anchorY = py;
            down({ x, y: py });
          } else if (py >= 892 && x >= 288) dir(x < 432 ? "down" : "up");
        } else if (event.type === "touchmove" && id === stick) {
          const dx = x - anchorX, dy = py - anchorY;
          if (Math.abs(dy) > 43 && Math.abs(dy) > Math.abs(dx)) {
            dir(dy < 0 ? "up" : "down");
            anchorY = py;
          } else if (Math.abs(dx) > 28) dir(dx < 0 ? "left" : "right");
        } else if (event.type === "touchend" || event.type === "touchcancel") {
          if (id === stick) { stick = -1; axis = moveFor = 0; }
          if (id === action) action = -1;
        }
      }
      if (event.cancelable) event.preventDefault();
    }
    for (const name of events) surface.addEventListener(name, touch, { capture: true, passive: false });
    return () => {
      for (const name of events) surface.removeEventListener(name, touch, true);
      cancel();
    };
  }

  function drawArc(g: G, a: Bridge, reduced: boolean) {
    if (a.life <= 0) return;
    const base = y(a.h - a.fall), stripe = a.powered ? "#faffbb" : "#8fbedf";
    g.save();
    if (a.fall > 0) g.globalAlpha = Math.max(.18, Math.min(1, 1.25 - a.fall / 400));
    g.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = i === 0 ? "#4a437c" : i === 1 ? "#b080c9" : stripe;
      g.lineWidth = i === 0 ? 25 : i === 1 ? 15 : 6;
      g.beginPath();
      for (let s = 0; s <= 16; s++) {
        const f = s / 16, x = a.x + a.span * f, p = base - Math.sin(Math.PI * f) * a.rise;
        if (!s) g.moveTo(x, p);
        else g.lineTo(x, p);
      }
      g.stroke();
    }
    if (!reduced && a.powered) for (let i = 0; i < 4; i++) {
      const f = (time * .63 + i / 4) % 1;
      oval(g, a.x + a.span * f, base - Math.sin(Math.PI * f) * a.rise, 6, 5, "#fff4bc");
    }
    g.restore();
  }
  function shells(g: G, x: number, yy: number, open: boolean, reduced: boolean) {
    const halo = open ? "#ffe299" : "#c67de3";
    const scale = Math.min(1, g.canvas.height * 720 / Math.max(1, g.canvas.width * 1000));
    g.save();
    g.translate(x, yy);
    g.scale(scale, 1);
    for (let side = -1; side <= 1; side += 2) {
      const lift = reduced ? 0 : Math.sin(time * 8 + side) * (open ? 11 : 22);
      line(g, side * 38, -23, side * 95, -29 + lift, "#5d467e", 22);
      line(g, side * 38, -25, side * 94, -34 + lift, "#d4a8ca", 9);
      line(g, side * 91, -31 + lift, side * 131, -60 + lift, "#b070a3", 13);
      oval(g, side * 126, -55 + lift, 18, 14, "#ffc5ae");
    }
    if (gate) g.drawImage(gate, -110, -81);
    oval(g, 0, 0, open ? 31 : 19, open ? 18 : 8, halo);
    oval(g, 0, 0, open ? 11 : 7, open ? 15 : 5, "#302047");
    if (open) ring(g, 0, 0, 44, "#fff0b9");
    if (recoil > 0) ring(g, 0, 0, 38 + (1 - recoil) * 72, "#f7f9ddaa", recoil);
    g.restore();
  }
  function paint(g: G, title: string, transition: boolean, won: boolean, reduced: boolean) {
    const hue = hued[phase];
    g.fillStyle = walls[phase];
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < 9; i++) {
      const x = 24 + 87 * i, p = 300 + ((i * 109 + camera * .45) % 630);
      oval(g, x, p, 45, 172, "#263959");
      line(g, x - 21, p - 120, x - 21, p + 129, "#cadcff28", 6);
      line(g, x - 31, p - 103, x + 23, p - 127, "#ffd8b74a", 5);
      if (!reduced) oval(g, x + 13, 300 + ((i * 117 + time * 21 + camera * .2) % 535), 3, 6, "#aff5ff8a");
    }
    const waterY = y(sea);
    g.fillStyle = freeze > 0 ? "#4186aecb" : "#365db6cd";
    g.fillRect(0, clamp(waterY, 264, 1000), 720, Math.max(0, 1000 - clamp(waterY, 264, 1000)));
    if (waterY > 264 && waterY < 995) for (let i = 0; i < 21; i++)
      oval(g, 18 + i * 34, waterY + (reduced ? 0 : Math.sin(time * 6 + i * .8) * 5), 24, 8,
        freeze > 0 ? "#befdff" : "#82c6ee");
    for (let i = 0; i < decks().length; i++) {
      const [l, r, h] = decks()[i], p = y(h);
      if (p < 273 || p > 884) continue;
      slab(g, l, p, r - l, 24, locked(i) ? "#3a304e" : "#395474", 7);
      line(g, l + 6, p + 3, r - 6, p + 3, locked(i) ? "#db8da0" : hue, 5);
      if (locked(i)) {
        for (let j = l + 15; j < r - 20; j += 27)
          line(g, j, p + 17, j + 10, p + 8, "#b87490", 4);
      } else {
        for (let j = l + 24; j < r - 14; j += 58)
          oval(g, j, p + 13, 4, 3, "#d8e5f770");
      }
    }
    const portal = y(decks()[lip()][2]);
    if (portal > 345 && portal < 862) {
      const x = summitX(), tint = phase ? escaped ? "#abffc7" : "#815e94" : charged && ridden ? "#abffc7" : "#815e94";
      slab(g, x - 46, portal - 109, 92, 113, "#1b304e", 28);
      slab(g, x - 35, portal - 99, 70, 99, tint, 26);
      slab(g, x - 24, portal - 87, 48, 87, "#2d3854", 16);
      label(g, "CUMBRE", x, portal - 125, 23, tint);
    }
    if (phase && shutters < goalLocks()) {
      const h = gateHeight(), gateY = y(h), x = gateX();
      if (gateY >= 312 && gateY <= 887) shells(g, x, gateY, shieldOpen(), reduced);
    } else if (!phase) {
      const lt = y(decks()[Math.min(2, high + 1)][2]) - 62;
      if (lt > 331 && lt < 700) {
        const x = 360 + (reduced ? 0 : Math.cos(time * 1.8) * 164);
        shells(g, x, lt, true, reduced);
      }
    }
    for (const a of arcs) drawArc(g, a, reduced);
    if (warned <= notice || burst > 0) {
      g.fillStyle = burst > 0 ? "#ef739b82" : "#ff799b38";
      g.fillRect(column - radius, 296, radius * 2, 579);
      line(g, column - radius, 296, column - radius, 875, "#ffadad", 3);
      line(g, column + radius, 296, column + radius, 875, "#ffadad", 3);
      label(g, "¡OLEADA!", clamp(column, 71, 649), 340, 20, "#ffe2b6");
      for (let i = 0; i < 10; i++) {
        const height = 357 + (i * 38 + (reduced ? 0 : time * (burst > 0 ? 355 : 51))) % 500;
        line(g, column - 43, height, column + 43, height + 21, "#ffc89baf", burst > 0 ? 9 : 4);
      }
    }
    if (!charged && canRead() && (phase === 0 || shutters < goalLocks())) {
      const height = y(decks()[gemDeck()][2] + 87);
      if (height > 288 && height < 848) for (let i = 0; i < 2; i++) {
        const x = gemX(i);
        ring(g, x, height, 36, aimed === i || i === correct && hintUntil > time ? "#fffbbc" : hue, .95);
        card(g, words[i === correct ? wordIndex : falseIndex], "w2p", x, height, 57,
          +(aimed === i || i === correct && hintUntil > time));
      }
    }
    runner(g, hero.x, y(hero.h), hero.vx ? time : 0, "#72dccf");
    if (guard || freeze > 0) ring(g, hero.x, y(hero.h) - 44, 42, freeze > 0 ? "#adfffc" : "#fff1ac", .86);
    glass(g, 14, 173, 692, 104, "#142540e9", 13);
    label(g, title, 360, 197, 28, "#fff1c6");
    const task = won ? "CUMBRE A SALVO" : escaped ? "Keep climbing to the summit"
      : !charged ? "Reach the called gem and cast"
        : phase ? "Cast above the sluice. Press Down to drop the arc" : "Walk up the arc and jump to the next ledge";
    label(g, task, 360, 229, 20, hue);
    label(g, (phase ? "COMPUERTAS " + shutters + "/" + goalLocks() : "ARCO") + "   ·   " +
      (freeze > 0 ? "HIELO " + Math.ceil(freeze) + " s" : "AGUA " + Math.max(0, Math.round((hero.h - sea) / 10)) + " m"),
    360, 253, 18, "#fff2bc");
    if (!charged && canRead() && (!heard || time - playedAt > 2.35 || hintUntil > time))
      label(g, word(), 360, 291, 21, "#f6f5e2");
    for (let i = 0; i < 5; i++) {
      glass(g, 7 + i * 142, 898, 135, 78, i === 4 ? "#2e6c89df" : "#334477bd", 15);
      label(g, signs[i], 74 + i * 142, 938, i === 4 ? 23 : 39, "#f7ffff");
    }
    if (transition) {
      slab(g, 22, 432, 676, 72, "#15223be9", 16);
      label(g, delugeOrders[phase], 360, 468, 21, "#ffe9b0");
    }
  }

  return {
    reset, step, guide, paint, down, up, dir, listen, cancel, act, word, mark: () => mark,
    hint() { hintUntil = time + 3.4; c.hintOn = c.assisted = true; },
    carry(loadout?: PrismKit) { kit = loadout; },
    takeCall() { const pending = announced; announced = false; return pending; },
    version: () => order,
    acknowledge(token: number) { if (token === order) { heard = true; playedAt = time; } },
    caption(token: number) { if (token === order) cue = time - 1.35; },
    remember: bank.remember,
    gap: () => phase ? "Compuertas " + shutters + "/" + goalLocks() : "Cumbre",
    debug: () => ({ phase, time, hero: { ...hero }, arcs: arcs.map(a => ({ ...a })), high, sea, freeze,
      camera, charged, ridden, escaped, gateX: gateX(), gateHeight: gateHeight(), shutter: shieldOpen(),
      deck: gemDeck(), words: [words[correct ? falseIndex : wordIndex].es, words[correct ? wordIndex : falseIndex].es],
      gem: [gemX(0), gemX(1)], word: word(), heard, correct, canRead: canRead(), raises, drops, floats,
      impacts, misses, damages, warning: warned, surge: burst, column, shutters, stick, action, done,
      summit: summitX(), safe, evade, aimed }),
  };
}
