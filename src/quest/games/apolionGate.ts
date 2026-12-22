import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const apolionOrders = [
  "Land on the named ward, then stomp the exposed breastplate",
  "Claim the named ward and double jump across the broken bridge",
  "Charge the named ward, break both wing latches and stomp the open heart",
] as const;

const gold = "#ffd996", mint = "#adffe4", flame = "#ff7258";
const ground = 858, gravity = 1160, jumpSpeed = 625, stepSpeed = 480;
const launchX = 360;
type Shelf = readonly [left: number, right: number, top: number];
const stages: readonly (readonly Shelf[])[] = [
  [[0, 218, ground], [286, 434, ground], [504, 720, ground], [154, 268, 735], [452, 566, 735]],
  [[0, 182, ground], [293, 427, ground], [538, 720, ground], [151, 262, 730], [458, 569, 730]],
  [[0, 170, ground], [296, 424, ground], [550, 720, ground], [156, 267, 729], [453, 564, 729], [57, 176, 606], [544, 663, 606], [304, 416, 652]],
];
const buttons = [{ x: 92, text: "←" }, { x: 218, text: "→" }, { x: 613, text: "Jump" }];
const stone = ["#50435c", "#304d63", "#4d355e"] as const;
const trim = ["#c0a68d", "#a4d2dc", "#d1a0ca"] as const;
const depths = ["#553349", "#213856", "#412340"] as const;
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));
export function apolionCrosses(oldY: number, newY: number, top: number) {
  return newY > oldY && oldY < top && newY >= top;
}
export function apolionHeartOpen(time: number) { return time % 3.5 < 2.24; }
export function apolionHeartX(time: number, phase: number) { return 360 + Math.sin(time * (1.14 + phase * .21)) * (32 + phase * 13); }
type Hit = "none" | "power" | "latch" | "strike" | "wrong" | "fall" | "fire" | "armor";

