import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const hammerOrders = [
  "Ricochet into the named brick",
  "Charge the ball at a named brick, then hit the Hammer",
  "Charge the ball, bank off a rail and break the open core",
] as const;

export const hammerRail = 844;
const contact = 824, left = 48, right = 672;
const gate = [551, 657, 681], ceiling = 521;
const lanes = [145, 360, 575];
const speed = [290, 332, 374];
const mint = "#90ffdc", gold = "#ffe29c", hot = "#ff784c", indigo = "#16233d";

export function courtReflect(x: number) {
  const width = right - left;
  const offset = ((x - left) % (2 * width) + 2 * width) % (2 * width);
  return left + Math.min(offset, 2 * width - offset);
}

export function courtCoreX(phase: number, time: number) {
  return 360 + (phase === 1 ? 139 : 90) * Math.sin(time * (phase === 1 ? 1.45 : 1.8));
}

export function courtOpen(time: number) {
  return time % 2.8 < 1.94;
}

export function hammerCourt(c: GameCtx) {
  const words: Word[] = [];
  const vocabulary = arenaWords(c);
  const art = new Map<string, HTMLCanvasElement>();
  const frames: (HTMLCanvasElement | undefined)[] = [];
  const ball = { x: 360, y: 611, vx: 0, vy: 290 };
  const aim: Pt = { x: 360, y: hammerRail };
  const trailX = new Float32Array(8), trailY = new Float32Array(8);
  let head = 0, phase = 0, slot = 0, count = 0, order = 0, time = 0, revision = 0;
  let charged = false, banked = false, call = false, serving = 0, scorch = 0, fired = false;
  let prompt = "";
  let impactX = 360, impactY = ceiling;

  const rim = (wide: boolean) => wide ? 86 : 65;
  const slope = (offset: number, wide: boolean) => 2.38 * offset / rim(wide);
  const word = () => words[slot].es;

  function plaque(w: Word) {
    const saved = art.get(w.id);
    if (saved) return saved;
    if (typeof document === "undefined") return;
    const face = document.createElement("canvas");
    face.width = 128;
    face.height = 66;
    const g = face.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 64, 34, 49);
    art.set(w.id, face);
    return face;
  }

  function serve() {
    ball.x = 360;
    ball.y = 625;
    ball.vx = 0;
    ball.vy = speed[phase];
    fired = banked = false;
    serving = .8;
    trailX.fill(ball.x);
    trailY.fill(ball.y);
  }

  function reset(stage: number, index: number) {
    if (!order || stage !== phase) {
      phase = stage;
      time = 0;
      serve();
    }
    order = index;
    charged = false;
    // Begin in the middle so the first rally teaches the paddle's center hit.
    slot = index % 3;
    count = vocabulary.deal(words, Math.floor(index / 3));
    slot %= count;
    for (let i = 0; i < count; i++) frames[i] = plaque(words[i]);
    repeat();
  }

  function repeat() {
    revision++;
    call = true;
    prompt = "Rompe   ·   " + word();
    c.setPrompt({ say: word(), es: word(), en: "Bounce the ball into the named brick" });
  }

  function called() {
    if (!call) return false;
    call = false;
    return true;
  }

  function next(paddle: number, wide: boolean) {
    if (ball.vy < 0) {
      aim.x = paddle;
      return aim;
    }
    const dy = contact - ball.y;
    const landing = courtReflect(ball.x + ball.vx * Math.max(0, dy / ball.vy));
    const arrival = time + Math.max(0, dy / ball.vy) + serving;
    let best = Infinity;
    aim.x = Math.max(62, Math.min(658, landing));
    for (let offset = -rim(wide) + 6; offset <= rim(wide) - 6; offset += 2) {
      const paddle = landing - offset;
      if (paddle < 62 || paddle > 658) continue;
      const v = slope(offset, wide);
      const goalY = charged ? ceiling : gate[phase];
      const unreflected = landing + v * (contact - goalY);
      const crossing = courtReflect(unreflected);
      const willBank = unreflected < left || unreflected > right;
      const moment = arrival + (contact - goalY) / speed[phase];
      const target = charged ? courtCoreX(phase, moment) : lanes[slot];
      let score = Math.abs(target - crossing) + Math.abs(offset) * .08;
      if (!charged && Math.abs(target - crossing) > 82) {
        for (let i = 0; i < count; i++)
          if (i !== slot && Math.abs(lanes[i] - crossing) < 82) score += 450;
      }
      if (charged && phase === 2 && (!willBank || !courtOpen(moment))) score += 300;
      if (score < best) {
        best = score;
        aim.x = paddle;
      }
    }
    return aim;
  }

  function step(dt: number, x: number, wide: boolean) {
    time += dt;
    scorch = Math.max(0, scorch - dt);
    if (serving > 0) {
      serving = Math.max(0, serving - dt);
      return "wait";
    }
    if (ball.y > hammerRail + 35) {
      impactX = ball.x;
      impactY = ball.y;
      charged = false;
      repeat();
      serve();
      return "drain";
    }
    const previousY = ball.y, previousX = ball.x;
    const raw = previousX + ball.vx * dt;
    ball.x = courtReflect(raw);
    ball.y += ball.vy * dt;
    if (raw < left || raw > right) {
      ball.vx = -ball.vx;
      if (ball.vy < 0) banked = true;
    }
    trailX[head] = ball.x;
    trailY[head] = ball.y;
    head = (head + 1) % trailX.length;
    if (ball.vy > 0 && previousY <= contact && ball.y >= contact) {
      const landing = courtReflect(previousX + (raw - previousX) * (contact - previousY) / (ball.y - previousY || 1));
      if (Math.abs(landing - x) <= rim(wide)) {
        ball.x = landing;
        ball.y = contact;
        ball.vy = -speed[phase];
        ball.vx = slope(landing - x, wide) * speed[phase];
        banked = false;
        fired = true;
        return "return";
      }
    }
    if (ball.vy > 0) return "wait";
    if (!charged && previousY >= gate[phase] && ball.y <= gate[phase]) {
      const cross = courtReflect(previousX + (raw - previousX) * (previousY - gate[phase]) / (previousY - ball.y || 1));
      for (let i = 0; i < count; i++) {
        if (Math.abs(cross - lanes[i]) > 82) continue;
        impactX = cross;
        impactY = gate[phase];
        ball.x = cross;
        ball.y = impactY;
        ball.vy = speed[phase];
        ball.vx *= .68;
        if (i !== slot) {
          scorch = .5;
          repeat();
          return "wrong";
        }
        if (phase === 0) return "strike";
        charged = true;
        return "charge";
      }
    }
    if (ball.y <= ceiling) {
      const cross = courtReflect(previousX + (raw - previousX) * (previousY - ceiling) / (previousY - ball.y || 1));
      const hitTime = time - (ceiling - ball.y) / speed[phase];
      impactX = ball.x = cross;
      impactY = ball.y = ceiling;
      ball.vy = speed[phase];
      ball.vx *= .68;
      if (!charged) return "wait";
      if (Math.abs(courtCoreX(phase, hitTime) - cross) < (phase === 1 ? 78 : 86) &&
        (phase === 1 || (banked && courtOpen(hitTime)))) return "strike";
      scorch = .35;
      // The arm throws the rebound across the court instead of draining a heart remotely.
      ball.vy *= phase === 2 ? 1.43 : 1.22;
      ball.vx = (cross > 360 ? -1 : 1) * (phase === 2 ? 430 : 320);
      return "deflect";
    }
    return "wait";
  }

  function instruction() {
    if (!charged) return prompt;
    if (phase === 1) return "Aim for the sliding Hammer";
    if (!courtOpen(time)) return "Shutter closed · keep the ball alive";
    return banked && ball.vy < 0 ? "Bank charged · aim for the core" : "Bank off either rail into the open core";
  }

  function paint(g: G, x: number, wide: boolean, reduced: boolean, fit: number) {
    slab(g, 34, 505, 652, 389, "#091831ea", 16);
    for (let i = 0; i < 7; i++) {
      const py = 555 + i * 49;
      line(g, 45, py, 675, py, "#5b7ea82c", 2);
      for (let col = 0; col < 8; col++) {
        const px = 83 + col * 78 + (i % 2) * 35;
        line(g, px, py - 47, px, py, "#5b7ea825", 2);
      }
    }
    line(g, left - 14, 524, left - 14, 863, banked ? mint : "#5795b8", banked ? 13 : 8);
    line(g, right + 14, 524, right + 14, 863, banked ? mint : "#5795b8", banked ? 13 : 8);
    line(g, left, 879, right, 879, "#ff795288", 5);
    for (let i = 0; i < 12; i++)
      line(g, 57 + 54 * i, 876, 72 + 54 * i, 891, "#ff9a5b65", 4);
    if (phase) {
      const cx = courtCoreX(phase, time);
      const open = phase === 1 || courtOpen(time);
      const radiance = charged && open ? gold : "#5e7b9f";
      if (phase === 1) {
        line(g, 157, 509, 563, 509, "#d59d7c", 9);
        slab(g, cx - 85, 500, 170, 60, "#52435f", 12);
        slab(g, cx - 63, 504, 126, 41, radiance, 11);
        line(g, cx, 481, cx, 510, "#adbed6", 17);
      } else {
        slab(g, cx - 101, 501, 202, 59, "#583959", 11);
        oval(g, cx, 522, 47, 24, open ? radiance : hot);
        ring(g, cx, 522, 41 + (reduced ? 0 : 6 * Math.sin(time * 9)), open ? gold : hot);
        const gap = open ? 49 : 8;
        slab(g, cx - 94, 502, 94 - gap, 49, "#8b647d", 8);
        slab(g, cx + gap, 502, 94 - gap, 49, "#8b647d", 8);
      }
    }
    if (!charged) for (let i = 0; i < count; i++) {
      const cx = lanes[i], cy = gate[phase];
      slab(g, cx - 87, cy - 36, 174, 67, "#26314b", 12);
      slab(g, cx - 82, cy - 33, 164, 58, indigo, 9);
      line(g, cx - 68, cy - 29, cx + 68, cy - 29, "#ba9567", 6);
      line(g, cx - 64, cy + 22, cx + 64, cy + 22, "#495977", 4);
      const face = frames[i];
      if (face) {
        const width = 128 * Math.max(.63, fit);
        g.drawImage(face, cx - width / 2, cy - 39, width, 66);
      }
    }
    const radius = rim(wide);
    slab(g, x - radius - 4, hammerRail - 17, 2 * radius + 8, 35, "#263f5e", 13);
    slab(g, x - radius + 5, hammerRail - 13, 2 * radius - 10, 16, charged ? gold : mint, 9);
    for (let i = -1; i <= 1; i++)
      line(g, x + i * 27 - 7, hammerRail + 8, x + i * 27 + 7, hammerRail + 8, "#91bce0", 4);
    if (scorch) ring(g, impactX, impactY, 72 - scorch * 82, hot);
    if (!reduced && fired)
      for (let i = 0; i < trailX.length; i++) {
        const n = (head + i) % trailX.length;
        oval(g, trailX[n], trailY[n], 4 + i, 4 + i, charged ? "#fabc6477" : "#69ddff66");
      }
    oval(g, ball.x, ball.y, 16, 16, charged ? gold : "#95e7ff");
    oval(g, ball.x - 4, ball.y - 4, 7, 7, "#ffffff");
    if (ball.vy > 0) {
      const ghostX = courtReflect(ball.x + Math.max(0, (contact - ball.y) / ball.vy) * ball.vx);
      line(g, ghostX - 9, contact - 9, ghostX, contact, gold, 3);
      line(g, ghostX + 9, contact - 9, ghostX, contact, gold, 3);
      if (ball.y > 678 && Math.abs(ghostX - x) <= radius) {
        const angle = slope(ghostX - x, wide);
        const top = charged ? ceiling : gate[phase];
        const ink = charged ? "#ffe1989c" : "#94fff48a";
        for (let i = 1; i <= 8; i++) {
          const py = contact - (contact - top) * i / 8;
          oval(g, courtReflect(ghostX + angle * (contact - py)), py, 4, 4, ink);
        }
      }
    }
  }

  return {
    remember: vocabulary.remember, reset, called, word, repeat, next, step, paint, instruction,
    version: () => revision,
    x: () => ball.x, y: () => ball.y, vx: () => ball.vx, vy: () => ball.vy,
    markX: () => impactX, markY: () => impactY, charged: () => charged, banked: () => banked,
    time: () => time, lane: () => lanes[slot],
  };
}

