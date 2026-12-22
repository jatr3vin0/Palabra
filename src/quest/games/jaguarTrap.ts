import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";

export const jaguarOrders = [
  "Catch the called harness, jump the ravine and break the far trap",
  "Take the called cloak, duck under the sweep and shoot both stations",
  "Take the called charge, break the side locks and fire from the high ledge",
] as const;

const floor = 823, gold = "#ffdc8a", jade = "#a4ffdb", red = "#ff796b", stone = "#413c58";
const gaps = [274, 450] as const;
const ledge = [278, 439, 671] as const;
const phaseNames = ["Harness", "Cloak", "Charge"] as const;
const buttons = ["←", "→", "Duck", "Jump", "Aim"] as const;
type Bullet = Pt & { dx: number; dy: number; active: boolean; high: boolean };
type Result = "none" | "gear" | "dodge" | "plate" | "strike" | "wrong" | "fall" | "hit";
const pool = (length: number) => Array.from({ length }, (): Bullet =>
  ({ x: 0, y: 0, dx: 0, dy: 0, active: false, high: false }));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const jaguarHeartOpen = (time: number) => time % 4.6 > 1.35 && time % 4.6 < 3.7;
const sweepCue = 1.76, sweepStart = 3.08, sweepEnd = 3.58, sweepPeriod = 5.2;
const heartX = (time: number) => 550 + Math.sin(time * 1.41) * 47;

function label(g: G, value: string, x: number, y: number, color: string, size = 22) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(value, x, y);
}

