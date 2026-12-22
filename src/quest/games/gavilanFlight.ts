import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const gavilanOrders = [
  "Fly through the named feather, then stay inside the hawk's dive gap",
  "Use the named wind feather to thread the moving canyon rings",
  "Fly the named storm feather through both seals and enter the open storm eye",
] as const;

type Kind = "stone" | "feather" | "dive" | "wind" | "ring" | "seal" | "eye";
type Gate = { z: number; y: number; r: number; kind: Kind; wind?: number };
const routes: readonly (readonly Gate[])[] = [
  [
    { z: 295, y: 555, r: 92, kind: "stone" },
    { z: 555, y: 615, r: 133, kind: "feather" },
    { z: 849, y: 569, r: 85, kind: "dive" },
    { z: 1118, y: 649, r: 84, kind: "stone" },
    { z: 1460, y: 579, r: 75, kind: "ring" },
  ],
  [
    { z: 285, y: 635, r: 86, kind: "wind", wind: -1 },
    { z: 553, y: 594, r: 132, kind: "feather" },
    { z: 844, y: 553, r: 83, kind: "wind", wind: 1 },
    { z: 1108, y: 649, r: 76, kind: "ring" },
    { z: 1382, y: 571, r: 75, kind: "wind", wind: -1 },
    { z: 1690, y: 595, r: 68, kind: "ring" },
  ],
  [
    { z: 300, y: 581, r: 88, kind: "dive" },
    { z: 585, y: 627, r: 133, kind: "feather" },
    { z: 888, y: 557, r: 72, kind: "seal" },
    { z: 1145, y: 674, r: 79, kind: "wind", wind: 1 },
    { z: 1412, y: 624, r: 69, kind: "seal" },
    { z: 1795, y: 617, r: 67, kind: "eye" },
  ],
];
const pace = [203, 223, 235];
const clouds = ["#3f3049", "#274a61", "#392849"];
const stone = ["#674754", "#476b7c", "#624064"];
const glow = ["#ffda93", "#9de9fa", "#edb2ff"];
const flame = "#ff7868", mint = "#a3ffdf", pearl = "#ecf6ee";
const X = 168, floor = 894, ceiling = 437, home = 617, gravity = 895, gap = 57;
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
export function gavilanEye(time: number) { return time % 5.4 < 2.7 ? -1 : 1; }
export function gavilanOpening(kind: Kind, base: number, time: number, phase: number) {
  if (kind === "eye") return base + 95 * gavilanEye(time);
  if (kind === "wind") return base + Math.sin(time * (1.62 + phase * .34)) * 37;
  if (kind === "dive") return base + Math.sin(time * (1.92 + phase * .27)) * 51;
  if (kind === "ring" && phase === 1) return base + Math.sin(time * 2.2) * 30;
  return base;
}
type Result = "none" | "wrong" | "miss" | "crash" | "guard" | "feather" | "ring" | "seal" | "strike";

