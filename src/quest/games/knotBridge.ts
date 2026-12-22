import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";
import { platformX, platformY } from "./ropeCourse";

export const knotOrders = [
  "Complete the missing letter by landing on its ferry",
  "Fill both gaps and cross while the hanging weight is clear",
  "Tie three letter anchors and cross through the knot's open jaws",
] as const;

type Deck = Parameters<typeof platformX>[0];
type Step = { left: Deck; right?: Deck; lock?: number };
function deck(x: number, y: number, width: number, slide = 0, lift = 0, beat = 0): Deck {
  return { x, y, width, slide, lift, beat };
}
function pair(x: number, y: number, stage: number): Step {
  return {
    left: deck(x - 49, y - 20, 66 - 4 * stage, 15 + 2 * stage, 11 + stage * 4, 1.33 + stage * .34),
    right: deck(x + 49, y + 22, 66 - 4 * stage, -(13 + 2 * stage), 12 + stage * 4, 1.17 + stage * .36),
  };
}
const bank = deck(86, 800, 106);
const spans: readonly (readonly Step[])[] = [
  [{ left: deck(198, 746, 83, 18, 11, 1.48) }, pair(353, 711, 0),
    { left: deck(520, 734, 79, 18, 24, 1.65) }, { left: deck(635, 698, 97) }],
  [pair(215, 739, 1), { left: deck(342, 691, 77, 22, 17, 1.41), lock: 0 },
    pair(491, 731, 1), { left: deck(640, 697, 93) }],
  [pair(190, 750, 2), pair(337, 702, 2), pair(498, 671, 2),
    { left: deck(565, 607, 67, 13, 18, 1.48), lock: 1 }, { left: deck(642, 711, 86), lock: 2 }],
];
const timeInAir = [.68, .75, .79];
const driftPower = [17, -39, 54];
const brass = ["#d09762", "#a189ae", "#c68cb5"];
const water = ["#234e65", "#25445f", "#322848"];
const shadow = ["#30405b", "#313450", "#402c47"];
const mint = "#a9ffe8", gold = "#ffe198", red = "#ff7f71", bone = "#f6deca";
const letters = "AEIOUÑTRSLNCD";
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const alpha = /^[A-ZÁÉÍÓÚÜÑ]$/;
export function knotWind(stage: number, time: number) {
  return driftPower[stage] * Math.sin(time * (1.42 + stage * .18));
}
export function knotOpen(lock: number, time: number) {
  const periods = lock === 0 ? 4.1 : 4.85;
  return (time + lock * .91) % periods < (lock === 0 ? 2.48 : 2.6);
}
export function knotArc(from: number, to: number, ratio: number, phase: number) {
  return from + (to - from) * ratio - (103 + phase * 10) * Math.sin(Math.PI * ratio);
}

