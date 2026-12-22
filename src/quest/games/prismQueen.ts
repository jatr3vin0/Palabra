import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { clamp } from "../draw";
import { pictogramReady } from "../pictos";
import { arenaWords } from "./arenaWords";
import { drawFalseLight } from "./falseLightAssault";
import { glass, line, oval, ring, slab, type G } from "./field";
import { cockpit, drone } from "./neonArt";
import { twinSticks } from "./twinSticks";

export const queenOrders = [
  "Shoot the named well, then break only the live prisms",
  "Charge at the named well, break both latches and cross the opening",
  "Charge the pulse, expose the Queen and escape through the portal",
] as const;

const top = 253, bottom = 862, wallY = 469, stickY = 936;
const tau = Math.PI * 2, ice = "#9cfff0", gold = "#ffe193", hot = "#ff638c";
const dye = ["#6adefb", "#ef92f5", "#ffd791"] as const;
const d = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const aimKeys = new Set(["KeyI", "KeyJ", "KeyK", "KeyL"]);
type Bolt = Pt & { vx: number; vy: number; life: number; order: number; hostile: boolean };
type Foe = Pt & { vx: number; vy: number; life: number; age: number; kind: number };
type Result = "none" | "wrong" | "hurt" | "well" | "prism" | "latch" | "pulse" | "detonate" | "strike";

function title(g: G, text: string, x: number, y: number, size: number, color: string, width = 672) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(text, x, y, width);
}