export function apolionGate(c: GameCtx) {
  const vocab = arenaWords(c), words: Word[] = [], pictures: (HTMLCanvasElement | undefined)[] = [];
  const cache = new Map<string, HTMLCanvasElement>();
  const foot: Pt = { x: launchX, y: ground }, mark: Pt = { x: launchX, y: ground };
  let phase = 0, time = 0, version = 0, slots = 2, named = 0, call = false, jumping = false;
  let target = launchX, vx = 0, vy = 0, shelf = 1, checkpoint = 1, rest = 0, shield = 0;
  let charged = false, reserve = false, latches = 0, contact = false, drag = false, initialX = 0, initialY = 0;
  let danger = 360, lastCast = -1, language = "", doubleJumps = 0, steering = false;
  const ward = (which: number) => stages[phase][3 + which];
  const strikeY = () => phase === 0 ? 619 : phase === 1 ? 534 : 479;
  const heart = () => apolionHeartX(time, phase);
  const open = () => phase !== 2 || apolionHeartOpen(time);
  const word = () => words[named].es;
  const center = (i: number) => (stages[phase][i][0] + stages[phase][i][1]) / 2;
  const needsWings = () => phase === 2 && latches !== 3;
  const zoneTime = () => time % 4.25;

  function tile(w: Word) {
    const previous = cache.get(w.id);
    if (previous || typeof document === "undefined") return previous;
    const card = document.createElement("canvas");
    card.width = 148;
    card.height = 89;
    const g = card.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 74, 43, 62);
    cache.set(w.id, card);
    return card;
  }
  function announce() {
    version++;
    call = true;
    const text = word();
    language = "Amuleto  ·  " + text;
    c.setPrompt({ say: text, es: text, en: "Land on the ward named in Spanish" });
  }
  function recover() {
    shelf = checkpoint;
    vx = vy = 0;
    foot.x = target = center(checkpoint);
    foot.y = stages[phase][checkpoint][2];
    reserve = charged && phase > 0;
    rest = .38;
  }
  function reset(stage: number, order: number) {
    phase = stage;
    const side = order % 2;
    slots = Math.min(2, vocab.deal(words, stage + 1 - side));
    named = side % slots;
    for (let i = 0; i < slots; i++) pictures[i] = tile(words[i]);
    time = shield = latches = doubleJumps = 0;
    lastCast = -1;
    charged = false;
    jumping = call = contact = drag = steering = false;
    checkpoint = 1;
    recover();
    rest = 0;
    announce();
  }
  function called() { const waiting = call; call = false; return waiting; }
  function signal() { const started = jumping; jumping = false; return started; }
  function jump() {
    if (rest) return;
    if (shelf >= 0) {
      shelf = -1;
      vy = -jumpSpeed;
    } else {
      if (!reserve) return;
      reserve = false;
      doubleJumps++;
      vy = -509;
    }
    jumping = true;
  }
  function move(p: Pt) {
    if (!contact) return;
    if (Math.abs(p.x - initialX) + Math.abs(p.y - initialY) > 24) drag = true;
    if (drag) target = clamp(p.x, 29, 691);
  }
  function down(p: Pt) {
    if (p.y >= 867 && p.y < 906) {
      if (p.x >= 524) jump();
      else if (p.x < 274) target = p.x < 152 ? 29 : 691;
      return;
    }
    if (p.y > 460 && p.y <= 865) {
      contact = true;
      drag = false;
      initialX = p.x;
      initialY = p.y;
      target = clamp(p.x, 29, 691);
    }
  }
  function up(p: Pt) { move(p); contact = false; }
  function cancel() { contact = false; target = foot.x; vx = 0; }
  function arrow(dir: Dir) {
    if (dir === "up") jump();
    else if (dir === "left" || dir === "right")
      target = clamp(foot.x + (dir === "left" ? -68 : 68), 29, 691);
  }
  function miss(reason: Hit) {
    mark.x = foot.x;
    mark.y = foot.y;
    if (reason === "wrong") announce();
    recover();
    shield = 1.35;
    return reason;
  }
  function trap() {
    const clock = zoneTime();
    if (phase === 0) return clock > 2.4 && clock < 2.98 && Math.abs(foot.x - danger) < 41 && foot.y > 804;
    if (phase === 1) {
      const gust = (clock - 2.5) * 720;
      return clock > 2.5 && clock < 3.55 && Math.abs(foot.x - gust) < 61 && foot.y > 811;
    }
    const span = 53 + (clock - 2.36) * 51;
    return clock > 2.36 && clock < 3.03 && foot.y > 788 &&
      (Math.abs(foot.x - danger) < span || Math.abs(foot.x - (720 - danger)) < span);
  }
  function step(dt: number, earned: boolean): Hit {
    time += dt;
    shield = Math.max(0, shield - dt);
    if (rest > 0) { rest = Math.max(0, rest - dt); return "none"; }
    const cast = Math.floor(time / 4.25);
    if (lastCast !== cast && zoneTime() > 1.30) {
      lastCast = cast;
      danger = clamp(foot.x, 92, 628);
    }
    const left = c.held("left"), right = c.held("right");
    if (left !== right) target = left ? 29 : 691;
    else if (steering) target = foot.x;
    steering = left !== right;
    const gap = target - foot.x, desired = clamp(gap * 11, -stepSpeed, stepSpeed);
    vx += clamp(desired - vx, -6700 * dt, 6700 * dt);
    foot.x = clamp(foot.x + vx * dt, 29, 691);
    const path = stages[phase];
    if (shelf >= 0) {
      const floor = path[shelf];
      if (foot.x < floor[0] - 8 || foot.x > floor[1] + 8) shelf = -1;
    }
    if (shelf < 0) {
      const oldY = foot.y;
      vy += gravity * dt;
      foot.y += vy * dt;
      if (charged && !needsWings() && apolionCrosses(oldY, foot.y, strikeY()) &&
        Math.abs(foot.x - heart()) < (earned ? 62 : 51)) {
        mark.x = foot.x;
        mark.y = strikeY();
        if (open()) return "strike";
        vy = -321;
        return "armor";
      }
      let landing = -1;
      for (let i = 0; i < path.length; i++) {
        const ledge = path[i], left = ledge[0], right = ledge[1], top = ledge[2];
        if (foot.x > left - 8 && foot.x < right + 8 && apolionCrosses(oldY, foot.y, top) &&
          (landing < 0 || top < path[landing][2])) landing = i;
      }
      if (landing >= 0) {
        shelf = landing;
        vy = 0;
        foot.y = path[landing][2];
        reserve = charged && phase > 0;
        if (!charged && (landing === 3 || (landing === 4 && slots > 1))) {
          if (landing !== named + 3) return miss("wrong");
          charged = true;
          checkpoint = landing;
          reserve = phase > 0;
          c.setPrompt({ say: word(), es: word(), en: instruction() });
          mark.x = foot.x;
          mark.y = foot.y;
          return "power";
        }
        if (charged && phase === 2 && (landing === 5 || landing === 6)) {
          const bit = 1 << (landing - 5);
          if (!(latches & bit)) {
            latches |= bit;
            checkpoint = landing;
            mark.x = foot.x;
            mark.y = foot.y;
            return "latch";
          }
        }
      }
    }
    if (foot.y > 920) return miss("fall");
    return !shield && trap() ? miss("fire") : "none";
  }

  function guide() {
    if (rest) return;
    const start = shelf >= 0;
    let guideX: number, goalY: number;
    if (!charged) {
      guideX = center(3 + named);
      goalY = ward(named)[2];
    } else if (needsWings()) {
      const near = foot.x < 360 ? 5 : 6;
      const aim = latches & (1 << (near - 5)) ? 11 - near : near;
      const intermediate = start && shelf >= 5 && shelf <= 6;
      guideX = center(intermediate ? 7 : aim);
      goalY = stages[phase][intermediate ? 7 : aim][2];
    } else {
      guideX = apolionHeartX(time + .16, phase);
      goalY = strikeY();
      if (start && phase === 2 && !apolionHeartOpen(time + 1.9)) return;
    }
    target = guideX;
    if (start) jump();
    else if (reserve && vy > -70 && (foot.y > goalY - 36 || Math.abs(foot.x - guideX) > 134)) jump();
  }

  function hint() {
    mark.x = charged ? needsWings() ? center(latches & 1 ? 6 : 5) : heart() : center(named + 3);
    mark.y = charged ? needsWings() ? 603 : strikeY() : ward(named)[2] - 50;
    c.fx.burst(mark.x, mark.y, mint, 15);
  }
  function instruction() {
    if (!charged) return language;
    if (phase === 1) return "Ward charged  ·  Jump again in midair";
    if (needsWings()) return latches ? "One wing left  ·  Stomp the other latch" : "Stomp both wing latches";
    if (phase === 2 && !open()) return "Heart closed  ·  Wait for green";
    return "Stomp the exposed core from above";
  }

  function paint(g: G, fit: number, reduced: boolean, canvasButtons: boolean) {
    const timeInCast = zoneTime();
    slab(g, 0, 845, 720, 61, depths[phase], 4);
    if (phase === 1) {
      for (let i = 0; i < 5; i++) {
        const x = ((i * 207 + (reduced ? 0 : time * 98)) % 880) - 80;
        const y = 521 + 59 * i;
        line(g, x, y, x + 106, y + 9, "#9eeaff36", 4);
      }
    } else {
      for (let i = 0; i < 5; i++) {
        const x = i * 160 + 35, y = 522 + ((i * 71) % 153);
        line(g, x, y, x + 33, y + 127, phase === 0 ? "#dd98602c" : "#c06b894d", 8);
        if (phase === 2) line(g, x + 33, y + 127, x + 49, y + 148, "#ef83a251", 6);
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = 31 + i * 96;
      line(g, x, 896, x + 23, 877 - 9 * Math.sin(i + (reduced ? 0 : time * 2)), "#9d4376", 3);
    }
    if (timeInCast > 1.3 && timeInCast < (phase === 1 ? 3.55 : 3.03)) {
      if (phase === 1 && timeInCast > 2.5) {
        const x = (timeInCast - 2.5) * 720;
        line(g, x - 79, 866, x + 49, 813, flame, 22);
        line(g, x - 80, 866, x + 35, 815, gold, 5);
      } else {
        const fire = timeInCast > 2.36 && phase !== 1;
        const width = phase === 2 ? 53 + Math.max(0, timeInCast - 2.36) * 51 : 41;
        for (let i = 0; i < (phase === 2 ? 2 : 1); i++) {
          const x = phase === 1 ? 64 : i ? 720 - danger : danger;
          slab(g, x - width, fire ? 790 : 825, width * 2, fire ? 94 : 39, fire ? "#ec4d549c" : "#f5a64850", 13);
          if (fire) for (let j = -1; j <= 1; j++) line(g, x + 24 * j, 875, x + 15 * j, 796, gold, 6);
        }
      }
    }
    const path = stages[phase];
    for (let i = 0; i < path.length; i++) {
      const ledge = path[i], left = ledge[0], right = ledge[1], top = ledge[2];
      slab(g, left, top, right - left, i < 3 ? 31 : 22, i >= 5 ? "#73537e" : stone[phase], 5);
      line(g, left + 7, top + 2, right - 7, top + 2, i === checkpoint && charged ? mint : trim[phase], 4);
      if (i < 3) line(g, left + 12, top + 18, right - 12, top + 18, "#243247", 3);
    }
    if (!charged) for (let i = 0; i < slots; i++) {
      const art = pictures[i], shelf = ward(i), x = (shelf[0] + shelf[1]) / 2;
      oval(g, x, shelf[2] - 39, 45 * fit, 38, "#24324f");
      ring(g, x, shelf[2] - 39, 37 * fit, gold, 4);
      if (art) g.drawImage(art, x - fit * 53, shelf[2] - 73, fit * 106, 68);
    }
    if (charged && phase === 2) for (let i = 0; i < 2; i++) {
      const x = center(5 + i);
      oval(g, x, 591, 30 * fit, 14, latches & (1 << i) ? "#76baa7" : flame);
      ring(g, x, 591, 19 * fit, latches & (1 << i) ? mint : gold, 4);
      line(g, x, 588, heart(), strikeY(), latches & (1 << i) ? "#90dec040" : "#ffa86f88", 4);
    }
    const hx = heart(), hy = strikeY(), live = charged && !needsWings() && open();
    line(g, hx, hy - 37, hx, hy + 4, live ? "#9dffd087" : "#ff9b6359", 7);
    oval(g, hx, hy + 8, 57 * fit, 18, live ? "#246955" : "#662a42");
    ring(g, hx, hy + 6, 34 * fit, live ? mint : "#ff7863", 5);
    line(g, hx - 35 * fit, hy, hx + 35 * fit, hy, live ? mint : flame, 5);
    if (reserve) ring(g, foot.x, foot.y - 28, 29 * fit, mint, 3);
    g.save();
    g.translate(foot.x, foot.y);
    g.scale(fit, 1);
    const stride = reduced ? 0 : Math.sin(time * 24) * Math.min(14, Math.abs(vx) / 29);
    const cloth = shield ? "#ffdd99" : "#40cbaf";
    for (let side = -1; side <= 1; side += 2) {
      const ankle = side * (11 + stride);
      line(g, side * 7, -29, ankle, shelf < 0 ? -9 : -4, "#1a2a42", 12);
      line(g, ankle - 4, shelf < 0 ? -8 : -2, ankle + 8, shelf < 0 ? -8 : -2, "#cce2d9", 4);
    }
    slab(g, -20, -64, 40, 41, "#152b47", 9);
    slab(g, -16, -61, 32, 27, cloth, 7);
    line(g, -15, -47, -31 - stride / 3, -39, "#e18249", 7);
    oval(g, 3, -72, 16, 14, "#eac297");
    line(g, -13, -80, 16, -80, cloth, 9);
    oval(g, 10, -73, 2.4, 3.3, "#17283c");
    g.restore();
    if (!canvasButtons) return;
    for (let i = 0; i < buttons.length; i++) {
      const button = buttons[i];
      slab(g, button.x - 55, 868, 110, 36, "#07172bbf", 11);
      g.save();
      g.translate(button.x, 887);
      g.scale(fit, 1);
      g.fillStyle = mint;
      g.font = fit < .75 ? "700 28px system-ui" : "700 21px system-ui";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(button.text, 0, 0, 102 / fit);
      g.restore();
    }
  }

  return { reset, called, signal, jump, down, move, up, arrow, cancel, step, guide, hint, paint, instruction, open,
    time: () => time, version: () => version, position: () => foot, impact: () => mark, charged: () => charged,
    named: () => named, latches: () => latches, shelf: () => shelf, doubles: () => doubleJumps,
    vy: () => vy, heart, remember: vocab.remember, word };
}