export function jaguarTrap(c: GameCtx) {
  const vocab = arenaWords(c), words: Word[] = [];
  const pictures = new Map<string, HTMLCanvasElement>(), images: (HTMLCanvasElement | undefined)[] = [];
  const hero = { x: 200, y: floor }, mark = { ...hero };
  const shots = pool(24), bolts = pool(26);
  const hp = new Uint8Array(3);
  let phase = 0, time = 0, guideX = 200, position = 200, face = 1, vy = 0, aim = 0;
  let named = 0, slots = 2, version = 0, flash = 0, cool = 0, guard = 0, recover = 0, hintTime = 0;
  let issuedAt = 0, heard = false;
  let next = 0, attack = 0, dodgeCycle = -1, warningCycle = -1, call = false, warning = false, geared = false, ducking = false;
  let ground = true, pointer = false, hold = 0, duckFor = 0, jumpFor = 0, jumps = 0;
  let keysMoving = false, crossed = false, cloaked = false, armor = false, escaped = false;
  let boltHits = 0, locked = 0, firing = 0, fallCount = 0, faults = 0, crawl = 0;
  const word = () => words[named].es;
  const orderReady = () => time >= .65 && (heard || time - issuedAt >= 1.5);
  const packageX = (i: number) => phase === 0 ? (i ? 226 : 71) : i ? 502 : 187;
  const packageY = (i: number) => phase === 0 && i === 1 ? floor - 116 : floor - 43;
  const chestX = (i: number) => i === 2 ? phase === 0 ? 596 : heartX(time) : i ? 574 : 146;
  const chestY = (i: number) => i === 2 && phase === 2 ? ledge[2] - 50 : floor - 51;
  const cycle = () => time % sweepPeriod;
  const high = () => phase === 2 && hero.y < ledge[2] + 8;
  const open = (i: number) => geared && (
    phase === 0 ? crossed && i === 2 && time % 3.6 < 2.34
      : phase === 1 ? cloaked && (time % 3.2 < 2.65)
        : i < 2 ? time % 3.8 < 2.75 : !hp[0] && !hp[1] && jaguarHeartOpen(time));
  const rockX = () => position;

  function picture(w: Word) {
    const existing = pictures.get(w.id);
    if (existing || typeof document === "undefined") return existing;
    const canvas = document.createElement("canvas");
    canvas.width = 105;
    canvas.height = 76;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    c.item(ctx, w, w.emoji ? "w2p" : "w2e", 52, 38, 52);
    pictures.set(w.id, canvas);
    return canvas;
  }
  function announce() {
    version++;
    call = true;
    issuedAt = time;
    heard = false;
    c.setPrompt({ say: word(), es: word(), en: "Take the called " + phaseNames[phase].toLowerCase() });
  }
  function spawn(full = false) {
    hero.x = guideX = full || phase !== 0 || !crossed ? phase === 0 ? 150 : 359 : 540;
    hero.y = floor;
    vy = hold = duckFor = jumpFor = 0;
    ground = true;
    ducking = pointer = keysMoving = false;
    if (!full) {
      recover = .37;
      guard = 1.4;
    }
  }
  function reset(stage: number, order: number) {
    phase = stage;
    const side = order % 2;
    slots = Math.min(2, vocab.deal(words, stage + 1 - side));
    named = side % slots;
    for (let i = 0; i < slots; i++) images[i] = picture(words[i]);
    time = flash = cool = guard = recover = hintTime = aim = attack = jumps = crawl = locked = boltHits = firing = fallCount = faults = 0;
    next = phase === 1 ? 5.6 : 2.7;
    dodgeCycle = warningCycle = -1;
    warning = false;
    position = 360;
    face = 1;
    geared = crossed = cloaked = armor = escaped = false;
    hp[0] = hp[1] = phase === 0 ? 0 : phase === 1 ? 4 : 5;
    hp[2] = phase === 0 ? 6 : phase === 1 ? 0 : 9;
    for (const s of shots) s.active = false;
    for (const b of bolts) b.active = false;
    spawn(true);
    announce();
  }
  function called() {
    const pending = call;
    call = false;
    return pending;
  }
  function heardOrder(orderVersion: number) {
    if (version === orderVersion) heard = true;
  }
  function warningReady() {
    const pending = warning;
    warning = false;
    return pending;
  }
  function jump() { jumpFor = .18; }
  function duck() { duckFor = .55; }
  function toggleAim() {
    aim = aim === 0 ? -1 : aim === -1 ? 1 : 0;
    cool = 0;
    c.sfx("flip");
  }
  function arrow(d: Dir) {
    if (d === "up") jump();
    else if (d === "down") duck();
    else {
      face = d === "left" ? -1 : 1;
      guideX = clamp(hero.x + face * 76, 41, 679);
    }
  }
  function down(p: Pt) {
    if (p.y >= 880) {
      if (p.x < 142) hold = -1;
      else if (p.x < 281) hold = 1;
      else if (p.x < 440) duck();
      else if (p.x < 584) jump();
      else toggleAim();
      return;
    }
    if (p.y >= 473) {
      pointer = true;
      guideX = clamp(p.x, 41, 679);
    }
  }
  function move(p: Pt) {
    if (pointer) guideX = clamp(p.x, 41, 679);
  }
  function cancel() { hold = 0; pointer = false; keysMoving = false; guideX = hero.x; }
  function up(p: Pt) {
    move(p);
    if (hold) guideX = hero.x;
    pointer = false;
    hold = 0;
  }
  function emit(items: Bullet[], x: number, y: number, dx: number, dy: number, elevated = false) {
    for (const p of items) {
      if (p.active) continue;
      p.x = x;
      p.y = y;
      p.dx = dx;
      p.dy = dy;
      p.active = true;
      p.high = elevated;
      return;
    }
  }
  function fail(reason: Result) {
    mark.x = hero.x;
    mark.y = Math.min(hero.y - 39, 880);
    if (reason === "wrong") {
      faults++;
      announce();
    }
    if (reason === "fall") fallCount++;
    spawn();
    return reason;
  }
  function walk(dt: number) {
    let dir = hold || Number(c.held("right")) - Number(c.held("left"));
    if (dir) {
      keysMoving = true;
      guideX = dir < 0 ? 41 : 679;
    } else {
      if (keysMoving) guideX = hero.x;
      keysMoving = false;
      dir = Math.sign(guideX - hero.x);
    }
    if (dir && Math.abs(guideX - hero.x) > 2) face = dir;
    ducking = ground && (duckFor > 0 || c.held("down"));
    const speed = ducking ? (phase === 1 && geared ? 229 : 121) : 350;
    const stride = Math.min(speed * dt, Math.abs(guideX - hero.x));
    hero.x = clamp(hero.x + dir * stride, 41, 679);
    if (jumpFor > 0 && ground) {
      jumpFor = 0;
      ground = false;
      ducking = false;
      vy = geared && phase !== 1 ? -703 : -576;
      jumps++;
      c.sfx("jump");
    }
    const prev = hero.y;
    const hasFloor = phase !== 0 || hero.x < gaps[0] || hero.x > gaps[1];
    vy += dt * 1290;
    hero.y += vy * dt;
    ground = false;
    if (vy >= 0) {
      if (phase === 2 && hero.x > ledge[0] && hero.x < ledge[1] && prev <= ledge[2] && hero.y >= ledge[2]) {
        hero.y = ledge[2];
        ground = true;
      } else if (hasFloor && prev <= floor && hero.y >= floor) {
        hero.y = floor;
        ground = true;
      }
    }
    if (ground) vy = 0;
    if (phase === 0 && geared && ground && hero.x > gaps[1]) crossed = true;
  }

  function hazards(dt: number): Result {
    if (phase === 1) {
      const sweep = cycle();
      const circuit = Math.floor(time / sweepPeriod);
      if (geared && sweep >= sweepCue && sweep < sweepStart && warningCycle !== circuit) {
        warningCycle = circuit;
        warning = true;
        c.sfx("jump");
      }
      if (sweep >= sweepStart && sweep < sweepEnd) {
        if (!ducking && ground && !guard) return fail("hit");
        if (geared && ducking && hero.x > 257 && hero.x < 463) crawl += dt;
        else crawl = 0;
        if (!cloaked && crawl >= .41 && circuit !== dodgeCycle) {
          dodgeCycle = circuit;
          cloaked = true;
          mark.x = hero.x;
          mark.y = hero.y - 54;
          return "dodge";
        }
      } else crawl = 0;
    }
    if (time >= next) {
      attack++;
      if (phase === 0) {
        const side = attack % 2 ? 1 : -1;
        emit(bolts, side < 0 ? 729 : -9, floor - (attack % 3 ? 72 : 25), side * 343, 0);
        next += 3.4;
      } else if (phase === 1) {
        const side = attack % 2 ? 1 : -1;
        emit(bolts, side < 0 ? 728 : -8, floor - 21, side * 245, 0);
        next += 4.7;
      } else {
        position = clamp(hero.x, 65, 655);
        flash = .79;
        next += 3.1;
      }
    }
    if (phase === 2 && flash > 0 && flash <= .32 && !escaped) {
      escaped = true;
      emit(bolts, position, 373, 0, 520);
      emit(bolts, position - 33, 334, -43, 462);
      emit(bolts, position + 33, 334, 43, 462);
    }
    if (phase === 2 && !flash) escaped = false;
    return "none";
  }

  function supply(): Result {
    if (geared || !orderReady()) return "none";
    for (let i = 0; i < slots; i++) {
      if (Math.abs(hero.x - packageX(i)) > 44 || Math.abs(hero.y - (ducking ? 22 : 49) - packageY(i)) > 43) continue;
      if (i !== named) return fail("wrong");
      geared = true;
      armor = phase === 2;
      mark.x = packageX(i);
      mark.y = packageY(i);
      c.setPrompt({ say: word(), es: word(), en: jaguarOrders[phase] });
      return "gear";
    }
    return "none";
  }
  function fire() {
    const head = hero.y - (ducking ? 22 : 51);
    emit(shots, hero.x + face * 19, head, face * 806, ducking ? 0 : aim * 416, high());
    if (geared && phase === 2) emit(shots, hero.x + face * 14, head + 9, face * 806, aim * 416, high());
    firing++;
    cool = geared && phase !== 1 ? .158 : .22;
  }
  function step(dt: number): Result {
    time += dt;
    flash = Math.max(0, flash - dt);
    guard = Math.max(0, guard - dt);
    hintTime = Math.max(0, hintTime - dt);
    cool -= dt;
    if (recover > 0) { recover -= dt; return "none"; }
    walk(dt);
    jumpFor = Math.max(0, jumpFor - dt);
    duckFor = Math.max(0, duckFor - dt);
    if (hero.y > 951) return fail("fall");
    const item = supply();
    if (item !== "none") return item;
    const trouble = hazards(dt);
    if (trouble !== "none") return trouble;
    if (cool <= 0) fire();
    for (const b of bolts) {
      if (!b.active) continue;
      b.x += b.dx * dt;
      b.y += b.dy * dt;
      if (b.x < -35 || b.x > 755 || b.y > 902) b.active = false;
      if (!guard && Math.abs(b.x - hero.x) < 26 && Math.abs(b.y - hero.y + (ducking ? 22 : 46)) < (ducking ? 20 : 33)) {
        b.active = false;
        boltHits++;
        if (armor) {
          armor = false;
          guard = 1.2;
          mark.x = hero.x;
          mark.y = hero.y - 48;
          return "dodge";
        }
        return fail("hit");
      }
    }
    for (const s of shots) {
      if (!s.active) continue;
      s.x += s.dx * dt;
      s.y += s.dy * dt;
      if (s.x < -20 || s.x > 740 || s.y < 315 || s.y > 872) { s.active = false; continue; }
      for (let i = 0; i < hp.length; i++) {
        if (!hp[i] || Math.abs(s.x - chestX(i)) >= 29 || Math.abs(s.y - chestY(i)) >= 34) continue;
        s.active = false;
        if (!open(i) || (phase === 2 && i === 2 && !s.high)) { locked++; break; }
        if (--hp[i] > 0) break;
        mark.x = chestX(i);
        mark.y = chestY(i);
        return hp[0] || hp[1] || hp[2] ? "plate" : "strike";
      }
    }
    return "none";
  }

  function guide() {
    if (recover > 0) return;
    aim = 0;
    if (!geared) {
      guideX = packageX(named);
      if (phase === 0 && named === 1 && ground && Math.abs(hero.x - guideX) < 32) jump();
      return;
    }
    if (phase === 0) {
      if (!crossed && (ground || hero.x < 245 && vy >= 0)) {
        guideX = ground && hero.x >= 218 ? 483 : 231;
        if (ground && hero.x >= 218 && hero.x < gaps[0]) jump();
      } else guideX = crossed ? 532 : guideX;
      if (crossed) face = 1;
    } else if (phase === 1) {
      if (!cloaked) guideX = 360;
      else guideX = hp[0] ? 232 : 495;
      if (cloaked && Math.abs(hero.x - guideX) < 5) face = hp[0] ? -1 : 1;
      if (cycle() > 2.94 && cycle() < sweepEnd + .08) duck();
    } else if (hp[0] || hp[1]) {
      guideX = hp[0] ? 190 : 520;
      if (Math.abs(hero.x - guideX) < 5) face = hp[0] ? -1 : 1;
    } else {
      if (ground && !high()) {
        guideX = 360;
        if (Math.abs(hero.x - 360) < 57) jump();
      } else {
        guideX = flash && Math.abs(position - 360) < 50 ? position < 360 ? 409 : 299 : 360;
        face = 1;
      }
    }
    for (const b of bolts) {
      if (!b.active || b.dx === 0 || Math.abs(b.y - hero.y) > 93) continue;
      const future = b.x + b.dx * .24;
      if (Math.abs(future - hero.x) > 67) continue;
      if (b.y < hero.y - 45 && (phase !== 0 || crossed)) duck();
      else if (phase !== 1 || cycle() < 2.72 || cycle() > 3.7) jump();
    }
  }
  function hint() {
    hintTime = 3.7;
    if (!geared) announce();
  }
  function instruction() {
    if (!geared) return orderReady() ? "Follow the Spanish call" : "Listen for the gear order";
    if (phase === 0) return crossed ? "Break the far trap" : "Jump across the ravine";
    if (phase === 1) {
      if (cycle() >= sweepStart && cycle() < sweepEnd) return "Stay low until the sweep passes";
      return cloaked ? "Break both scanner stations" : "Duck under the red sweep at the center";
    }
    return hp[0] || hp[1] ? "Shoot both side locks" : "Fire from the high ledge";
  }

  function paint(g: G, fit: number, reduced: boolean) {
    const color = phase === 0 ? "#a46c57" : phase === 1 ? "#708186" : "#5c7693";
    for (let i = 0; i < 11; i++) {
      const x = 44 + i * 66;
      line(g, x, 477 + i % 3 * 37, x - 58, 824, "#37766055", 15);
      oval(g, x - 27, 501 + i % 3 * 37, 47, 12, "#6ed19940");
    }
    if (phase === 0) {
      slab(g, 0, floor, gaps[0], 54, stone, 8);
      slab(g, gaps[1], floor, 720 - gaps[1], 54, stone, 8);
      line(g, 0, floor + 2, gaps[0], floor + 2, color, 8);
      line(g, gaps[1], floor + 2, 720, floor + 2, color, 8);
      for (let j = 0; j < 5; j++) line(g, 284 + j * 36, 848, 295 + j * 36, 889, "#ff8d617e", 17);
    } else {
      slab(g, 0, floor, 720, 54, stone, 8);
      line(g, 0, floor + 2, 720, floor + 2, color, 8);
      if (phase === 2) {
        slab(g, ledge[0], ledge[2], ledge[1] - ledge[0], 29, "#3e526d", 4);
        line(g, ledge[0], ledge[2], ledge[1], ledge[2], jade, 7);
        line(g, ledge[0], ledge[2] + 24, 360, ledge[2] + 86, color, 10);
        line(g, ledge[1], ledge[2] + 24, 360, ledge[2] + 86, color, 10);
      } else {
        line(g, 264, floor + 3, 457, floor + 3, cloaked ? jade : gold, 12);
        if (cycle() >= sweepCue && cycle() < sweepEnd) {
          const live = cycle() >= sweepStart;
          line(g, 0, floor - 63, 720, floor - 63, live ? red : "#ffae727c", live ? 14 : 4);
          if (live) line(g, 0, floor - 64, 720, floor - 64, "#fff0bd", 4);
        }
      }
    }
    if (phase === 2 && flash > 0) {
      line(g, rockX(), 386, rockX(), 818, "#ff815d93", flash > .32 ? 4 : 12);
      line(g, rockX() - 39, 819, rockX() + 39, 819, red, 8);
    }
    for (let i = 0; i < hp.length; i++) {
      if (!hp[i]) continue;
      const lit = open(i), x = chestX(i), y = chestY(i);
      g.save();
      g.translate(x, y);
      g.scale(fit, 1);
      if (hintTime && geared && lit) ring(g, 0, 0, 46, gold);
      slab(g, -40, -32, 80, 64, "#1f273f", 9);
      slab(g, -34, -26, 68, 52, "#74474d", 7);
      if (lit) oval(g, 0, 0, 16, 21, i === 2 ? jade : gold);
      else {
        line(g, -21, -17, 21, 17, "#a46b71", 10);
        line(g, -21, 17, 21, -17, "#a46b71", 10);
      }
      for (let j = 0; j < hp[i]; j++) slab(g, 7 * (j - hp[i] / 2), -43, 5, 5, lit ? gold : "#9a6273", 2);
      g.restore();
    }
    if (!geared && time > .45) {
      for (let i = 0; i < slots; i++) {
        const tile = images[i];
        g.save();
        g.translate(packageX(i), packageY(i));
        g.scale(fit, 1);
        slab(g, -45, -37, 90, 74, "#303647", 12);
        ring(g, 0, 0, 46, hintTime && i === named ? gold : orderReady() ? "#b1b9dc" : "#7884ae");
        if (tile) g.drawImage(tile, -52, -38);
        g.restore();
      }
    }
    for (const b of bolts) {
      if (!b.active) continue;
      line(g, b.x, b.y, b.x - b.dx * .12, b.y - b.dy * .12, red, 13 * fit);
      oval(g, b.x, b.y, 7 * fit, 9, "#ffe3a3");
    }
    for (const s of shots)
      if (s.active) line(g, s.x, s.y, s.x - s.dx * .041, s.y - s.dy * .04, s.high ? jade : gold, 5 * fit);
    g.save();
    g.translate(hero.x, hero.y);
    g.scale(fit, ducking ? .49 : 1);
    runner(g, 0, 0, reduced ? 0 : time * (Math.abs(guideX - hero.x) > 2 ? 1.1 : .2), geared ? jade : gold);
    const y = ducking ? -53 : -51;
    line(g, 5 * face, y, 28 * face, y + 9 * aim, "#483d57", 13);
    line(g, 9 * face, y - 3, 31 * face, y + 9 * aim - 3, "#dfedf4", 5);
    if (armor || guard > 0) ring(g, 0, -45, 45, "#b9ffcc82");
    g.restore();
  }

  function controls(g: G, fit: number) {
    for (let i = 0; i < buttons.length; i++) {
      const x = 9 + i * 142;
      glass(g, x, 900, 132, 75, i === 3 ? "#655336" : "#344865", 18);
      g.save();
      g.translate(x + 66, 938);
      g.scale(fit, 1);
      label(g, buttons[i], 0, 0, i === 3 ? gold : "#edf6ff", 29);
      g.restore();
    }
  }

  return {
    reset, step, guide, hint, down, up, move, arrow, cancel, toggleAim, paint, controls, called, warningReady, heardOrder, word, instruction,
    remember: vocab.remember, version: () => version, position: () => hero, impact: () => mark,
    debug: () => ({ time, x: hero.x, y: hero.y, ducking, grounded: ground, jumps, geared, crossed, cloaked,
      left: hp[0], right: hp[1], heart: hp[2], locked, firing, boltHits, fallCount, faults, armor, aim,
      window: cycle(), heartOpen: jaguarHeartOpen(time), word: word(), heard, orderReady: orderReady(),
      supplyX: packageX(named), supplyY: packageY(named), decoyX: slots > 1 ? packageX(1 - named) : null,
      decoyY: slots > 1 ? packageY(1 - named) : null, rockX: rockX(), flash }),
  };
}

