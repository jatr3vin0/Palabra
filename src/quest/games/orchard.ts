import { horizon, tone } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { glass, slab, line, oval, ring, type G } from "./field";
export const serpiente: GameDef = {
  id: "serpiente",
  mechanic: "snake",
  name: { es: "La Serpiente Hambrienta", en: "The Hungry Snake" },
  icon: "🐍",
  theme: "desert",
  goal: 3,
  howto: {
    es: "Come manzanas. La fruta nombrada acorta tu cola. Busca la salida.",
    en: "Eat apples. Named fruit shortens your tail. Reach the exit.",
  },
  make: (c) => guided(c, "serpiente", () => orchard(c, true)),
};
const N = 12,
  dirs: Dir[] = ["left", "up", "down", "right"],
  delta = [-1, -N, N, 1];
const row = (a: number) => Math.floor(a / N),
  X = (a: number) => 52 + (a % N) * 56,
  Y = (a: number) => 222 + row(a) * 56;
const distance = (a: number, b: number) =>
  Math.abs((a % N) - (b % N)) + Math.abs(row(a) - row(b));
function step(a: number, d: number) {
  const b = a + delta[d];
  return b < 0 || b >= 144 || distance(a, b) !== 1 ? -1 : b;
}
export function bites(body: number[], head: number, grow: boolean) {
  const i = body.indexOf(head);
  return i >= 0 && (grow || i < body.length - 1);
}
function msg(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 25,
  col = "#fdf3ce",
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function orchard(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const body: number[] = [],
    turns: number[] = [],
    rocks = new Set<number>();
  let zone = 1,
    heading = 3,
    elapsed = 0,
    eaten = 0,
    food = -1,
    dead = 0,
    ready = true,
    score = 0,
    clear = 0,
    moves = 0,
    high = 0;
  let call: Round | undefined,
    spots: number[] = [],
    extra = 0,
    slow = 0,
    rest = 0;
  const seasons = [T.springO, T.summerO, T.fallO];
  let egg = -1,
    chili = -1,
    birth = 0,
    heat = 0,
    fresh = 0,
    mobile = false,
    stolen = 0,
    molt = 0;
  const rival: number[] = [];
  let open = false,
    glow = 0,
    passes = 0,
    swipe = false,
    sx = 0,
    sy = 0,
    fast = 0;
  const threshold = () => 5 + zone;
  const due = () => radio && c.progress < Math.floor((zone * c.goal) / 3);
  function gates() {
    const state = body.length >= threshold();
    if (open === state) return;
    open = state;
    glow = 1.35;
    if (open && radio && !call) c.say(T.gateF);
    c.sfx(open ? "flip" : "tick");
    for (const a of [60, 71])
      c.fx.burst(X(a), Y(a), open ? "#6bffcf" : "#ff9463", 14);
  }
  function travel(a: number, d: number) {
    if (body.length >= threshold() && a === 60 && d === 0) return 71;
    if (body.length >= threshold() && a === 71 && d === 3) return 60;
    if ((a === 35 && d === 0) || (a === 108 && d === 3)) return -1;
    return step(a, d);
  }
  function target() {
    return call ? spots[call.options.indexOf(call.target)] : food;
  }
  let chase = 0;
  function drop() {
    if (
      !radio ||
      call ||
      c.progress >= Math.floor((zone * c.goal) / 3) ||
      eaten < 2 ||
      rest > 0
    )
      return;
    const free = Array.from({ length: 144 }, (_, i) => i).filter(
      (i) =>
        !rocks.has(i) &&
        distance(i, food) > 2 &&
        distance(i, body[0]) >= 6 &&
        !body.includes(i) &&
        i !== egg &&
        i !== chili &&
        !rival.includes(i),
    );
    if (!free.length) return;
    const a = free[Math.floor(Math.random() * free.length)];
    const far = free.filter((i) => distance(i, a) > 5);
    if (!far.length) return;
    spots = [a, far[Math.floor(Math.random() * far.length)]];
    chase = 0;
    call = c.round(2);
  }
  function take(n: number) {
    if (!call || !spots.includes(n)) return;
    const w = call.target,
      ok = n === target();
    c.answer(ok, X(n), Y(n), undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      body.length = Math.max(4, body.length - 4);
      slow = 24;
      extra = 0;
      score += 250;
    } else extra += 3;
    call = undefined;
    spots = [];
    rest = 10;
  }
  const quota = () =>
    (level === 1 ? 3 : level === 2 ? 5 : 6) + zone + Math.floor(level / 4);
  const tempo = () =>
    0.278 +
    (slow > 0 ? 0.068 : 0) -
    0.009 * zone -
    0.003 * eaten -
    0.025 * Math.floor(eaten / 5) -
    (heat > 0 ? 0.06 : 0);
  function spawn() {
    const open = [];
    for (let n = 0; n < 144; n++)
      if (
        n !== egg &&
        n !== chili &&
        !rival.includes(n) &&
        !spots.some((a) => distance(a, n) < 2) &&
        !rocks.has(n) &&
        !body.includes(n) &&
        // Shorter opening routes keep the three orchards within reach
        // without speeding up the snake or skipping a spoken order.
        distance(body[0], n) >= (level === 1 ? 3 : 5) &&
        (level !== 1 || distance(body[0], n) <= 7)
      )
        open.push(n);
    // A long tail can exhaust the preferred five-tile separation.
    if (!open.length)
      for (let n = 0; n < 144; n++) {
        if (
          n !== egg &&
          n !== chili &&
          !rocks.has(n) &&
          !body.includes(n) &&
          !rival.includes(n) &&
          !spots.includes(n)
        )
          open.push(n);
      }
    if (!open.length) {
      clear = 1.15;
      return;
    }
    food = open[Math.floor(Math.random() * open.length)];
    fresh = 0;
    mobile = eaten % 4 === 1 && eaten < quota();
    if (mobile && radio) c.say(T.fastO);
    if (eaten === 2 && egg < 0 && !rival.length) {
      egg = open.find((n) => n !== food) ?? -1;
      birth = 21;
    }
    if (eaten === 4) {
      chili = open.find((n) => n !== food && n !== egg) ?? -1;
      if (radio) c.say(T.hotO);
    }
  }
  function start() {
    body.splice(0, body.length, 76, 75, 74, 73);
    turns.length = 0;
    heading = 3;
    elapsed = 0;
    ready = true;
    open = false;
    glow = fast = 0;
    swipe = false;
    spots = [];
    extra = slow = rest = 0;
    call = undefined;
    rocks.clear();
    egg = chili = -1;
    heat = 0;
    rival.length = 0;
    if (radio) c.say(seasons[zone - 1]);
    const patterns = [
      [28, 29, 114, 115],
      [26, 38, 50, 93, 105, 117, 44, 45, 98, 99],
      [26, 27, 28, 40, 115, 116, 117, 103, 56, 57, 86, 87, 88, 89],
    ];
    for (const a of patterns[zone - 1])
      rocks.add(level % 2 ? a : row(a) * 12 + 11 - (a % 12));
    if (level > 4) for (const a of [18, 125, 61, 70]) rocks.add(a);
    if (level > 1) {
      // Keep two exits around the new rocks. A one-cell corridor can strand
      // a supply behind a growing tail or a decoy.
      const gate = 2 + ((level * 3 + zone) % 8);
      function plant(a: number) {
        if (rocks.has(a) || body.includes(a)) return;
        for (let d = 0; d < 4; d++) {
          const b = step(a, d);
          if (b < 0 || rocks.has(b)) continue;
          let exits = 0;
          for (let j = 0; j < 4; j++) {
            const q = step(b, j);
            if (q >= 0 && q !== a && !rocks.has(q)) exits++;
          }
          if (exits < 2) return;
        }
        rocks.add(a);
      }
      for (let i = 1; i <= Math.min(3, Math.ceil(level / 3)); i++) {
        plant(12 * i + gate);
        plant(143 - 12 * i - gate);
      }
    }
    spawn();
  }
  start();
  function turn(d: number) {
    const prev = turns[turns.length - 1] ?? heading;
    if (
      dead ||
      clear ||
      c.over ||
      turns.length >= 2 ||
      d < 0 ||
      d > 3 ||
      prev + d === 3
    )
      return;
    ready = false;
    if (d !== prev) turns.push(d);
  }
  function advance() {
    heading = turns.shift() ?? heading;
    const n = travel(body[0], heading),
      grow = n === food;
    if (n < 0 || rocks.has(n) || bites(body, n, grow || extra > 0)) {
      dead = 1.1;
      c.fx.burst(X(body[0]), Y(body[0]), "#f95969", 20);
      c.hurt(X(body[0]), Y(body[0]));
      return;
    }
    if (distance(body[0], n) > 1) {
      passes++;
      score += 125;
      c.fx.burst(X(n), Y(n), "#74ffe4", 22);
      c.fx.popup(X(n), Y(n) - 60, "+125", "#74ffe4");
    }
    moves++;
    // Move a stale pair to open ground without changing the requested word.
    if (call && ++chase > 40 && !spots.includes(n)) {
      const clearTiles = Array.from({ length: 144 }, (_, i) => i).filter(
        (i) =>
          !rocks.has(i) &&
          !body.includes(i) &&
          i !== egg &&
          i !== chili &&
          distance(n, i) > 4 &&
          distance(food, i) > 2 &&
          !rival.includes(i),
      );
      const first = clearTiles[Math.floor(Math.random() * clearTiles.length)];
      const next = clearTiles.find((i) => distance(i, first) > 5);
      if (next !== undefined) {
        spots = [first, next];
        chase = 0;
        c.fx.burst(X(first), Y(first), "#ffeb65", 12);
      }
    }
    fresh++;
    if (fresh > 48 && !grow && !call) spawn();
    let neighbors = 0;
    for (let j = 3; j < body.length; j++)
      if (distance(body[j], n) === 1) neighbors++;
    if (neighbors >= 2) {
      score += 125;
      if (radio) c.say(T.nearO);
      c.fx.popup(X(n), Y(n), T.nearO, "#ff8");
    }
    if (n === egg) {
      egg = -1;
      score += 500;
      slow = 14;
    }
    if (n === chili) {
      chili = -1;
      heat = 10;
    }
    if (heat && --heat % 3 === 0 && body.length > 4) {
      body.pop();
      molt++;
      score += 50;
    }
    if (egg >= 0 && --birth <= 0) {
      rival.push(egg);
      egg = -1;
    }
    if (rival.length && moves % 3 === 0 && !grow && eaten < quota()) {
      const j = [0, 1, 2, 3]
        .map((d) => travel(rival[0], d))
        .filter(
          (b) =>
            b >= 0 && !rocks.has(b) && !body.includes(b) && !rival.includes(b),
        )
        .sort((a, b) => distance(food, a) - distance(food, b))[0];
      if (j !== undefined) {
        rival.unshift(j);
        if (rival.length > 3) rival.pop();
        if (j === food) {
          stolen++;
          spawn();
        }
      }
    }
    if (!grow && mobile && distance(n, food) < 3) {
      const j = [0, 1, 2, 3]
        .map((d) => step(food, d))
        .find(
          (b) =>
            b >= 0 &&
            !rocks.has(b) &&
            !spots.includes(b) &&
            !body.includes(b) &&
            distance(n, b) > distance(n, food),
        );
      if (j !== undefined) food = j;
      mobile = false;
    }

    body.unshift(n);
    if (slow) slow--;
    if (rest) rest--;
    if (!grow) {
      if (extra) extra--;
      else body.pop();
      take(n);
    } else {
      high = Math.max(high, body.length);
      score += body.length * (zone === 2 && fresh > 14 ? 5 : 10);
      if (fresh < 7) score += 60;
      if (eaten < quota() && (eaten + 1) % 5 === 0) {
        fast = 1.5;
        if (radio) c.say(T.fasterP);
      }
      c.sfx("pop");
      c.fx.burst(X(n), Y(n), "#ffd45b", 9);
      if (eaten >= quota() && due()) {
        body.pop();
        rest = 0;
        drop();
        spawn();
        gates();
        return;
      }
      if (eaten >= quota()) {
        clear = 1.15;
        c.sfx("good");
        return;
      }
      eaten++;
      spawn();
    }
    drop();
    gates();
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    glow = Math.max(0, glow - dt);
    fast = Math.max(0, fast - dt);
    gates();
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) start();
      return;
    }
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (zone === 3) {
          c.finish(true);
          return;
        }
        zone++;
        eaten = 0;
        start();
      }
      return;
    }
    if (ready) return;
    elapsed += dt;
    if (elapsed >= tempo()) {
      elapsed -= tempo();
      advance();
    }
  }
  // Replan after each step. Compare escape space as well as distance to fruit.
  function solve() {
    if (dead || clear || turns.length || c.over) return;
    let best = -Infinity,
      choice = heading;
    for (let d = 0; d < 4; d++) {
      const n = travel(body[0], d);
      if (n < 0 || rocks.has(n) || bites(body, n, n === food || extra > 0))
        continue;
      const seen = new Set([
        ...body.slice(0, n === food ? body.length : -1),
        ...rocks,
        ...spots.filter((i) => i !== target()),
        n,
      ]);
      const path = [n],
        dist = [0];
      let length = 999;
      for (let i = 0; i < path.length; i++) {
        if (path[i] === target()) length = dist[i];
        for (let j = 0; j < 4; j++) {
          const b = travel(path[i], j);
          if (b < 0 || seen.has(b)) continue;
          seen.add(b);
          path.push(b);
          dist.push(dist[i] + 1);
        }
      }
      const rank =
        Math.min(path.length, 34) * 50 -
        length -
        (spots.includes(n) && n !== target() ? 1200 : 0) +
        (d === heading ? 0.2 : 0);
      if (rank > best) {
        best = rank;
        choice = d;
      }
    }
    turn(choice);
  }
  function draw(g: G) {
    g.fillStyle = "#112c30";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    msg(g, "◆ " + zone + " / 3", 95, 172);
    msg(g, String(score).padStart(6, "0"), 190, 172, 18, "#fdd971");
    msg(g, "● " + eaten + " / " + quota(), 613, 172, 26, "#ff937b");
    for (let i = 0; i < 144; i++) {
      const x = X(i),
        y = Y(i);
      g.fillStyle = (row(i) + i) % 2 ? "#07122559" : "#08152d8a";
      g.fillRect(x - 28, y - 28, 56, 56);
      if (rocks.has(i)) {
        slab(g, x - 27, y - 26, 54, 54, tone(c, 3), 8);
        slab(g, x - 26, y - 26, 52, 43, "#748384", 8);
        line(g, x - 18, y - 18, x + 14, y - 18, "#b9c8b9", 5);
      }
    }
    if (zone === 3)
      for (let i = 0; i < 8; i++)
        msg(g, "🍂", X((i * 33 + moves) % 144), Y((i * 33 + moves) % 144));
    for (const a of [60, 71]) {
      const u = X(a),
        v = Y(a),
        rim = open ? "#6bffd9" : "#ce955b";
      slab(g, u - 27, v - 28, 54, 56, rim, 13);
      slab(g, u - 22, v - 22, 44, 50, "#0b2941", 13);
      if (!open)
        for (let j = -1; j <= 1; j++)
          line(g, u + 15 * j, v - 18, u + 15 * j, v + 23, "#aa743e", 5);
      msg(
        g,
        open ? (a === 60 ? "←" : "→") : String(threshold()),
        u,
        v,
        26,
        "#fff",
      );
      if (glow > 0) ring(g, u, v, 32 + glow * 13, rim);
    }
    slab(g, 230, 151, 260, 40, "#123739", 11);
    msg(
      g,
      fast
        ? T.fasterP
        : T.gateF + "  " + body.length + "/" + threshold() + (open ? " ✓" : ""),
      360,
      172,
      22,
      open ? "#7affcb" : "#ffe3aa",
    );
    msg(g, "entrada →", X(24) + 28, Y(24), 15);
    msg(g, "← salida", X(108) + 11, Y(108), 15);
    msg(g, "← entrada", X(119) - 10, Y(119), 15);
    msg(g, "salida →", X(35) - 10, Y(35), 15);
    if (egg >= 0) {
      msg(g, "🥚", X(egg), Y(egg));
      msg(g, T.hatchO + " " + birth, X(egg) + 30, Y(egg) - 21, 15);
    }
    if (chili >= 0) msg(g, "🌶️", X(chili), Y(chili));
    for (const a of rival) oval(g, X(a), Y(a), 17, 17, "#c294ff");
    msg(
      g,
      seasons[zone - 1] +
        "  " +
        (heat ? "🌶️ " + heat : mobile ? T.fastO : eaten >= 5 ? T.fasterP : "") +
        "  ·  " +
        stolen +
        " / " +
        molt,
      360,
      866,
      18,
    );
    if (call)
      call.options.forEach((w, i) => {
        const x = X(spots[i]),
          y = Y(spots[i]);
        ring(g, x, y, 26, "#ffd476");
        c.item(g, w, call!.mode, x, y, 54, {
          hl: +(c.hintOn && w === call!.target),
        });
      });
    const x = X(food),
      y = Y(food);
    if (eaten >= quota() && due()) {
      msg(g, "…", x, y, 28);
    } else if (eaten >= quota()) {
      ring(g, x, y, 22, "#ffd461");
      msg(g, "➜", x, y, 24);
    } else {
      oval(
        g,
        x,
        y + 4,
        zone === 2 && fresh > 14 ? 13 : 21,
        zone === 2 && fresh > 14 ? 13 : 20,
        "#ff525a",
      );
      oval(g, x - 7, y - 3, 5, 7, "#ffbfa4");
      oval(g, x + 8, y - 18, 11, 5, "#ace66d");
    }
    for (let i = body.length - 1; i >= 0; i--) {
      const a = body[i],
        b = body[i + 1],
        x = X(a),
        y = Y(a),
        col = dead
          ? "#fa855c"
          : i === 0
            ? slow
              ? "#89e9ff"
              : extra
                ? "#ffa561"
                : "#d9fa76"
            : i % 2
              ? "#50d0a3"
              : "#63e391";
      if (b !== undefined) {
        if (distance(a, b) === 1) line(g, x, y, X(b), Y(b), col, 32);
        else {
          line(g, x, y, a === 60 ? 15 : 705, y, col, 32);
          line(g, X(b), Y(b), b === 60 ? 15 : 705, Y(b), col, 32);
        }
      }
      oval(g, x, y, i ? 20 : 25, i ? 20 : 25, col);
      if (!i)
        for (const s of [-1, 1]) {
          const dx = heading === 0 ? -1 : heading === 3 ? 1 : 0,
            dy = heading === 1 ? -1 : heading === 2 ? 1 : 0;
          oval(
            g,
            x + dx * 10 + s * dy * 11,
            y + dy * 10 + s * dx * 11,
            6,
            6,
            "#0e3436",
          );
        }
    }
    if (ready || dead || clear) {
      slab(g, 204, 441, 312, 77, "#0d2433ec");
      msg(g, dead ? "×" : clear ? "✓" : "←  ↑  ↓  →", 360, 480, 37);
    }
    for (let i = 0; i < 4; i++) {
      glass(
        g,
        6 + 180 * i,
        874,
        168,
        118,
        turns.includes(i) ? "#328c74" : "#26555a",
        19,
      );
      msg(g, "←↑↓→"[i], 90 + i * 180, 932, 56);
    }
  }
  onSurge(c, () => {
    body.length = Math.max(4, body.length - 6);
    slow = 28;
    extra = 0;
  });
  return {
    draw,
    update,
    solve,
    dir(d: Dir) {
      turn(dirs.indexOf(d));
    },
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    down(p: Pt) {
      swipe = p.y < 864;
      sx = p.x;
      sy = p.y;
      if (!swipe) turn(Math.floor(p.x / 180));
    },
    move(p: Pt) {
      if (!swipe || !c.ptr.down) return;
      const dx = p.x - sx,
        dy = p.y - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 36) return;
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 0) : dy > 0 ? 2 : 1);
      sx = p.x;
      sy = p.y;
    },
    up() {
      swipe = false;
    },
    dbg: () => ({
      body,
      call,
      open,
      passes,
      threshold: threshold(),
      score,
      fast,
      rival,
      egg,
      chili,
      molt,
      heat,
      spots,
      extra,
      slow,
      turns,
      heading,
      food,
      zone,
      ready,
      eaten,
      moves,
      high,
      dead,
      clear,
      rocks: [...rocks],
    }),
  };
}
