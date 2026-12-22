import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";

export const aguijonOrders = [
  "Catch the called module and fan shots into both live relays",
  "Power the beam and track the slit between the moving prisms",
  "Fan out to break the plates, then switch to burn through the heart",
] as const;

const cyan = "#91ffff", amber = "#ffe099", violet = "#d7a5ff", danger = "#ff816d";
const periods = [4.4, 3.8, 3.25];
const heights = [434, 434, 395];
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

export function aguijonCenter(stage: number, time: number) {
  return 360 + Math.sin(time * (stage === 1 ? 1.27 : 1.02)) * (stage === 1 ? 131 : 86);
}

export function aguijonOpen(stage: number, time: number, part: number, sync: number) {
  if (time < 1.3) return false;
  if (sync > 0 && stage === 0) return true;
  const cycle = (time - 1.3 + part * (stage === 0 ? 1.86 : .67)) % periods[stage];
  return cycle < (stage === 1 ? 1.62 : part === 2 ? 1.48 : 1.94);
}

export function aguijonContact(from: number, to: number, height: number, x: number, target: number, radius: number) {
  return from >= height && to < height && Math.abs(x - target) < radius;
}

type Shot = { x: number; y: number; vx: number; vy: number; live: boolean; beam: boolean };
type Outcome = "none" | "module" | "wrong" | "hurt" | "pulse" | "parry" | "part" | "strike";
const shotPool = (n: number) => Array.from({ length: n }, (): Shot =>
  ({ x: 0, y: 0, vx: 0, vy: 0, live: false, beam: false }));

function text(g: G, value: string, x: number, y: number, size: number, color: string) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(value, x, y);
}