type Result = "none" | "wrong" | "water" | "blocked" | "letter" | "land" | "strike";
export function knotBridge(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const blanks = new Int8Array(3), visible: string[] = [], answers: string[] = [], baits: string[] = [];
  const sides = new Uint8Array(3);
  const player: Pt = { x: bank.x, y: bank.y }, mark: Pt = { x: bank.x, y: bank.y };
  let phase = 0, index = 0, solved = 0, count = 0, version = 0, order = 0;
  let time = 0, startTime = 0, takeX = bank.x, takeY = bank.y, aimX = bank.x, blow = 0, leap = 0, rest = 0, hintFor = 0;
  let deckOn = bank, touch = false, readyAim = false, announced = false, jumped = false;
  let spelling = "", shown = "", title = "", previous = "", correctionMessage = "", correction = 0, landings = 0, locked = 0;
  const stepTo = () => spans[phase][index];
  const word = () => words[0].es;
  const correctRight = () => sides[solved] === 1;
  const missing = () => answers[solved] || "";
  const other = () => baits[solved] || "";
  const choice = (step: Step) => !!step.right && solved < count;
  const correctDeck = (step: Step) => choice(step) && correctRight() ? step.right! : step.left;
  const nearest = (step: Step, x: number, at: number) =>
    step.right && Math.abs(x - platformX(step.right, at)) < Math.abs(x - platformX(step.left, at)) ? step.right : step.left;
  const onDeck = (deck: Deck, x: number, at: number, earned: boolean) =>
    Math.abs(x - platformX(deck, at)) <= deck.width / 2 + (earned ? 7 : 2);

  function show() {
    shown = visible.join(" ");
    title = "Cuerda  ·  " + shown;
    const route = stepTo();
    const en = route?.lock !== undefined ? "Cross the lock while it is open"
      : route && choice(route) ? "Land on the ferry with the missing letter"
      : route ? "Jump to the next lit deck" : "Across";
    c.setPrompt({ say: word(), es: shown, en });
  }
  function announce() {
    version++;
    announced = true;
    show();
  }
  function reset(stage: number, nextOrder: number) {
    phase = stage;
    order = nextOrder;
    vocabulary.deal(words, stage);
    spelling = word().normalize("NFC").toUpperCase();
    visible.length = 0;
    answers.length = baits.length = 0;
    const valid: number[] = [];
    for (const char of spelling) {
      if (alpha.test(char)) valid.push(visible.length);
      visible.push(char);
    }
    count = Math.min(phase + 1, valid.length);
    for (let i = 0; i < count; i++) {
      const gap = valid[Math.floor((i + .5) * valid.length / count)];
      const letter = visible[gap];
      blanks[i] = gap;
      visible[gap] = "_";
      answers[i] = letter;
      let k = (phase * 5 + i * 3 + letter.charCodeAt(0)) % letters.length;
      if (letters[k] === letter || letters[k] === letter.normalize("NFD")[0]) k = (k + 1) % letters.length;
      baits[i] = letters[k];
      sides[i] = (order + i + Math.floor(i / 2)) % 2;
    }
    time = index = solved = leap = rest = hintFor = correction = landings = locked = 0;
    previous = correctionMessage = "";
    deckOn = bank;
    touch = jumped = readyAim = false;
    player.x = bank.x;
    player.y = bank.y;
    announce();
  }
  function called() { const send = announced; announced = false; return send; }
  function signal() { const send = jumped; jumped = false; return send; }
  function aim(x: number) { aimX = clamp(x, Math.max(41, takeX - 318), Math.min(679, takeX + 318)); }
  function start(x?: number) {
    const step = stepTo();
    if (!step || rest > 0 || leap > 0) return;
    takeX = platformX(deckOn, time);
    takeY = platformY(deckOn, time);
    startTime = time;
    blow = knotWind(phase, time);
    aim(x ?? (readyAim ? aimX : step.right && solved < count ? (platformX(step.left, time) + platformX(step.right, time)) / 2 : platformX(step.left, time)));
    leap = timeInAir[phase];
    readyAim = false;
    jumped = true;
  }
  function down(p: Pt) {
    if (p.y < 493 || p.y > 895) return;
    touch = true;
    if (leap > 0) aim(p.x);
    else start(p.x);
  }
  function move(p: Pt) { if (touch && leap > 0) aim(p.x); }
  function up(p: Pt) { move(p); touch = false; }
  function cancel() { touch = readyAim = false; }
  function arrow(d: Dir) {
    if (d === "up") { start(); return; }
    if (d !== "left" && d !== "right") return;
    const step = stepTo();
    if (!step) return;
    if (leap > 0) aim(aimX + (d === "left" ? -33 : 33));
    else {
      const deck = d === "right" && choice(step) ? step.right! : step.left;
      aimX = platformX(deck, time + timeInAir[phase]) - knotWind(phase, time);
      readyAim = true;
    }
  }
  function guide() {
    const step = stepTo();
    if (!step || rest > 0 || leap > 0) return;
    const at = time + timeInAir[phase];
    if (step.lock !== undefined && (!knotOpen(step.lock, at) || !knotOpen(step.lock, at + .055))) return;
    const bridge = correctDeck(step);
    start(platformX(bridge, at) - knotWind(phase, time));
  }
  function hint() { hintFor = 2.8; }

  function fail(reason: Result, x: number, y: number): Result {
    mark.x = x;
    mark.y = y;
    rest = 1;
    touch = readyAim = false;
    if (reason === "wrong") {
      previous = missing();
      correctionMessage = "Needed " + previous + " · Back at the last ledge";
      correction = 1.9;
      announce();
    }
    player.x = platformX(deckOn, time);
    player.y = platformY(deckOn, time);
    return reason;
  }
  function step(dt: number, earned: boolean): Result {
    time += dt;
    hintFor = Math.max(0, hintFor - dt);
    correction = Math.max(0, correction - dt);
    if (rest > 0) rest = Math.max(0, rest - dt);
    const landing = stepTo();
    if (leap <= 0 || !landing) {
      player.x = platformX(deckOn, time);
      player.y = platformY(deckOn, time);
      return "none";
    }
    const direction = +c.held("right") - +c.held("left");
    if (direction) aim(aimX + direction * dt * 252);
    leap = Math.max(0, leap - dt);
    const f = 1 - leap / timeInAir[phase], end = aimX + blow;
    player.x = takeX + (end - takeX) * f;
    const arrival = startTime + timeInAir[phase];
    player.y = knotArc(takeY, platformY(nearest(landing, end, arrival), arrival), f, phase);
    if (leap > 0) return "none";
    const landed = nearest(landing, end, time);
    const x = platformX(landed, time), y = platformY(landed, time);
    touch = false;
    if (!onDeck(landed, end, time, earned)) return fail("water", end, 846);
    if (landing.lock !== undefined && !knotOpen(landing.lock, time)) return fail("blocked", x, y);
    if (choice(landing) && landed !== correctDeck(landing)) return fail("wrong", x, y);
    deckOn = landed;
    player.x = mark.x = x;
    player.y = mark.y = y;
    landings++;
    if (landing.lock !== undefined) locked++;
    const hasLetter = choice(landing);
    if (hasLetter) {
      visible[blanks[solved]] = missing();
      solved++;
    }
    index++;
    show();
    if (index === spans[phase].length) return "strike";
    return hasLetter ? "letter" : "land";
  }

  function instruction() {
    if (rest > 0 && correction > 0) return correctionMessage;
    if (rest > 0) return "Back at the last ledge";
    const route = stepTo();
    if (!route) return "Across";
    if (route.lock !== undefined) return knotOpen(route.lock, time + (leap || timeInAir[phase])) ? "Open landing · Jump now" : "Jaws closed · Wait for green";
    if (choice(route)) return title;
    return leap ? "Drag to adjust the landing" : "Jump to the next lit deck";
  }

  function letter(g: G, x: number, y: number, text: string, fit: number) {
    g.save();
    g.translate(x, y);
    g.scale(fit, 1);
    g.fillStyle = bone;
    g.font = fit < .72 ? "800 37px system-ui" : "800 28px system-ui";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, 0, 0);
    g.restore();
  }
  function plank(g: G, d: Deck, lit: boolean, lock: number | undefined, label: string, fit: number) {
    const x = platformX(d, time), y = platformY(d, time), width = d.width;
    const safe = lock === undefined || knotOpen(lock, time);
    const hot = lit ? safe ? gold : red : brass[phase];
    line(g, x - width / 2 + 6, y - 3, x - width / 2 - 12, y + 23, "#b7a7bb8a", 3);
    line(g, x + width / 2 - 6, y - 3, x + width / 2 + 12, y + 23, "#b7a7bb8a", 3);
    slab(g, x - width / 2, y, width, 25, "#1b1b33", 7);
    slab(g, x - width / 2, y, width, 14, hot, 6);
    line(g, x - width / 2 + 6, y + 3, x + width / 2 - 6, y + 3, "#f6ddd487", 3);
    if (label) {
      oval(g, x, y - 32, 25 * fit, 24, "#24304b");
      ring(g, x, y - 32, 24 * fit, hot);
      letter(g, x, y - 32, label, fit);
    }
    if (lock !== undefined && lit) {
      const swing = lock === 0 ? Math.sin(time * 1.53 + .6) * 38 : 0;
      const height = safe ? 79 : 26;
      line(g, x - width / 2, y - 128, x + swing, y - height, safe ? "#96dfce82" : "#ff926ba1", 5);
      if (lock === 0) oval(g, x + swing, y - height, 18 * fit, 23, safe ? "#6bc2b8" : red);
      else {
        line(g, x - width / 2 - 7, y - height - 16, x + width / 2 + 7, y - height - 16, safe ? mint : red, 11);
        line(g, x - width / 2 - 7, y - height + 2, x + width / 2 + 7, y - height + 2, safe ? "#55997b" : "#ad3d56", 8);
      }
    }
  }

  function paint(g: G, fit: number, reduced: boolean, earned: boolean) {
    slab(g, 0, 590, 720, 310, shadow[phase], 6);
    for (let layer = 0; layer < 3; layer++) {
      g.beginPath();
      g.moveTo(0, 902);
      for (let x = 0; x <= 720; x += 18) {
        const base = 786 + layer * 36;
        const wave = Math.sin(x / (28 + layer * 9) + (reduced ? 0 : time * (layer + 2)));
        g.lineTo(x, base + wave * (10 + phase * 3));
      }
      g.lineTo(720, 902);
      g.closePath();
      g.fillStyle = layer % 2 ? "#4f789584" : water[phase];
      g.fill();
    }
    plank(g, bank, index === 0, undefined, "", fit);
    for (let i = Math.max(0, index - 1); i < spans[phase].length; i++) {
      const d = spans[phase][i], lit = i === index, labels = lit && choice(d);
      plank(g, d.left, lit, d.lock, labels ? correctRight() ? other() : missing() : "", fit);
      if (d.right) plank(g, d.right, lit, d.lock, labels ? correctRight() ? missing() : other() : "", fit);
    }
    const route = stepTo();
    if (route && (hintFor > 0 || leap > 0 || readyAim)) {
      const at = time + (leap || timeInAir[phase]), bridge = correctDeck(route);
      const tx = leap > 0 ? aimX + blow : readyAim ? aimX + knotWind(phase, time) : platformX(bridge, at);
      const lane = nearest(route, tx, at);
      const valid = onDeck(lane, tx, at, earned);
      const color = valid && (route.lock === undefined || knotOpen(route.lock, at)) ? mint : red;
      const ty = valid ? platformY(lane, at) : 842;
      ring(g, tx, ty + 9, 10 * fit, color);
      line(g, tx - 13 * fit, ty + 18, tx + 13 * fit, ty + 18, color, 3);
    }
    g.save();
    g.translate(player.x, player.y);
    g.scale(fit, 1);
    const suit = rest > 0 ? red : mint, arc = leap > 0 ? Math.sin(leap / timeInAir[phase] * Math.PI) : 0;
    for (let side = -1; side <= 1; side += 2) {
      line(g, side * 7, -20, side * (10 + 9 * arc), -2 - 13 * arc, "#292b46", 9);
      line(g, side * (10 + 9 * arc) - 3, -2 - 13 * arc, side * (10 + 9 * arc) + 7, -2 - 13 * arc, bone, 3);
    }
    slab(g, -16, -48, 32, 31, suit, 8);
    oval(g, 2, -55, 13, 12, "#edbd95");
    line(g, -11, -62, 12, -62, shadow[phase], 7);
    line(g, -13, -41, -25 - arc * 7, -35, "#efd28f", 5);
    g.restore();
    for (let i = 0; i < count; i++) oval(g, 327 + i * 33, 878, 8.5 * fit, 8.5, i < solved ? mint : "#8e6576");
    if (leap > 0) line(g, player.x - 25, player.y - 15, player.x - 25 + blow * .74, player.y - 15, "#c6f7ffb8", 4);
  }

  return { reset, called, signal, start, down, move, up, cancel, arrow, guide, hint, step, paint, instruction,
    remember: vocabulary.remember, position: () => player, impact: () => mark, version: () => version, word,
    time: () => time, index: () => index, progress: () => solved, count: () => count, airborne: () => leap > 0,
    aim: () => aimX, wind: () => blow, landings: () => landings, locks: () => locked, missing, correction: () => previous,
    correctRight, leftX: () => stepTo() ? platformX(stepTo().left, time + (leap || timeInAir[phase])) : 0,
    rightX: () => stepTo()?.right ? platformX(stepTo().right!, time + (leap || timeInAir[phase])) : 0,
    duration: () => timeInAir[phase], open: () => stepTo()?.lock === undefined || knotOpen(stepTo().lock!, time + (leap || timeInAir[phase])) };
}

