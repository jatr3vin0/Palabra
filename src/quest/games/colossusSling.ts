import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const slingOrders = [
  "Pull the sling back and hit the named moving plate",
  "Break the named hinge and aim the next shot through the opening",
  "Charge at the named plate, bank through both clasps, then hit the crown",
] as const;

export const slingY = 826;
const wallL = 47, wallR = 673, floor = 916, gravity = 525, force = 6.9;
const amber = "#ffdfa0", mint = "#afffe2", red = "#ff8969";
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export function slingReflect(x: number) {
  const w = wallR - wallL, q = ((x - wallL) % (2 * w) + 2 * w) % (2 * w);
  return wallL + Math.min(q, 2 * w - q);
}
export function slingCrown(t: number) { return t % 3.9 < 2.58; }
export function slingPlate(phase: number, which: number, t: number) {
  return (which ? 521 : 199) + (43 + phase * 10) *
    Math.sin(t * (which ? 1.53 : -1.33) + phase * .97 + which * .62);
}
export function slingCore(phase: number, t: number) {
  return 360 + (phase === 2 ? 104 : 80) * Math.sin(t * (phase === 2 ? 1.34 : 1.67));
}
const plateY = (phase: number, i: number) => (i ? 589 : 633) - 9 * phase;
const coreY = (phase: number) => phase === 2 ? 524 : 549;