export function aguijonSiege(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const player = { x: 360, y: 826 }, target = { ...player }, mark = { ...player };
  const shots = shotPool(64), bolts = shotPool(44);
  const hp = new Uint8Array(3);
  const plates: (HTMLCanvasElement | undefined)[] = [];
  const pictures = new Map<string, HTMLCanvasElement>();
  let stage = 0, time = 0, named = 0, slots = 2, version = 0;
  let fire = 0, hazard = 0, guard = 0, sync = 0, shock = 0, charge = 0, lock = 0, guidance = 0;
  let salvo = 0, parries = 0, blocked = 0, closed = 0, pulseCount = 0;
  let beam = false, armed = false, touch = false, calledWord = false, pulseEffect = false;

  const word = () => words[named].es;
  const weapon = () => stage === 1 || (stage === 2 && !hp[0] && !hp[1]);
  const partX = (part: number, t = time) => aguijonCenter(stage, t) + (part === 2 ? 0 : part === 1 ? 133 : -133);
  const partY = (part: number) => part === 2 ? heights[stage] - 43 : heights[stage] + 18 * part;
  const opening = (part: number) => aguijonOpen(stage, time, part, sync) && (part !== 2 || !hp[0] && !hp[1]);
  const parcelY = () => 529 + ((time + .2) % 4.9) * 61;
  const parcelX = (i: number) => slots < 2 ? 360 : (i ? 522 : 198) + Math.sin(time * 1.53 + i * 1.2) * 49;
  const guardGap = (n: number) =>
    stage === 0 ? (n % 2 ? 194 : 526) : stage === 1 ? 360 + 157 * Math.sin(n * 1.72) : n % 3 === 0 ? 360 : n % 3 === 1 ? 534 : 186;

  function picture(w: Word) {
    const prior = pictures.get(w.id);
    if (prior || typeof document === "undefined") return prior;
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 76;
    const g = canvas.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 48, 38, 54);
    pictures.set(w.id, canvas);
    return canvas;
  }
  function announce() {
    version++;
    calledWord = true;
    c.setPrompt({ say: word(), es: word(), en: "Fly through the called weapon module" });
  }
  function reset(phase: number, order: number) {
    stage = phase;
    const side = order % 2;
    slots = Math.min(2, vocabulary.deal(words, stage + 1 - side));
    named = side % slots;
    for (let i = 0; i < slots; i++) plates[i] = picture(words[i]);
    time = guard = sync = shock = lock = guidance = salvo = parries = blocked = closed = pulseCount = 0;
    fire = .15;
    hazard = 2.45;
    charge = 1;
    beam = armed = touch = pulseEffect = false;
    hp[0] = stage === 1 ? 0 : stage === 2 ? 5 : 4;
    hp[1] = hp[0];
    hp[2] = stage === 0 ? 0 : stage === 1 ? 8 : 12;
    for (const shot of shots) shot.live = false;
    for (const bolt of bolts) bolt.live = false;
    player.x = target.x = 360;
    player.y = target.y = 826;
    announce();
  }
  function called() {
    const pending = calledWord;
    calledWord = false;
    return pending;
  }
  function aim(x: number, y: number) {
    target.x = clamp(x, 43, 677);
    target.y = clamp(y, 510, 867);
  }
  function toggle() {
    beam = !beam;
    c.sfx("flip");
  }
  function pulse() {
    if (!charge || shock > 0) return;
    charge--;
    pulseCount++;
    guard = 1.18;
    shock = .72;
    pulseEffect = true;
    for (const b of bolts) {
      if (b.live && Math.hypot(b.x - player.x, b.y - player.y) < 121) {
        parries++;
        sync = Math.max(sync, 1.6);
      }
      b.live = false;
    }
  }
  function down(p: Pt) {
    if (p.y >= 884) {
      if (p.x < 181) toggle();
      else if (p.x > 539) pulse();
      return;
    }
    touch = true;
    aim(p.x, p.y);
  }
  function move(p: Pt) { if (touch) aim(p.x, p.y); }
  function up(p: Pt) { move(p); touch = false; }
  function cancel() { touch = false; aim(player.x, player.y); }
  function arrow(d: Dir) {
    if (touch) return;
    if (d === "left" || d === "right") aim(player.x + (d === "left" ? -58 : 58), player.y);
    else aim(player.x, player.y + (d === "up" ? -48 : 48));
  }
  function emit(pool: Shot[], x: number, y: number, vx: number, vy: number, focused: boolean) {
    for (const s of pool) {
      if (s.live) continue;
      s.x = x;
      s.y = y;
      s.vx = vx;
      s.vy = vy;
      s.beam = focused;
      s.live = true;
      return;
    }
  }
  function attack() {
    const gap = guardGap(salvo++);
    for (let k = 0; k < 9; k++) {
      const x = 40 + k * 80;
      if (Math.abs(x - gap) < (stage === 2 ? 79 : 102)) continue;
      if (stage === 1) {
        emit(bolts, x, 480, k % 2 ? -29 : 29, 255, false);
      } else {
        emit(bolts, x, 485, stage === 0 ? 0 : (gap - x) * .11, stage === 2 ? 310 : 235, false);
        if (stage === 2) emit(bolts, x, 438, (x - gap) * .09, 298, true);
      }
    }
  }
  function caught(): Outcome {
    if (armed || lock || time < .66) return "none";
    const y = parcelY();
    if (Math.abs(y - player.y) > 45) return "none";
    for (let i = 0; i < slots; i++) {
      const x = parcelX(i);
      if (Math.abs(x - player.x) > 53) continue;
      mark.x = x; mark.y = y;
      if (i !== named) {
        lock = 1.44;
        guard = Math.max(1, guard);
        announce();
        return "wrong";
      }
      armed = true;
      beam = stage === 1;
      charge = Math.min(4, charge + (stage > 0 ? 3 : 2));
      c.setPrompt({ say: word(), es: word(), en: aguijonOrders[stage] });
      return "module";
    }
    return "none";
  }

  function step(dt: number): Outcome {
    let result: Outcome = "none";
    time += dt;
    lock = Math.max(0, lock - dt);
    guard = Math.max(0, guard - dt);
    guidance = Math.max(0, guidance - dt);
    sync = Math.max(0, sync - dt);
    shock = Math.max(0, shock - dt);
    if (!touch) {
      const horizontal = +c.held("right") - +c.held("left");
      const vertical = +c.held("down") - +c.held("up");
      if (horizontal || vertical) aim(player.x + horizontal * 62, player.y + vertical * 62);
    }
    const dx = target.x - player.x, dy = target.y - player.y;
    const blend = Math.min(1, dt * 12);
    player.x += dx * blend;
    player.y += dy * blend;
    if (pulseEffect) {
      pulseEffect = false;
      mark.x = player.x; mark.y = player.y;
      result = sync >= 1.45 ? "parry" : "pulse";
    }
    const pickup = caught();
    if (pickup !== "none") return pickup;
    if (time >= hazard) {
      attack();
      hazard += periods[stage];
    }
    if ((fire -= dt) <= 0) {
      const muzzle = player.y - 34;
      if (beam) emit(shots, player.x, muzzle, 0, 970, true);
      else {
        emit(shots, player.x - 19, muzzle, -138, 730, false);
        emit(shots, player.x, muzzle, 0, 750, false);
        emit(shots, player.x + 19, muzzle, 138, 730, false);
      }
      fire = beam ? .145 : .215;
    }
    for (const b of bolts) {
      if (!b.live) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > 901) b.live = false;
      if (!guard && Math.hypot(b.x - player.x, b.y - player.y) < 29) {
        b.live = false;
        guard = 1.16;
        mark.x = b.x; mark.y = b.y;
        result = "hurt";
      }
    }
    for (const s of shots) {
      if (!s.live) continue;
      const last = s.y;
      s.x += s.vx * dt;
      s.y -= s.vy * dt;
      if (s.y < 240 || s.x < 0 || s.x > 720) { s.live = false; continue; }
      if (!armed) continue;
      if (stage === 1 && last >= heights[1] && s.y < heights[1] &&
        Math.abs(s.x - partX(2)) >= 40 && Math.abs(s.x - partX(2)) < 169) {
        s.live = false;
        closed++;
        continue;
      }
      for (let i = 0; i < hp.length; i++) {
        if (!hp[i] || !aguijonContact(last, s.y, partY(i), s.x, partX(i), i === 2 ? 30 : 43)) continue;
        s.live = false;
        if (s.beam !== (i === 2)) { blocked++; break; }
        if (!opening(i)) { closed++; break; }
        if (--hp[i] > 0) break;
        if (result !== "hurt") {
          mark.x = partX(i); mark.y = partY(i);
          result = "part";
        }
        // Victory takes priority if a last shot and a hit arrive together.
        if (!hp[0] && !hp[1] && !hp[2]) return "strike";
        break;
      }
    }
    return result;
  }
  function guide() {
    if (!armed) {
      aim(parcelX(named), parcelY());
      return;
    }
    const part = hp[0] ? 0 : hp[1] ? 1 : 2;
    beam = weapon();
    const y = 794;
    const flight = (y - 34 - partY(part)) / (beam ? 970 : 750);
    const desired = partX(part, time + flight + .14);
    for (const b of bolts) {
      if (!b.live || b.y < y - 143 || b.y > y + 15) continue;
      if (Math.abs(b.x - player.x) < 66 || Math.abs(b.x - desired) < 56) {
        if (charge) pulse();
        else {
          let safeX = desired, widest = 0;
          for (let lane = 75; lane < 720; lane += 80) {
            let room = 720;
            for (const bolt of bolts)
              if (bolt.live && bolt.y > y - 169 && bolt.y < y + 20)
                room = Math.min(room, Math.abs(lane - bolt.x));
            if (room <= widest) continue;
            widest = room;
            safeX = lane;
          }
          aim(safeX, y);
          return;
        }
        break;
      }
    }
    aim(desired, y);
  }
  function hint() {
    if (!armed) announce();
    guidance = 3.5;
  }
  function instruction() {
    return !armed ? "Fly through the called module" : stage === 0 ? "Spread · shoot both live relays"
      : stage === 1 ? "Beam · follow the open prism slit"
      : hp[0] || hp[1] ? "Spread · break the left and right plates" : "Switch to beam · strike the open heart";
  }

  function paint(g: G, fit: number, reduced: boolean) {
    const gap = guardGap(salvo), alert = hazard - time;
    if (alert < .79) {
      for (let x = 40; x < 720; x += 80) {
        if (Math.abs(x - gap) < (stage === 2 ? 79 : 102)) continue;
        line(g, x, 492, x, 858, stage === 2 ? "#ff765c73" : "#ff90654d", 2.8);
      }
      line(g, gap - 41, 855, gap + 41, 855, cyan, 6);
    }
    if (stage === 1) {
      const center = partX(2), height = heights[1], glow = opening(2) && armed ? cyan : "#d16c9f";
      for (let side = -1; side < 2; side += 2) {
        const inner = center + side * 40, outer = center + side * 164;
        line(g, inner, height, outer, height, "#4a2b68", 25);
        line(g, inner, height + 7, outer, height + 7, glow, 5);
        line(g, outer, height, inner, height - 24, violet, 3);
      }
    }
    for (let i = 0; i < hp.length; i++) {
      if (!hp[i]) continue;
      const x = partX(i), y = partY(i), open = opening(i) && armed;
      const glow = open ? i === 2 ? cyan : amber : "#ba5aa0";
      g.save();
      g.translate(x, y);
      g.scale(fit, 1);
      if (guidance > 0) ring(g, 0, 0, i === 2 ? 56 : 58, "#fef0b7aa", 3);
      if (i === 2) {
        g.rotate(reduced ? 0 : time * .92);
        for (let arm = 0; arm < 4; arm++) {
          g.rotate(Math.PI / 2);
          slab(g, -9, -69, 18, 33, "#572a65", 5);
          line(g, 0, -62, 0, -41, glow, 4);
        }
        oval(g, 0, 0, 37, 37, "#221636");
        ring(g, 0, 0, 36, glow, 6);
        oval(g, 0, 0, 14, 24, glow);
      } else {
        slab(g, -49, -36, 98, 72, "#28183e", 13);
        slab(g, -42, -30, 84, 59, "#783d79", 11);
        for (let j = -1; j <= 1; j++) line(g, j * 21 - 6, -17, j * 21 + 6, 16, glow, 8);
      }
      g.restore();
      for (let n = 0; n < hp[i]; n++)
        slab(g, x + (n - hp[i] / 2) * 9 * fit, y - 50, 7 * fit, 5, glow, 2);
    }
    for (const s of shots)
      if (s.live) line(g, s.x, s.y, s.x - s.vx * .022, s.y + (s.beam ? 50 : 19), s.beam ? cyan : amber, (s.beam ? 6 : 4) * fit);
    for (const b of bolts)
      if (b.live) {
        line(g, b.x, b.y, b.x - b.vx * .12, b.y - (b.beam ? 38 : 27), "#e84976", 16 * fit);
        oval(g, b.x, b.y, 8 * fit, 13, danger);
      }
    if (!armed && time >= .66) {
      for (let i = 0; i < slots; i++) {
        const x = parcelX(i), y = parcelY(), image = plates[i];
        g.save();
        g.translate(x, y); g.scale(fit, 1);
        const lit = i === named && guidance > 0;
        ring(g, 0, 0, 51, lit ? amber : violet, lit ? 8 : 3);
        oval(g, 0, 0, 44, 43, "#231738");
        if (image) g.drawImage(image, -48, -38);
        g.restore();
      }
    }
    g.save();
    g.translate(player.x, player.y);
    g.scale(fit, 1);
    const tilt = clamp((target.x - player.x) * .003, -.23, .23);
    g.rotate(tilt);
    const thrust = reduced ? 28 : 28 + 11 * Math.sin(time * 35);
    oval(g, 0, 23, 13, thrust, "#e16aff9e");
    oval(g, 0, 18, 6, thrust - 4, cyan);
    g.fillStyle = "#212849";
    g.beginPath();
    g.moveTo(0, -39); g.lineTo(48, 19); g.lineTo(23, 13);
    g.lineTo(16, 27); g.lineTo(-16, 27); g.lineTo(-23, 13); g.lineTo(-48, 19); g.closePath(); g.fill();
    line(g, -45, 17, 0, -36, violet, 5);
    line(g, 0, -36, 45, 17, "#efb9f8", 5);
    oval(g, 0, -12, 9, 14, beam ? cyan : amber);
    if (guard) ring(g, 0, 0, 52, "#a9ffffa8", 3);
    if (shock && !reduced) ring(g, 0, 0, 47 + (.72 - shock) * 285, "#a9ffffb8", 6);
    g.restore();
  }
  function controls(g: G, fit: number) {
    glass(g, 15, 885, 152, 90, "#68438a", 17);
    glass(g, 553, 885, 152, 90, charge ? "#366581" : "#373452", 17);
    g.save();
    g.translate(91, 928); g.scale(fit, 1);
    text(g, beam ? "BEAM" : "SPREAD", 0, 0, 24, beam ? cyan : amber);
    g.restore();
    g.save();
    g.translate(629, 928); g.scale(fit, 1);
    text(g, "◎  " + charge, 0, 0, 27, cyan);
    g.restore();
  }

  return {
    reset, called, word, pulse, toggle, down, move, up, cancel, arrow, step, guide, hint, instruction, paint, controls,
    remember: vocabulary.remember, version: () => version, position: () => player, impact: () => mark,
    debug: () => ({ time, beam, charge, armed, blocked, closed, parries, pulseCount,
      x: player.x, y: player.y, left: hp[0], right: hp[1], heart: hp[2], word: word(),
      cargoX: parcelX(named), decoyX: slots > 1 ? parcelX(1 - named) : null, cargoY: parcelY(),
      targetX: partX(hp[0] ? 0 : hp[1] ? 1 : 2), targetOpen: opening(hp[0] ? 0 : hp[1] ? 1 : 2),
      bolts: bolts.filter((bolt) => bolt.live).map(({ x, y }) => ({ x, y })),
      shots: shots.filter((shot) => shot.live).map(({ y, beam: focused }) => ({ y, focused })),
    }),
  };
}

