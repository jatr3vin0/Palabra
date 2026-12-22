import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { line, oval, ring, slab, type G } from "./field";

const amber = "#ffdf8c", mint = "#86ffdc", glass = "#b9dbff", violet = "#a582ef";
const warning = "#ff8569", dark = "#241937";
const columns = [157, 360, 563];
const rows = [[619, 810], [619, 810], [585, 707, 829]] as const;
const deals = [
  [0, 4, 6, 7, 1, 3],
  [4, 0, 7, 3, 6, 1],
  [4, 8, 0, 6, 2, 5, 1, 7, 3],
] as const;
const readyAt = [1.45, 2.15, 2.3];

export const twinsOrders = [
  "Remember each Spanish face and match its picture",
  "Track the moving row, then pair the hidden faces",
  "Bind a word, its picture and its recorded echo",
] as const;

type FaceWord = Pick<Word, "id" | "es" | "en" | "emoji">;

export function mirrorBoard(c: GameCtx) {
  const learned: Word[] = [];
  const words: Word[] = [];
  const art = new Map<string, HTMLCanvasElement>();
  const cards = Array.from({ length: 9 }, () => ({
    id: 0, start: 0, end: 0, x: 0, y: 0, face: undefined as HTMLCanvasElement | undefined,
  }));
  const open = [-1, -1, -1];
  let phase = 0, deal = 0, count = 0, total = 6, entered = -1;
  let hintUntil = 0, rejectUntil = 0, picked = 0, armed = false;
  function remember(w: FaceWord) {
    if (learned.some((card) => card.id === w.id || card.es === w.es || card.en === w.en)) return;
    if (learned.length === 9) learned.shift();
    learned.push({ ...w, cat: "" });
  }
  function faceArt(word: Word, face: number) {
    if (typeof document === "undefined") return;
    const key = word.id + ":" + face;
    const cached = art.get(key);
    if (cached) return cached;
    const tile = document.createElement("canvas");
    tile.width = 146;
    tile.height = 78;
    const g = tile.getContext("2d");
    if (!g) return;
    if (face === 0) c.item(g, word, "p2w", 73, 37, 50);
    else if (face === 1) c.item(g, word, word.emoji ? "w2p" : "w2e", 73, 37, 50);
    else {
      g.fillStyle = violet;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = "760 22px system-ui";
      g.fillText(word.es, 73, 32, 137);
      for (let bar = -3; bar <= 3; bar++)
        line(g, 73 + bar * 7, 56, 73 + bar * 7, 65 - Math.abs(bar) * 1.4, violet, 3);
    }
    art.set(key, tile);
    return tile;
  }
  function reset(chapter: number, index: number) {
    phase = chapter;
    deal = index;
    total = deals[phase].length;
    hintUntil = rejectUntil = count = 0;
    entered = -1;
    armed = false;
    if (learned.length < 3)
      for (const w of c.round(3, { speak: false }).options) remember(w);
    for (let i = 0; i < 3; i++)
      words[i] = learned[(i + deal) % learned.length];
    const shiftingRow = (deal + phase) % rows[phase].length;
    const offset = deal % 2 ? 1 : 2;
    for (let i = 0; i < total; i++) {
      const card = cards[i];
      card.id = deals[phase][(i + deal) % total];
      card.face = faceArt(words[Math.floor(card.id / 3)], card.id % 3);
      card.start = i % 3;
      const row = Math.floor(i / 3);
      card.end = phase && row === shiftingRow ? (card.start + offset) % 3 : card.start;
      card.x = columns[card.end];
      card.y = rows[phase][row];
    }
  }
  const word = () => words[Math.floor(cards[picked].id / 3)];
  const watching = (time: number) => time < readyAt[phase];
  const closed = (time: number) => watching(time) || time < rejectUntil;
  function arm(time: number) { if (!closed(time)) armed = true; }
  const isOpen = (i: number) => i === open[0] && count > 0 ||
    i === open[1] && count > 1 || i === open[2] && count > 2;
  function next(): Pt {
    const id = count ? Math.floor(cards[open[0]].id / 3) : deal % 3;
    for (let i = 0; i < total; i++)
      if (Math.floor(cards[i].id / 3) === id && !isOpen(i)) return cards[i];
    return cards[0];
  }
  function step(x: number, y: number, tx: number, ty: number, time: number) {
    if (entered >= 0 && Math.hypot(x - cards[entered].x, y - cards[entered].y) > 43)
      entered = -1;
    if (!armed || closed(time) || Math.hypot(tx - x, ty - y) > 12) return "wait";
    for (let i = 0; i < total; i++) {
      if (entered === i || isOpen(i) || Math.hypot(x - cards[i].x, y - cards[i].y) >= 37)
        continue;
      entered = i;
      armed = false;
      if (count && Math.floor(cards[i].id / 3) !== Math.floor(cards[open[0]].id / 3)) {
        picked = open[0];
        count = 0;
        rejectUntil = time + .82;
        hintUntil = rejectUntil + .42;
        return "miss";
      }
      picked = i;
      open[count++] = i;
      if (count === (phase === 2 ? 3 : 2)) return "strike";
      return count === 1 || cards[i].id % 3 === 2 ? "echo" : "match";
    }
    return "wait";
  }
  function hint(time: number) { hintUntil = time + 1.1; }
  function paint(g: G, time: number, reduced: boolean) {
    const reveal = time < 1.4 || time < hintUntil;
    const slide = Math.max(0, Math.min(1, (time - 1.45) / .55));
    for (let i = 0; i < total; i++) {
      const card = cards[i], face = card.id % 3;
      const x = columns[card.start] + (card.x - columns[card.start]) * slide;
      const y = card.y, selected = isOpen(i);
      slab(g, x - 80, y - 42, 160, 93, "#100e26", 14);
      slab(g, x - 76, y - 47, 152, 91, selected ? "#3a6d73" : "#392c55", 12);
      slab(g, x - 69, y - 40, 138, 76, reveal || selected ? "#224467" : "#241b40", 9);
      const edge = selected ? mint : face === 0 ? amber : face === 1 ? glass : violet;
      line(g, x - 59, y + 37, x + 59, y + 37, edge, selected ? 5 : 3);
      if (reveal || selected) {
        if (card.face) g.drawImage(card.face, x - 73, y - 43);
      } else if (face === 2) {
        for (let bar = -3; bar <= 3; bar++) {
          const h = 17 - Math.abs(bar) * 3 + (reduced ? 0 : 4 * Math.sin(time * 7 + bar));
          line(g, x + bar * 11, y - h, x + bar * 11, y + h, edge, 4);
        }
      } else {
        line(g, x - 20, y + 19, x + 20, y - 20, edge, 4);
        line(g, x - 20, y - 19, x + 20, y + 20, edge, 4);
      }
      if (selected) ring(g, x, y, 30, "#acffdb85", .8);
    }
  }
  return { remember, reset, next, word, arm, step, hint, paint, watching, closed, count: () => count };
}