type Signal = "wait" | "wrong" | "spent" | "clang" | "hinge" | "strike";
export function colossusSling(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const cards: (HTMLCanvasElement | undefined)[] = [];
  const cache = new Map<string, HTMLCanvasElement>();
  const player: Pt = { x: 360, y: slingY }, impact: Pt = { x: 360, y: 620 };
  const release: Pt = { x: 360, y: slingY + 92 }, guidePull: Pt = { x: 360, y: slingY + 92 }, aim: Pt & { to?: Pt } = { x: 360, y: slingY };
  const orb = { x: 360, y: slingY, leg: 0, age: 0, vx: 0, vy: 0, origin: 360 };
  const trailX = new Float32Array(12), trailY = new Float32Array(12);
  let phase = 0, named = 0, slots = 2, version = 0, order = 0, stock = 4, pointer = false;
  let time = 0, target = 360, recoil = 0, hinge = 0, hitTimer = 0, course = 0, scatter = 0, hintFor = 0, clasps = 0;
  let live = false, bank = false, call = false, launched = false, shotCount = 0;
  let prompt = "";
  const word = () => words[named].es;
  const wind = () => (order % 2 ? 1 : -1) * (phase === 2 ? 59 : phase === 1 ? 42 : 0);
  const loaded = () => hinge > 0;
  const sealed = () => phase === 2 && clasps < 2;
  const weakX = (t: number) => sealed() ? (clasps === 0 ? 245 : 475) + 52 * Math.sin(t * 1.62 + clasps) : slingCore(phase, t);
  const weakY = () => sealed() ? 571 : coreY(phase);
  const fx = (radius: number, dx: number, dy: number, wide: boolean) =>
    Math.abs(dx) <= radius + (wide ? 7 : 0) && Math.abs(dy) <= 24 + (wide ? 5 : 0);

  function picture(w: Word) {
    const old = cache.get(w.id);
    if (old || typeof document === "undefined") return old;
    const card = document.createElement("canvas");
    card.width = 144;
    card.height = 89;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 72, 44, 61);
    cache.set(w.id, card);
    return card;
  }
  function announce() {
    version++;
    call = true;
    const text = word();
    prompt = "Piedra   ·   " + text;
    c.setPrompt({ say: text, es: text, en: "Strike the pictured plate named in Spanish" });
  }
  function reset(stage: number, index: number) {
    phase = stage;
    order = index;
    slots = Math.min(2, vocabulary.deal(words, Math.floor((index - 1) / 2)));
    named = index % slots;
    for (let i = 0; i < slots; i++) cards[i] = picture(words[i]);
    stock = 4;
    time = recoil = hinge = hitTimer = shotCount = scatter = clasps = hintFor = 0;
    live = bank = pointer = false;
    release.x = player.x;
    release.y = slingY + 92;
    announce();
  }
  function called() {
    if (!call) return false;
    call = false;
    return true;
  }

  function move(p: Pt) {
    if (!pointer) return;
    release.x = player.x + clamp(p.x - player.x, -145, 145);
    release.y = slingY + clamp(p.y - slingY, 0, 155);
  }
  function park(x: number) {
    if (pointer) return;
    target = clamp(x, 99, 621);
  }
  function down(p: Pt) {
    if (p.y < 765) return;
    if (p.y < 810 || live || Math.abs(p.x - player.x) >= 80) return park(p.x);
    if (recoil) return;
    pointer = true;
    move(p);
  }

  function launch() {
    if (!stock || live || recoil || release.y - slingY < 26) return;
    live = true;
    pointer = bank = false;
    shotCount++;
    stock--;
    launched = true;
    orb.origin = orb.x = player.x;
    orb.y = slingY;
    orb.vx = (player.x - release.x) * force;
    orb.vy = (slingY - release.y) * force;
    orb.age = orb.leg = course = 0;
    trailX.fill(orb.x);
    trailY.fill(orb.y);
  }
  function up(p: Pt) {
    if (!pointer) return;
    move(p);
    pointer = false;
    launch();
  }
  function cancel() { pointer = false; }
  function arrow(d: Dir) {
    if (live) {
      if (d === "left" || d === "right") park(target + (d === "left" ? -120 : 120));
      return;
    }
    if (d === "left" || d === "right") release.x = clamp(release.x + (d === "left" ? -15 : 15), player.x - 145, player.x + 145);
    else release.y = clamp(release.y + (d === "up" ? 14 : -14), slingY + 26, slingY + 155);
  }
  function evade(x: number) {
    aim.x = x;
    aim.y = 801;
    aim.to = undefined;
    return aim;
  }

  function next() {
    if (live || recoil || pointer || Math.abs(player.x - target) > 18) return;
    const from = player.x, lead = loaded();
    const y = lead ? weakY() : plateY(phase, named);
    let best = Infinity, vx = 0, vy = 0;
    for (let d = .43; d <= 1.63; d += .042) {
      const at = time + d;
      if (lead && d > hinge - .12) continue;
      if (lead && phase === 2 && !sealed() && !slingCrown(at)) continue;
      const x = lead ? weakX(at) : slingPlate(phase, named, at);
      for (let i = 0; i < (lead && phase === 2 ? 2 : 1); i++) {
        const end = lead && phase === 2 ? (i ? 2 * wallR : 2 * wallL) - x : x;
        const ax = (end - from - wind() * d * d * .5) / d;
        const ay = (y - slingY - gravity * d * d * .5) / d;
        if (Math.abs(ax) > 141 * force || -ay > 150 * force || -ay < 30 * force) continue;
        let score = d + .00009 * Math.abs(ax);
        if (!lead && slots > 1) {
          const badY = plateY(phase, 1 - named);
          for (let k = .12; k < d; k += .07) {
            const py = slingY + ay * k + gravity * k * k * .5;
            const px = slingReflect(from + ax * k + wind() * k * k * .5);
            if (fx(60, px - slingPlate(phase, 1 - named, time + k), py - badY, true)) score += 3;
          }
        }
        if (score < best) {
          best = score;
          vx = ax;
          vy = ay;
        }
      }
    }
    if (best === Infinity) return;
    aim.x = player.x;
    aim.y = slingY;
    guidePull.x = player.x - vx / force;
    guidePull.y = slingY - vy / force;
    aim.to = guidePull;
    return aim;
  }

  function hint() {
    const cue = next();
    if (!cue?.to) return;
    release.x = cue.to.x;
    release.y = cue.to.y;
    hintFor = 1.5;
  }

  function end(signal: Signal) {
    live = false;
    hitTimer = .46;
    impact.x = orb.x;
    impact.y = orb.y;
    recoil = signal === "wrong" ? .67 : .22;
    if (signal === "wrong") {
      stock = Math.max(stock, 1);
      announce();
    }
    if ((signal === "wait" || signal === "clang") && !stock) {
      stock = 3;
      hinge = 0;
      recoil = .89;
      announce();
      return "spent";
    }
    return signal;
  }

  function step(dt: number, wide: boolean): Signal {
    time += dt;
    recoil = Math.max(0, recoil - dt);
    hinge = Math.max(0, hinge - dt);
    hitTimer = Math.max(0, hitTimer - dt);
    scatter = Math.max(0, scatter - dt);
    hintFor = Math.max(0, hintFor - dt);
    if (!pointer) {
      const stride = clamp(target - player.x, -830 * dt, 830 * dt);
      player.x += stride;
      if (!live) release.x += stride;
    }
    if (!live) return "wait";
    orb.age += dt;
    const t = orb.age, raw = orb.origin + orb.vx * t + wind() * t * t * .5;
    orb.x = slingReflect(raw);
    orb.y = slingY + orb.vy * t + gravity * t * t * .5;
    const leg = Math.floor((raw - wallL) / (wallR - wallL));
    if (leg !== orb.leg) {
      orb.leg = leg;
      bank = true;
      scatter = .28;
      impact.x = orb.x;
      impact.y = orb.y;
    }
    trailX[course] = orb.x;
    trailY[course] = orb.y;
    course = (course + 1) % trailX.length;
    if (loaded()) {
      if (fx(57, orb.x - weakX(time), orb.y - weakY(), wide)) {
        if (phase === 2 && (!bank || (!sealed() && !slingCrown(time)))) return end("clang");
        if (sealed()) {
          clasps++;
          hinge = 5.3;
          stock = Math.min(4, stock + 1);
          return end("hinge");
        }
        return end("strike");
      }
    } else {
      for (let i = 0; i < slots; i++) {
        if (!fx(47, orb.x - slingPlate(phase, i, time), orb.y - plateY(phase, i), wide)) continue;
        if (i !== named) return end("wrong");
        if (phase === 0) return end("strike");
        hinge = phase === 1 ? 4.1 : 5.3;
        clasps = 0;
        stock = Math.min(4, stock + 1);
        return end("hinge");
      }
    }
    if (orb.y > floor || t > 2.46) return end("wait");
    if (scatter === .28) return "clang";
    return "wait";
  }

  function instruction() {
    if (loaded()) return phase === 1 ? "Aim through the exposed core" :
      sealed() ? "Bank off a wall into the lit clasp" : slingCrown(time) ? "Bank off a wall into the open crown" : "Closed shutter · watch for green";
    return prompt;
  }
  function paint(g: G, reduced: boolean, fit: number) {
    line(g, wallL, 485, wallL, 891, "#a3eceb4d", 7);
    line(g, wallR, 485, wallR, 891, "#a3eceb4d", 7);
    line(g, 50, slingY + 17, 670, slingY + 17, "#7a94aa", 9);
    for (let n = 0; n < stock; n++)
      oval(g, player.x - 39 + n * 25, slingY + 36, 9 * fit, 8, amber);
    if (!loaded()) for (let i = 0; i < slots; i++) {
      const x = slingPlate(phase, i, time), y = plateY(phase, i);
      slab(g, x - 59, y - 29, 118, 61, "#453f61", 14);
      line(g, x - 42, y - 19, x + 42, y - 19, amber, 5);
      const card = cards[i];
      if (card) {
        const w = 131 * Math.max(.7, fit);
        g.drawImage(card, x - w / 2, y - 38, w, 77);
      }
    }
    if (loaded()) {
      const x = weakX(time), y = weakY();
      const open = sealed() || phase !== 2 || slingCrown(time);
      if (phase === 2) for (let i = 0; i < 2; i++) {
        const bx = i ? 480 : 240;
        line(g, bx - 21, 603, bx + 21, 603, i < clasps ? mint : "#a787a5", 6);
      }
      slab(g, x - 71, y - 28, 142, 57, open ? "#477e81" : "#6a3f5a", 13);
      ring(g, x, y, 32, open ? mint : red, Math.min(1, hinge / (phase === 1 ? 4.1 : 5.3)));
      if (!open) for (let i = -1; i <= 1; i++)
        line(g, x + 15 * i, y - 16, x + 15 * i, y + 17, "#d8b8bb", 7);
    }
    const anchor = player.x;
    for (let d = -1; d <= 1; d += 2)
      line(g, anchor + d * 22 * fit, slingY - 21, anchor + 5 * d * fit, slingY + 22, "#c69073", 11);
    if (!live) {
      const vx = (anchor - release.x) * force, vy = (slingY - release.y) * force;
      line(g, anchor - 22 * fit, slingY - 15, pointer ? release.x : anchor, pointer ? release.y : slingY, mint, 6);
      line(g, anchor + 22 * fit, slingY - 15, pointer ? release.x : anchor, pointer ? release.y : slingY, mint, 6);
      if (pointer || hintFor || phase) for (let n = 1; n <= 12; n++) {
        const s = n * .073;
        const x = slingReflect(anchor + vx * s + wind() * s * s * .5), y = slingY + vy * s + gravity * s * s * .5;
        if (y > floor || y < 420) continue;
        oval(g, x, y, 5 * fit, 5, "#ffe4a49b");
      }
    }
    if (live) {
      if (!reduced)
        for (let i = 0; i < trailX.length; i++) {
          const index = (course + i) % trailX.length;
          oval(g, trailX[index], trailY[index], (3 + i * .67) * fit, 3 + i * .67, bank ? "#afffe278" : "#ffdca66f");
        }
      oval(g, orb.x, orb.y, 17 * fit, 17, bank ? mint : amber);
      oval(g, orb.x - 4 * fit, orb.y - 5, 5 * fit, 5, "#fff6dc");
    }
    if (hitTimer || scatter) ring(g, impact.x, impact.y, 48 - 41 * Math.max(hitTimer, scatter), scatter ? mint : amber);
  }

  return {
    remember: vocabulary.remember, reset, called, word, version: () => version, down, move, up, cancel, arrow,
    next, evade, launch, step, paint, instruction, hint, position: () => player, impact: () => impact,
    signal: () => { const pending = launched; launched = false; return pending; }, time: () => time,
    aimed: () => pointer, flying: () => live, loaded, stock: () => stock, bank: () => bank,
    shots: () => shotCount, gate: () => phase < 2 || slingCrown(time), clasps: () => clasps, orb: () => orb, named: () => named,
  };
}
