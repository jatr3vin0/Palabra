import { clamp } from "../draw";
import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";
import { wordCards } from "./wordCards";

export const sphinxOrders = [
  "Land on the called rune, open the seam and light the three carved stones",
  "Recover the called disc below the serpent and ride it back to the summit",
  "Read the rune, charge three seals and jump to the summit through the moving wards",
] as const;

export type SphinxKit = { armor: number; discs: number };
type Result = "none" | "guard" | "hurt" | "wrong" | "rune" | "seal" | "disc" | "strike";
type Stone = Pt & { row: number; col: number; links: number[] };
type Hunter = { at: number; to: number; hop: number; wait: number };

const jade = "#9bffd7", flax = "#ffe4a2", rust = "#ff897c";
const tileIndex = (row: number, col: number) => row * (row + 1) / 2 + col;
const runes = [[3, 5], [10, 14], [1, 2]] as const;
const tracks: readonly (readonly number[])[] = [[7, 11, 8], [], [4, 9, 12]];
const reverses = [3, 2, 1, 0] as const;
const keyNames = ["left", "up", "down", "right"];
const diagonals = ["↖", "↗", "↙", "↘"];
const chambers = [
  ["#192f41", "#59796f", "#c8c693", "#42736e", "#294b51"],
  ["#211c40", "#645782", "#d19b9d", "#725c91", "#423759"],
  ["#212743", "#754d68", "#d99d72", "#8d546b", "#4e354c"],
] as const;

function text(g: G, value: string, x: number, y: number, size: number, ink = jade) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "800 " + size + "px system-ui";
  g.fillStyle = ink;
  g.fillText(value, x, y, 662);
}
function plate(g: G, x: number, y: number, top: string, side: string, shadow: string) {
  g.fillStyle = shadow;
  g.beginPath();
  g.moveTo(x - 62, y);
  g.lineTo(x, y + 28);
  g.lineTo(x + 62, y);
  g.lineTo(x + 62, y + 35);
  g.lineTo(x, y + 64);
  g.lineTo(x - 62, y + 35);
  g.closePath();
  g.fill();
  g.fillStyle = side;
  g.beginPath();
  g.moveTo(x, y + 22);
  g.lineTo(x + 62, y - 1);
  g.lineTo(x + 62, y + 34);
  g.lineTo(x, y + 64);
  g.closePath();
  g.fill();
  g.fillStyle = top;
  g.beginPath();
  g.moveTo(x, y - 27);
  g.lineTo(x + 62, y);
  g.lineTo(x, y + 28);
  g.lineTo(x - 62, y);
  g.closePath();
  g.fill();
  line(g, x - 54, y, x, y - 24, "#fff5d881", 2);
}

function chamberArt(stage: number) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1000;
  const g = canvas.getContext("2d");
  if (!g) return;
  const [night, haze, light, stone, shadow] = chambers[stage];
  const sky = g.createLinearGradient(0, 0, 0, 960);
  sky.addColorStop(0, night);
  sky.addColorStop(.57, haze);
  sky.addColorStop(1, night);
  g.fillStyle = sky;
  g.fillRect(0, 0, 720, 1000);
  const moonX = 162 + stage * 188;
  const halo = g.createRadialGradient(moonX, 380, 22, moonX, 380, 241);
  halo.addColorStop(0, light);
  halo.addColorStop(.65, light + "21");
  halo.addColorStop(1, light + "00");
  g.fillStyle = halo;
  g.fillRect(0, 148, 720, 520);
  oval(g, moonX, 380, 59, 60, light);
  for (let layer = 0; layer < 3; layer++) {
    g.fillStyle = layer === 0 ? haze : layer === 1 ? shadow : night;
    g.beginPath();
    g.moveTo(0, 1000);
    for (let x = 0; x <= 720; x += 24) {
      g.lineTo(x, 566 + 105 * layer + Math.sin(x / 51 + layer + stage) * 61 +
        Math.cos(x / 76 + stage) * 22);
    }
    g.lineTo(720, 1000);
    g.closePath();
    g.fill();
  }
  for (let i = 0; i < 8; i++) {
    const x = (i * 133 + stage * 91) % 720, y = 625 + i * 23;
    slab(g, x - 12, y, 25, 373 - i * 19, shadow, 4);
    slab(g, x - 25, y, 51, 13, stone, 5);
    line(g, x - 6, y + 17, x - 6, y + 57, light + "60", 3);
  }
  return canvas;
}

