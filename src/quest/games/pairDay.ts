import { T } from "../spoken";
import type { GameCtx, Session } from "../engine";
import type { Word } from "../words";
import { slab, oval, type G } from "./field";
import type { pairAlbum } from "./pairAlbum";
const storage = "pal.parejas.day.1";
type RecordDay = { day: number; streak: number; score: number; flips: number };
type DailyCard = {
  slot: number;
  prev: number;
  w: Word;
  part: Word;
  tail: boolean;
  done: boolean;
  flash: number;
};
const today = () => Math.floor(Date.now() / 86400000);
const gold = "#ffd97e",
  ice = "#deefff",
  mint = "#70ffcb",
  red = "#ff867b";
const date = (d: number) => new Date(d * 86400000).toISOString().slice(0, 10);
function best(): RecordDay {
  try {
    const r = JSON.parse(localStorage.getItem(storage) ?? "null");
    if (
      r &&
      Number.isSafeInteger(r.day) &&
      r.day > 0 &&
      r.day <= today() &&
      Number.isSafeInteger(r.score) &&
      r.score > 0 &&
      Number.isSafeInteger(r.streak) &&
      r.streak > 0 &&
      Number.isSafeInteger(r.flips) &&
      r.flips >= 20
    )
      return r;
  } catch {}
  return { day: 0, streak: 0, score: 0, flips: 0 };
}
function label(
  g: G,
  s: string,
  x: number,
  y: number,
  size: number,
  col: string,
  width: number,
) {
  g.font = "800 " + size + "px system-ui";
  g.fillStyle = col;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, width);
}
export function dailyLobby() {
  const day = today(),
    last = best();
  const played = last.day === day;
  const streak = last.day >= day - 1 ? last.streak : 0;
  const result = played
    ? "Palabra · Parejas · " +
      date(day) +
      " · " +
      last.score +
      " pts · " +
      last.flips +
      " flips · racha " +
      last.streak
    : "";
  let notice = "";
  function copy() {
    if (!result) return;
    notice = "Score shown below";
    if (navigator.clipboard?.writeText)
      navigator.clipboard.writeText(result).then(
        () => {
          notice = "Copied ✓";
        },
        () => {
          notice = "Copy unavailable • take a screenshot";
        },
      );
  }
  function draw(g: G) {
    slab(g, 17, 184, 686, 810, "#0a1730", 28);
    label(g, "Reto diario", 360, 219, 36, gold, 610);
    label(g, date(day) + "   •   UTC", 360, 340, 29, ice, 600);
    label(g, "Racha   " + streak, 360, 409, 43, mint, 600);
    label(
      g,
      "Join ten sentence pairs before the rows shift.",
      360,
      480,
      25,
      ice,
      628,
    );
    label(
      g,
      "Fewer flips and faster matches earn more points.",
      360,
      522,
      24,
      ice,
      628,
    );
    slab(g, 58, 565, 604, 99, "#147770", 24);
    label(
      g,
      played ? "Play again" : "Play today's board",
      360,
      614,
      33,
      "#fff",
      540,
    );
    if (played) {
      slab(g, 58, 684, 604, 85, "#384776", 20);
      label(g, notice || "Copy score", 360, 727, 27, ice, 555);
      label(g, result, 360, 819, 22, gold, 650);
    } else
      label(
        g,
        "Complete the board to save a shareable score.",
        360,
        750,
        26,
        gold,
        625,
      );
    label(g, "Volver", 360, 938, 29, ice, 650);
  }
  return { day, draw, copy, result, streak };
}
export function pairDay(
  c: GameCtx,
  phrases: Word[],
  album: ReturnType<typeof pairAlbum>,
  day: number,
) {
  const cards: DailyCard[] = [];
  // Session history may change the order. Request the entire phrase bank,
  // canonicalize it, then permute the positions from the same UTC seed.
  const words = c
    .round(phrases.length, { speak: false, from: phrases })
    .options.slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let seed = (day ^ 0x92b6509) >>> 0;
  function roll(n: number) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  for (const w of words) {
    const cut =
      w.id === "ph-tengo-agua" ? w.es.indexOf(" ") : w.es.lastIndexOf(" ");
    for (const tail of [false, true]) {
      const part = {
        ...w,
        es: tail ? "… " + w.es.slice(cut + 1) : w.es.slice(0, cut) + " …",
      };
      cards.push({ w, part, tail, slot: 0, prev: 0, done: false, flash: 0 });
    }
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  cards.forEach((a, i) => (a.slot = a.prev = i));
  let preview = 4,
    wait = 0,
    anim = 0,
    elapsed = 0,
    flips = 0,
    chain = 0,
    score = 0,
    first: DailyCard | undefined,
    bad: DailyCard | undefined,
    shiftAt = 3,
    scheduled = false;
  let nextRow = roll(5),
    scans = 2,
    penalty = 0;
  c.goal = words.length;
  (c as Session).pushHud?.();
  c.setPrompt({
    say: T.pairs,
    es: T.pairs,
    en: "Daily • connect each sentence",
  });
  c.say(T.pairs);
  const x = (i: number) => 102 + 172 * (i % 4);
  const y = (i: number) => 354 + 140 * (i >> 2);
  function save() {
    const r = best(),
      repeat = r.day === day;
    if (r.day > day || (repeat && r.score >= score)) return;
    const streak = repeat ? r.streak : r.day === day - 1 ? r.streak + 1 : 1;
    try {
      localStorage.setItem(
        storage,
        JSON.stringify({ day, score, streak, flips }),
      );
    } catch {
      c.fx.popup(360, 455, "Session only", gold);
    }
    if (!repeat) c.extraCoins += 5;
  }
  function pick(a: DailyCard) {
    if (preview > 0 || anim > 0 || wait > 0 || c.over || a.done || a === first)
      return;
    flips++;
    c.sfx("flip");
    if (!first) {
      first = a;
      wait = 0.3;
      return;
    }
    const b = first;
    if (b.w.id !== a.w.id) {
      chain = 0;
      bad = a;
      wait = 1.45;
      c.answer(false, x(a.slot), y(a.slot), b.w);
      c.fx.burst(x(a.slot), y(a.slot), red, 36);
      return;
    }
    first = undefined;
    chain++;
    a.done = b.done = true;
    c.say(a.w.es);
    c.fx.burst(x(b.slot), y(b.slot), mint, 24);
    c.fx.burst(x(a.slot), y(a.slot), gold, 25);
    score = Math.max(
      1,
      (c.progress + 1) * 300 -
        Math.floor(4 * elapsed) -
        Math.max(0, flips - 2 * (c.progress + 1)) * 55 -
        penalty,
    );
    const final = c.progress + 1 === c.goal;
    if (final) {
      save();
      c.fx.confetti(720);
      c.fx.popup(360, 485, "+" + score + " pts", mint);
    }
    if (!final && c.progress + 1 === shiftAt) {
      scheduled = true;
      shiftAt += 3;
    }
    album.bank(a.w, chain % 3 === 0, final, flips, 20);
    c.answer(true, x(a.slot), y(a.slot), a.w);
    wait = scheduled ? 1.6 : 0.64;
  }
  function rotate() {
    scheduled = false;
    anim = 1;
    for (const a of cards) {
      a.prev = a.slot;
      if (a.slot >> 2 === nextRow) a.slot = nextRow * 4 + ((a.slot + 1) % 4);
    }
    nextRow = (nextRow + 1 + roll(4)) % 5;
    c.say(T.pairShift);
  }
  function reveal() {
    for (const a of cards) if (!a.done) a.flash = 2;
  }
  function update(dt: number) {
    if (preview > 0) {
      preview -= dt;
      return;
    }
    elapsed += dt;
    if (anim > 0) anim = Math.max(0, anim - dt * 1.55);
    if (wait > 0 && (wait -= dt) <= 0) {
      if (bad) first = bad = undefined;
      if (scheduled) rotate();
    }
    for (const a of cards) if (a.flash > 0) a.flash -= dt;
  }
  function down(p: { x: number; y: number }) {
    if (
      p.y < 270 &&
      p.x > 545 &&
      scans &&
      preview <= 0 &&
      !anim &&
      !scheduled
    ) {
      scans--;
      penalty += 60;
      reveal();
      return;
    }
    for (const a of cards)
      if (Math.abs(p.x - x(a.slot)) < 85 && Math.abs(p.y - y(a.slot)) < 69) {
        pick(a);
        return;
      }
  }
  function draw(g: G) {
    slab(g, 14, 182, 692, 67, "#131d41", 20);
    label(
      g,
      scheduled
        ? "¡Se mueve!"
        : score +
            " pts   •   " +
            flips +
            " / 20   •   " +
            Math.floor(elapsed) +
            " s",
      278,
      214,
      27,
      scheduled ? gold : ice,
      498,
    );
    slab(g, 548, 183, 148, 63, "#136663", 17);
    label(g, "ver " + scans, 622, 214, 26, mint, 132);
    for (const a of cards) {
      const px = x(a.slot) + (x(a.prev) - x(a.slot)) * anim,
        py = y(a.slot);
      const show =
        a.done || preview > 0 || a === first || a === bad || a.flash > 0;
      const lit = scheduled && a.slot >> 2 === nextRow;
      slab(
        g,
        px - 81,
        py - 65,
        162,
        130,
        lit
          ? "#b56527"
          : a === bad
            ? "#9e3743"
            : a.done
              ? "#125751"
              : show
                ? "#daebff"
                : a.tail
                  ? "#3d396f"
                  : "#195177",
        17,
      );
      if (show) {
        c.item(g, a.part, "p2w", px, py, 68);
        if (a.done) label(g, "✓", px, py + 42, 20, mint, 80);
      } else {
        for (let i = -1; i <= 1; i++) oval(g, px + i * 13, py, 3.6, 3.6, gold);
        label(g, a.tail ? "2" : "1", px, py + 37, 21, ice, 64);
      }
    }
  }
  function hint() {
    const a = first ?? cards.find((q) => !q.done);
    if (!a) return;
    for (const b of cards) if (b.w.id === a.w.id) b.flash = 2;
    penalty += 60;
  }
  function solve() {
    if (wait > 0 || anim > 0 || preview > 0) return;
    const a = cards.find(
      (q) => !q.done && q !== first && (!first || q.w.id === first.w.id),
    );
    if (a) pick(a);
  }
  return {
    draw,
    down,
    hint,
    solve,
    update,
    surge: reveal,
    dbg: () => ({
      day,
      score,
      flips,
      preview,
      wait,
      anim,
      scans,
      scheduled,
      nextRow,
      cards: cards.map((a) => ({
        slot: a.slot,
        id: a.w.id,
        done: a.done,
        part: a.part.es,
        x: x(a.slot),
        y: y(a.slot),
      })),
    }),
  };
}
