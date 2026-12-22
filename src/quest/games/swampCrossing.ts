import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { line, oval, ring, slab, type G } from "./field";

export const swampOrders = [
  "Hop across the rafts to the named landing",
  "Open the capstan and hop past the moving prow",
  "Ride the ferry before jumping to the named lock",
] as const;

const banks = [858, 772, 686, 600, 514];
const berths = [132, 360, 588];
const hopTime = .24, hopReach = 153;
const crossingTime = [12.5, 14, 15.5];
const teal = "#9df8dc", warm = "#ffe1a1", rust = "#f9805f";

function fold(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value));
}

export function swampRaft(phase: number, row: number, slot: number, time: number) {
  if (phase === 2 && row === 3) return 360 + 198 * Math.sin(time * .91);
  if (phase === 1 && row === 1 && slot === 1) return 360;
  return berths[slot] + (row === 2 ? 34 : 46) * Math.sin(time * (row === 2 ? 1.16 : .81) + slot * 1.42 + row * 1.83);
}

export function swampTide(phase: number, row: number, slot: number, time: number) {
  if (row !== 2 || phase === 1 || (phase === 2 && slot === 1)) return 0;
  const run = (time + slot * 1.65 + phase * .8) % 6.6;
  return run >= 5.4 ? 2 : run >= 4.55 ? 1 : 0;
}

export function swampProw(time: number) {
  return 360 + 275 * Math.sin(time * 1.24);
}

function dockX(phase: number, slot: number, time: number) {
  return berths[slot] + (phase === 2 ? 42 * Math.sin(time * 1.3 + slot * 2.15) : 0);
}

function gateOpen(time: number) {
  return time % 4.1 < 2.8;
}