export function paintKnot(g: G, time: number, phase: number, hit: number, reduced: boolean) {
  const curl = reduced ? 0 : Math.sin(time * (2.1 + phase * .59));
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.strokeStyle = hit > .1 ? "#ffdca3" : "#582f54";
    g.lineWidth = 19;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(31, -12);
    g.bezierCurveTo(92, -105, 158, -27 + curl * 14, 112, 12);
    g.bezierCurveTo(89, 32, 58, 23 - curl * 17, 75, -16);
    g.stroke();
    g.lineWidth = 9;
    g.strokeStyle = "#ce917a";
    g.stroke();
    line(g, 33, 38, 72, 55 + curl * 9, "#97647a", 12);
    line(g, 60, 37, 98, 68 + curl * 15, "#ae7685", 8);
    g.restore();
  }
  oval(g, 0, 10, 58, 49, "#3b2443");
  oval(g, 0, 7, 47, 39, "#744154");
  for (let i = -2; i <= 2; i++) line(g, -35, 11 * i, 32, 11 * i + 12, "#ac766a", 8);
  oval(g, -17, -9, 8, 6, hit > .1 ? mint : gold);
  oval(g, 17, -9, 8, 6, hit > .1 ? mint : gold);
  oval(g, 0, 18, 12, 9 + 2 * curl, "#261c37");
}
