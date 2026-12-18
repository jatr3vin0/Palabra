import type { GameCtx, Session } from "../engine";
import type { Word } from "../words";
import { shuffle } from "../draw";
import { T } from "../spoken";
import { oval, slab, type G } from "./field";
import type { pairAlbum } from "./pairAlbum";

export const counts = [
  T.pairCount1,
  T.pairCount2,
  T.pairCount3,
  T.pairCount4,
  T.pairCount5,
  T.pairCount6,
  T.pairCount7,
  T.pairCount8,
  T.pairCount9,
  T.pairCount10,
  T.pairCount11,
  T.pairCount12,
  T.pairCount13,
  T.pairCount14,
  T.pairCount15,
  T.pairCount16,
  T.pairCount17,
  T.pairCount18,
  T.pairCount19,
  T.pairCount20,
];
const ranks = [T.pairGood, T.pairGreat, T.pairExcellent];
const titles = [T.pairMarket, T.pairKitchen, T.pairMap];
const food = [
  T.pairOil,
  T.pairPotato,
  T.pairOnion,
  T.pairEgg,
  T.pairTomato,
  T.pairBread,
];
const cities = [
  T.pairCoruna,
  T.pairMadrid,
  T.pairBarcelona,
  T.pairSevilla,
  T.pairGranada,
];
const sights = [
  T.pairTower,
  T.pairPalace,
  T.pairBasilica,
  T.pairGiralda,
  T.pairAlhambra,
];
const cityX = [84, 230, 392, 145, 304],
  cityY = [381, 564, 438, 735, 751];
const ice = "#e7faff",
  ink = "#0b182c",
  cream = "#fff3cc",
  gold = "#ffcd6e",
  aqua = "#66ffca",
  red = "#ff766e";
