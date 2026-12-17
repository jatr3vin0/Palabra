import type { GameCtx } from "../engine";
import type { Word } from "../words";
import { card, txt } from "../draw";

type Trophy = { w: Word; count: number };
type RecordBook = {
  items: Trophy[];
  coins: number;
  best: number;
  theme: number;
  jade: boolean;
};
const key = "pal.parejas.album.1";
const designs = [
  { name: "Luna", fill: "#8f7cff", fill2: "#5a45d6", border: "#ddd6ff", r: 24 },
  { name: "Sol", fill: "#e38831", fill2: "#6a231d", border: "#fff3a0", r: 24 },
  { name: "Jade", fill: "#0a9481", fill2: "#052435", border: "#86ffc8", r: 24 },
];
const rarities = ["la moneda", "la gema", "el tesoro"];
const colors = ["#ffd382", "#89dcff", "#cfaaff"];
const stars = ["", "★", "★★", "★★★"];
function load(): RecordBook {
  try {
    const b = JSON.parse(localStorage.getItem(key) ?? "null") as RecordBook;
    if (
      b &&
      Array.isArray(b.items) &&
      b.items.every(
        (i) =>
          i &&
          i.w &&
          typeof i.w.es === "string" &&
          typeof i.w.id === "string" &&
          typeof i.w.en === "string" &&
          typeof i.w.emoji === "string" &&
          Number.isInteger(i.count) &&
          i.count > 0,
      ) &&
      Number.isSafeInteger(b.coins) &&
      b.coins >= 0 &&
      Number.isInteger(b.theme) &&
      b.theme >= 0 &&
      b.theme < designs.length &&
      Number.isInteger(b.best) &&
      b.best >= 0 &&
      b.best <= 3 &&
      typeof b.jade === "boolean"
    )
      return b;
  } catch {}
  return { items: [], coins: 0, best: 0, theme: 0, jade: false };
}

