import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { glass, slab, line, oval, type G } from "./field";
export const crucigrama: GameDef = {
  id: "crucigrama",
  mechanic: "crossing-letters",
  icon: "🧩",
  name: { es: "Letras cruzadas", en: "Crossing Letters" },
  theme: "castle",
  goal: 3,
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
    const slots = Array.from(text, (k, x) => ({
      x,
      y: 0,
      k,
      letter: "",
      bad: false,
    }));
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
        const column = Array.from(other, (k, y) =>
          y === j ? slots[x] : { x, y: y - j, k, letter: "", bad: false },
        );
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
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  s = 26,
  color = "#edffff",
  max = 650,
) {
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
    review = 0;
  const boards = 3;
  let glossary: Round["options"] = [];
  const played = new Set<string>();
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
  const cracks = new Map<Cell, number>(),
    solved = new Set<Entry>();
  const visited = new Set<number>();
  let tx = 25,
    ty = 819,
    destination = -1,
    gate = false;
  const siteX = (i: number) => Math.round((637 * (i + 0.5)) / entries.length);
  const siteY = (i: number) => (i % 2 ? 775 : 709);
  function visit(i: number) {
    if (!entries[i] || (!i && locked())) return;
    destination = i;
    visited.add(i);
    select(i);
    if (glossary[i]) c.say(glossary[i].es);
    c.fx.burst(siteX(i), siteY(i), "#ffe49b", 9);
  }
  function locked() {
    return board === boards - 1 && entries.slice(1).some((e) => !solved.has(e));
  }
  function paved(p: Cell) {
    return entries.some((e) => solved.has(e) && e.slots.includes(p));
  }
  function unlock() {
    let n = 0;
    for (const e of entries.slice(1).concat(entries[0]))
      if (
        !solved.has(e) &&
        e.slots.every((p) => p.letter === p.k) &&
        !(e === entries[0] && locked())
      ) {
        solved.add(e);
        n++;
        money += 3;
        ink = Math.min(65, ink + 25);
        route = e.slots;
        walk = 0;
        c.sfx("good");
        c.fx.burst(X(e.slots[0]), Y(e.slots[0]), "#5ef3be", 12);
      }
    if (n > 1) {
      combo++;
      left += 20;
      c.extraCoins += 2;
      c.fx.popup(360, 300, "×" + n + " +20 s", "#fc7");
    }
    if (n && solved.size === entries.length && radio) c.say(T.townGate);
  }
  function buy() {
    const cell = entries[current].slots.find((p) => p.k !== p.letter);
    if (!cell || money < cost || (!current && locked())) return;
    money -= cost++;
    spent++;
    cell.letter = cell.k;
    cell.bad = false;
    cracks.delete(cell);
    unlock();
  }
  function prompt() {
    const w = glossary[current];
    if (w) c.setPrompt({ say: w.es, emoji: w.emoji, sub: w.en });
  }
  function deal() {
    const all = c
      .pool()
      .filter(
        (w) => w.es.length <= 22 && w.en.length <= 26 && fold(w.es).length >= 2,
      );
    const pics = all.filter((w) => w.emoji);
    const source = pics.length >= 6 ? pics : all;
    const short = source.filter((w) => fold(w.es).length <= 7);
    const use = short.length >= 4 ? short : source;
    const batch = c.round(Math.min(22, use.length), {
      from: use,
      speak: false,
    }).options;
    const candidates = batch
      .slice()
      .sort((a, b) => Number(played.has(a.id)) - Number(played.has(b.id)));
    entries = arrange(
      candidates.map((w) => fold(w.es)),
      3 + Number(level >= 5),
    );
    if (entries.length < 3)
      entries = arrange(
        c
          .round(Math.min(40, all.length), { from: all, speak: false })
          .options.sort((a, b) => a.es.length - b.es.length)
          .map((w) => fold(w.es)),
        3,
      );
    glossary = entries.map((e) =>
      [...candidates, ...all].find((w) => fold(w.es) === e.text)!,
    );
    for (const w of glossary) played.add(w.id);
  }
  function setup() {
    if (radio) deal();
    else {
      const words = [
        "DBACFE",
        "AVVR",
        "BALX",
        "CJKY",
        "GCFW",
        "TLER",
        "LLFCC",
        "XDNQH",
      ];
      const offset = (board + level - 1) % words.length;
      entries = arrange(
        [...words.slice(offset), ...words.slice(0, offset)],
        3 + Number(level >= 5),
      );
    }
    cells = Array.from(new Set(entries.flatMap((e) => e.slots)));
    top = Math.min(...cells.map((p) => p.y));
    height = Math.max(...cells.map((p) => p.y)) - top + 1;
    solved.clear();
    cracks.clear();
    route = [];
    ink = 65;
    spent = combo = 0;
    gate = false;
    visited.clear();
    tx = 25;
    ty = 819;
    destination = -1;
    current = locked() ? 1 : 0;
    index = 0;
    open = false;
    next = 1;
    left = 180;
    prompt();
  }
  setup();
  const at = () => entries[current].slots[index];
  function select(i: number, j = 0) {
    current = (i + entries.length) % entries.length;
    if (!current && locked())
      current = i === 0 && j === 0 ? entries.length - 1 : 1;
    prompt();
    index = Math.min(entries[current].slots.length - 1, j);
  }
  function write(k: string) {
    if (wait || c.over || (!current && locked())) return;
    if (ink <= 0) {
      const t = entries[current].slots.find((t) => t.k !== t.letter);
      if (!t) {
        ink = 20;
        return;
      }
      if (k !== t.k) {
        c.sfx("bad");
        return;
      }
      ink = 40;
      index = entries[current].slots.indexOf(t);
    }
    if (k === "Backspace") {
      if (!at().letter && index > 0) index--;
      if (paved(at())) return;
      cracks.delete(at());
      at().letter = "";
      at().bad = false;
      return;
    }
    if (k.length !== 1 || !alphabet.includes(k)) return;
    if (!paved(at())) {
      at().letter = k;
      at().bad = k !== at().k;
      if (at().bad) cracks.set(at(), 2.8);
      else cracks.delete(at());
      unlock();
    }
    c.sfx("tick");
    if (index + 1 < entries[current].slots.length) index++;
    else open = false;
  }
  function check() {
    if (wait || c.over) return;
    const blank = cells.find(
      (t) =>
        !t.letter &&
        (!locked() || entries.slice(1).some((e) => e.slots.includes(t))),
    );
    if (blank) {
      select(
        entries.findIndex(
          (e, i) => (i !== 0 || !locked()) && e.slots.includes(blank),
        ),
      );
      index = entries[current].slots.indexOf(blank);
      open = true;
      return;
    }
    unlock();
    if (locked()) {
      select(entries.findIndex((e, i) => i > 0 && !solved.has(e)));
      open = true;
      return;
    }
    let wrong = false;
    for (const p of cells) {
      p.bad = p.k !== p.letter;
      wrong ||= p.bad;
    }
    if (wrong) {
      failed++;
      c.hurt(360, 436);
      review = 1.3;
    } else {
      if (radio) {
        const n = Math.min(
          glossary.length,
          Math.ceil((c.goal - c.progress) / (boards - board)),
        );
        for (let i = 0; i < n; i++) {
          const w = glossary[i];
          money += 2;
          c.answer(true, 360, 380 + i * 88, w, true);
        }
        const w = glossary[0];
        c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
        c.say(w.es);
      }
      if (!spent) c.extraCoins += 2;
      if (ink > 50) c.extraCoins++;
      route = entries[0].slots;
      walk = 0;
      gate = true;
      open = false;
      wait = Math.max(2.6, route.length / 4 + 0.5);
      c.sfx("good");
      c.extraCoins += Math.max(0, 3 - failed);
    }
  }
  function key(e: KeyboardEvent) {
    if (c.over || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const k =
      e.key === "Backspace"
        ? e.key
        : e.key.length === 1
          ? fold(e.key)
          : e.key.toUpperCase();
    if (k === "Backspace" || (k.length === 1 && alphabet.includes(k))) {
      e.stopPropagation();
      e.preventDefault();
      write(k);
    }
  }
  if (typeof window !== "undefined")
    window.addEventListener("keydown", key, true);
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    next -= dt;
    review -= dt;
    walk += dt * 4;
    const x = gate ? 676 : destination < 0 ? 25 : siteX(destination) + 40,
      y = gate ? 762 : destination < 0 ? 819 : siteY(destination) + 19;
    const step = Math.min(
      1,
      (dt * 495) / Math.max(1, Math.hypot(x - tx, y - ty)),
    );
    tx += (x - tx) * step;
    ty += (y - ty) * step;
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
        board++;
        if (board === boards) c.finish(true);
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
    if (wait || next > 0) return;
    const e = entries.findIndex(
      (e, i) => (i !== 0 || !locked()) && e.slots.some((t) => t.letter !== t.k),
    );
    if (e < 0) {
      open = false;
      check();
      return;
    }
    const j = entries[e].slots.findIndex((t) => t.letter !== t.k);
    select(e, j);
    write(at().k);
    next = Math.min(1.1, 10 / cells.length);
  }
  function control(d: Dir) {
    if (d === "up" || d === "down") select(current + (d === "up" ? -1 : 1));
    else
      index =
        (index + entries[current].slots.length + (d === "left" ? -1 : 1)) %
        entries[current].slots.length;
  }
  function gap() {
    return Math.min(
      108,
      (open ? 323 : 373) / height,
      667 / entries[0].slots.length,
    );
  }
  const X = (p: Cell) =>
    360 + (p.x - (entries[0].slots.length - 1) / 2) * gap();
  const Y = (p: Cell) =>
    (open ? 416 : 442) + (p.y - top - (height - 1) / 2) * gap();
  function exhibit(g: G, i: number, x: number, y: number, large: boolean) {
    const w = glossary[i];
    if (!w) return;
    if (w.emoji) {
      c.item(g, w, "w2p", x, y - 6, large ? 113 : 72, { hl: 1 });
    } else {
      // An abstract word belongs on a real sign, with its meaning, rather
      // than borrowing a picture of an unrelated object.
      const width = large ? 178 : 111;
      slab(g, x - width / 2, y - 39, width, 58, "#643e36", 10);
      slab(g, x - width / 2 + 6, y - 32, width - 12, 44, "#ead195", 7);
      label(g, w.en, x, y - 10, large ? 21 : 15, "#422838", width - 20);
    }
    const width = large ? 205 : 118;
    slab(g, x - width / 2, y + 42, width, large ? 40 : 29, "#174943", 8);
    label(
      g,
      w.es,
      x,
      y + (large ? 62 : 56),
      large ? 25 : 18,
      "#fff2d1",
      width - 12,
    );
  }
  function completedScene(g: G) {
    // Each finished entry becomes a lighted part of the scene.
    const land = board === 0 ? "#395276" : board === 1 ? "#537247" : "#4d5377";
    const shade = board === 0 ? "#242c45" : board === 1 ? "#384e39" : "#343549";
    slab(g, 22, 282, 676, 617, shade, 26);
    slab(g, 29, 301, 662, 579, land, 24);
    if (board === 0) {
      for (let i = 0; i < 10; i++) {
        const x = 38 + i * 65;
        slab(g, x, 313, 58, 189, i % 2 ? "#c58c70" : "#af6d61", 8);
        slab(g, x, 311, 58, 34, i % 2 ? "#a95666" : "#d28d58", 6);
        slab(g, x + 14, 365, 22, 36, "#f3cc79", 5);
      }
    } else if (board === 1) {
      oval(g, 540, 375, 53, 50, "#e9bf6c");
      for (let i = 0; i < 6; i++) {
        const x = 40 + i * 117;
        oval(g, x, 429, 156, 71, i % 2 ? "#688d54" : "#799b54");
        line(g, 363, 408, x, 873, "#9c9b58", 7);
      }
      line(g, 44, 450, 677, 450, "#ddc48a", 10);
    } else {
      for (let i = 0; i < 9; i++) {
        const x = 43 + i * 72;
        slab(g, x, 339, 62, 137, "#7f88a1", 6);
        slab(g, x + 7, 312, 21, 34, "#98a4ba", 4);
        slab(g, x + 36, 312, 21, 34, "#98a4ba", 4);
        slab(g, x + 24, 380, 15, 45, "#303a5a", 6);
      }
    }
    for (let i = 0; i < entries.length; i++) {
      const raised = Math.max(0, 1 - walk / 2 + i * 0.09);
      const y = (i < 2 ? 532 : 747) + 32 * raised * raised;
      const x = i === 2 && entries.length === 3 ? 360 : i % 2 ? 535 : 185;
      const wood =
        board === 0 ? "#8e5256" : board === 1 ? "#826349" : "#596988";
      oval(g, x, y + 74, 133, 25, "#1a203e66");
      slab(g, x - 130, y - 65, 260, 140, wood, 10);
      slab(g, x - 115, y - 54, 230, 94, "#253954", 12);
      if (board === 0)
        for (let stripe = 0; stripe < 8; stripe++)
          slab(
            g,
            x - 128 + stripe * 32,
            y - 82,
            32,
            30,
            stripe % 2 ? "#fff0bb" : "#d76165",
            5,
          );
      else {
        line(g, x - 130, y - 67, x, y - 110, wood, 13);
        line(g, x, y - 110, x + 130, y - 67, wood, 13);
      }
      exhibit(g, i, x, y, true);
    }
  }
  function landmark(g: G, i: number, x: number, y: number, done: boolean) {
    const wall = done ? "#ffcb76" : "#677d97",
      roof = done ? "#c94243" : "#455773";
    slab(g, x - 60, y - 39, 120, 95, wall, 5);
    if (board === 0) {
      for (let j = -3; j <= 3; j++)
        slab(g, x + j * 19 - 10, y - 56, 20, 40, j % 2 ? roof : "#ffecbe", 5);
      slab(g, x - 63, y + 32, 126, 18, roof, 4);
    } else if (board === 1) {
      line(g, x - 60, y - 35, x, y - 65, roof, 14);
      line(g, x, y - 65, x + 60, y - 35, roof, 14);
      for (let j = -2; j <= 2; j++)
        line(g, x + j * 24, y - 25, x + j * 24, y + 52, roof, 6);
    } else {
      for (let j = -2; j <= 2; j++)
        slab(g, x + j * 25 - 10, y - 56, 20, 28, wall, 3);
      slab(g, x - 43, y - 26, 86, 84, roof, 30);
    }
    const w = glossary[i];
    if (w?.emoji)
      c.item(g, w, "w2p", x, y + 4, done ? 80 : 66, {
        hl: done ? 1 : 0,
        alpha: done || visited.has(i) ? 1 : 0.78,
      });
    else if (w && done) {
      slab(g, x - 56, y - 28, 112, 61, "#694335", 8);
      slab(g, x - 51, y - 22, 102, 49, "#efd494", 5);
      label(g, w.en, x, y + 1, 18, "#432c38", 93);
    } else label(g, w?.en || String(i + 1), x, y, 20, "#fff", 102);
    if (!i && locked()) {
      slab(g, x - 30, y - 20, 60, 46, "#222e46");
      label(g, "×", x, y, 36, "#ffbc77");
    }
    slab(
      g,
      x - 61,
      y + 40,
      122,
      32,
      done ? "#116156" : i === current ? "#975017" : "#20395c",
    );
    label(
      g,
      done ? w?.es || "✓" : String(i + 1) + (visited.has(i) ? " ♪" : " ◇"),
      x,
      y + 56,
      20,
      "#fff",
      115,
    );
  }
  function district(g: G) {
    slab(
      g,
      6,
      637,
      708,
      226,
      board === 0 ? "#285f70" : board === 1 ? "#386c50" : "#413a72",
      18,
    );
    let px = 22,
      py = 843;
    for (let i = 0; i < entries.length; i++) {
      const x = siteX(i),
        y = siteY(i);
      line(
        g,
        px,
        py,
        x,
        y + 46,
        solved.has(entries[i]) ? "#ffe182" : "#97a1a2",
        17,
      );
      px = x;
      py = y + 46;
    }
    line(g, px, py, 678, 741, gate ? "#ffe182" : "#97a1a2", 17);
    for (let i = 0; i < entries.length; i++)
      landmark(g, i, siteX(i), siteY(i), solved.has(entries[i]));
    slab(g, 642, 686, 66, 113, "#c59864", 9);
    slab(g, 649, 699, 52, 100, "#242444", 20);
    for (let j = 0; j < 4; j++)
      slab(
        g,
        653 + j * 13,
        710,
        6,
        85 - Math.min(1, gate ? walk / 3 : 0) * 82,
        "#ffc66a",
        3,
      );
    label(g, gate ? "✓" : "⚑", 675, 667, 34, "#ffe983");
    slab(g, tx - 14, ty - 4, 28, 32, "#13babb");
    slab(g, tx - 10, ty - 20, 20, 22, "#ffd396");
    line(g, tx - 16, ty - 16, tx + 16, ty - 16, "#342c48", 8);
  }
  function draw(g: G) {
    const clue = entries[current],
      w = gap();
    g.fillStyle = ["#1b1a34", "#11333f", "#272243"][board];
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    if (radio && gate) {
      completedScene(g);
      return;
    }
    label(g, "◆ " + Math.min(boards, board + 1) + " / " + boards, 95, 190, 24);
    slab(g, 210, 171, 130, 30, "#334669");
    slab(g, 210, 171, (130 * ink) / 65, 30, "#27ada5");
    label(g, ink > 0 ? "✒ " + Math.ceil(ink) : "✒ 0", 275, 187, 20);
    slab(g, 365, 158, 150, 53, "#465475");
    label(g, "🪙" + money + "  A −" + cost, 440, 185, 22);
    label(g, Math.ceil(left) + " s", 620, 190, 25);
    label(
      g,
      radio
        ? ink <= 0
          ? "✒ " +
            glossary[current].en +
            "  " +
            clue.slots.map((t) => t.letter || "_").join(" ")
          : glossary[current].en
        : clue.text
            .split("")
            .map((ch) => alphabet.indexOf(ch) + 1)
            .join(" · "),
      360,
      232,
      27,
      "#ffdb88",
    );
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
        p.bad
          ? "#ac445a"
          : paved(p)
            ? "#2db18d"
            : active
              ? "#ffdc85"
              : "#425980",
        8,
      );
      if (c.hintOn && !p.letter && active)
        label(g, p.k, x, y, w * 0.45, "#705727");
      if (p.letter)
        label(
          g,
          p.letter,
          x,
          y,
          w * 0.55,
          active && !p.bad ? "#241d3a" : "white",
        );
      if (p.bad)
        line(
          g,
          x - w * 0.36,
          y - w * 0.39,
          x + w * 0.21,
          y + w * 0.32,
          "#ffbb84",
          3,
        );
      const id = entries.findIndex((e) => e.slots[0] === p);
      if (id >= 0)
        label(
          g,
          String(id + 1),
          x - w * 0.3,
          y - w * 0.28,
          w * 0.22,
          active ? "#764336" : "#fff5ae",
        );
      if (at() === p)
        line(
          g,
          x - w * 0.31,
          y + w * 0.34,
          x + w * 0.31,
          y + w * 0.34,
          "#04c9c4",
          5,
        );
    }
    if (route.length) {
      const j = Math.min(route.length - 1, Math.floor(walk)),
        a = route[j],
        b = route[Math.min(route.length - 1, j + 1)],
        f = walk % 1;
      label(
        g,
        "🚶",
        X(a) + (X(b) - X(a)) * f,
        Y(a) + (Y(b) - Y(a)) * f - w * 0.32,
        Math.min(39, w * 0.57),
      );
    }
    if (open) {
      for (let j = 0; j < 28; j++) {
        const x = 51 + (j % 7) * 103,
          y = 645 + 101 * Math.floor(j / 7);
        slab(g, x - 49, y - 48, 98, 96, j === 27 ? "#974761" : "#394366");
        label(g, alphabet[j] ?? "⌫", x, y, 32);
      }
    } else {
      for (let j = 0; j < 4; j++) {
        glass(
          g,
          9 + j * 178,
          871,
          167,
          116,
          j === 2 ? "#257a83" : "#3e4262",
          15,
        );
        label(
          g,
          ["‹", "›", "TYPE", "CHECK"][j],
          93 + j * 178,
          928,
          j < 2 ? 49 : 26,
        );
      }
      district(g);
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
      if (!wait) {
        at().letter = at().k;
        at().bad = false;
        unlock();
      }
    },
    act: check,
    dir: control,
    down(p: Pt) {
      if (c.over || wait) return;
      if (p.y < 218 && p.x > 360 && p.x < 530) {
        buy();
        return;
      }
      if (!open && p.y >= 636 && p.y < 864) {
        const i = Math.floor((p.x * entries.length) / 637);
        if (i >= 0 && i < entries.length && Math.abs(p.y - siteY(i)) <= 85)
          visit(i);
        return;
      }
      if (open && p.y >= 594) {
        const j =
          Math.floor(p.x / 103) +
          7 * Math.min(3, Math.floor((p.y - 594) / 101));
        write(alphabet[j] ?? "Backspace");
        return;
      }
      if (!open && p.y >= 863) {
        if (p.x < 360) select(current + (p.x < 180 ? -1 : 1));
        else if (p.x < 540) open = true;
        else check();
        return;
      }
      const t = cells.find(
        (a) =>
          Math.abs(X(a) - p.x) < gap() / 2 && Math.abs(Y(a) - p.y) < gap() / 2,
      );
      if (t) {
        if (locked() && !entries.slice(1).some((e) => e.slots.includes(t)))
          return;
        const on = entries
          .map((e, i) => (e.slots.includes(t) ? i : -1))
          .filter((i) => i >= 0);
        const i =
          at() === t
            ? on[(on.indexOf(current) + 1) % on.length]
            : on.includes(current)
              ? current
              : on[0];
        const j = !i && locked() ? on[1] : i;
        select(j, entries[j].slots.indexOf(t));
      }
      open = !open && !!t;
    },
    destroy() {
      if (typeof window !== "undefined")
        window.removeEventListener("keydown", key, true);
    },
    dbg: () => ({
      gate,
      visited: [...visited],
      tx,
      ty,
      sites: entries.map((e, i) => ({
        x: siteX(i),
        y: siteY(i),
        done: solved.has(e),
        word: glossary[i]?.es,
      })),
      ink,
      money,
      cost,
      combo,
      locked: locked(),
      gapText: cells.filter((p) => p.letter !== p.k).length + " letters left",
      entries,
      board,
      current,
      index,
      cells,
      left,
      open,
      failed,
      wait,
    }),
  };
}
