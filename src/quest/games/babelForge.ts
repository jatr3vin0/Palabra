import { notifyUserGesture } from "~/lib/voice";
import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";
import { cols, depth, empty, shapes, Well } from "./well";

export type ForgeKit = { shield: boolean; slow: number; ram: boolean };

export const forgeOrders = [
  "Send the called material through its socket. Fit the support to clear the rack.",
  "Turn the drill upright. Complete the ash vents between hammer strokes.",
  "Turn the keys into the crown. Complete both racks while the jaws cycle.",
] as const;

const rooms = ["PUERTA DE BABEL", "FORJA DE CENIZA", "CORONA DEL ARQUITECTO"] as const;
const names = ["Two square foundations", "Four-row drill", "Offset crown keys"] as const;
const glows = ["#ffc875", "#7cf5f5", "#efabff"] as const;
const shades = ["#986447", "#407e99", "#8b53a7"] as const;
const darks = ["#2f1d28", "#101e30", "#271932"] as const;
const commands = ["←", "↻", "→", "↓", "GOLPE"] as const;
const exposed = ["MANO IZQUIERDA", "MANO DERECHA"] as const;
const messages = ["MAZO", "PRENSA", "MANDÍBULAS"] as const;
const fade = new WeakMap<G, CanvasGradient>();
const left = 148, roof = 248, w = 53, h = 34, floor = roof + depth * h;
type Result = "none" | "hurt" | "wrong" | "strike";

type Port = readonly [column: number, angle: number];
type Rack = { kind: number; ports: readonly [Port, Port] };
const racks: readonly Rack[] = [
  { kind: 1, ports: [[1, 0], [5, 0]] },
  { kind: 1, ports: [[0, 0], [6, 0]] },
  { kind: 0, ports: [[2, 1], [5, 1]] },
  { kind: 0, ports: [[1, 1], [6, 1]] },
  { kind: 2, ports: [[2, 1], [5, 3]] },
  { kind: 6, ports: [[1, 3], [6, 1]] },
];

function text(g: G, value: string, x: number, y: number, size: number, fill: string, max = 670) {
  g.font = "900 " + size + "px system-ui";
  g.fillStyle = fill;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(value, x, y, max);
}

function brick(g: G, x: number, y: number, fill: string, edge: string) {
  g.fillStyle = "#080913";
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = fill;
  g.fillRect(x + 3, y + 2, w - 6, h - 6);
  g.fillStyle = "#100c2f70";
  g.fillRect(x + 3, y + h - 13, w - 6, 9);
  g.fillStyle = edge;
  g.fillRect(x + 6, y + 4, w - 12, 3);
  g.fillStyle = "#ffffff29";
  g.fillRect(x + 6, y + 8, 3, h - 18);
}

function socketY(kind: number, angle: number) {
  let bottom = 0;
  const shape = shapes[kind][angle];
  for (let i = 0; i < shape.length; i++) bottom = Math.max(bottom, shape[i][1]);
  return depth - 1 - bottom;
}

// Cut two reachable three-dimensional keyways out of the retaining rack.
// Material above an overhanging key must remain open to its approach.
function cutRack(well: Well, rack: Rack) {
  const height = new Int8Array(cols).fill(depth - 4);
  for (const [column, angle] of rack.ports) {
    const y = socketY(rack.kind, angle);
    for (const [dx, dy] of shapes[rack.kind][angle])
      height[column + dx] = Math.max(height[column + dx], y + dy + 1);
  }
  for (let y = 0; y < depth; y++) {
    const row = well.board[y] = empty();
    for (let x = 0; x < cols; x++)
      if (y >= height[x]) row[x] = { kind: 8, age: 0, wall: true };
  }
  // The top is terraced. Empty space above a short tooth is deliberate.
  // No rack is allowed a solid row below the keys before either lands.
}