export function paintAguijon(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const wing = reduced ? 0 : Math.sin(time * (phase + 2)) * .16;
  const light = hit > 0 ? "#fff2bc" : phase === 0 ? amber : phase === 1 ? cyan : "#ffa2dc";
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.rotate(wing);
    g.fillStyle = "#502658";
    g.beginPath();
    g.moveTo(18, -42); g.lineTo(173, -112); g.lineTo(155, -53); g.lineTo(113, 34);
    g.lineTo(53, 56); g.closePath(); g.fill();
    g.fillStyle = "#92577e";
    g.beginPath();
    g.moveTo(24, -39); g.lineTo(167, -106); g.lineTo(145, -63); g.lineTo(52, -11); g.closePath(); g.fill();
    g.fillStyle = "#321d51";
    g.beginPath();
    g.moveTo(54, -6); g.lineTo(144, -55); g.lineTo(108, 24); g.lineTo(65, 43); g.closePath(); g.fill();
    line(g, 21, -39, 171, -110, "#bd74ac", 7);
    line(g, 44, -15, 138, -49, light, 5);
    line(g, 48, 11, 113, 34, "#8b54aa", 5);
    if (phase === 2) {
      line(g, 120, -1, 162, 49, "#e27182", 14);
      line(g, 162, 49, 146, 72, light, 9);
    }
    g.restore();
  }
  for (let j = 0; j < 6; j++) {
    const x = Math.sin(time * 1.8 - j * .39) * (6 + j * 3);
    oval(g, x, -80 - j * 8, 26 - j * 3, 22 - j * 2, j % 2 ? "#724169" : "#a05879");
  }
  oval(g, 0, -15, 47, 66, "#291838");
  oval(g, 0, -25, 39, 52, "#9d517f");
  oval(g, 7, -23, 30, 43, "#643558");
  line(g, -32, -38, -30, -12, "#e296bb", 5);
  line(g, 25, -28, 34, -9, "#331941", 7);
  oval(g, 0, -37, 27, 29, "#411f59");
  ring(g, 0, -37, 27, light, 5);
  oval(g, -13, 4, 7, 12, light);
  oval(g, 13, 4, 7, 12, light);
  line(g, -30, 18, -48, 57, "#945287", 13);
  line(g, 30, 18, 48, 57, "#945287", 13);
}