// Weathered tower plates ride on the Hammer's three mechanical armatures.
export function paintHammer(g: G, time: number, phase: number, reaction: number, reduced: boolean) {
  const sway = reduced ? 0 : Math.sin(time * (4 + phase)) * (11 + phase * 6);
  const molten = reaction > 0 ? "#fff4c4" : phase === 2 ? "#ff965b" : "#edbc88";
  for (let side = -1; side <= 1; side += 2) {
    const elbow = side * (132 + phase * 11), fist = elbow + side * 42;
    line(g, side * 26, 21, elbow, -23 + side * sway, "#24223b", 32);
    line(g, elbow, -23 + side * sway, fist, 29 - side * sway, "#414663", 31);
    line(g, side * 26, 15, elbow, -27 + side * sway, "#b58279", 9);
    ring(g, elbow, -24 + side * sway, 19, molten);
    slab(g, fist - 33, 1 - side * sway, 66, 72, "#313952", 14);
    slab(g, fist - 29, 1 - side * sway, 57, 12, molten, 6);
    if (phase === 2) line(g, fist, 56 - side * sway, fist - side * 34, 87, "#ef865f", 8);
  }
  slab(g, -103, -75, 206, 151, "#151e38", 22);
  slab(g, -91, -64, 182, 120, "#40415b", 17);
  for (let row = 0; row < 3; row++) {
    const y = row * 34 - 59;
    for (let col = 0; col < 3; col++) {
      const x = col * 54 - 81;
      slab(g, x, y, 50, 29, (row + col) % 2 ? "#776477" : "#625b71", 5);
      line(g, x + 4, y + 5, x + 46, y + 5, "#a18788", 3);
    }
  }
  slab(g, -79, -21, 158, 34, "#141e36", 8);
  for (let i = -1; i <= 1; i += 2)
    line(g, i * 26, -4, i * 60, -11, molten, 8);
  if (phase === 0) slab(g, -56, 44, 112, 24, "#64546b", 6);
  else {
    oval(g, 0, 54, 34, 20, "#263957");
    ring(g, 0, 54, 22 + phase * 5, molten);
    if (phase === 2) ring(g, 0, 54, 41, "#fff09f9e");
  }
}