export function swampCrossing(c: GameCtx) {
  const vocabulary = arenaWords(c);
  const words: Word[] = [], plaques: (HTMLCanvasElement | undefined)[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const traveler: Pt = { x: 360, y: banks[0] }, aim: Pt = { x: 360, y: banks[0] };
  const splash: Pt = { x: 360, y: banks[0] };
  let row = 0, phase = 0, time = 0, revision = 0, order = 0, count = 0, named = 0;
  let srcX = 360, srcY = banks[0], dstX = 360, dstRow = 0, progress = 0, waterline = 0;
  let support = -1, aboard = 0, crank = 0, rest = 0, landing = false, hop = false;
  let call = false, prompt = "", fault = "";
  const word = () => words[named].es;
  const latched = () => crank >= .66;
  const ridden = () => aboard >= .82;
  const raftCount = (lane: number) => phase === 2 && lane === 3 ? 1 : 3;
  const breadth = (lane: number) => phase === 2 && lane === 3 ? 93 : lane === 2 ? 79 : 83;

  function face(w: Word) {
    const saved = art.get(w.id);
    if (saved || typeof document === "undefined") return saved;
    const sprite = document.createElement("canvas");
    sprite.width = 132;
    sprite.height = 78;
    const g = sprite.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 66, 39, 57);
    art.set(w.id, sprite);
    return sprite;
  }

  function repeat() {
    revision++;
    call = true;
    prompt = "Muelle   ·   " + word();
    c.setPrompt({ say: word(), es: word(), en: "Ferry this passenger to the named landing" });
  }

  function shore() {
    row = dstRow = 0;
    traveler.x = 360;
    traveler.y = banks[0];
    support = -1;
    crank = aboard = progress = waterline = 0;
    landing = hop = false;
  }

  function reset(stage: number, index: number) {
    if (stage !== phase) time = 0;
    phase = stage;
    order = index;
    count = vocabulary.deal(words, Math.floor(index / 3));
    named = order % count;
    for (let i = 0; i < count; i++) plaques[i] = face(words[i]);
    fault = "";
    rest = .3;
    shore();
    repeat();
  }

  function called() {
    if (!call) return false;
    call = false;
    return true;
  }

  function paddle(p: Pt) {
    if (hop || rest) return;
    const delta = p.y - banks[row];
    const next = fold(row + (delta < -33 ? 1 : delta > 33 ? -1 : 0), 0, 4);
    const x = fold(p.x, traveler.x - hopReach, traveler.x + hopReach);
    if (next === row && Math.abs(x - traveler.x) < 30) return;
    srcX = traveler.x;
    srcY = banks[row];
    dstX = fold(x, 38, 682);
    dstRow = next;
    progress = 0;
    landing = false;
    hop = true;
  }

  function arrow(d: Dir) {
    aim.x = traveler.x + (d === "left" ? -119 : d === "right" ? 119 : 0);
    aim.y = banks[row] + (d === "up" ? -85 : d === "down" ? 85 : 0);
    paddle(aim);
  }

  function findRaft(x: number, lane: number, at: number) {
    for (let i = 0; i < raftCount(lane); i++) {
      if (swampTide(phase, lane, i, at) < 2 &&
        Math.abs(x - swampRaft(phase, lane, i, at)) <= breadth(lane) - 9) return i;
    }
    return -1;
  }

  function next() {
    if (hop || rest || row === 4) return;
    const soon = time + hopTime + .015;
    const goal = dockX(phase, named, soon);
    aim.x = traveler.x;
    aim.y = banks[row];
    if (phase === 1 && row === 1 && !latched()) {
      if (Math.abs(traveler.x - 360) > 42) aim.x = 360;
      return aim;
    }
    if (phase === 2 && row === 3 && (!ridden() || !gateOpen(soon))) return aim;
    if (row === 3) {
      if (Math.abs(goal - traveler.x) <= hopReach + 41) {
        aim.x = goal;
        aim.y = banks[row + 1];
      } else if (phase !== 2) aim.x = traveler.x + Math.sign(goal - traveler.x) * 119;
      return aim;
    }
    const nextRow = row + 1;
    const target = phase === 1 && row === 0 ? 360 : phase === 2 && nextRow === 2 ?
      swampRaft(phase, 3, 0, soon + .46) : goal;
    let best = Infinity;
    for (let i = 0; i < raftCount(nextRow); i++) {
      const xx = swampRaft(phase, nextRow, i, soon);
      if (swampTide(phase, nextRow, i, soon + .18)) continue;
      const pos = fold(xx, traveler.x - hopReach, traveler.x + hopReach);
      if (Math.abs(pos - xx) > breadth(nextRow) - 24) continue;
      if (phase === 1 && nextRow === 2) {
        if (Math.abs(pos - swampProw(soon)) < 101 || Math.abs(pos - swampProw(soon + .3)) < 86) continue;
      }
      const score = Math.abs(pos - target);
      if (score < best) {
        best = score;
        aim.x = pos;
        aim.y = banks[nextRow];
      }
    }
    if (best === Infinity && row > 0 && support >= 0 && phase === 2 && row === 2) {
      // Shift toward the arriving ferry without stepping beyond the current log.
      const here = swampRaft(phase, row, support, soon);
      const ferry = swampRaft(phase, 3, 0, soon);
      aim.x = here + Math.sign(ferry - here) * 50;
    }
    return aim;
  }

  function miss(reason: string, again = false) {
    fault = reason;
    splash.x = traveler.x;
    splash.y = traveler.y;
    rest = .85;
    shore();
    if (again) repeat();
  }

  function step(dt: number) {
    const prior = time;
    time += dt;
    if (rest > 0) {
      rest = Math.max(0, rest - dt);
      return "wait";
    }
    waterline += dt;
    if (waterline >= crossingTime[phase]) {
      miss("The tide overtook the crossing", true);
      return "wash";
    }
    if (hop) {
      progress = Math.min(1, progress + dt / hopTime);
      traveler.x = srcX + (dstX - srcX) * progress;
      traveler.y = srcY + (banks[dstRow] - srcY) * progress - 34 * Math.sin(Math.PI * progress);
      if (progress < 1) return "wait";
      hop = false;
      row = dstRow;
      support = -1;
      landing = true;
    }
    if (row === 4) {
      let found = -1;
      for (let i = 0; i < count; i++)
        if (Math.abs(traveler.x - dockX(phase, i, time)) <= 49) found = i;
      if (found === -1 || (phase === 2 && (!ridden() || !gateOpen(time)))) {
        miss(phase === 2 ? "The lock sent the current back" : "Missed the dock");
        return "wash";
      }
      if (found !== named) {
        miss("Wrong dock · listen for the passenger", true);
        return "wrong";
      }
      return "land";
    }
    if (row < 1) return "wait";
    if (phase === 1 && row === 2 && (!latched() || Math.abs(traveler.x - swampProw(time)) < 76)) {
      miss(latched() ? "The prow struck the crossing" : "Open the capstan first");
      return "wash";
    }
    if (landing) {
      support = findRaft(traveler.x, row, time);
      landing = false;
    } else if (support >= 0) {
      traveler.x += swampRaft(phase, row, support, time) - swampRaft(phase, row, support, prior);
    }
    if (support < 0 || swampTide(phase, row, support, time) === 2) {
      miss("Swept into the swamp");
      return "wash";
    }
    if (phase === 1 && row === 1 && Math.abs(traveler.x - 360) < 54 && !latched()) {
      crank += dt;
      if (latched()) return "crank";
    }
    if (phase === 2 && row === 3 && !ridden()) {
      aboard += dt;
      if (ridden()) return "aboard";
    }
    return "wait";
  }

  function instruction() {
    if (fault && rest > 0) return fault;
    if (phase === 1 && !latched()) return "Wait on the blue capstan to open the crossing";
    if (phase === 2 && row === 3 && !ridden()) return "Hold your footing and ride the ferry";
    if (phase === 2 && row === 3 && !gateOpen(time)) return "Lock closed · wait for green";
    if (waterline > crossingTime[phase] - 2.4) return "The tide is rising · reach the landing";
    return prompt;
  }

  function paint(g: G, reduced: boolean, fit: number) {
    slab(g, 23, 493, 674, 407, phase === 0 ? "#0b3640" : phase === 1 ? "#12333e" : "#102c45", 21);
    const warning = waterline > crossingTime[phase] - 2.4;
    slab(g, 35, 894, 650, 9, "#294758", 4);
    slab(g, 35, 894, 650 * Math.max(.01, 1 - waterline / crossingTime[phase]),
      9, warning ? rust : teal, 4);
    if (warning && !reduced) {
      const swell = 880 - (waterline - crossingTime[phase] + 2.4) * 114;
      line(g, 27, swell, 693, swell, "#ffb37b75", 11);
      line(g, 27, swell + 27, 693, swell + 27, "#f1886c55", 7);
    }
    for (let i = 0; i < 16; i++) {
      const x = 40 + i * 42;
      const y = 570 + (i * 37 % 253) + (reduced ? 0 : 7 * Math.sin(time * 3 + i));
      line(g, x, y, x + 25, y - 3, "#6de1cf45", 3);
    }
    slab(g, 30, 834, 660, 55, "#345c58", 12);
    line(g, 42, 839, 674, 839, "#86d7a5", 5);
    for (let lane = 1; lane <= 3; lane++) {
      for (let slot = 0; slot < raftCount(lane); slot++) {
        const x = swampRaft(phase, lane, slot, time), y = banks[lane], half = breadth(lane);
        const state = swampTide(phase, lane, slot, time);
        const ferry = phase === 2 && lane === 3;
        if (state === 2) {
          oval(g, x, y + 7, half, 22, "#4daca769");
          continue;
        }
        slab(g, x - half, y - 27, 2 * half, 57, ferry ? "#282f4c" : "#50485a", 14);
        slab(g, x - half + 5, y - 21, 2 * half - 10, 36, ferry ? "#594f6b" : "#927361", 9);
        for (let i = -1; i <= 1; i++)
          line(g, x - half + 14, y + i * 9, x + half - 14, y + i * 9, "#d5ac7d", 3);
        if (ferry) {
          line(g, x - half + 7, y - 27, x + half - 7, y - 27, ridden() ? teal : warm, 8);
          ring(g, x, y - 5, 27, ridden() ? teal : warm, Math.min(1, aboard / .82));
          line(g, x - 54, y - 22, x - 64, y + 25, "#a8efff9a", 9);
          line(g, x + 54, y - 22, x + 64, y + 25, "#a8efff9a", 9);
        }
        if (state === 1) {
          line(g, x - half + 6, y - 28, x + half - 6, y - 28, rust, 7);
          ring(g, x, y, 35, rust, Math.min(1, (5.4 - (time + slot * 1.65 + phase * .8) % 6.6) / .85));
        }
      }
    }
    if (phase === 1) {
      slab(g, 328, banks[1] - 23, 64, 46, "#245372", 9);
      ring(g, 360, banks[1], 26, latched() ? teal : "#82d9ff", Math.max(.15, crank / .66));
      const prow = swampProw(time), deck = banks[2];
      line(g, prow - 101, deck + 23, prow + 101, deck + 23, "#ff835461", 6);
      slab(g, prow - 74, deck - 21, 148, 42, "#732c50", 17);
      line(g, prow - 63, deck, prow + 63, deck, rust, 12);
      oval(g, prow, deck, 24, 17, warm);
    }
    for (let i = 0; i < count; i++) {
      const x = dockX(phase, i, time);
      slab(g, x - 75, banks[4] - 30, 150, 62, "#344860", 13);
      line(g, x - 64, banks[4] + 27, x + 64, banks[4] + 27, phase === 2 && !gateOpen(time) ? rust : teal, 6);
      if (phase === 2 && !gateOpen(time))
        for (let j = -2; j <= 2; j++)
          line(g, x + 23 * j, banks[4] + 23, x + 23 * j, banks[4] + 56, "#b47283", 6);
      const card = plaques[i];
      if (card) {
        const w = 158 * Math.max(.79, fit);
        g.drawImage(card, x - w / 2, banks[4] - 49, w, 91);
      }
    }
    g.save();
    g.translate(traveler.x, traveler.y);
    g.scale(fit, 1);
    oval(g, 0, 16, 27, 11, "#091c32a5");
    oval(g, 0, 2, 27, 21, rest && fault ? rust : "#40bc9a");
    oval(g, -11, -9, 10, 11, "#aff7c0");
    oval(g, 11, -9, 10, 11, "#aff7c0");
    oval(g, -12, -9, 4, 5, "#112b44");
    oval(g, 12, -9, 4, 5, "#112b44");
    oval(g, 0, 18, 15, 9, "#f2d395");
    g.restore();
  }
  return {
    remember: vocabulary.remember, word, called, reset, paddle, arrow, step, paint, next, instruction,
    position: () => traveler, splash: () => splash, version: () => revision, row: () => row, time: () => time,
    crank: latched, ridden, jumping: () => hop, support: () => support,
    boat: () => swampProw(time), landingX: () => dockX(phase, named, time),
  };
}