function guardianArt() {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 344;
  canvas.height = 206;
  const g = canvas.getContext("2d");
  if (!g) return;
  const stone = g.createLinearGradient(50, 18, 239, 206);
  stone.addColorStop(0, "#fff1c4");
  stone.addColorStop(.31, "#cfa57d");
  stone.addColorStop(.56, "#8e5e74");
  stone.addColorStop(1, "#332b4c");
  const mask = g.createLinearGradient(130, 29, 221, 160);
  mask.addColorStop(0, "#e5faf0");
  mask.addColorStop(.43, "#61cbbb");
  mask.addColorStop(1, "#263751");
  g.fillStyle = stone;
  g.strokeStyle = "#e0b294";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(45, 82);
  g.lineTo(4, 37);
  g.quadraticCurveTo(56, 47, 97, 99);
  g.lineTo(131, 55);
  g.lineTo(158, 29);
  g.lineTo(171, 6);
  g.lineTo(193, 29);
  g.lineTo(215, 55);
  g.lineTo(248, 101);
  g.quadraticCurveTo(277, 53, 339, 38);
  g.lineTo(302, 86);
  g.lineTo(327, 95);
  g.lineTo(284, 125);
  g.lineTo(305, 140);
  g.lineTo(250, 163);
  g.lineTo(222, 199);
  g.lineTo(127, 199);
  g.lineTo(92, 164);
  g.lineTo(38, 140);
  g.lineTo(66, 123);
  g.lineTo(19, 97);
  g.closePath();
  g.fill();
  g.stroke();
  for (let i = 0; i < 6; i++) {
    line(g, 48 + i * 9, 62 + i * 13, 113 + i * 4, 116 + i * 11, "#4f3859", 4);
    line(g, 300 - i * 9, 62 + i * 13, 234 - i * 4, 116 + i * 11, "#4f3859", 4);
  }
  g.fillStyle = mask;
  g.beginPath();
  g.moveTo(173, 54);
  g.lineTo(221, 86);
  g.lineTo(205, 153);
  g.lineTo(174, 177);
  g.lineTo(140, 155);
  g.lineTo(124, 88);
  g.closePath();
  g.fill();
  g.stroke();
  line(g, 137, 103, 163, 108, "#281f36", 10);
  line(g, 184, 108, 212, 101, "#281f36", 10);
  line(g, 141, 102, 160, 106, "#fff6b3", 4);
  line(g, 188, 107, 208, 103, "#fff6b3", 4);
  line(g, 171, 106, 175, 134, "#38655f", 7);
  line(g, 156, 147, 192, 146, "#203641", 6);
  oval(g, 173, 79, 8, 11, "#ffe494");
  return canvas;
}