export function babelForge(c: GameCtx) {
  const vocabulary = arenaWords(c);
  const words: Word[] = [];
  const cards = new Map<string, HTMLCanvasElement>();
  const well = new Well(6);
  const aim = { x: 360, y: floor - 30 };
  let chapter = 0, rackIndex = 0, time = 0, beat = 0, turn = 0;
  let target = 0, charged = false, racksCleared = 0;
  let lastMaterial = "";
  let shield = false, ram = false, slow = 0, rush = 0;
  let fall = 0, ground = 0, drop = -1, dropStart = 0;
  let rest = 0, gleam = 0, scorch = 0, warning = 0, strike = 0;
  let result: Result = "none";
  let call = false, version = 0, waiting = 0, reveal = 0;
  let dragStart = -1, dragId = -1, dragged = false;
  let helper = false, coachWait = 0, clearedRows = 0, wrongSide = -1;
  let upper = 4, lower = 7, danger = 0, attacker = 0;
  let status = "", phaseStrike = false;
  const recipe = () => racks[rackIndex];
  function notify() {
    version++;
    call = true;
    waiting = 1.4;
  }
  function cancel() {
    dragStart = dragId = -1;
    dragged = false;
  }
  function piece() {
    const rack = recipe();
    well.spawn({ kind: rack.kind, word: words[target] });
    fall = ground = 0;
    drop = -1;
    cancel();
  }
  function prepareCard(word: Word) {
    if (cards.has(word.id) || typeof document === "undefined") return;
    const card = document.createElement("canvas");
    card.width = 280;
    card.height = 144;
    const image = card.getContext("2d");
    if (!image) return;
    image.scale(2, 2);
    c.item(image, word, word.emoji ? "w2p" : "w2e", 70, 34, 52);
    cards.set(word.id, card);
  }
  function rebuild(index: number, offset: number) {
    rackIndex = index;
    const count = vocabulary.deal(words, 2 * rackIndex + offset);
    target = count > 1 ? (offset + rackIndex) & 1 : 0;
    if (count > 1 && words[target].id === lastMaterial) {
      const repeat = words[target];
      words[target] = words[1 - target];
      words[1 - target] = repeat;
    }
    prepareCard(words[0]);
    prepareCard(words[1]);
    charged = false;
    helper = false;
    wrongSide = -1;
    status = "";
    cutRack(well, recipe());
    piece();
    reveal = 0;
    notify();
  }
  function reset(phase: number, offset: number, earned: boolean) {
    chapter = phase;
    turn = offset;
    time = beat = rest = gleam = scorch = warning = strike = 0;
    attacker = 0;
    phaseStrike = false;
    danger = upper = lower = 0;
    rush = earned ? 0.2 : 0;
    result = "none";
    coachWait = 0.55;
    well.back = well.fire = false;
    rebuild(phase * 2, offset);
  }
  function carry(kit?: ForgeKit) {
    shield = kit?.shield ?? false;
    ram = kit?.ram ?? false;
    slow = kit?.slow ? Math.min(12, Math.max(5, kit.slow)) : 0;
  }
  const free = () => rest <= 0 && drop < 0 && !phaseStrike;
  function shift(d: number) {
    if (free() && well.shift(d)) {
      ground = Math.max(0, ground - 0.22);
      c.sfx("tick");
    }
  }
  function rotate() {
    if (free() && well.rotate()) {
      ground = Math.max(0, ground - 0.24);
      c.sfx("flip");
    }
  }
  function lowerPiece() {
    if (!free() || !well.fits(well.x, well.y + 1)) return;
    well.y++;
    fall = 0;
    c.sfx("tick");
  }
  function project() {
    if (!free()) return;
    drop = well.bottom();
    dropStart = well.y;
    rush = 0;
    ground = 0;
    c.sfx("jump");
  }
  // Match occupied cells, including equivalent opposite rotations of a bar.
  function portAt(y: number) {
    const rack = recipe();
    const actual = shapes[rack.kind][well.angle];
    for (let p = 0; p < 2; p++) {
      if (charged && p === target) continue;
      const [x, angle] = rack.ports[p];
      const wanted = shapes[rack.kind][angle];
      const base = socketY(rack.kind, angle);
      let matched = true;
      for (let i = 0; i < actual.length; i++) {
        const [dx, dy] = actual[i];
        let found = false;
        for (let j = 0; j < wanted.length; j++) {
          const [sx, sy] = wanted[j];
          if (x + sx === well.x + dx && base + sy === y + dy) found = true;
        }
        if (!found) {
          matched = false;
          break;
        }
      }
      if (matched) return p;
    }
    return -1;
  }
  function punch(color: string, particles: number) {
    c.fx.burst(aim.x, aim.y, color, particles);
  }
  function land(y: number, distance: number) {
    aim.x = left + (well.x + 0.5) * w;
    aim.y = roof + (y + 0.5) * h;
    const port = portAt(y);
    if (port < 0) {
      status = "NO ENCAJA · GIRA Y PRUEBA";
      scorch = 0.55;
      rest = 0.38;
      c.sfx("pop");
      punch("#ff9c5f", 19);
      piece();
      return;
    }
    if (!charged && port !== target) {
      wrongSide = port;
      status = words[target].es + " · " + words[target].en;
      reveal = 4;
      scorch = 0.85;
      rest = 1;
      result = "wrong";
      c.sfx("bad");
      punch("#ff4d55", 78);
      c.fx.popup(aim.x, aim.y - 33, "−1 ♥", "#ff7b79");
      piece();
      notify();
      return;
    }
    well.y = y;
    const wasCharged = charged;
    const clear = well.lock(distance, wasCharged ? undefined : words[target]).cleared;
    clearedRows += clear;
    // The native Well may queue reward calls for a row or a turn. The live
    // receiver has the only narrator here, so discard those incidental calls.
    well.calls.length = well.flashes.length = 0;
    charged = true;
    wrongSide = -1;
    if (!wasCharged) {
      gleam = 0.66;
      status = "CARGADO · CIERRA EL OTRO ENCAJE";
      punch(glows[chapter], 53);
      c.fx.popup(aim.x, aim.y - 35, words[target].es, "#e5fff4");
      c.sfx("good");
      if (ram && distance >= 8 && !shield) {
        shield = true;
        ram = false;
        status = "ARIETE · ESCUDO RECARGADO";
        c.fx.burst(360, 725, "#8efff3", 58);
        c.sfx("win");
      }
      rest = 0.45;
      piece();
      return;
    }
    if (!clear) {
      rebuild(rackIndex, turn);
      status = "FALTA CERRAR UNA FILA";
      return;
    }
    status = "¡MURALLA DERRIBADA!";
    racksCleared++;
    lastMaterial = words[target].id;
    gleam = 1.2;
    rest = 1.25;
    punch(glows[chapter], 84);
    c.fx.burst(210, floor - 40, glows[chapter], 43);
    c.fx.burst(510, floor - 40, "#ff944d", 51);
    c.fx.confetti(720);
    c.sfx("win");
    if (chapter === 1 && clear >= 4) {
      slow = Math.max(slow, 6);
      c.fx.popup(360, 660, "¡CUATRO FILAS! · GRAVEDAD LENTA", "#acfff8");
    }
    if (rackIndex % 2 === 1) {
      phaseStrike = true;
      result = "strike";
      aim.x = 360;
      aim.y = 357;
    }
  }
  function hit() {
    if (rest > 0 || phaseStrike) return;
    aim.x = left + (well.x + 0.5) * w;
    aim.y = roof + (well.y + 0.5) * h;
    scorch = 0.95;
    if (shield) {
      shield = false;
      status = "ESCUDO QUEBRADO";
      punch("#68edff", 58);
      c.sfx("flip");
    } else {
      status = "¡IMPACTO DEL ARQUITECTO!";
      result = "hurt";
      punch("#ff4c45", 65);
    }
    rest = 0.76;
    piece();
  }
  function threatened(x: number, y: number) {
    if (chapter === 0) return y >= upper && (x < 4 ? 0 : 1) === danger;
    if (chapter === 1) return y >= lower && (danger === 0 ? x <= 2 : x >= 5);
    return y >= upper && (danger === 0 ? x <= 2 || x >= 5 : x >= 2 && x <= 5);
  }
  function impactPiece(y = well.y) {
    const cells = shapes[recipe().kind][well.angle];
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      if (threatened(well.x + cell[0], y + cell[1])) {
        hit();
        return;
      }
    }
  }
  function attack(dt: number) {
    const interval = chapter === 0 ? 8.3 : chapter === 1 ? 7.4 : 6.8;
    const lead = chapter === 2 ? 2.35 : 2.15;
    beat += dt;
    if (beat < interval - lead) return;
    if (beat < interval) {
      if (!warning) c.sfx("tick");
      warning = (beat - interval + lead) / lead || 0.001;
      danger = (attacker + chapter + rackIndex) % 2;
      upper = chapter === 0 ? 6 : 5;
      lower = 8;
      return;
    }
    warning = 0;
    strike = 0.78;
    beat = 0;
    attacker++;
    c.sfx("pop");
    c.fx.burst(danger ? 538 : 183, floor - 115, "#ff6657", 24);
    impactPiece();
  }
  function step(dt: number): Result {
    const event = result;
    result = "none";
    if (event !== "none") return event;
    if (phaseStrike) return "none";
    time += dt;
    well.now = time;
    gleam = Math.max(0, gleam - dt);
    scorch = Math.max(0, scorch - dt);
    reveal = Math.max(0, reveal - dt);
    slow = Math.max(0, slow - dt);
    strike = Math.max(0, strike - dt);
    if (waiting > 0) {
      waiting -= dt;
      if (waiting <= 0 && !charged) reveal = Math.max(reveal, 4.5);
    }
    coachWait -= dt;
    if (rest > 0) {
      rest -= dt;
      if (rest <= 0 && charged && racksCleared > rackIndex) {
        rebuild(rackIndex + 1, turn);
        beat = 0;
        warning = strike = 0;
      }
      return "none";
    }
    attack(dt);
    if (rest > 0) return "none";
    if (drop >= 0) {
      rush += 46 * dt;
      if (strike) impactPiece(Math.min(drop, Math.floor(dropStart + rush)));
      if (rest > 0) return "none";
      if (dropStart + rush >= drop) {
        const y = drop;
        drop = -1;
        land(y, y - dropStart + (ram ? 2 : 0));
      }
      return "none";
    }
    fall += dt * (chapter === 0 ? 1.42 : chapter === 1 ? 1.59 : 1.76) * (slow > 0 ? 0.69 : 1);
    if (fall >= 1) {
      fall--;
      if (well.fits(well.x, well.y + 1)) {
        well.y++;
        well.lastTurn = false;
      }
    }
    if (strike) impactPiece();
    ground = well.fits(well.x, well.y + 1) ? 0 : ground + dt;
    if (ground >= 2.2) project();
    return "none";
  }
  function dir(direction: Dir) {
    if (direction === "left") shift(-1);
    else if (direction === "right") shift(1);
    else if (direction === "up") rotate();
    else project();
  }
  function slide(column: number) {
    if (!free()) return;
    for (let i = 0; i < cols && well.x !== column; i++)
      if (!well.shift(Math.sign(column - well.x))) break;
  }
  function down(p: Pt) {
    if (p.y >= 158 && p.y <= 236 && p.x >= 294 && p.x <= 426 && !charged) {
      reveal = 3;
      notify();
      return;
    }
    if (!free()) return;
    if (p.y >= 823 && p.y <= 907) {
      const key = Math.floor(p.x / 144);
      if (key === 0) shift(-1);
      else if (key === 1) rotate();
      else if (key === 2) shift(1);
      else if (key === 3) lowerPiece();
      else if (key === 4) project();
      return;
    }
    if (p.x >= left && p.x < left + cols * w && p.y >= roof && p.y <= floor) {
      dragStart = p.x;
      dragged = false;
    }
  }
  function move(p: Pt) {
    if (dragStart < 0 || !free()) return;
    if (Math.abs(p.x - dragStart) < 10 && !dragged) return;
    dragged = true;
    slide(Math.max(0, Math.min(cols - 1, Math.floor((p.x - left) / w))));
  }
  function up(p: Pt) {
    if (dragStart < 0) return;
    if (dragged) {
      const x = Math.floor((p.x - left) / w);
      if (x === well.x) project();
    } else rotate();
    cancel();
  }
  function listen(canvas: HTMLCanvasElement | undefined, enabled: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const point = { x: 0, y: 0 };
    const events = ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;
    function track(event: PointerEvent) {
      if (!event.isTrusted || event.pointerType !== "touch") return;
      const owner = dragId >= 0 && event.pointerId === dragId;
      if (!owner && !enabled()) return;
      event.stopImmediatePropagation();
      if (event.type === "pointercancel" || event.type === "lostpointercapture") {
        if (owner) cancel();
        return;
      }
      const b = surface.getBoundingClientRect();
      point.x = (event.clientX - b.left) * 720 / b.width;
      point.y = (event.clientY - b.top) * 1000 / b.height;
      if (event.type === "pointerdown") {
        notifyUserGesture();
        if (dragId >= 0 && point.y > roof && point.y < floor) return;
        down(point);
        if (dragId < 0 && dragStart >= 0) {
          dragId = event.pointerId;
          surface.setPointerCapture(dragId);
        }
      } else if (owner) {
        if (event.type === "pointermove") move(point);
        else up(point);
      }
    }
    for (const event of events) surface.addEventListener(event, track, true);
    return () => {
      for (const event of events) surface.removeEventListener(event, track, true);
      cancel();
    };
  }
  function guide() {
    if (!free() || coachWait > 0 || strike || warning > 0.65) return;
    const [x, angle] = recipe().ports[charged ? 1 - target : target];
    if (well.angle !== angle) rotate();
    slide(x);
    if (portAt(well.bottom()) >= 0) project();
    coachWait = 0.31;
  }
  function drawArchitect(g: G, reduced: boolean) {
    const metal = shades[chapter], light = glows[chapter];
    const awake = phaseStrike ? 1 - Math.min(1, rest) : 0;
    const drift = reduced ? 0 : Math.sin(time * 2) * 6;
    const red = strike || warning;
    const headY = 369 + drift + awake * 24;
    for (let i = 0; i < 7; i++) {
      const spread = 25 + i * 8;
      const rise = 64 + (i % 2) * 29;
      line(g, 654 - spread * 0.48, headY, 643 - spread * 0.62, headY - rise, "#100f24", 19);
      line(g, 654 - spread * 0.48, headY, 643 - spread * 0.62, headY - rise, metal, 7);
    }
    oval(g, 632, headY + 14, 52, 59, "#080d1e");
    g.fillStyle = metal;
    g.beginPath();
    g.moveTo(592, headY - 28);
    g.lineTo(624, headY - 56);
    g.lineTo(678, headY - 33);
    g.lineTo(679, headY + 17);
    g.lineTo(632, headY + 50);
    g.lineTo(596, headY + 22);
    g.closePath();
    g.fill();
    line(g, 601, headY - 18, 659, headY - 19, "#1b1728", 18);
    line(g, 615, headY - 18, 654, headY - 20, red ? "#ff694d" : light, 6);
    line(g, 620, headY + 14, 650, headY + 15, "#23182b", 10);
    for (let i = 0; i < 3; i++) {
      const y = 485 + i * 57;
      const x = 639 - (i % 2) * 18;
      line(g, 590, y + 12, 699, y - 53, metal, 20);
      line(g, 590, y + 8, 698, y - 56, "#f9c4eb55", 4);
      oval(g, x, y - 10, 8, 9, red ? "#ff6549" : light);
    }
    if (warning || strike) {
      const approach = strike ? Math.min(1, (0.78 - strike) * 5) : warning * 0.16;
      const toolY = roof + h * (chapter === 1 ? lower : upper) + 30;
      for (let i = 0; i < cols; i++) {
        if (!threatened(i, depth - 1)) continue;
        const x = left + (i + 0.5) * w;
        if (chapter === 0) {
          line(g, x, roof, x, toolY - 52 + 79 * approach, "#be596061", 12);
          slab(g, x - 22, toolY - 56 + 76 * approach, 44, 18, strike ? "#ffe4a1" : metal, 5);
        } else if (chapter === 1) {
          const wall = danger ? 582 : 137;
          line(g, wall, toolY + 20, wall + (x - wall) * approach, toolY, "#d7956866", 17);
          if (strike) oval(g, wall + (x - wall) * approach, toolY, 14, 23, "#ffa976");
        } else {
          line(g, x, roof + 49, x, toolY - 29 + 93 * approach, "#bc92dc87", 11);
          line(g, x - 14, toolY - 34 + 93 * approach, x + 12, toolY - 26 + 93 * approach, strike ? "#fff0b1" : metal, 10);
        }
      }
    }
  }
  function draw(g: G, flash: boolean, done: boolean, reduced: boolean) {
    const light = glows[chapter], metal = shades[chapter], shadow = darks[chapter];
    let backdrop = fade.get(g);
    if (!backdrop) {
      backdrop = g.createLinearGradient(0, 138, 0, 990);
      backdrop.addColorStop(0, "#110b27");
      backdrop.addColorStop(0.62, "#18102b");
      backdrop.addColorStop(1, "#070e1d");
      fade.set(g, backdrop);
    }
    g.fillStyle = backdrop;
    g.fillRect(0, 138, 720, 862);
    if (chapter === 0) {
      for (let i = 0; i < 7; i++) {
        const x = 14 + i * 103, y = 468 - ((i * 187) % 201);
        g.fillStyle = "#4c314a";
        g.fillRect(x, y, 64, 300);
        g.fillRect(x + 7, y - 25, 19, 35);
        g.fillRect(x + 40, y - 25, 19, 35);
        g.fillStyle = "#e5955f4e";
        g.fillRect(x + 29, y + 31, 8, 214);
      }
    } else if (chapter === 1) {
      for (let i = 0; i < 5; i++) {
        const y = 328 + i * 93, flare = reduced ? 0 : Math.sin(time * 2.7 + i);
        line(g, 0, y, 152, y + 61, "#2b5a70", 24);
        line(g, 0, y + 9, 154, y + 69, "#80dcf04f", 5);
        oval(g, 75 + 40 * flare, y + 28 + 15 * flare, 6, 11, "#ff9345");
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const x = 34 + i * 131;
        const y = 328 + ((i * 101) % 189);
        ring(g, x, y, 48, "#bc87f755");
        line(g, x - 41, y - 28, x + 35, y + 35, "#e7bcf342", 8);
        line(g, x + 31, y - 36, x - 31, y + 38, "#e7bcf342", 6);
      }
    }
    for (let i = 0; i < 9; i++) {
      const y = 246 + i * 66;
      const x = i % 2 ? 26 : 52;
      line(g, 0, y + 23, 144, y - 13, shadow, 24);
      line(g, x, y + 14, x + 20, y - 12, metal, 6);
      oval(g, x + 9, y - 6, 3, 5, light);
    }
    slab(g, left - 22, roof - 9, cols * w + 44, depth * h + 31, shadow, 16);
    slab(g, left - 7, roof - 4, cols * w + 14, depth * h + 12, metal, 8);
    g.fillStyle = "#080a17";
    g.fillRect(left, roof, cols * w, depth * h);
    g.fillStyle = "#7497ac20";
    for (let i = 1; i < cols; i++) g.fillRect(left + i * w, roof, 1, depth * h);
    for (let j = 1; j < depth; j++) g.fillRect(left, roof + j * h, cols * w, 1);
    for (let y = 0; y < depth; y++) {
      const row = well.board[y];
      for (let x = 0; x < cols; x++) {
        const cell = row[x];
        if (cell) brick(g, left + x * w, roof + y * h, cell.wall ? metal : light, cell.wall ? "#ffffff56" : "#fff3be");
      }
    }
    const rack = recipe();
    for (let p = 0; p < 2; p++) {
      if (charged && p === target) continue;
      const [x, angle] = rack.ports[p];
      const y = socketY(rack.kind, angle);
      const outlines = shapes[rack.kind][angle];
      for (let i = 0; i < outlines.length; i++) {
        const [dx, dy] = outlines[i];
        const px = left + (x + dx) * w, py = roof + (y + dy) * h;
        g.fillStyle = helper && p === (charged ? 1 - target : target) ? "#dbffe075" : "#f7ca8242";
        g.fillRect(px + 1, py + 1, w - 2, h - 2);
        g.strokeStyle = "#fff2bd6e";
        g.lineWidth = 2;
        g.strokeRect(px + 4, py + 4, w - 8, h - 8);
      }
    }
    if (warning || strike) {
      for (let i = 0; i < cols; i++) {
        if (!threatened(i, depth - 1)) continue;
        const y = roof + h * (chapter === 1 ? lower : upper);
        g.fillStyle = strike ? "#ff6d594f" : "#ff3d4438";
        g.fillRect(left + i * w, y, w, floor - y);
        g.fillStyle = strike ? "#ffb080" : "#ff7777";
        g.fillRect(left + i * w, y, w - 2, 4);
      }
    }
    if (!phaseStrike && rest <= 0) {
      const shape = shapes[rack.kind][well.angle];
      const ghost = well.bottom();
      const y = drop < 0 ? well.y : Math.min(drop, dropStart + rush);
      for (let i = 0; i < shape.length; i++) {
        const [dx, dy] = shape[i];
        const px = left + (well.x + dx) * w;
        g.strokeStyle = "#f9f6c398";
        g.lineWidth = 2;
        g.strokeRect(px + 5, roof + (ghost + dy) * h + 5, w - 10, h - 10);
        brick(g, px, roof + (y + dy) * h, charged ? "#659ac7" : light, "#f8ffff");
      }
      const yCore = roof + (y + 0.49) * h;
      oval(g, left + (well.x + 0.5) * w, yCore, 9, 8, "#fff7cf");
    }
    drawArchitect(g, reduced);
    if (gleam > 0 && !reduced) {
      const rate = Math.min(1, gleam);
      g.globalAlpha = rate;
      ring(g, aim.x, aim.y, 28 + 215 * (1 - rate), light);
      if (rest > 0 && racksCleared > rackIndex) {
        g.fillStyle = "#fff8c970";
        g.fillRect(left, floor - h * 3, 8 * w, 3 * h);
        line(g, 360, floor - 10, 612, 368, light, 4 + 29 * rate);
        ring(g, 628, 376, 42 + 112 * (1 - rate), "#fff3bd");
      }
      g.globalAlpha = 1;
    }
    if (scorch > 0 && !reduced) {
      ring(g, aim.x, aim.y, 18 + 104 * (1 - scorch), "#ff8154", scorch);
      g.fillStyle = "#ff554a";
      g.fillRect(9, 242, 5, 479 * Math.min(1, scorch));
      g.fillRect(706, 242, 5, 479 * Math.min(1, scorch));
    }
    const portLabels = rack.ports;
    for (let p = 0; p < 2; p++) {
      const x = p ? 514 : 206;
      const finished = charged && p === target;
      const red = wrongSide === p && scorch > 0;
      const word = words[p];
      glass(g, x - 137, 164, 274, 72, red ? "#702539" : finished ? "#246458" : "#20213e", 14);
      line(g, x, 234, left + (portLabels[p][0] + 0.5) * w, roof, finished ? "#84ffbf" : light, 2);
      if (charged) text(g, finished ? "✓ CARGA FIJADA" : "CIERRA EL ENCAJE", x, 200, 22, finished ? "#aaffd4" : "#d7eaff", 254);
      else if (p !== target && word?.id === words[target].id)
        text(g, "RESERVA", x, 200, 21, "#cad4ec");
      else if (word) {
        const card = cards.get(word.id);
        if (card) g.drawImage(card, x - 70, 168, 140, 72);
        else c.item(g, word, word.emoji ? "w2p" : "w2e", x, 202, 52);
      }
    }
    if (!charged && !done) {
      glass(g, 306, 171, 108, 61, "#4f355d", 14);
      text(g, reveal > 0 ? words[target].es : "OÍR", 360, 202, 24, "#fff7ec", 99);
    }
    text(g, rooms[chapter], 360, 149, 23, light);
    text(g, shield ? "ESCUDO" : slow > 0 ? "GRAVEDAD LENTA" : names[chapter], 360, 747, 22, light);
    for (let i = 0; i < racks.length; i++) {
      const x = 360 + (i - (racks.length - 1) / 2) * 35;
      oval(g, x, 767, 8, 5, i < racksCleared ? light : "#525171");
    }
    const caption = reveal > 0 && !charged ? words[target]?.es : "";
    const hazard = warning || strike;
    if (hazard || status || caption) slab(g, 19, 780, 682, 37, hazard ? "#55243b" : "#232943", 9);
    if (hazard) {
      text(g, messages[chapter] + " · " + (chapter === 2 ? danger ? "CENTRO" : "LADOS" : exposed[danger]), 360, 798, 21, "#fff1d1");
      if (warning) {
        g.fillStyle = "#ff9184";
        g.fillRect(19, 814, 682 * warning, 3);
      }
    } else if (status || caption) text(g, status || caption, 360, 798, 25, scorch > 0 ? "#ffc2b3" : "#e4fff6");
    for (let i = 0; i < commands.length; i++) {
      const x = i * 144;
      glass(g, x + 7, 827, 130, 74, i === 4 ? "#74485c" : "#32304e", 16);
      text(g, commands[i], x + 72, 865, i === 4 ? 24 : 32, "#fff8ec");
    }
    text(g, charged ? "Completa la fila con la pieza de apoyo" : "Escucha · encaja la pieza en su guía", 360, 929, 23, "#e4eaff");
    if (flash || done) {
      slab(g, 15, 465, 690, 151, "#100b25ec", 16);
      text(g, done ? "BABEL HA CAÍDO" : rooms[chapter], 360, 514, 36, light);
      text(g, done ? "El camino está abierto" : forgeOrders[chapter], 360, 566, 22, "#ffffff", 652);
    }
  }
  return {
    reset, carry, step, draw, down, move, up, cancel, dir, guide, listen,
    act: rotate,
    hint() {
      c.hintOn = c.assisted = true;
      helper = true;
      if (!charged) reveal = 4.5;
    },
    remember: vocabulary.remember,
    mark: () => aim,
    version: () => version,
    takeCall() { const next = call; call = false; return next; },
    word: () => words[target].es,
    acknowledge(token: number, unavailable = false) {
      if (token !== version) return;
      waiting = 0;
      if (unavailable) reveal = Math.max(reveal, 4.5);
    },
    gap: () => rooms[chapter] + " · " + names[chapter],
    debug: () => ({
      chapter, rackIndex, racksCleared, rows: clearedRows, word: words[target]?.es,
      words: [words[0]?.es, words[1]?.es], reveal, version, target, charged, shield, slow, ram,
      x: well.x, y: well.y, angle: well.angle, kind: recipe().kind, ghost: well.bottom(),
      ports: recipe().ports, waiting, rest, drop, warning, strike, danger, time,
      attack: attacker, wrongSide, status, phaseStrike,
      board: well.board.map((r) => r.map((b) => b?.kind ?? -1)),
    }),
  };
}