export function paintBoatman(g: G, time: number, phase: number, flash: number, still: boolean) {
  const oar = still ? 0 : 21 * Math.sin(time * (2.4 + phase * .6));
  const ink = flash ? "#ffe3ad" : "#baf8df";
  slab(g, -137, 42, 274, 47, "#20334f", 23);
  line(g, -120, 50, 120, 50, "#8e7488", 10);
  g.beginPath();
  g.moveTo(-86, 52);
  g.quadraticCurveTo(-56, -66, -25, -80);
  g.lineTo(25, -80);
  g.quadraticCurveTo(58, -67, 86, 52);
  g.closePath();
  g.fillStyle = "#414568";
  g.fill();
  oval(g, 0, -52, 53, 45, "#232644");
  oval(g, 0, -41, 32, 31, "#14253a");
  line(g, -22, -44, -7, -39, ink, 7);
  line(g, 22, -44, 7, -39, ink, 7);
  for (let side = -1; side <= 1; side += 2) {
    line(g, side * 54, 9, side * 150, oar, "#d4a687", 12);
    slab(g, side * 143 - 12, oar - 19, 24, 39, phase === 2 ? "#4db5ae" : "#8c677e", 7);
    if (phase > 0) ring(g, side * 101, 47, 19, phase === 2 ? teal : rust);
  }
}