export function paintApolion(g: G, t: number, phase: number, hit: number, reduced: boolean) {
  const beat = reduced ? 0 : Math.sin(t * (3.1 + phase * .69)) * .19;
  const spread = .19 + phase * .11, hurt = hit > .14;
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.translate(22, 0);
    g.rotate(-spread - beat);
    g.fillStyle = "#21162d";
    g.beginPath();
    g.moveTo(0, -13);
    g.quadraticCurveTo(72, -128, 173, -85);
    g.lineTo(147, -31);
    g.lineTo(115, -47);
    g.lineTo(108, 9);
    g.lineTo(73, -14);
    g.lineTo(59, 45);
    g.lineTo(25, 28);
    g.closePath();
    g.fill();
    g.strokeStyle = hurt ? "#fff2cb" : "#a65e73";
    g.lineWidth = 5;
    g.stroke();
    line(g, 13, -1, 140, -66, "#c9857f", 6);
    line(g, 17, 8, 108, -3, "#644763", 4);
    line(g, 21, 15, 60, 33, "#644763", 4);
    g.restore();
  }
  slab(g, -37, -40, 74, 97, "#4b3851", 25);
  oval(g, 0, 24, 29, 27, hurt ? "#ffe49a" : phase === 2 ? "#a3485e" : "#2c2940");
  line(g, -31, 23, -7, 37, "#b37871", 7);
  line(g, 31, 23, 7, 37, "#b37871", 7);
  line(g, -8, -55, -26, -75, "#d6b496", 7);
  line(g, 8, -55, 26, -75, "#d6b496", 7);
  slab(g, -23, -60, 46, 38, "#5f4057", 10);
  line(g, -13, -44, 13, -44, hurt ? "white" : "#ffad6e", 5);
}