export function pairAlbum(c: GameCtx) {
  const book = load();
  let open = false,
    page = 0,
    msg = "",
    saved = true,
    hard = false;
  const pages = () => Math.max(1, Math.ceil(book.items.length / 6));
  function write() {
    try {
      localStorage.setItem(key, JSON.stringify(book));
      saved = true;
    } catch {
      saved = false;
    }
  }
  function bank(
    w: Word,
    bonus: boolean,
    finished: boolean,
    flips: number,
    par: number,
  ) {
    const i = book.items.findIndex((a) => a.w.id === w.id);
    const count = i < 0 ? 1 : book.items.splice(i, 1)[0].count + 1;
    book.items.unshift({ w, count });
    if (book.items.length === 6 && i < 0)
      c.fx.popup(360, 580, "Sol  •  +1 tema", "#ffe08f");
    if (bonus) book.coins++;
    if (finished) {
      const result = flips <= par ? 3 : flips <= par + 2 ? 2 : 1;
      book.best = Math.max(book.best, result);
      const gain = (result === 3 ? 4 : result === 2 ? 2 : 0) * (hard ? 2 : 1);
      book.coins += gain;
      c.fx.popup(
        360,
        360,
        stars[result] + "   +" + gain + "  •  Álbum",
        "#ffde7c",
      );
      if (result === 3) c.fx.confetti(720);
    }
    write();
  }
  function show() {
    page = 0;
    open = true;
    msg = "Tap a collected word to hear it";
  }
  function click(x: number, y: number, canSwitch: boolean) {
    if (y < 280 || y >= 893) {
      open = false;
      return;
    }
    if (y < 369) {
      if (x < 161) page = (page + pages() - 1) % pages();
      if (x > 559) page = (page + 1) % pages();
      return;
    }
    if (y >= 370 && y < 694) {
      const it =
        book.items[
          page * 6 + 2 * Math.floor((y - 370) / 108) + Number(x >= 360)
        ];
      if (it) {
        c.say(it.w.es);
        msg = it.w.es + "  •  " + it.w.en;
      }
      return;
    }
    if (y >= 720 && y < 807) {
      const theme = Math.min(2, Math.max(0, Math.floor(x / 240)));
      if (theme === 1 && book.items.length < 6) {
        msg = "Collect 6 different words to unlock Sol";
        return;
      }
      if (theme === 2 && !book.jade) {
        if (book.coins < 12) {
          msg = "Earn 12 album coins to buy Jade";
          return;
        }
        book.coins -= 12;
        book.jade = true;
      }
      book.theme = theme;
      msg = designs[theme].name + "  ✓";
      write();
      c.sfx("good");
      return;
    }
    if (y >= 814 && y < 889) {
      if (book.best !== 3) msg = "Clear a board at par to unlock Noche";
      else if (!canSwitch) msg = "Choose Noche before your first flip";
      else {
        hard = !hard;
        msg = hard
          ? "Half preview • faster rival • double loot"
          : "Standard board";
      }
    }
  }
  function draw(g: CanvasRenderingContext2D) {
    g.fillStyle = "#081326";
    g.fillRect(0, 179, 720, 821);
    txt(
      g,
      "Colección   " + book.items.length + "   •   " + book.coins + " monedas",
      360,
      211,
      { size: 28, color: "#ffdc79" },
    );
    txt(g, "‹", 96, 317, { size: 56, color: "#fff" });
    txt(g, "›", 624, 317, { size: 56, color: "#fff" });
    txt(g, page + 1 + " / " + pages() + "    " + stars[book.best], 360, 317, {
      size: 28,
      color: "#fff",
    });
    if (!book.items.length)
      txt(g, "Complete a set to fill the album", 360, 520, {
        size: 28,
        color: "#bddaff",
      });
    for (let j = 0; j < 6; j++) {
      const it = book.items[page * 6 + j];
      if (!it) break;
      const x = 26 + 340 * (j % 2),
        y = 370 + 108 * Math.floor(j / 2),
        tier = it.count >= 5 ? 2 : it.count >= 2 ? 1 : 0;
      card(g, x, y, 326, 98, {
        fill: "#243851",
        fill2: "#14233b",
        border: colors[tier],
        r: 16,
      });
      c.item(g, it.w, "p2w", x + 163, y + 35, 90);
      txt(g, rarities[tier] + "   ×" + it.count, x + 163, y + 78, {
        size: 21,
        color: colors[tier],
      });
    }
    g.fillStyle = "#e4faff";
    g.font = "700 24px system-ui";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(msg, 360, 701, 665);
    for (let i = 0; i < 3; i++) {
      const d = designs[i];
      card(g, 15 + 232 * i, 727, 222, 76, d);
      txt(
        g,
        (book.theme === i ? "✓ " : "") +
          d.name +
          (i === 1 && book.items.length < 6
            ? "  " + book.items.length + "/6"
            : i === 2 && !book.jade
              ? "  −12"
              : ""),
        126 + i * 232,
        765,
        { size: 25, color: "#fff" },
      );
    }
    card(g, 20, 817, 680, 68, { fill: "#1c3751", r: 18 });
    txt(
      g,
      hard
        ? "✓ Noche   •   ×2"
        : book.best < 3
          ? "Noche   •   Earn ★★★"
          : "Noche   •   Short preview, double loot",
      360,
      851,
      { size: 25, color: "#c7e0ff" },
    );
    card(g, 20, 899, 680, 84, { fill: "#267277", r: 20 });
    txt(g, saved ? "Volver   ›" : "Volver   •   Session only", 360, 940, {
      size: 30,
      color: "#fff",
    });
  }
  return {
    show,
    click,
    draw,
    bank,
    open: () => open,
    close: () => {
      open = false;
    },
    hard: () => hard,
    design: () => designs[book.theme],
    dbg: () => ({
      open,
      hard,
      page,
      coins: book.coins,
      size: book.items.length,
      theme: book.theme,
      best: book.best,
      jade: book.jade,
      saved,
    }),
  };
}