export function prismQueen(c: GameCtx) {
  const memory = arenaWords(c), words: Word[] = [];
  const pilot = { x: 360, y: 753 }, impact = { ...pilot }, center = { x: 360, y: 383 }, gate = { x: 360, y: 331 };
  const wells = [{ x: 138, y: 658 }, { x: 582, y: 658 }];
  const prisms = [{ x: 156, y: 365 }, { x: 360, y: 321 }, { x: 564, y: 365 }];
  const latches = [{ x: 178, y: wallY + 18 }, { x: 542, y: wallY + 18 }];
  const pylons = [{ x: 175, y: 510 }, { x: 545, y: 510 }];
  const bolts = Array.from({ length: 35 }, (): Bolt => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, order: 0, hostile: false }));
  const foes = Array.from({ length: 18 }, (): Foe => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, age: 0, kind: 0 }));
  const drawing = new Map<string, HTMLCanvasElement>(), tiles: (HTMLCanvasElement | undefined)[] = [];
  const keys = new Set<string>(), heldLatches = new Uint8Array(2);
  let mx = 0, my = 0, ax = 0, ay = 0, lastX = 0, lastY = -1, guideX = 0, guideY = 0;
  let phase = 0, time = 0, recoil = 0, immune = 0, dead = 0, slot = 0, candidate = 0, correct = 0;
  let order = 0, requested = false, heard = false, revealed = false, at = 0, hintFor = 0, armed = false;
  let nextFoe = 0, wave = 0, prismsLeft = 0, currentPrism = 0, reflect = 0, shots = 0, bent = 0;
  let gateX = 360, gapWidth = 0, latchTime = 0, beamTime = 0, beamLane = 360, warned = false;
  let charge = 0, pulseTime = 0, pulseX = 0, pulseY = 0, exposed = 0, armor = 0;
  let pulseRecharge = 0, exit = false, dispelled = 0;
  let pending: Result = "none";
  const word = () => words[slot].es;
  const orderReady = () => heard || time - at >= 1.54;
  const option = (i: number) => words[i === correct ? slot : candidate];
  const shootable = () => !armed && orderReady();

  function coord(p: Pt) { impact.x = p.x; impact.y = p.y; }
  function picture(w: Word) {
    const saved = drawing.get(w.id);
    if (saved || typeof document === "undefined" || !pictogramReady(w.emoji)) return saved;
    const image = document.createElement("canvas");
    image.width = 155; image.height = 110;
    const g = image.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 77, 54, 63);
    drawing.set(w.id, image);
    return image;
  }
  function announce() {
    order++; requested = true; heard = revealed = false; at = time;
    c.setPrompt({ say: word(), en: "Charge the well named in Spanish" });
  }
  function stick(side: number, x: number, y: number) {
    const length = Math.hypot(x, y), scale = length > 4 ? 1 / length : 0;
    if (side === 0) { mx = x * scale; my = y * scale; }
    else { ax = x * scale; ay = y * scale; }
  }
  const pads = (enabled: () => boolean) => twinSticks({
    enabled, bottom: 879, centerY: stickY, stick, aim: (x, y) => stick(1, x - pilot.x, y - pilot.y), pulse,
  });
  function cancel() {
    keys.clear(); mx = my = ax = ay = guideX = guideY = 0;
  }
  function listen(canvas: HTMLCanvasElement | undefined, enabled: () => boolean) {
    const input = pads(enabled), unbind = input.listen(canvas);
    const a = (e: KeyboardEvent) => {
      if (!enabled() || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!aimKeys.has(e.code)) return;
      keys.add(e.code);
      e.preventDefault();
    };
    const b = (e: KeyboardEvent) => keys.delete(e.code);
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", a);
      window.addEventListener("keyup", b);
    }
    return {
      cancel: () => { input.cancel(); cancel(); },
      dispose: () => {
        if (typeof window !== "undefined") {
          window.removeEventListener("keydown", a);
          window.removeEventListener("keyup", b);
        }
        unbind(); cancel();
      },
    };
  }
  function reset(stage: number, index: number, earned: boolean) {
    cancel();
    phase = stage;
    const attempt = index - phase, count = memory.deal(words, 1 + attempt % 2);
    slot = (attempt + phase) % count;
    candidate = (slot + 1) % count;
    correct = (attempt + phase) % 2;
    tiles[0] = picture(option(0)); tiles[1] = picture(option(1));
    pilot.x = 360; pilot.y = 752;
    wells[0].x = phase === 1 ? 146 : 138; wells[0].y = phase === 2 ? 565 : 654;
    wells[1].x = phase === 1 ? 575 : 582; wells[1].y = phase === 0 ? 622 : 656;
    pylons[0].x = 173; pylons[1].x = 547;
    pylons[0].y = pylons[1].y = phase === 2 ? 455 : 499;
    center.x = 360; center.y = phase === 2 ? 390 : 340;
    gate.x = 360; gate.y = phase === 2 ? 293 : 337;
    beamLane = 360;
    time = recoil = dead = reflect = shots = bent = pulseTime = exposed = dispelled = beamTime = hintFor = latchTime = 0;
    immune = 2.09;
    nextFoe = 2.6; wave = 0;
    prismsLeft = phase === 0 ? 2 : 0;
    currentPrism = 0;
    heldLatches.fill(1);
    armor = phase === 2 ? 3 : 0;
    gapWidth = 0;
    charge = phase === 0 ? earned ? 2 : 1 : Math.max(1, charge);
    armed = exit = warned = false;
    pulseRecharge = 0;
    for (const f of foes) f.life = 0;
    for (const shot of bolts) shot.life = 0;
    pending = "none";
    announce();
  }
  function shoot(x: number, y: number, vx: number, vy: number, hostile: boolean) {
    for (const shot of bolts) {
      if (shot.life > 0) continue;
      shot.x = x; shot.y = y; shot.vx = vx; shot.vy = vy;
      shot.life = 1.24; shot.order = order; shot.hostile = hostile;
      if (!hostile) {
        shots++;
        recoil = armed ? .19 : .27;
        c.sfx("pop");
      }
      return;
    }
  }
  function spawn(x: number, y: number, kind: number) {
    for (const f of foes) {
      if (f.life > 0) continue;
      f.x = x; f.y = y; f.kind = kind;
      f.vx = f.vy = 0; f.life = 1; f.age = -.72;
      return;
    }
  }
  function pulse() {
    if (!charge || pulseTime > 0 || dead > 0 || c.over) return;
    charge--; pulseTime = .56; pulseX = pilot.x; pulseY = pilot.y;
    pulseRecharge = 2.3;
    immune = Math.max(immune, 1.25);
    for (const f of foes) {
      if (f.life <= 0 || d(f, pilot) > 236) continue;
      f.life = 0; dispelled++;
    }
    for (const shot of bolts) if (shot.hostile && d(shot, pilot) < 218) shot.life = 0;
    if (phase === 2 && armed && armor > 0 && d(center, pilot) < 218) exposed = 4.6;
    coord(pilot);
    pending = "pulse";
  }
  function clingBody(p: Pt, r: number) {
    for (const pillar of pylons) {
      const x = p.x - pillar.x, y = p.y - pillar.y, length = Math.hypot(x, y);
      if (length >= r + 32) continue;
      p.x = pillar.x + (length ? x / length : 1) * (r + 32);
      p.y = pillar.y + (length ? y / length : 0) * (r + 32);
    }
  }
  function damage(p: Pt, wrong: boolean): Result {
    coord(p);
    immune = wrong ? 3.5 : 2.7;
    dead = wrong ? 0 : 1.12;
    if (wrong) {
      const a = wells[1 - correct];
      spawn(a.x + (a.x < 360 ? 71 : -71), a.y - 55, 0);
      spawn(a.x + (a.x < 360 ? 94 : -94), a.y + 58, 1);
      recoil = 1.14;
      announce();
    } else {
      if (!armed) announce();
      cancel();
    }
    for (const shot of bolts) if (!shot.hostile) shot.life = 0;
    return wrong ? "wrong" : "hurt";
  }
  function charged(p: Pt): Result {
    armed = true;
    charge = Math.min(4, charge + 1);
    immune = Math.max(immune, 1.65);
    for (const f of foes) if (f.life > 0 && d(f, p) < 240) { f.life = 0; dispelled++; }
    c.setPrompt({ say: word(), es: word(), en: queenOrders[phase] });
    coord(p);
    return "well";
  }
  function spiral(index: number) { return time * 1.22 + index * tau / 3; }
  function beamHit(p: Pt) {
    if (phase === 0) return beamTime >= 1.16 && beamTime < 1.85 && p.y > 406 && Math.abs(p.x - beamLane) < 32;
    if (phase !== 2 || exit || !(beamTime >= .96 && beamTime < 1.77)) return false;
    for (let i = 0; i < 3; i++) {
      const a = spiral(i), x = Math.cos(a), y = Math.sin(a);
      const dx = p.x - center.x, dy = p.y - center.y;
      const along = clamp(dx * x + dy * y, 78, 232);
      if (Math.hypot(dx - x * along, dy - y * along) < 23) return true;
    }
    return false;
  }
  function advance(dt: number) {
    const previous = beamTime;
    beamTime += dt;
    if (beamTime > 2.5) { beamTime = 0; beamLane = clamp(pilot.x, 65, 655); }
    if (!exit && phase !== 1 && previous < .38 && beamTime >= .38) warned = true;
    if (phase === 0) currentPrism = (Math.floor(time / 2.28) + 2 - prismsLeft) % 3;
    if (phase === 1) {
      gateX = 360 + 91 * Math.sin(time * 1.65);
      gate.x = 360 + 34 * Math.sin(time * .9);
      const lifted = !heldLatches[0] && !heldLatches[1];
      if (lifted) latchTime += dt;
      gapWidth = lifted && latchTime % 3.45 < 1.65 ? 86 : 0;
    }
    if (phase === 2) {
      center.x = 360 + 93 * Math.sin(time * .91);
      center.y = 402 + 31 * Math.cos(time * 1.47);
      gate.x = 360 + 176 * Math.sin(time * 1.01);
      pylons[0].x = 144 + 41 * Math.sin(time * 1.4);
      pylons[1].x = 576 - 41 * Math.sin(time * 1.4);
    }
    if (time >= nextFoe && !exit) {
      const i = wave++ % 4;
      spawn(i < 2 ? 42 + i * 636 : 238 + (wave * 123) % 250,
        i < 2 ? 411 + (wave * 139) % 328 : i === 2 ? top + 24 : bottom - 21, wave % 3);
      nextFoe += phase === 2 ? 1.31 : phase === 1 ? 1.47 : 1.72;
    }
    for (const f of foes) {
      if (f.life <= 0) continue;
      f.age += dt;
      if (f.age < 0) continue;
      const x = pilot.x - f.x, y = pilot.y - f.y, v = 73 + phase * 11 + f.kind * 8;
      const direction = Math.atan2(y, x) + (f.kind === 1 ? Math.sin(f.age * 4.1) * .75 : f.kind === 2 ? .45 : 0);
      f.vx = Math.cos(direction) * v; f.vy = Math.sin(direction) * v;
      f.x += f.vx * dt; f.y += f.vy * dt;
      clingBody(f, 10);
    }
  }
  function shootableCollision(shot: Bolt): Result {
    if (!armed && shot.order === order) for (let i = 0; i < wells.length; i++) {
      const p = wells[i];
      if (d(shot, p) >= 40) continue;
      shot.life = 0;
      if (!shootable()) return "none";
      return i === correct ? charged(p) : damage(p, true);
    }
    if (phase === 0 && armed) for (let i = 0; i < prisms.length; i++) {
      const p = prisms[i];
      if (d(shot, p) >= 43) continue;
      shot.life = 0;
      coord(p);
      if (i !== currentPrism) {
        reflect++;
        const a = Math.atan2(pilot.y - p.y, pilot.x - p.x);
        shoot(p.x, p.y, 334 * Math.cos(a), 334 * Math.sin(a), true);
        return "none";
      }
      prismsLeft--;
      currentPrism = (currentPrism + 1) % 3;
      return prismsLeft ? "prism" : "strike";
    }
    if (phase === 1 && armed) for (let i = 0; i < 2; i++) {
      const p = latches[i];
      if (!heldLatches[i] || d(shot, p) > 34) continue;
      shot.life = 0;
      heldLatches[i] = 0;
      coord(p);
      return "latch";
    }
    if (phase === 2 && armed && armor > 0 && d(shot, center) < 53) {
      shot.life = 0;
      if (!exposed) return "none";
      armor--;
      coord(center);
      exposed = Math.min(exposed, 3.2);
      if (!armor) {
        exit = true; immune = Math.max(immune, 2.1);
        for (const f of foes) if (f.life > 0 && d(f, center) < 236) { f.life = 0; dispelled++; }
        return "detonate";
      }
      return "prism";
    }
    for (const f of foes) {
      if (f.life <= 0 || f.age < 0 || d(shot, f) > 26) continue;
      f.life = shot.life = 0;
      c.fx.burst(f.x, f.y, hot, 9);
      return "none";
    }
    return "none";
  }
  function step(dt: number): Result {
    time += dt;
    recoil = Math.max(0, recoil - dt);
    pulseTime = Math.max(0, pulseTime - dt);
    pulseRecharge = Math.max(0, pulseRecharge - dt);
    immune = Math.max(0, immune - dt);
    hintFor = Math.max(0, hintFor - dt);
    exposed = Math.max(0, exposed - dt);
    if (!armed && !heard && !revealed && orderReady()) {
      revealed = true;
      c.setPrompt({ say: word(), es: word(), en: "Charge the well named in Spanish" });
    }
    if (phase === 2 && armed && armor > 0 && !charge && !exposed && pulseRecharge <= 0) charge++;
    for (let i = 0; i < 2; i++) if (!tiles[i]) tiles[i] = picture(option(i));
    advance(dt);
    if (dead > 0) {
      dead = Math.max(0, dead - dt);
      if (!dead) { pilot.x = 360; pilot.y = 758; }
      return "none";
    }
    const x = +c.held("right") - +c.held("left"), y = +c.held("down") - +c.held("up");
    const move = Math.hypot(x, y);
    const manual = mx !== 0 || my !== 0;
    const previousY = pilot.y;
    pilot.x += (move ? x / move : manual ? mx : guideX) * dt * 267;
    pilot.y += (move ? y / move : manual ? my : guideY) * dt * 267;
    if (!armed) for (const well of wells) {
      const u = well.x - pilot.x, v = well.y - pilot.y;
      if (Math.hypot(u, v) < 157) { pilot.x += u * .3 * dt; pilot.y += v * .3 * dt; }
    }
    clingBody(pilot, 15);
    if (phase === 1 && Math.abs(pilot.x - gateX) >= gapWidth - 14) {
      if (previousY >= wallY && pilot.y < wallY + 18) pilot.y = wallY + 18;
      if (previousY < wallY && pilot.y > wallY - 18) pilot.y = wallY - 18;
    }
    pilot.x = clamp(pilot.x, 23, 697); pilot.y = clamp(pilot.y, top + 22, bottom - 19);
    const aimX = +keys.has("KeyL") - +keys.has("KeyJ"), aimY = +keys.has("KeyK") - +keys.has("KeyI");
    const length = Math.hypot(aimX, aimY);
    const fireX = length ? aimX / length : ax, fireY = length ? aimY / length : ay;
    if (fireX || fireY) {
      lastX = fireX; lastY = fireY;
      if (!recoil) shoot(pilot.x + 24 * fireX, pilot.y + 24 * fireY, 741 * fireX, 741 * fireY, false);
    }
    let events = pending;
    pending = "none";
    for (const shot of bolts) {
      if (shot.life <= 0) continue;
      if (!shot.hostile && !armed && shot.order === order) for (const well of wells) {
        const u = well.x - shot.x, v = well.y - shot.y;
        if (Math.hypot(u, v) < 228) {
          shot.vx += u * dt * 2.4; shot.vy += v * dt * 2.4;
          bent++;
        }
      }
      shot.x += shot.vx * dt; shot.y += shot.vy * dt; shot.life -= dt;
      if (shot.x < -12 || shot.x > 732 || shot.y < top || shot.y > bottom + 12) { shot.life = 0; continue; }
      if (shot.hostile) {
        if (!immune && d(shot, pilot) < 25) { shot.life = 0; return damage(pilot, false); }
      } else {
        const at = shootableCollision(shot);
        if (at === "wrong" || at === "strike" || at === "well") return at;
        if (at !== "none") events = at;
      }
    }
    if (!immune) {
      if (beamHit(pilot) || phase === 2 && !exit && d(pilot, center) < 43) return damage(pilot, false);
      for (const f of foes) if (f.life > 0 && f.age >= 0 && d(f, pilot) < 36) {
        f.life = 0;
        return damage(pilot, false);
      }
    }
    if ((phase === 1 && !heldLatches[0] && !heldLatches[1] || exit) && d(pilot, gate) < 52) {
      coord(gate);
      return "strike";
    }
    return events;
  }

  function guide() {
    if (dead > 0) return;
    const navigate = (x: number, y: number) => {
      const a = x - pilot.x, b = y - pilot.y, norm = Math.max(17, Math.hypot(a, b));
      guideX = a / norm; guideY = b / norm;
    };
    guideX = guideY = ax = ay = 0;
    let near = 900, foe: Foe | undefined;
    for (const f of foes) {
      const range = d(pilot, f);
      if (f.life > 0 && f.age > -.22 && range < near) { near = range; foe = f; }
    }
    if (near < 74 && !immune && charge && phase !== 2) pulse();
    if (!armed) {
      const aim = wells[correct];
      if (!orderReady()) return;
      if (!immune && phase === 0 && beamTime > .94 && Math.abs(pilot.x - beamLane) < 62)
        navigate(pilot.x < 360 ? pilot.x - 112 : pilot.x + 112, pilot.y);
      stick(1, aim.x - pilot.x, aim.y - pilot.y);
      return;
    }
    if (phase === 0) {
      if (beamTime > .88 && beamTime < 1.86 && Math.abs(pilot.x - beamLane) < 70)
        navigate(pilot.x < 360 ? pilot.x - 118 : pilot.x + 118, pilot.y);
      else if (near < 105 && foe) navigate(pilot.x * 2 - foe.x, pilot.y + 64);
      const p = prisms[currentPrism];
      stick(1, p.x - pilot.x, p.y - pilot.y);
    } else if (phase === 1) {
      if (heldLatches[0] || heldLatches[1]) {
        const p = latches[heldLatches[0] ? 0 : 1];
        if (near < 111 && foe) navigate(360 + 98 * Math.sign(pilot.x - foe.x), 653);
        stick(1, p.x - pilot.x, p.y - pilot.y);
      } else if (pilot.y > wallY - 24) {
        navigate(gateX, gapWidth && Math.abs(pilot.x - gateX) < 58 ? wallY - 55 : wallY + 36);
      } else navigate(gate.x, gate.y);
    } else if (exit) {
      navigate(gate.x, gate.y);
      if (near < 72 && charge) pulse();
    } else {
      const range = d(pilot, center);
      if (!exposed && charge && range < 198) pulse();
      if (range > 177) navigate(center.x, center.y + 122);
      if (!exposed && near < 108 && foe) stick(1, foe.x - pilot.x, foe.y - pilot.y);
      else stick(1, center.x - pilot.x, center.y - pilot.y);
    }
  }
  function hint() { if (!armed) { hintFor = 3; announce(); } }

  function paint(g: G, name: string, transition: boolean, won: boolean, reduced: boolean) {
    const color = dye[phase], view = g.getTransform();
    const fit = Math.min(1, Math.abs(view.d / view.a));
    g.fillStyle = phase === 0 ? "#121834" : phase === 1 ? "#2c193f" : "#221831";
    g.fillRect(0, 174, 720, 826);
    for (let i = 0; i < 15; i++) line(g, i * 52, top, i * 52, bottom, "#bbb9ee21", 3);
    for (let i = 0; i < 13; i++) line(g, 0, top + 47 * i, 720, top + 47 * i, "#bbb9ee21", 2);
    if (phase > 0) for (let i = 0; i < 7; i++)
      line(g, i * 117, bottom - 32, 360 + (i - 3) * 51, top, phase === 1 ? "#e782e819" : "#ffb77c1f", 13);
    g.save();
    g.translate(center.x, center.y - (phase === 2 ? 0 : 48));
    g.scale(.68 * fit, .68);
    drawFalseLight(g, reduced ? 0 : time, phase, exposed > 0 || exit ? 1 : 0, 1 - beamTime / 2.5);
    g.restore();
    for (const pillar of pylons) {
      oval(g, pillar.x, pillar.y + 7, 33, 29, "#100f22");
      oval(g, pillar.x, pillar.y, 32, 31, "#4b4161");
      ring(g, pillar.x, pillar.y, 32, color);
      line(g, pillar.x - 17, pillar.y - 18, pillar.x + 12, pillar.y - 20, "#ffedc5", 5);
    }
    if (phase === 0) {
      if (beamTime < 1.85) for (let i = -1; i <= 1; i++) {
        const x = beamLane + i * 112;
        const live = i === 0 && beamTime >= 1.16;
        if (live) slab(g, x - 32, 406, 64, bottom - 406, "#ff476b6e", 4);
        line(g, x, 406, x, bottom, i ? "#d6b3fc55" : live ? "#fff1c1" : "#ff7890", live ? 9 : 4);
      }
      for (let i = 0; i < prisms.length; i++) {
        const a = prisms[i], live = i === currentPrism, ink = live ? gold : "#bd9fef99";
        g.save(); g.translate(a.x, a.y); g.rotate(reduced ? 0 : time * (.46 + i * .08));
        g.strokeStyle = ink; g.fillStyle = live ? "#bd6b74" : "#362952"; g.lineWidth = 5;
        g.beginPath(); g.moveTo(-31, 0); g.lineTo(0, -37); g.lineTo(31, 0); g.lineTo(0, 37); g.closePath(); g.fill(); g.stroke();
        line(g, -17, 0, 0, -21, "#fffaced1", 5); g.restore();
        if (live) ring(g, a.x, a.y, 43, gold);
      }
    } else if (phase === 1) {
      const separated = gapWidth > 0;
      const a = separated ? gateX - gapWidth : 360, b = separated ? gateX + gapWidth : 360;
      line(g, 0, wallY, a, wallY, "#dd61c07b", 29);
      line(g, b, wallY, 720, wallY, "#dd61c07b", 29);
      line(g, 0, wallY, a, wallY, "#ffe1ff", 6);
      line(g, b, wallY, 720, wallY, "#ffe1ff", 6);
      if (separated) {
        line(g, a + 8, wallY - 12, a + 8, wallY + 12, gold, 8);
        line(g, b - 8, wallY - 12, b - 8, wallY + 12, gold, 8);
      }
      for (let i = 0; i < 2; i++) {
        const p = latches[i];
        oval(g, p.x, p.y, 31, 26, heldLatches[i] ? "#85536e" : "#2e5965");
        ring(g, p.x, p.y, 32, heldLatches[i] ? gold : ice);
        line(g, p.x, p.y - 16, p.x, p.y + 17, heldLatches[i] ? hot : ice, 7);
      }
    } else if (!exit) {
      const on = beamTime >= .96 && beamTime < 1.77;
      if (beamTime < 1.77) for (let i = 0; i < 3; i++) {
        const a = spiral(i), x = Math.cos(a), y = Math.sin(a);
        line(g, center.x + 78 * x, center.y + 78 * y, center.x + 232 * x, center.y + 232 * y,
          on ? "#ed688c8f" : "#ffbf8e87", on ? 40 : 7);
        if (on) line(g, center.x + 78 * x, center.y + 78 * y, center.x + 232 * x, center.y + 232 * y, "#fff3c4", 6);
      }
      ring(g, center.x, center.y, 53, exposed ? gold : color);
      for (let i = 0; i < armor; i++) oval(g, center.x + (i - 1) * 19, center.y + 8, 6 * fit, 7, exposed ? "#fffed2" : hot);
    }
    if (phase === 1 || exit) {
      const power = exit || !heldLatches[0] && !heldLatches[1];
      oval(g, gate.x, gate.y, 51, 48, power ? "#41ffce70" : "#745c9777");
      ring(g, gate.x, gate.y, 51, power ? ice : color);
    }
    if (!armed) for (let i = 0; i < 2; i++) {
      const well = wells[i], tile = tiles[i], ink = i === 0 ? "#6adefb" : "#ef92f5";
      for (let j = 0; j < 3; j++) ring(g, well.x, well.y, 42 + j * 10, ink, .47 - j * .09);
      oval(g, well.x, well.y, 40, 39, i ? "#6d2c75" : "#205379");
      if (tile) g.drawImage(tile, well.x - 76 * fit, well.y - 51, 152 * fit, 108);
      else title(g, option(i).en, well.x, well.y, 21, ice, 70);
      if (hintFor > 0 && i === correct) ring(g, well.x, well.y, 64, gold);
    }
    for (const f of foes) {
      if (f.life <= 0) continue;
      if (f.age < 0) { ring(g, f.x, f.y, 32, hot, 1 + f.age); continue; }
      g.save(); g.translate(f.x, f.y); g.scale(fit, 1); g.rotate(f.age * 1.3);
      drone(g, f.kind, f.kind === 1 ? gold : hot); g.restore();
    }
    for (const shot of bolts) if (shot.life > 0)
      line(g, shot.x, shot.y, shot.x - shot.vx * .027, shot.y - shot.vy * .027, shot.hostile ? hot : ice, 7);
    if (!dead) {
      g.save(); g.translate(pilot.x, pilot.y); g.scale(fit, 1);
      if (immune > 0) ring(g, 0, 0, 34, ice, .67);
      cockpit(g, 0, 0, lastX, lastY); g.restore();
    }
    if (pulseTime > 0) {
      const r = 236 * (1 - pulseTime / .56);
      ring(g, pulseX, pulseY, r, ice);
      ring(g, pulseX, pulseY, r + 15, color, .7);
    }
    slab(g, 0, 174, 720, 79, "#161634", 0);
    title(g, name, 360, 193, 27, color);
    title(g, won ? "¡Victoria!" : !orderReady() ? "Listen for the well" : exit ? "Enter the open portal"
      : phase === 2 && armed && !exposed ? "Pulse near the Queen" : queenOrders[phase], 360, 229, 23, ice);
    for (let i = 0; i < 2; i++) {
      const x = i ? 568 : 152, ink = i ? "#ef92f5" : "#6adefb";
      glass(g, x - 104, 883, 208, 106, "#25325a", 29);
      ring(g, x, stickY, 39, ink, .65);
      oval(g, x + 35 * (i ? ax : mx), stickY + (i ? ay : my) * 32, 22, 23, "#657badcc");
      title(g, i ? "Aim / fire" : "Move", x, stickY, 20, "#edffff");
    }
    glass(g, 290, 891, 140, 91, charge ? "#425a74" : "#382b52", 19);
    title(g, "Pulse " + charge, 360, stickY, 26, charge ? gold : color);
    if (transition) {
      slab(g, 58, 388, 604, 133, "#161634", 17);
      title(g, phase === 0 ? "Hall of reflections" : phase === 1 ? "Mirrored cage" : "The Queen's heart", 360, 429, 34, color);
      title(g, queenOrders[phase], 360, 478, 22, ice, 580);
    }
  }

  return {
    listen, cancel, reset, step, guide, pulse, hint, word, paint, mark: () => impact, remember: memory.remember,
    takeCall: () => { const value = requested; requested = false; return value; },
    takeWarning: () => { const value = warned; warned = false; return value; },
    acknowledge: (version: number) => { if (version === order) heard = true; }, version: () => order,
    debug: () => ({ phase, time, pilot: { ...pilot }, center: { ...center }, gate: { ...gate }, wells: wells.map(w => ({ ...w })),
      mx, my, ax, ay, order, heard, revealed, ready: orderReady(), word: word(), correct, armed, immune, dead,
      charge, exposed, armor, exit, dispelled, prismsLeft, currentPrism, reflect, shots, bent,
      gateX, gapWidth, latches: [...heldLatches], beamTime, beamLane,
      foes: foes.filter(f => f.life > 0).map(f => ({ ...f })),
      bolts: bolts.filter(b => b.life > 0).map(b => ({ ...b })) }),
  };
}