export function gavilanFlight(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [], images: (HTMLCanvasElement | undefined)[] = [];
  const cards = new Map<string, HTMLCanvasElement>();
  const bird: Pt = { x: X, y: home }, mark: Pt = { x: X, y: home };
  const trailY = new Float32Array(14);
  const gold = "#ffe4a7";
  let phase = 0, index = 0, named = 0, slots = 2, version = 0, seals = 0, rings = 0, flaps = 0;
  let time = 0, distance = 0, velocity = 0, flapWait = 0, sample = 0, frame = 0, pause = 0, wind = 0;
  let savedIndex = 0, savedDistance = 0, savedY = home, hintFor = 0, pulse = 0;
  let guideTime = -1, guideInterval = .132;
  let feather = false, shield = false, call = false, stroke = false, announced = "", sampledY = home;
  const gate = () => routes[phase][index];
  const word = () => words[named].es;
  const flapStrength = () => feather && phase === 2 ? 375 : 343;
  const predicted = (obstacle: Gate) => time + Math.max(0, obstacle.z - distance) / pace[phase];
  const center = (obstacle: Gate, t: number) => gavilanOpening(obstacle.kind, obstacle.y, t, phase);

  function picture(w: Word) {
    const cached = cards.get(w.id);
    if (cached || typeof document === "undefined") return cached;
    const card = document.createElement("canvas");
    card.width = 115;
    card.height = 78;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 57, 39, 57);
    cards.set(w.id, card);
    return card;
  }
  function announce() {
    version++;
    call = true;
    announced = "Pluma  ·  " + word();
    c.setPrompt({ say: word(), es: word(), en: "Fly through the pictured feather named in Spanish" });
  }
  function restore() {
    index = savedIndex;
    distance = savedDistance;
    bird.y = savedY;
    sampledY = bird.y;
    trailY.fill(savedY);
    velocity = wind = flapWait = 0;
    stroke = false;
  }
  function reset(stage: number, order: number) {
    phase = stage;
    const side = order % 2;
    slots = Math.min(2, vocabulary.deal(words, stage + 1 - side));
    named = side % slots;
    for (let i = 0; i < slots; i++) images[i] = picture(words[i]);
    time = savedIndex = savedDistance = frame = sample = seals = rings = pulse = flaps = hintFor = 0;
    feather = shield = false;
    savedY = home;
    guideTime = -1;
    guideInterval = .132;
    restore();
    pause = 0;
    announce();
  }
  function called() { const cue = call; call = false; return cue; }
  function signal() { const output = stroke; stroke = false; return output; }
  function flap() {
    if (pause > 0 || flapWait > 0 || !gate()) return;
    velocity = -flapStrength();
    flapWait = .13;
    stroke = true;
    flaps++;
  }
  function checkpoint(obstacle: Gate, y: number) {
    savedIndex = index + 1;
    savedDistance = obstacle.z + 14;
    savedY = clamp(y, ceiling + 59, floor - 60);
  }
  function hit(reason: Result): Result {
    mark.x = X;
    mark.y = clamp(bird.y, ceiling + 18, floor - 18);
    pause = .55;
    pulse = 1;
    const protectedHit = shield && reason === "crash";
    if (protectedHit) {
      shield = false;
      c.setPrompt({ say: word(), es: word(), en: instruction() });
    }
    if (!feather) announce();
    restore();
    return protectedHit ? "guard" : reason;
  }
  function contact(obstacle: Gate, at: number, earned: boolean): Result {
    mark.x = X;
    mark.y = at;
    const aperture = center(obstacle, time);
    const window = obstacle.r + (earned ? 8 : 0);
    if (obstacle.kind === "feather") {
      const wanted = aperture + (slots === 1 ? 0 : named === 0 ? -gap : gap);
      if (Math.abs(at - wanted) > (earned ? 42 : 36)) {
        const other = aperture + (named === 0 ? gap : -gap);
        return hit(slots > 1 && Math.abs(at - other) <= 42 ? "wrong" : "miss");
      }
      feather = shield = true;
      pulse = .64;
      checkpoint(obstacle, at);
      c.setPrompt({ say: word(), es: word(), en: instruction() });
      return "feather";
    }
    if (Math.abs(at - aperture) > window) return hit("crash");
    if (obstacle.kind === "seal") {
      seals++;
      pulse = .48;
      checkpoint(obstacle, at);
      c.setPrompt({ say: word(), es: word(), en: instruction() });
      return "seal";
    }
    if (index === routes[phase].length - 1 && feather && (phase !== 2 || seals === 2)) return "strike";
    if (obstacle.kind === "ring" && Math.abs(at - aperture) < 38) {
      rings++;
      return "ring";
    }
    return "none";
  }
  function step(dt: number, earned: boolean): Result {
    time += dt;
    flapWait = Math.max(0, flapWait - dt);
    pulse = Math.max(0, pulse - dt);
    hintFor = Math.max(0, hintFor - dt);
    if (pause > 0) { pause = Math.max(0, pause - dt); return "none"; }
    const obstacle = gate();
    if (!obstacle) return "none";
    const prior = distance, oldY = bird.y;
    distance += dt * pace[phase];
    const ahead = obstacle.z - distance;
    const gust = obstacle.kind === "wind" && ahead < 190 && ahead > -12 ? obstacle.wind ?? 0 : 0;
    wind += clamp(gust - wind, -dt * 5, dt * 5);
    velocity += dt * (gravity + 320 * wind * (phase === 1 && feather ? .24 : 1));
    velocity = clamp(velocity, -455, 572);
    bird.y += dt * velocity;
    if (bird.y < ceiling || bird.y > floor) return hit("crash");
    sample += dt;
    if (sample >= .04) {
      sample %= .04;
      frame = (frame + 1) % trailY.length;
      trailY[frame] = bird.y;
    }
    if (distance < obstacle.z) return "none";
    sampledY = oldY + (bird.y - oldY) * (obstacle.z - prior) / Math.max(1e-6, distance - prior);
    const signal = contact(obstacle, sampledY, earned);
    if (signal !== "wrong" && signal !== "miss" && signal !== "crash" && signal !== "guard" && signal !== "strike") index++;
    return signal;
  }
  function guide() {
    const obstacle = gate();
    if (!obstacle || pause > 0) return;
    const step = time - guideTime;
    if (guideTime >= 0 && step > .014 && step < .29)
      guideInterval = guideInterval * .53 + step * .47;
    guideTime = time;
    const until = (obstacle.z - distance) / pace[phase];
    let aim = center(obstacle, predicted(obstacle));
    if (obstacle.kind === "feather" && slots === 2) aim += named === 0 ? -gap : gap;
    const accel = gravity + 320 * wind * (phase === 1 && feather ? .24 : 1);
    if (until > .64) {
      if (velocity > -151 && bird.y + velocity * .16 + accel * .0128 > aim + 34) flap();
      return;
    }
    // Sample the same discrete strokes a player can take before the flight line.
    // Re-plan after each actual input so a missed stroke never moves the bird.
    const interval = clamp(guideInterval, .079, .23), count = Math.ceil(until / interval);
    let best = Infinity, now = false;
    for (let mask = 0; mask < (1 << count); mask++) {
      if (mask & 1 && flapWait > 1e-4) continue;
      let y = bird.y, v = velocity, risk = 0, wait = flapWait;
      for (let i = 0; i < count; i++) {
        if (mask & (1 << i)) {
          if (wait > 1e-4) { risk = Infinity; break; }
          v = -flapStrength();
          wait = .13;
        }
        const span = Math.min(interval, until - i * interval);
        wait -= span;
        y += (v + accel * span * .5) * span;
        v = clamp(v + accel * span, -455, 572);
        risk += Math.max(0, ceiling + 13 - y, y - floor + 13) * 12;
      }
      const cost = Math.abs(y - aim) + risk + .038 * Math.abs(v);
      if (cost < best) { best = cost; now = (mask & 1) !== 0; }
    }
    if (now) flap();
  }
  function hint() { hintFor = 2.7; }
  function instruction() {
    if (!feather) return announced;
    if (phase === 1) return "Wind feather  ·  Gusts push you less";
    if (phase === 2) return seals < 2 ? "Storm feather  ·  Fly through both seals" : "Fly through the glowing storm eye";
    return shield ? "Feather shield  ·  Watch the dive gap" : "Keep clear of the cliffs";
  }

  function drawWalls(g: G, x: number, y: number, r: number, col: string) {
    const top = y - r, bottom = y + r;
    if (top > 442) {
      slab(g, x - 31, 438, 62, top - 438, col, 5);
      line(g, x - 26, top, x + 26, top, glow[phase], 4);
      line(g, x - 19, 448, x - 14, top - 10, "#11192965", 4);
    }
    if (bottom < 889) {
      slab(g, x - 31, bottom, 62, 891 - bottom, col, 5);
      line(g, x - 26, bottom, x + 26, bottom, glow[phase], 4);
      line(g, x + 21, bottom + 9, x + 17, 878, "#11192965", 4);
    }
  }
  function paint(g: G, fit: number, reduced: boolean) {
    g.fillStyle = clouds[phase];
    g.globalAlpha = .65;
    g.fillRect(0, 438, 720, 453);
    g.globalAlpha = 1;
    for (let i = 0; i < 8; i++) {
      const x = 822 - ((distance * .31 + i * 116) % 930), y = 466 + (i * 79) % 389;
      line(g, x - 75, y + 12, x + 23, y, phase === 2 ? "#b185f14f" : "#dddbfd49", phase === 2 ? 3 : 9);
    }
    for (let i = Math.max(0, index - 1); i < routes[phase].length; i++) {
      const obstacle = routes[phase][i];
      const x = X + obstacle.z - distance;
      if (x > 781) break;
      if (x < -72) continue;
      const at = predicted(obstacle), crossing = center(obstacle, at);
      const y = obstacle.kind === "eye" || reduced ? crossing : center(obstacle, time);
      if (obstacle.kind === "feather" && !feather) {
        for (let w = 0; w < slots; w++) {
          const dy = y + (slots === 1 ? 0 : w === 0 ? -gap : gap), card = images[w];
          oval(g, x, dy, 39 * fit, 28, "#273756");
          ring(g, x, dy, 26 * fit, gold);
          if (card) g.drawImage(card, x - 40 * fit, dy - 26, 80 * fit, 52);
        }
      } else if (obstacle.kind === "ring" || obstacle.kind === "seal") {
        g.save();
        g.translate(x, y);
        g.scale(fit, 1);
        g.strokeStyle = obstacle.kind === "seal" ? mint : glow[phase];
        g.lineWidth = 7;
        g.beginPath();
        g.ellipse(0, 0, 27, obstacle.r, 0, 0, Math.PI * 2);
        g.stroke();
        line(g, -21, -obstacle.r, 21, -obstacle.r, pearl, 3);
        g.restore();
        drawWalls(g, x, y, obstacle.r + 8, stone[phase]);
      } else if (obstacle.kind !== "feather") {
        drawWalls(g, x, y, obstacle.r, stone[phase]);
        if (obstacle.kind === "wind") {
          const direction = obstacle.wind ?? 0;
          for (let k = 0; k < 5; k++) {
            const fx = x - 158 + 37 * k;
            const drift = reduced ? 0 : ((time * 64 + k * 12) % 72 - 36) * direction;
            const tail = y + drift - 12 * direction, tip = y + drift + 16 * direction;
            line(g, fx, tail, fx + 11, tip, "#92eaff83", 3);
            line(g, fx + 11, tip, fx + 22, tail, "#92eaff83", 3);
          }
        } else if (obstacle.kind === "dive" || obstacle.kind === "eye") {
          const closed = obstacle.kind === "eye" ? obstacle.y - (y - obstacle.y) : y < 592 ? y + 132 : y - 132;
          line(g, x - 52, closed + 20, x + 52, closed - 20, "#ff776ba4", 12);
          line(g, x - 51, closed + 20, x + 49, closed - 20, "#ffe4a2a6", 3);
          if (obstacle.kind === "eye") {
            ring(g, x, y, 40 * fit, mint);
            ring(g, x, closed, 40 * fit, flame);
          }
        }
      }
      if (Math.abs(crossing - y) > 13 && !reduced && i === index) {
        line(g, x - 49, crossing, x - 35, crossing, mint, 4);
        line(g, x + 35, crossing, x + 49, crossing, mint, 4);
      }
      if (hintFor && i === index) {
        const dy = obstacle.kind === "feather" && slots > 1 ? crossing + (named ? gap : -gap) : crossing;
        line(g, X + 20, bird.y, x, dy, "#aaffefb0", 4);
      }
    }
    if (!reduced) for (let i = 1; i < trailY.length; i++) {
      oval(g, X - i * 8, trailY[(frame + trailY.length - i) % trailY.length], (9.4 - i * .42) * fit, 3.7, feather ? "#a1ffdc75" : "#d5ecff51");
    }
    g.save();
    g.translate(X, bird.y);
    g.scale(fit, 1);
    g.rotate(clamp(velocity / 980, -.39, .56));
    wing(g, reduced ? 0 : Math.sin(time * 18) * .48, feather ? mint : "#f2d3b6", "#69577a");
    if (shield || pulse) ring(g, 0, 0, 29 + pulse * 9, shield ? mint : gold);
    g.restore();
    if (phase === 2) for (let i = 0; i < 2; i++)
      oval(g, 342 + i * 34, 877, 8.3 * fit, 8.3, i < seals ? mint : "#666078");
  }

  return { reset, called, signal, flap, guide, hint, step, paint, instruction, remember: vocabulary.remember,
    word, position: () => bird, impact: () => mark, version: () => version, time: () => time, index: () => index,
    distance: () => distance, vy: () => velocity, named: () => named, rings: () => rings, seals: () => seals,
    feather: () => feather, shield: () => shield, flaps: () => flaps, wind: () => wind,
    eye: () => gavilanEye(time), sampledY: () => sampledY };
}

