import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { slab, line, type G } from "./field";
export const crucigrama: GameDef = {
  id: "crucigrama",
  mechanic: "crossing-letters",
  icon: "🧩",
  name: { es: "Letras cruzadas", en: "Crossing Letters" },
  theme: "castle",
  goal: 8,
  howto: {
    es: "Completa las pistas cruzadas. Toca un cruce para cambiar de dirección.",
    en: "Complete intersecting clues. Tap a crossing to change direction.",
  },
  make: (c) => guided(c, "crucigrama", () => crossings(c, true)),
};
const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
type Cell = { x: number; y: number; k: string; letter: string; bad: boolean };
type Entry = { text: string; slots: Cell[] };
export function arrange(list: string[], limit: number) {
  const entries: Entry[] = [];
  let best: Entry[] = [];
  for (const text of list) {
    entries.length = 0;
    const slots = Array.from(text, (k, x) => ({ x, y: 0, k, letter: "", bad: false }));
    entries.push({ text, slots });
    let last = -2,
      top = 0,
      bottom = 0;
    for (let x = 0; x < text.length; x++) {
      if (x - last < 2) continue;
      for (const other of list) {
        if (entries.some((e) => e.text === other)) continue;
        const j = other.indexOf(text[x]);
        if (j < 0) continue;
        const t = Math.min(top, -j),
          b = Math.max(bottom, other.length - j - 1);
        if (b - t + 1 > Math.max(7, other.length, text.length)) continue;
        const column = Array.from(other, (k, y) => (y === j ? slots[x] : { x, y: y - j, k, letter: "", bad: false }));
        entries.push({ text: other, slots: column });
        last = x;
        top = t;
        bottom = b;
        if (entries.length === limit) return entries;
        break;
      }
    }
    if (entries.length > best.length) best = entries.slice();
  }
  return best;
}
function label(g: G, t: string, x: number, y: number, s = 26, color = "#edffff", max = 650) {
  g.font = "900 " + s + "px system-ui";
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y, max);
}
export function crossings(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  let entries: Entry[] = [],
    cells: Cell[] = [],
    current = 0,
    index = 0,
    open = false,
    board = 0,
    wait = 0,
    next = 0,
    left = 0,
    failed = 0,
    top = 0,
    height = 0,
    focus = 0;
  const boards = c.goal;
  let glossary: Round["options"] = [];
  const trail: Round["options"] = [];
  let previous: Round["target"] | undefined;
  let minX = 0,
    width = 0;
  const earned = new Set<Cell>();
  function fold(s: string) {
    return s
      .toLocaleUpperCase("es")
      .replaceAll("Á", "A")
      .replaceAll("É", "E")
      .replaceAll("Í", "I")
      .replaceAll("Ó", "O")
      .replace(/[ÚÜ]/g, "U")
      .replace(/[^A-ZÑ]/g, "");
  }
  let ink = 65,
    money = 2,
    cost = 2,
    combo = 0,
    route: Cell[] = [],
    walk = 0,
    spent = 0;
  const cracks = new Map<Cell, number>();
  function paved(p: Cell) {
    return earned.has(p);
  }
  function buy() {
    if (wait || money < cost) return;
    money -= cost++;
    spent++;
    c.assisted = true;
    c.fx.popup(360, 300, at().k, "#ffda67");
    c.sfx("flip");
  }
  // A new route crosses the last village at a shared letter. If the vocabulary
  // pack has no crossing, use parallel tracks instead of rejecting the word.
  function setup() {
    const w = c.round(1, { speak: false }).target;
    const text = fold(w.es);
    const anchor = trail.find((a) => Array.from(fold(a.es)).some((k) => text.includes(k))) ?? previous;
    const base = anchor ? fold(anchor.es) : "";
    const junction = Array.from(text).findIndex((k) => base.includes(k));
    const pos = junction < 0 ? -1 : base.indexOf(text[junction]);
    const road: Entry = { text: base, slots: Array.from(base, (k, x) => ({ x, y: 0, k, letter: k, bad: false })) };
    const branch: Entry = {
      text,
      slots: Array.from(text, (k, i) => {
        if (i === junction && text.length > 1) return road.slots[pos];
        if (junction >= 0 && text.length > 1) return { x: pos, y: i - junction, k, letter: "", bad: false };
        return { x: i, y: 2, k, letter: "", bad: false };
      }),
    };
    entries = base ? [road, branch] : [branch];
    glossary = anchor ? [anchor, w] : [w];
    current = entries.length - 1;
    cells = Array.from(new Set(entries.flatMap((e) => e.slots)));
    if ((level + board) % 2 && Math.max(text.length, base.length) < 12) for (const p of cells) [p.x, p.y] = [p.y, p.x];
    if (level >= 6 && board % 3 === 2) for (const p of cells) p.x = -p.x;
    minX = Math.min(...cells.map((p) => p.x));
    width = Math.max(...cells.map((p) => p.x)) - minX + 1;
    top = Math.min(...cells.map((p) => p.y));
    height = Math.max(...cells.map((p) => p.y)) - top + 1;
    earned.clear();
    for (const cell of road.slots) earned.add(cell);
    cracks.clear();
    route = [];
    ink = 65;
    spent = 0;
    index = branch.slots.findIndex((p) => !paved(p));
    open = true;
    next = 3.2;
    left = 180;
    c.setPrompt({ say: w.es, sub: "✒" });
    c.say(w.es);
  }
  const at = () => entries[current].slots[index];
  setup();
  function write(k: string) {
    if (wait || c.over) return;
    const lane = entries[current].slots;
    if (k === "Backspace") {
      for (let i = index; i >= 0; i--)
        if (!paved(lane[i]) && lane[i].letter) {
          index = i;
          lane[i].letter = "";
          lane[i].bad = false;
          cracks.delete(lane[i]);
          return;
        }
      return;
    }
    if (k.length !== 1 || !alphabet.includes(k) || paved(at())) return;
    if (ink <= 0 && k !== at().k) {
      c.sfx("bad");
      return;
    }
    if (ink <= 0) ink = 40;
    at().letter = k;
    at().bad = k !== at().k;
    if (at().bad) cracks.set(at(), 2.8);
    else cracks.delete(at());
    c.sfx("tick");
    const blank = lane.findIndex((p) => !p.letter);
    if (blank >= 0) {
      index = blank;
      return;
    }
    const ok = lane.every((p) => p.letter === p.k);
    const w = glossary[current];
    c.answer(ok, 360, 395, w);
    c.setPrompt({ say: "", es: w.es, emoji: w.emoji });
    c.fx.burst(360, 395, ok ? "#61ffdc" : "#ff5837", ok ? 38 + combo * 3 : 65);
    if (ok) {
      previous = w;
      trail.unshift(w);
      if (trail.length > 3) trail.pop();
      money += 3;
      combo++;
      if (!spent) c.extraCoins += 2;
      if (ink > 50) c.extraCoins++;
      route = lane;
      walk = 0;
      c.sfx("good");
    } else {
      combo = 0;
      failed++;
      route = [];
    }
    wait = 2.3;
  }
  function key(e: KeyboardEvent) {
    if (c.over || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k = e.key === "Backspace" ? e.key : e.key.length === 1 ? fold(e.key) : e.key.toUpperCase();
    if (k === "Backspace" || (k.length === 1 && alphabet.includes(k))) {
      e.stopPropagation();
      e.preventDefault();
      write(k);
    }
  }

  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    next -= dt;

    walk += dt * 4;
    if (!wait)
      for (const [t, d] of cracks) {
        if (d <= dt) {
          if (t.bad) {
            t.letter = "";
            t.bad = false;
            c.fx.burst(X(t), Y(t), "#ffa569", 6);
          }
          cracks.delete(t);
        } else cracks.set(t, d - dt);
      }
    if (wait) {
      wait -= dt;
      if (wait <= 0) {
        wait = 0;
        board = c.progress;
        if (board >= boards) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }
    if (ink > 0) {
      ink = Math.max(0, ink - dt);
      if (!ink && radio) c.say(T.inkDry);
    }
    left -= dt;
    if (left <= 0) {
      c.hurt(360, 403);
      left = 90;
      failed++;
    }
  }
  function solve() {
    if (!wait && next <= 0) {
      write(at().k);
      next = 0.38;
    }
  }
  function control(d: Dir) {
    focus = (focus + { up: -7, down: 7, left: -1, right: 1 }[d] + 28) % 28;
  }
  function gap() {
    return Math.min(89, 300 / height, 660 / width);
  }
  const X = (p: Cell) => 360 + (p.x - minX - (width - 1) / 2) * gap();
  const Y = (p: Cell) => 427 + (p.y - top - (height - 1) / 2) * gap();
  function draw(g: G) {
    const clue = entries[current],
      w = gap();
    g.fillStyle = ["#1b1a34", "#11333f", "#272243"][board];
    g.fillRect(0, 0, 720, 1000);
    label(g, "◆ " + Math.min(boards, board + 1) + " / " + boards, 95, 190, 24);
    slab(g, 210, 171, 130, 30, "#334669");
    slab(g, 210, 171, (130 * ink) / 65, 30, "#27ada5");
    label(g, ink > 0 ? "✒ " + Math.ceil(ink) : "✒ 0", 275, 187, 20);
    slab(g, 365, 158, 150, 53, "#465475");
    label(g, "🪙" + money + "  A −" + cost, 440, 185, 22);
    label(g, Math.ceil(left) + " s", 620, 190, 25);
    const word = glossary[current];
    c.item(g, word, word.emoji ? "w2p" : "w2e", 78, 271, 90);
    label(g, wait ? word.es : clue.slots.map((p) => p.letter || "_").join(" "), 390, 243, 25, "#ffc953", 485);
    for (const p of cells) {
      const x = X(p),
        y = Y(p),
        active = clue.slots.includes(p);
      slab(
        g,
        x - w * 0.47,
        y - w * 0.47,
        w * 0.94,
        w * 0.94,
        p.bad ? "#ac445a" : paved(p) ? "#2db18d" : active ? "#ffdc85" : "#425980",
        8,
      );
      if (p.letter) label(g, p.letter, x, y, w * 0.55, active && !p.bad ? "#241d3a" : "white");
      if (p.bad) line(g, x - w * 0.36, y - w * 0.39, x + w * 0.21, y + w * 0.32, "#ffbb84", 3);
      const id = entries.findIndex((e) => e.slots[0] === p);
      if (id >= 0) label(g, String(id + 1), x - w * 0.3, y - w * 0.28, w * 0.22, active ? "#764336" : "#fff5ae");
      if (at() === p) line(g, x - w * 0.31, y + w * 0.34, x + w * 0.31, y + w * 0.34, "#04c9c4", 5);
    }
    if (route.length) {
      const j = Math.min(route.length - 1, Math.floor(walk)),
        a = route[j],
        b = route[Math.min(route.length - 1, j + 1)],
        f = walk % 1;
      label(g, "🚶", X(a) + (X(b) - X(a)) * f, Y(a) + (Y(b) - Y(a)) * f - w * 0.32, Math.min(39, w * 0.57));
    }
    if (open) {
      for (let j = 0; j < 28; j++) {
        const x = 51 + (j % 7) * 103,
          y = 645 + 101 * Math.floor(j / 7);
        slab(g, x - 49, y - 48, 98, 96, j === 27 ? "#974761" : "#394366");
        label(g, alphabet[j] ?? "⌫", x, y, 32);
        if (focus === j) slab(g, x - 35, y + 33, 70, 6, "#ffe278");
      }
    }
  }
  onSurge(c, () => {
    ink = 65;
    money += cost;
  });
  return {
    draw,
    solve,
    update,
    hint() {
      if (!wait) c.fx.popup(360, 343, at().k, "#ffda67");
    },
    replay() {
      if (!wait) c.say(glossary[current].es);
    },
    act() {
      write(alphabet[focus] ?? "Backspace");
    },
    dir: control,
    typed: key,
    down(p: Pt) {
      if (wait || c.over) return;
      if (p.y < 218 && p.x > 360 && p.x < 530) {
        buy();
        return;
      }
      if (p.y >= 594) {
        focus = Math.min(6, Math.floor(p.x / 103)) + 7 * Math.min(3, Math.floor((p.y - 594) / 101));
        write(alphabet[focus] ?? "Backspace");
        return;
      }
      const i = entries[current].slots.findIndex(
        (a) => !paved(a) && Math.abs(X(a) - p.x) < gap() / 2 && Math.abs(Y(a) - p.y) < gap() / 2,
      );
      if (i >= 0) index = i;
    },
    dbg: () => ({ entries, board, current, index, cells, left, open, failed, wait, focus, alphabet, next }),
  };
}