export function paintTwins(g: G, time: number, phase: number, flash: number, wind: number) {
  line(g, 0, -130, 0, 105, "#e4bfff45", 5);
  for (let side = -1; side <= 1; side += 2) {
    const sway = Math.sin(time * 2.2 + side) * 15;
    const face = side * (71 + phase * 11);
    const ink = flash ? "#fff0cd" : side < 0 ? "#9ccaff" : "#d2a9ff";
    g.save();
    g.translate(face, sway);
    g.rotate((wind - .4) * .12 * side);
    for (let i = 0; i < 5; i++) {
      const a = -.94 + i * .46;
      const x = side * (40 + 80 * Math.cos(a));
      const y = 28 + 74 * Math.sin(a);
      line(g, side * 9, 31, x, y, dark, 15);
      line(g, side * 9, 27, x, y, ink, 4);
      oval(g, x, y, 12, 15, "#524270");
    }
    oval(g, 0, 9, 57, 74, dark);
    oval(g, 0, -10, 43, 51, "#484066");
    line(g, -40, 16, 42, -14, ink, 7);
    for (let i = 0; i < 3; i++)
      ring(g, (i - 1) * 16, -9 - (i === 1 ? 8 : 0), 7, i >= phase ? ink : "#ff947e");
    line(g, -14, 32, 13, 28, "#ffc58f", 4);
    g.restore();
  }
}

export function twinsAssault() {
  const lead = [1.58, 1.48, 1.52], duration = [1.26, 1.22, 1.36];
  let age = 0, turn = 0, stage = 0, lane = 619, center = 360;
  function reset() { age = turn = stage = 0; lane = 619; center = 360; }
  function update(dt: number, x: number, y: number, phase: number) {
    stage = phase;
    if (!age) {
      lane = y < 710 ? 619 : 810;
      center = x < 306 ? 157 : x > 414 ? 563 : 360;
    }
    age += dt;
    if (age > lead[stage] + duration[stage] + .85) { age = 0; turn++; }
  }
  const wind = () => Math.min(1, age / lead[stage]);
  function cast(g: G | null, x: number, y: number, phase: number) {
    const z = (age - lead[phase]) / duration[phase];
    if (z > 1) return false;
    const live = z >= 0;
    const t = Math.max(0, z);
    if (phase === 0) {
      const ax = turn % 2 ? 665 - 610 * t : 55 + 610 * t;
      if (g) {
        line(g, 55, lane, 665, lane, "#ffc3875e", live ? 4 : 11);
        if (live) {
          line(g, ax - 24, lane + 23, ax + 24, lane - 23, warning, 15);
          ring(g, ax, lane, 25, "#ffd3a1");
        }
      }
      return live && Math.abs(y - lane) < 29 && Math.abs(x - ax) < 32;
    }
    if (phase === 1) {
      const ox = center, cy = 535 + 360 * t;
      if (g) {
        line(g, ox, 528, ox, 902, "#ffc3875e", live ? 4 : 13);
        if (live) {
          line(g, ox - 39, cy, ox + 39, cy, warning, 16);
          line(g, ox - 32, cy + 13, ox + 32, cy + 13, "#ffcbb1", 8);
        }
      }
      return live && Math.abs(x - ox) < 45 && Math.abs(y - cy) < 20;
    }
    const v = 540 + 350 * t;
    const safe = turn % 2 ? 180 : 540;
    if (g) {
      line(g, safe, 530, safe, 895, "#82ffe353", 14);
      const yLine = live ? v : 540;
      const col = live ? warning : "#ffc38765";
      line(g, 58, yLine, safe - 59, yLine, col, live ? 17 : 7);
      line(g, safe + 59, yLine, 662, yLine, col, live ? 17 : 7);
      if (live) {
        ring(g, safe - 59, v, 12, "#ffcbb1");
        ring(g, safe + 59, v, 12, "#ffcbb1");
      }
    }
    return live && Math.abs(y - v) < 24 && Math.abs(x - safe) > 59;
  }
  return { reset, update, wind, cast };
}