function wing(g: G, wave: number, body: string, shadow: string) {
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.rotate(side * (wave + .2));
    g.fillStyle = shadow;
    g.beginPath();
    g.moveTo(7, -6);
    g.quadraticCurveTo(-12, -25 * side, -44, -19 * side);
    g.lineTo(-30, 3 * side);
    g.lineTo(-24, 1 * side);
    g.lineTo(-18, 12 * side);
    g.closePath();
    g.fill();
    line(g, -32, -10 * side, -9, -1, body, 3);
    g.restore();
  }
  oval(g, -1, 2, 17, 10, body);
  oval(g, 11, -4, 9, 9, body);
  oval(g, 14, -5, 2.6, 2.9, "#212344");
  line(g, 18, -2, 26, 1, "#ffbe70", 4);
}

export function paintGavilan(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const beat = reduced ? 0 : Math.sin(time * (2.6 + phase * 1.02)) * .24;
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.rotate(-.14 - phase * .16 - beat);
    g.fillStyle = phase === 2 ? "#5c3e67" : "#6a465c";
    g.beginPath();
    g.moveTo(0, -23);
    g.quadraticCurveTo(38, -74, 95, -68);
    g.lineTo(164, -108);
    g.lineTo(136, -24);
    g.lineTo(109, 9);
    g.lineTo(97, -7);
    g.lineTo(76, 37);
    g.lineTo(64, 19);
    g.lineTo(39, 54);
    g.closePath();
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = hit > .11 ? pearl : "#d08c7b";
    g.stroke();
    for (let i = 0; i < 4; i++)
      line(g, 25 + i * 22, -32 - i * 7, 20 + i * 20, 34 - i * 15, "#c5929489", 4);
    g.restore();
  }
  oval(g, 0, 13, 32, 48, "#324052");
  oval(g, 0, -29, 24, 28, "#79566b");
  line(g, -18, -37, -5, -33, "#ffd98d", 6);
  line(g, 18, -37, 5, -33, "#ffd98d", 6);
  line(g, 0, -22, -4, -2, "#e39a59", 7);
}