export function sphinxPeak(c: GameCtx) {
  const remembered = arenaWords(c), options: Word[] = [], cards = wordCards(c);
  const tiles: Stone[] = [], mark = { x: 360, y: 420 };
  const backgrounds = chambers.map((_, i) => chamberArt(i)), guardian = guardianArt();
  const queue = new Int8Array(15), seen = new Int8Array(15);
  const hunters: Hunter[] = [{ at: 9, to: 9, hop: 0, wait: 0 }, { at: 14, to: 14, hop: 0, wait: 0 }];
  const edgeA = [3, 5, 7], edgeB = [7, 8, 12];
  const ward = new Uint8Array(15);
  let phase = 0, time = 0, at = 0, to = 0, hop = 0, fall = 0, disc = false, shield = 0, stock = 0;
  let carried = false, bridged = false, opened = false, seal = 0, safe = 0, frozen = 0, hint = 0;
  let called = false, heard = false, stamp = 0, calledAt = 0, heardAt = 0, named = 0, decoy = 1;
  let errors = 0, leaps = 0, rides = 0, openedEdges = 0, safeJumps = 0, ended = false;
  let warning = 0, flare = 0, cycle = 0, charge = 0, trail = 0;
  let kit: SphinxKit | undefined;
  const word = () => options[named].es;
  const side = () => named % 2;
  const ready = () => heard && time - heardAt >= .34 || time - calledAt >= 1.3;
  const duration = () => disc ? .88 : .235;
  const runeTile = () => runes[phase][side()];
  const hunterCount = () => phase === 0 ? 1 : 2;
  function point(tile: number) {
    mark.x = tiles[tile].x;
    mark.y = tiles[tile].y;
  }
  function announce() {
    stamp++;
    called = true;
    heard = false;
    calledAt = time;
    c.setPrompt({ say: word(), sub: "Salta a la runa anunciada" });
  }
  function gate(value: boolean) {
    const from = edgeA[phase], to = edgeB[phase];
    const a = tiles[from].links, b = tiles[to].links;
    const toward = tiles[to].col === tiles[from].col ? 2 : 3;
    a[toward] = value ? to : -1;
    b[reverses[toward]] = value ? from : -1;
  }
  function reset(stage: number, index: number, earned: boolean) {
    phase = stage;
    const size = remembered.deal(options, Math.max(0, index - stage));
    named = stage % size;
    decoy = (named + 1) % size;
    tiles.length = 0;
    for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) {
      tiles.push({
        x: 360 + (k - r / 2) * (stage === 1 ? 132 : 125) + (stage === 2 && r % 2 ? 11 : 0),
        y: 404 + r * (stage === 1 ? 96 : 93) + (stage === 1 && r > 1 ? (k - r / 2) * 6 : 0),
        row: r,
        col: k,
        links: [r && k ? tileIndex(r - 1, k - 1) : -1, r && k < r ? tileIndex(r - 1, k) : -1,
          r < 4 ? tileIndex(r + 1, k) : -1, r < 4 ? tileIndex(r + 1, k + 1) : -1],
      });
    }
    gate(false);
    ward.fill(0);
    time = at = to = hop = fall = seal = flare = trail = cycle = charge = hint = 0;
    carried = bridged = opened = disc = ended = false;
    safe = 4.1;
    frozen = 0;
    warning = stage === 2 ? 2.9 : 4.4;
    if (!stage) {
      shield = Math.min(2, (kit?.armor ?? 0) + Number(earned));
      stock = Math.min(2, kit?.discs ?? 0);
    }
    for (let i = 0; i < hunters.length; i++) {
      const h = hunters[i];
      h.at = h.to = i ? 14 : stage === 1 ? 13 : 9;
      h.hop = 0;
      h.wait = 1.5 + i * .57;
    }
    announce();
  }
  function reappear() {
    at = to = 0;
    fall = hop = 0;
    disc = false;
    safe = 2.5;
    for (let i = 0; i < hunters.length; i++) {
      const h = hunters[i];
      if (h.at <= 2 || h.to <= 2) {
        h.at = h.to = i ? 14 : 9;
        h.hop = 0;
      }
    }
  }
  function bruise(tile: number, wrong = false, fallDamage = false): Result {
    if (!wrong && !fallDamage && safe > 0) return "none";
    point(tile);
    safe = 1.42;
    if (wrong) {
      errors++;
      reappear();
      announce();
      return "wrong";
    }
    if (shield) {
      shield--;
      return "guard";
    }
    reappear();
    return "hurt";
  }
  function leap(dest: number, onDisc = false) {
    if (hop || fall || ended) return;
    to = dest;
    hop = .001;
    disc = onDisc;
    if (onDisc) rides++;
    else leaps++;
    c.sfx(onDisc ? "flip" : "jump");
  }
  function sealed(dir: number) {
    const from = edgeA[phase], dest = edgeB[phase];
    const toward = tiles[from].col === tiles[dest].col ? 2 : 3;
    return at === from && dir === toward || at === dest && dir === reverses[toward];
  }
  function compass(dir: number) {
    if (dir < 0 || hop || fall || ended) return;
    const next = tiles[at].links[dir];
    if (next >= 0) leap(next);
    else if (!bridged && sealed(dir)) c.sfx("tick");
    else {
      fall = .46;
      c.sfx("bad");
    }
  }
  function liftX() { return tiles[runeTile()].x + (side() ? 64 : -64); }
  function lift() {
    if (phase === 1 && carried && at === runeTile() && !hop && !fall && !ended) {
      leap(0, true);
      return;
    }
    // The native disc can still rescue a player marooned at a lower edge.
    if (stock > 0 && !hop && !fall && at > 5 && (tiles[at].col === 0 || tiles[at].col === tiles[at].row)) {
      stock--;
      safe = Math.max(safe, 1.3);
      leap(0, true);
    }
  }
  function threatened(tile: number) {
    if (tile === 0 || frozen > .32 || safe > .53) return false;
    for (let i = 0; i < hunterCount(); i++) {
      const h = hunters[i];
      if (h.at === tile && (!h.hop || h.hop < .30) || h.to === tile && h.hop > .10) return true;
    }
    return false;
  }
  function node(from: number, goal: number, cautious = false) {
    if (from === goal) return -1;
    seen.fill(-2);
    seen[from] = -1;
    queue[0] = from;
    let end = 1;
    for (let cursor = 0; cursor < end; cursor++) {
      const v = queue[cursor];
      for (const n of tiles[v].links) if (n >= 0 && seen[n] === -2) {
        if (cautious) {
          if (threatened(n) || ward[n] && (warning < .65 || flare > 0) && safe <= .50) continue;
          if (runes[phase][1 - side()] === n && !bridged) continue;
        }
        seen[n] = v;
        queue[end++] = n;
        if (n === goal) {
          let root = n;
          while (seen[root] !== from) root = seen[root];
          return root;
        }
      }
    }
    return -1;
  }
  function pulse() {
    ward.fill(0);
    cycle++;
    const band = (at + cycle) % 4;
    for (let i = 1; i < tiles.length; i++) {
      const tile = tiles[i];
      if (phase === 1 ? tile.row === 3 && (tile.col + cycle) % 2 === 0 :
        cycle % 2 ? tile.col === band || seal > 0 && tile.row === 4 && tile.col === (band + 3) % 5
          : tile.row - tile.col === band || seal > 1 && tile.col === (band + 2) % 5) ward[i] = 1;
    }
  }
  function inscribe(): Result {
    if (!ready() || bridged) return "none";
    if (at === runes[phase][1 - side()]) return bruise(at, true);
    if (at !== runeTile()) return "none";
    bridged = true;
    gate(true);
    openedEdges++;
    frozen = phase === 1 ? 4.4 : 3.25;
    if (!phase) shield = Math.min(2, shield + 1);
    carried = phase === 1;
    point(at);
    c.setPrompt({ say: word(), sub: phase === 1 ? "Regresa en el disco" : "Ilumina las piedras doradas" });
    return phase === 1 ? "disc" : "rune";
  }
  function arrive(): Result {
    at = to;
    hop = 0;
    if (disc) {
      disc = false;
      if (phase === 1 && carried) {
        ended = true;
        shield = Math.min(2, shield + 1);
        point(at);
        return "strike";
      }
    }
    if (ward[at] && flare > 0) {
      const result = bruise(at);
      if (result !== "none") return result;
    } else if (warning < .82 && ward.some(row => !!row)) safeJumps++;
    if (phase === 2 && opened && at === 0) {
      ended = true;
      point(at);
      return "strike";
    }
    return "none";
  }
  function lightSeal(): Result {
    if (phase !== 1 && bridged && at === tracks[phase][seal] && charge <= 0) {
      point(at);
      charge = .85;
      trail = .66;
      seal++;
      frozen = Math.max(frozen, .8);
      if (seal === 3) {
        if (!phase) { ended = true; return "strike"; }
        opened = true;
        c.setPrompt({ say: word(), sub: "Salta a la cima iluminada" });
      }
      return "seal";
    }
    return "none";
  }
  function step(dt: number): Result {
    if (ended) return "none";
    time += dt;
    safe -= dt;
    frozen -= dt;
    charge -= dt;
    trail -= dt;
    if (phase > 0) {
      warning -= dt;
      flare -= dt;
      if (warning < .8 && warning + dt >= .8) pulse();
      if (warning <= 0) {
        flare = phase === 1 ? .72 : .90;
        warning = phase === 1 ? 4.25 : Math.max(2.8, 4.15 - .33 * seal);
      }
    }
    if (fall) {
      fall -= dt;
      if (fall <= 0) {
        const result = bruise(at, false, true);
        reappear();
        return result;
      }
    }
    if (!fall && hop) {
      hop += dt;
      if (hop >= duration()) {
        const result = arrive();
        if (result !== "none") return result;
      }
    }
    if (!fall && !hop) {
      const result = inscribe();
      if (result !== "none") return result;
      if (at !== 0 && ward[at] && flare > 0) {
        const impact = bruise(at);
        if (impact !== "none") return impact;
      }
      const seal = lightSeal();
      if (seal !== "none") return seal;
    }
    if (frozen > 0 || disc || fall) return "none";
    for (let i = 0; i < hunterCount(); i++) {
      const h = hunters[i];
      if (h.hop > 0) {
        h.hop += dt;
        if (h.hop < .40) continue;
        h.hop = 0;
        h.at = h.to;
        h.wait = (phase === 2 ? .89 : 1.10) + i * .16;
      } else {
        h.wait -= dt;
        if (h.wait <= 0) {
          let goal = at === 0 ? (i ? 2 : 1) : hop ? to : at;
          if (h.at === goal) {
            const links = tiles[h.at].links;
            const direction = (h.at + cycle + i) % links.length;
            for (let j = 0; j < links.length; j++) {
              const candidate = links[(j + direction) % links.length];
              if (candidate > 0) { goal = candidate; break; }
            }
          }
          const next = node(h.at, goal);
          if (next >= 0) {
            h.to = next;
            h.hop = .001;
          } else h.wait = .21;
        }
      }
      if (!hop && !h.hop && at === h.at && at !== 0) {
        const impact = bruise(at);
        if (impact !== "none") return impact;
      }
    }
    return "none";
  }
  function guide() {
    if (hop || fall || ended) return;
    if (phase === 1 && carried && at === runeTile()) {
      lift();
      return;
    }
    const aim = !bridged ? runeTile() : phase === 2 && opened ? 0 : tracks[phase][seal];
    const burning = (warning < .36 || flare > .12) && ward[at] && safe < .38;
    if (aim === at) {
      if (burning || threatened(at)) for (const next of tiles[at].links)
        if (next >= 0 && !threatened(next) && !(burning && ward[next])) {
          leap(next);
          break;
        }
      return;
    }
    let next = node(at, aim, true);
    if (next < 0 && safe > .55) next = node(at, aim);
    if (next < 0 && threatened(at)) {
      for (const candidate of tiles[at].links) if (candidate >= 0 && !threatened(candidate)) {
        next = candidate;
        break;
      }
    }
    if (next >= 0 && (safe > .32 || !ward[next] || warning > .41 && flare <= 0)) leap(next);
  }
  function down(p: Pt) {
    if (p.y >= 906) {
      compass(Math.floor(clamp(p.x, 0, 719) / 180));
      return;
    }
    if (phase === 1 && carried && at === runeTile() &&
      Math.hypot(p.x - liftX(), p.y - tiles[at].y) < 57) {
      lift();
      return;
    }
    let best = -1, distance = 54;
    for (const next of tiles[at].links) if (next >= 0) {
      const tile = tiles[next], d = Math.hypot(p.x - tile.x, p.y - tile.y);
      if (d < distance) { best = next; distance = d; }
    }
    if (best >= 0) leap(best);
  }
  function paint(g: G, title: string, transition: boolean, cleared: boolean, reduced: boolean) {
    const art = backgrounds[phase];
    if (art) g.drawImage(art, 0, 0);
    else {
      g.fillStyle = chambers[phase][0];
      g.fillRect(0, 0, 720, 1000);
    }
    const fit = Math.min(1.12, g.canvas.height * .72 / Math.max(1, g.canvas.width));
    if (guardian) {
      const bob = reduced ? 0 : Math.sin(time * 2.6) * 11;
      g.save();
      g.translate(360, 340 + bob);
      g.scale(fit, .58);
      g.drawImage(guardian, -172, -145);
      if (phase === 2 && (warning < .8 || flare > 0)) {
        line(g, -29, -36, -89, 66, "#ff536fab", 9);
        line(g, 26, -36, 93, 66, "#ff536fab", 9);
      }
      g.restore();
    }
    const [, shade,, stone, shadow] = chambers[phase];
    for (let i = 0; i < tiles.length; i++) {
      const tile = tiles[i];
      const glowing = phase !== 1 && bridged && tracks[phase].indexOf(i) >= 0 &&
        (tracks[phase].indexOf(i) < seal || tracks[phase][seal] === i) || opened && i === 0;
      const hazard = !!ward[i] && (warning < .80 || flare > 0);
      const surface = hazard ? flare > 0 ? "#fa746d" : "#bd6865" : glowing ? "#e3bb76" : stone;
      plate(g, tile.x, tile.y, surface, shade, shadow);
      if (hazard) {
        if (flare > 0 && !reduced) {
          const flareHeight = Math.sin(flare * 15 + i) * 9 + 34;
          line(g, tile.x - 13, tile.y - flareHeight, tile.x - 7, tile.y + 4, "#ff965abc", 7);
          line(g, tile.x + 11, tile.y - flareHeight * .80, tile.x + 17, tile.y + 4, "#fff2b4da", 5);
        }
        line(g, tile.x - 26, tile.y - 2, tile.x + 18, tile.y + 12, rust, 4);
        line(g, tile.x - 15, tile.y - 12, tile.x + 27, tile.y + 3, flax, 3);
      }
      if (glowing) ring(g, tile.x, tile.y - 1, 19, flax, 1);
    }
    if (!bridged) {
      const from = tiles[edgeA[phase]], end = tiles[edgeB[phase]];
      line(g, from.x + 9, from.y + 30, end.x - 9, end.y - 24, "#c7f7ff88", 6);
      oval(g, (from.x + end.x) / 2, (from.y + end.y) / 2, 10, 9, jade);
    }
    if (!bridged && ready()) for (let i = 0; i < 2; i++) {
      const tile = tiles[runes[phase][i]], target = options[i === side() ? named : decoy];
      ring(g, tile.x, tile.y - 1, 24, hint > time && i === side() ? jade : flax);
      cards(g, target, "w2p", tile.x, tile.y - 42, 64, +(hint > time && i === side()));
    }
    if (phase === 1 && carried) {
      const y = tiles[runeTile()].y;
      oval(g, liftX(), y, 32, 14, "#164a62");
      oval(g, liftX(), y - 10, 30, 13, jade);
      text(g, "DISCO", liftX(), y - 34, 18);
    }
    for (let i = 0; i < hunterCount(); i++) {
      const h = hunters[i], start = tiles[h.at], dest = tiles[h.to];
      const t = h.hop > 0 ? Math.min(1, h.hop / .4) : 0;
      const x = start.x + (dest.x - start.x) * t;
      const y = start.y + (dest.y - start.y) * t - Math.sin(Math.PI * t) * 42;
      const tint = frozen > 0 ? "#9beef5" : "#ed9b8b";
      const facing = dest.x < start.x ? -1 : 1;
      for (let j = 5; j > 0; j--) {
        const px = x - facing * j * 13 * fit;
        const py = y - 6 + Math.sin(time * 9 - j * .89) * (reduced ? 2 : 11);
        oval(g, px, py, (19 - j) * fit, 18 - j, j % 2 ? "#48264a" : "#66394f");
        line(g, px - 4 * fit, py + 1, px + 7 * fit, py - 7, tint + "9d", 3);
      }
      oval(g, x - 15 * fit, y - 8, 26 * fit, 16, "#28213b");
      oval(g, x + 8 * fit, y - 23, 24 * fit, 16, tint);
      oval(g, x + 18 * fit, y - 28, 4 * fit, 4, "#fff1c7");
      if (frozen > 0) ring(g, x, y - 22, 29, "#a2e8f2");
    }
    const start = tiles[at], dest = tiles[to], travel = hop ? Math.min(1, hop / duration()) : 0;
    const x = start.x + travel * (dest.x - start.x);
    const y = start.y + travel * (dest.y - start.y) - Math.sin(travel * Math.PI) * (disc ? 89 : 51) + (fall > 0 ? 93 * (1 - fall / .46) : 0);
    if (disc) oval(g, x, y, 36 * fit, 13, jade);
    if (shield && !fall) ring(g, x, y - 32, 40, "#9bffd799", .8);
    runner(g, x, y, time * 8, frozen > 0 ? "#bbf6dd" : "#50d6a6");
    if (trail > 0 && !reduced) ring(g, mark.x, mark.y - 14, 48 + (1 - trail) * 41, flax, trail);
    glass(g, 27, 171, 666, 98, "#181c34dc", 15);
    text(g, title, 360, 201, 28, flax);
    const task = cleared ? "CIMA ABIERTA" : opened ? "Jump to the lit summit"
      : !bridged ? "Jump onto the called rune" : carried ? "Touch your disc or press Space"
      : "Jump onto the next gold seal";
    text(g, task, 360, 231, 19);
    text(g, "ARMADURA " + shield + "    DISCOS " + stock, 360, 252, 16);
    if (ready() && !bridged && (!heard || time - heardAt > 2.5 || hint > time))
      text(g, word(), 360, 286, 23, flax);
    for (let i = 0; i < 4; i++) {
      const x = 17 + i * 174;
      glass(g, x, 912, 165, 65, "#192943c9", 14);
      text(g, diagonals[i], x + 83, 944, 29, jade);
    }
    if (transition) {
      slab(g, 76, 494, 568, 70, "#11172edf", 17);
      text(g, "Tap a neighboring tile or use the four jump buttons", 360, 530, 23);
    }
  }
  return {
    reset, step, guide, paint, down, act: lift, word, mark: () => mark,
    gap: () => !bridged ? "Runa" : phase === 1 ? "Disco" : opened ? "Cima" : seal + " / 3 sellos",
    dir(key: string) { compass(keyNames.indexOf(key)); },
    hint() { hint = time + 3.5; c.hintOn = c.assisted = true; },
    carry(load?: SphinxKit) { kit = load; },
    takeCall() { const pending = called; called = false; return pending; },
    version: () => stamp,
    acknowledge(token: number) { if (token === stamp) { heard = true; heardAt = time; } },
    caption(token: number) { if (token === stamp) calledAt = time - 1.3; },
    remember: remembered.remember,
    debug: () => ({ phase,time,at,to,hop,fall,safe,disc,shield,stock,carried,bridged,opened,seal,
      warning,flare,frozen,ready:ready(),heard,word:word(),side:side(),runeTile:runeTile(),errors,leaps,rides,ended,
      openedEdges,safeJumps,cycle,ward:[...ward],tiles:tiles.map(tile=>({...tile,links:tile.links.slice()})),
      hunters:hunters.map(h=>({...h})),liftX:liftX() }),
  };
}