type Piece = {
  w: Word;
  i: number;
  back: boolean;
  x: number;
  y: number;
  done: boolean;
  flash: number;
};
function label(
  g: G,
  s: string,
  x: number,
  y: number,
  size: number,
  color: string,
  max: number,
) {
  g.font = "800 " + size + "px system-ui";
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, max);
}
function icon(g: G, k: number, x: number, y: number, z: number) {
  g.save();
  g.translate(x, y);
  g.scale(z, z);
  oval(g, 0, 22, 34, 6, "#10152455");
  if (k === 0) {
    slab(g, -7, -28, 14, 21, "#9abc59", 4);
    slab(g, -16, -13, 32, 38, "#6e9421", 8);
    slab(g, -13, -2, 26, 17, gold, 3);
    slab(g, -9, -30, 18, 8, "#9a5942", 2);
  } else if (k === 1) {
    g.rotate(-0.4);
    oval(g, 0, 0, 32, 21, "#bd7428");
    oval(g, 1, -3, 29, 18, "#edb455");
    oval(g, -9, -9, 6, 3, cream);
    oval(g, 18, -4, 3, 3, "#ab6322");
    oval(g, -8, 7, 3, 3, "#ab6322");
  } else if (k === 2) {
    oval(g, 0, 1, 26, 23, "#bf74af");
    oval(g, 0, 2, 17, 20, "#ffe4fa");
    oval(g, 0, 1, 11, 16, "#b45587");
    oval(g, 0, 0, 6, 14, cream);
    slab(g, -5, -29, 10, 10, "#739449", 4);
  } else if (k === 3) {
    oval(g, -4, 0, 31, 22, cream);
    oval(g, 10, -7, 19, 19, "#fff");
    oval(g, 0, 0, 14, 14, "#f79723");
    oval(g, -4, -5, 5, 3, gold);
  } else if (k === 4) {
    oval(g, 0, 0, 28, 24, "#ef4233");
    oval(g, -11, -6, 8, 6, "#ff8772");
    oval(g, 0, -19, 17, 5, "#6bad40");
    slab(g, -3, -29, 6, 12, "#57932c", 2);
  } else {
    oval(g, 0, 2, 34, 21, "#b6672a");
    oval(g, 0, -2, 33, 19, "#f8b04d");
    for (let i = -1; i <= 1; i++) oval(g, i * 14, -6, 3, 10, cream);
  }
  g.restore();
}
function landmark(g: G, k: number, x: number, y: number) {
  g.save();
  g.translate(x, y);
  const col = k === 4 ? "#e57843" : "#ffcc7e";
  slab(g, -36, 13, 72, 6, cream, 2);
  for (let i = -2; i <= 2; i++) {
    const h =
      k === 0
        ? 31 - 12 * Math.abs(i)
        : k === 1
          ? 21 - (Math.abs(i) === 1 ? 6 : 0)
          : k === 2
            ? 36 - 4 * Math.abs(i)
            : k === 3
              ? 39 - 15 * Math.abs(i)
              : 19 + (i % 2 === 0 ? 5 : 0);
    const w = k === 2 ? 9 : 13;
    slab(g, i * 13 - w / 2, 14 - h, w, h, col, 2);
    if (h > 14) slab(g, i * 13 - 2, 19 - h, 4, 7, ink, 1);
    if (k === 2) oval(g, i * 13, 14 - h, 3, 4, cream);
  }
  if (k === 0) {
    slab(g, -10, -21, 20, 5, cream, 2);
    oval(g, 0, -26, 6, 5, red);
  }
  if (k === 3) oval(g, 0, -30, 4, 5, gold);
  g.restore();
}
function land(g: G) {
  g.fillStyle = "#136470";
  g.fillRect(0, 292, 720, 531);
  g.fillStyle = "#9a6637";
  g.beginPath();
  g.moveTo(20, 354);
  g.lineTo(64, 305);
  g.lineTo(179, 327);
  g.lineTo(268, 336);
  g.lineTo(345, 398);
  g.lineTo(464, 398);
  g.lineTo(441, 479);
  g.lineTo(371, 525);
  g.lineTo(350, 606);
  g.lineTo(379, 631);
  g.lineTo(345, 672);
  g.lineTo(321, 775);
  g.lineTo(221, 766);
  g.lineTo(167, 811);
  g.lineTo(79, 741);
  g.lineTo(105, 690);
  g.lineTo(81, 618);
  g.lineTo(115, 513);
  g.lineTo(122, 462);
  g.lineTo(42, 454);
  g.closePath();
  g.fill();
  g.strokeStyle = "#ffce8f";
  g.lineWidth = 3;
  g.stroke();
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    g.moveTo(cityX[1], cityY[1]);
    g.lineTo(cityX[i], cityY[i]);
    g.stroke();
  }
}
export function pairTrial(
  c: GameCtx,
  level: number,
  album: ReturnType<typeof pairAlbum>,
) {
  const tiles: Piece[] = [],
    thieves = [0, 0, 0],
    speeds = [0, 0, 0];
  const recipe =
    level % 3 === 1
      ? [0, 1, 2, 3]
      : level % 3 === 2
        ? [5, 4, 0, 3]
        : [0, 2, 4, 3];
  const dishes = ["Tortilla", "Tostada", "Huevos"];
  const prices = [1 + (level % 3), 4 + ((2 * level) % 3), 7 + (level % 3)];
  let stage = 0,
    clock = 0,
    peek = 0,
    t = 0,
    wait = 0,
    transition = 0,
    combo = 0,
    freeze = 0,
    points = 0,
    flips = 0;
  let first: Piece | undefined,
    wrong: Piece | undefined,
    next = 0,
    coins = 0,
    ordered = 0,
    hits = 0,
    stamps = 0,
    raids = 0;
  let hint = "",
    banner = "",
    life = 0,
    announce = 0,
    rank = -1,
    limit = 0;
  c.goal = 12;
  (c as Session).pushHud?.();
  function start() {
    const count = stage + 3;
    const pool = c.round(count, { speak: false }).options;
    next = 0;
    tiles.length = 0;
    first = wrong = undefined;
    flips = wait = freeze = 0;
    limit = clock =
      25 +
      stage * 7 -
      level * 0.58 +
      (stage === 1 ? coins : stage === 2 ? ordered * 2 : 0);
    peek = 4.6 - stage * 1.15 - level * 0.06;
    for (let i = 0; i <= stage; i++) {
      thieves[i] = -i * 0.16;
      speeds[i] = 1 / (13 + 2 * i - level * 0.34);
    }
    const pos = shuffle(Array.from({ length: count }, (_, i) => i));
    for (let i = 0; i < count; i++) {
      const w = pool[i % pool.length];
      const step = 510 / count;
      tiles.push({
        i,
        w,
        x: stage === 2 ? cityX[i] : 180,
        y: stage === 2 ? cityY[i] : 305 + step * (i + 0.5),
        back: false,
        done: false,
        flash: 0,
      });
      tiles.push({
        i,
        w,
        x: stage === 2 ? 591 : 537,
        y: 305 + step * (pos[i] + 0.5),
        back: true,
        done: false,
        flash: 0,
      });
    }
    hint =
      stage === 0
        ? "Pay in Spanish • cheapest first"
        : stage === 1
          ? "Cook in order • earn travel time"
          : "Match each city to its landmark";
    c.setPrompt({ say: titles[stage], es: titles[stage], en: hint });
    c.say(counts[stage]);
    announce = 1.12;
    life = 0;
  }
  start();
  function cue(s: string) {
    life = 1.65;
    banner = s;
  }
  // Each level visits all five destinations in a different order.
  function destination() {
    const step = level > 5 ? 3 : 2;
    for (let i = 0; i < 5; i++) {
      const j = (level - 1 + step * i) % 5;
      if (!tiles[j * 2].done) return j;
    }
    return -1;
  }
  function required() {
    for (let i = 0; i < tiles.length; i += 2)
      if (!tiles[i].done) return tiles[i].i;
    return -1;
  }
  function clue(a: Piece) {
    return stage === 0
      ? a.back
        ? counts[prices[a.i] - 1]
        : food[recipe[a.i]]
      : stage === 1
        ? food[recipe[a.i]]
        : a.back
          ? sights[a.i]
          : cities[a.i];
  }
  function pick(a: Piece) {
    if (
      wait > 0 ||
      transition > 0 ||
      peek > 0 ||
      a.done ||
      a === first ||
      c.over
    )
      return;
    c.sfx("flip");
    flips++;
    if (!first) {
      first = a;
      c.say(clue(a));
      wait = 0.39;
      return;
    }
    if (first.i !== a.i) {
      wrong = a;
      combo = freeze = 0;
      wait = 1.38;
      c.answer(false, a.x, a.y, first.w);
      c.fx.burst(a.x, a.y, red, 38);
      cue(first.w.es + "  •  " + first.w.en);
      hintPair();
      return;
    }
    const correctOrder = required() === a.i;
    const stamped = stage === 2 && a.i === destination() && first.back;
    first.done = a.done = true;
    c.fx.burst(first.x, first.y, gold, 28);
    c.fx.burst(a.x, a.y, aqua, 32);
    first = undefined;
    next++;
    combo++;
    points += Math.min(6, combo) * 100;
    const value = stage === 0 ? prices[a.i] : 0;
    if (stage === 0) {
      const saved = correctOrder ? Math.ceil(value / 2) : 0;
      coins += saved;
      cue(saved ? "Discount   +" + saved + " s" : "Paid   " + value);
    } else if (stage === 1) {
      if (correctOrder) ordered++;
      cue(correctOrder ? "Recipe   +2 s" : "Added   " + clue(a));
    } else {
      if (stamped) {
        stamps++;
        c.extraCoins++;
        c.fx.burst(cityX[a.i], cityY[a.i], gold, 42);
      }
      cue(cities[a.i] + "   •   " + sights[a.i] + (stamped ? "   +1" : ""));
    }
    freeze = Math.min(4, combo * 0.75);
    const final = next === stage + 3;
    album.bank(a.w, correctOrder && stage !== 2, final, flips, tiles.length);
    if (!final || stage !== 2) c.say(a.w.es);
    c.answer(true, a.x, a.y, a.w);
    wait = 0.75;
    if (final) {
      rank = stage;
      transition = 2.7;
      announce = 0.94;
      c.extraCoins += stage + 2;
      c.fx.confetti(720);
      c.sfx("win");
      c.fx.popup(360, 474, ranks[stage] + "  +" + (stage + 2), gold);
      if (stage === 2) {
        announce = 0;
        c.say(ranks[stage]);
      }
    }
  }
  function hx(i: number) {
    return 53 + Math.max(0, thieves[i]) * 610;
  }
  function hy(i: number) {
    return 905 + (i - stage * 0.5) * 45;
  }
  function down(p: { x: number; y: number }) {
    if (transition || peek > 0 || c.over) return;
    let best = -1,
      dist = 75;
    if (p.y >= 830)
      for (let i = 0; i <= stage; i++) {
        const d = Math.hypot(hx(i) - p.x, hy(i) - p.y);
        if (thieves[i] >= 0 && d < dist) {
          best = i;
          dist = d;
        }
      }
    if (best !== -1) {
      const x = hx(best),
        y = hy(best);
      thieves[best] = -0.33;
      hits++;
      c.fx.burst(x, y, gold, 34);
      c.sfx("pop");
      c.extraCoins++;
      clock = Math.min(limit, clock + 2);
      cue("Thief stopped  +1");
      return;
    }
    for (const a of tiles)
      if (
        Math.abs(p.x - a.x) < (stage === 2 ? (a.back ? 112 : 75) : 155) &&
        Math.abs(p.y - a.y) < (stage === 2 ? 47 : 241 / (stage + 3))
      ) {
        pick(a);
        return;
      }
  }
  function update(dt: number) {
    t += dt;
    life -= dt;
    if (announce > 0 && (announce -= dt) <= 0)
      c.say(transition > 0 ? ranks[stage] : titles[stage]);
    if (transition > 0) {
      transition = Math.max(0, transition - dt);
      if (!transition && stage < 2) {
        stage++;
        start();
      }
      return;
    }
    if (peek > 0) {
      peek -= dt;
      return;
    }
    if (wait > 0 && (wait -= dt) <= 0 && wrong) first = wrong = undefined;
    for (const a of tiles) if (a.flash > 0) a.flash -= dt;
    if (freeze > 0) {
      freeze -= dt;
      return;
    }
    clock -= dt;
    for (let i = 0; i <= stage; i++) {
      thieves[i] += speeds[i] * dt;
      if (thieves[i] >= 1) {
        thieves[i] = -0.27;
        raids++;
        clock -= 4;
        cue("ladrón   −4 s");
        c.fx.burst(649, hy(i), red, 32);
        c.sfx("bad");
        c.say(T.pairThief);
      }
    }
    if (clock <= 0) {
      c.hurt(360, 270);
      clock = limit;
      first = wrong = undefined;
      wait = 0.7;
      combo = 0;
      for (let i = 0; i <= stage; i++) thieves[i] = -i * 0.2;
      cue("Time out   −1");
    }
  }
  function draw(g: G) {
    const cols = stage + 3;
    slab(g, 12, 181, 696, 76, ink, 16);
    label(
      g,
      titles[stage] + "   " + next + "/" + cols,
      145,
      212,
      25,
      cream,
      245,
    );
    label(g, "×" + combo + "   " + points, 378, 212, 24, gold, 185);
    label(
      g,
      Math.max(0, Math.ceil(clock)) + " s",
      606,
      212,
      30,
      freeze > 0 ? aqua : clock < 7 ? red : ice,
      144,
    );
    slab(g, 26, 241, (668 * clock) / limit, 7, freeze > 0 ? aqua : gold, 3);
    label(
      g,
      peek > 0
        ? "Remember each Spanish word and its meaning"
        : first
          ? "Match the translation"
          : "Tap thieves before they steal 4 s",
      360,
      274,
      22,
      cream,
      665,
    );
    if (stage === 2) land(g);
    else {
      g.fillStyle = stage === 0 ? "#622940" : "#213443";
      g.fillRect(0, 292, 720, 538);
      if (stage === 0)
        for (let i = 0; i < 12; i++)
          slab(g, i * 60, 292, 60, 34, i % 2 ? "#df604a" : "#ffe9c8", 13);
      else
        for (let i = 0; i < 5; i++)
          oval(
            g,
            338 + i * 12,
            770 - ((t * 42 + i * 63) % 390),
            10,
            15,
            "#ffffff30",
          );
    }
    for (const a of tiles) {
      const small = stage === 2,
        w = small ? (a.back ? 221 : 148) : 308,
        h = small ? 94 : 477 / cols;
      const show =
        peek > 0 ||
        a.flash > 0 ||
        a === first ||
        a === wrong ||
        (!!first && a.back !== first.back && !a.done);
      const color =
        a === wrong
          ? "#a92f45"
          : a.done
            ? "#145048"
            : show
              ? "#cee2ec"
              : a.back
                ? "#412c60"
                : "#173356";
      slab(g, a.x - w / 2, a.y - h / 2, w, h, color, 18);
      if (show) {
        // Keep the seal and the shop/map face separate. Adjacent unrelated labels
        // could otherwise look like translations of one another.
        c.item(g, a.w, a.back ? "w2e" : "p2w", a.x, a.y, small ? 62 : 91);
        if (a.flash && a !== wrong) {
          g.strokeStyle = gold;
          g.lineWidth = 5;
          g.strokeRect(a.x - w / 2 + 4, a.y - h / 2 + 4, w - 8, h - 8);
        }
      } else if (stage === 2) {
        if (a.back) landmark(g, a.i, a.x, a.y - 12);
        label(
          g,
          clue(a),
          a.x,
          a.y + (a.back ? 23 : 0),
          a.back ? 21 : 23,
          a.done ? aqua : cream,
          w - 14,
        );
      } else if (!a.back) {
        icon(g, recipe[a.i], a.x - 82, a.y, 0.97);
        label(
          g,
          stage === 0 ? prices[a.i] + "  ●" : food[recipe[a.i]],
          a.x + 36,
          a.y,
          28,
          cream,
          186,
        );
      } else if (stage === 0) label(g, clue(a), a.x, a.y, 31, gold, 249);
      else icon(g, recipe[a.i], a.x, a.y, 1.34);
      if (a.done) oval(g, a.x + w / 2 - 12, a.y - h / 2 + 12, 7, 7, aqua);
    }
    slab(g, 8, 824, 704, 172, ink, 20);
    for (let i = 0; i <= stage; i++) {
      const y = hy(i),
        x = hx(i);
      g.fillStyle = "#3b4963";
      g.fillRect(37, y, 648, 4);
      if (thieves[i] < 0) continue;
      const bob = Math.sin(t * 10 + i) * 3;
      oval(g, x, y + bob, 28, 21, "#95639f");
      oval(g, x, y + bob + 3, 23, 13, "#160e25");
      oval(g, x - 9, y + bob + 2, 5, 3, red);
      oval(g, x + 9, y + bob + 2, 5, 3, red);
    }
    const n = required();
    const order =
      stage === 0
        ? "Pay " + (n < 0 ? "✓" : prices[n]) + " first   •   +" + coins + " s"
        : stage === 1
          ? dishes[(level - 1) % 3] +
            "   •   " +
            (n < 0 ? "✓" : food[recipe[n]])
          : next === 5
            ? "✓"
            : cities[destination()] + "   •   Start with its landmark for +1";
    label(
      g,
      life > 0 ? banner : order,
      360,
      stage === 2 ? 844 : 850,
      20,
      life > 0 ? gold : ice,
      688,
    );
    if (transition > 0) {
      slab(g, 52, 407, 616, 187, ink, 28);
      label(g, ranks[stage], 360, 470, 43, gold, 540);
      label(
        g,
        stage === 0
          ? "Kitchen time   +" + coins + " s"
          : stage === 2
            ? points + " pts"
            : "Map time   +" + ordered * 2 + " s",
        360,
        544,
        29,
        aqua,
        540,
      );
    }
  }
  function hintPair() {
    const a = first ?? tiles.find((b) => !b.done);
    if (a) for (const b of tiles) if (b.i === a.i) b.flash = 2.5;
  }
  return {
    draw,
    down,
    update,
    hint: hintPair,
    surge() {
      for (const a of tiles) a.flash = 3;
      freeze = 6;
    },
    solve() {
      if (wait > 0 || peek > 0 || transition) return;
      const a = tiles.find(
        (q) => !q.done && q !== first && (!first || q.i === first.i),
      );
      if (a) pick(a);
    },
    dbg: () => ({
      stage,
      rank,
      peek,
      clock,
      limit,
      freeze,
      points,
      flips,
      next,
      hits,
      raids,
      stamps,
      route: stage === 2 ? destination() : -1,
      coins,
      ordered,
      transition,
      wait,
      combo,
      thieves: thieves
        .slice(0, stage + 1)
        .map((v, i) => ({ x: hx(i), y: hy(i), v })),
      cards: tiles.map((a) => ({
        id: a.w.id,
        i: a.i,
        x: a.x,
        y: a.y,
        back: a.back,
        done: a.done,
        clue: clue(a),
      })),
    }),
  };
}