export function paintJaguar(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const stride = reduced ? 0 : Math.sin(time * 3.3) * (phase * 8 + 7);
  const glow = hit > 0 ? "#fff2a8" : phase === 2 ? "#d3ffca" : phase === 1 ? "#ffd990" : "#ffc480";
  const coat = phase === 2 ? "#d08763" : "#d49a69";
  const ink = "#604057";
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    line(g, 48, 20, 101, 54 + stride * side, ink, 37);
    oval(g, 108, 57 + stride * side, 27, 18, "#8c5960");
    for (let toe = 0; toe < 3; toe++) line(g, 94 + toe * 12, 63 + stride * side, 91 + toe * 12, 76 + stride * side, glow, 5);
    g.restore();
  }
  oval(g, 0, -10, 100, 59, "#6e455b");
  oval(g, 0, -22, 92, 51, coat);
  for (let i = 0; i < 12; i++) {
    const x = (i % 6 - 2.5) * 28, y = -53 + Math.floor(i / 6) * 29 + Math.cos(i) * 7;
    oval(g, x, y, 9 + i % 2 * 4, 8, ink);
    oval(g, x + 3, y, 4, 3, "#bd754b");
  }
  oval(g, 0, 17, 42, 44, "#8f5360");
  oval(g, -31, -11, 19, 17, coat);
  oval(g, 31, -11, 19, 17, coat);
  oval(g, 0, 14, 37, 36, "#e2a876");
  oval(g, -15, 13, 8, 6, glow);
  oval(g, 15, 13, 8, 6, glow);
  if (phase === 2) {
    line(g, -42, -22, 0, -73, gold, 8);
    line(g, 0, -73, 42, -22, gold, 8);
    oval(g, 0, -52, 11, 17, jade);
  }
  oval(g, 0, 32, 17, 9, ink);
  line(g, -14, 33, -17, 48, "#ffefc8", 6);
  line(g, 14, 33, 17, 48, "#ffefc8", 6);
}
