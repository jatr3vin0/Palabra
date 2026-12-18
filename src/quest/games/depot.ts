import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { glass, line, slab, oval, ring, type G } from "./field";
export const empuja: GameDef = {
  id: "empuja",
  mechanic: "sokoban",
  name: { es: "Empuja la Palabra", en: "Push the Word" },
  icon: "📦",
  theme: "castle",
  goal: 2,
  howto: {
    es: "Cubre ambas bases. La caja nombrada abre el atajo desde la estrella.",
    en: "Cover both pads. The named crate on the star opens a shortcut.",
  },
  make: (c) => guided(c, "empuja", () => depot(c, true)),
};
// Player, crates, pads, shutter and walls. Every third room tests temporary storage.
const levels: number[][] = [
  [8, 17, 23, 19, 37, 9, 11, 22, 39],
  [9, 24, 16, 19, 23, 38, 29, 32],
  [8, 25, 30, 16, 23, 33, 9, 18, 22, 40],
  [10, 18, 30, 38, 16, 32, 9, 25, 36],
  [15, 23, 30, 32, 9, 11, 38, 39, 40],
  [17, 23, 31, 29, 15, 36, 11, 18, 19, 24],
  [9, 17, 25, 33, 25, 30, 22, 26, 40],
  [10, 30, 18, 12, 25, 24, 15, 33],
  [19, 17, 31, 10, 22, 8, 11, 12, 18, 30],
  [19, 24, 32, 25, 23, 10, 8, 11, 12, 22, 39],
  [10, 17, 31, 22, 31, 33, 9, 11, 25],
  [11, 16, 31, 22, 10, 36, 12, 39],
  [22, 24, 16, 17, 29, 8, 30, 32, 33],
  [15, 24, 32, 39, 36, 9, 19, 22],
  [10, 24, 23, 25, 23, 26, 16, 19, 38],
  [19, 30, 16, 38, 29, 25, 39, 40],
  [19, 30, 25, 38, 40, 12, 17, 32, 37],
  [19, 32, 17, 24, 8, 40, 15, 25],
  [18, 25, 31, 10, 17, 32, 8, 9, 15, 36],
  [26, 23, 25, 39, 8, 11, 10, 17],
  [26, 32, 16, 11, 40, 25, 29, 39],
  [32, 16, 18, 12, 11, 36, 8, 25],
  [19, 17, 25, 15, 16, 10, 22, 29, 39],
  [8, 16, 24, 39, 11, 18, 19, 30],
  [36, 25, 23, 22, 11, 29, 19, 24],
  [36, 32, 24, 38, 9, 12, 16, 40],
  [31, 25, 24, 29, 24, 15, 9, 32],
  [9, 17, 31, 32, 36, 39, 11, 19, 26, 33, 37],
  [37, 23, 17, 8, 15, 24, 11, 36, 40],
  [9, 23, 31, 40, 18, 36, 17, 19],
  [40, 24, 16, 32, 16, 23, 30, 38],
  [16, 18, 23, 40, 25, 33, 12, 26],
  [17, 24, 31, 9, 32, 38, 11, 25],
  [17, 24, 31, 33, 12, 38, 15, 39, 40],
  [10, 25, 24, 32, 24, 39, 12, 18],
  [24, 17, 23, 10, 40, 11, 12, 15, 25, 38],
  [25, 24, 31, 37, 8, 9, 11, 19],
  [26, 25, 24, 17, 32, 15, 16, 19, 30, 40],
  [26, 16, 17, 33, 17, 15, 8, 25, 32, 39],
  [12, 25, 31, 23, 8, 33, 17, 38],
];
const dirs: Dir[] = ["left", "up", "down", "right"],
  delta = [-1, -7, 7, 1];
const X = (a: number) => 84 + 92 * (a % 7),
  Y = (a: number) => 252 + 92 * Math.floor(a / 7);
type State = {
  helper?: boolean;
  other?: number;
  heavy?: boolean;
  crack?: boolean;
  lit?: boolean;
  transit?: boolean;
  open: boolean;
  m: number;
  b: number[];
  pushes: number;
};
function msg(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 24,
  col = "#fff5d8",
) {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
export function depot(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  let room = 0,
    s: State,
    pads: number[] = [],
    gate = 0,
    stuck = false,
    clear = 0,
    off = 0,
    clock = 0,
    pace = 0,
    last = 0;
  const walls = new Set<number>(),
    history: State[] = [];
  let call: Round | undefined,
    paid = false,
    miss = false;
  const wanted = () => (call ? call.options.indexOf(call.target) : -1);
  const blocked = (a: number, open = s.open) =>
    walls.has(a) || (!open && a === gate);
  let par = 0,
    medals: string[] = [],
    undos = 0;
  const names = ["mapa", "puente", "carga", "torre", "plumas"];
  const weight = (v: State, n: number) =>
    v.m === n || v.other === n || v.b.includes(n);
  const arrow = (a: number, b: number) =>
    !(a === 9 || b === 9 || a === 31 || b === 31) || b === a + 1;
  const complete = (v: State) =>
    filled(v.b) && v.lit && v.transit && (v.helper ? v.m : v.other) === 36;
  function lab(v: State, d: number): State | null {
    if (d === 6) return { ...v, helper: !v.helper, m: v.other!, other: v.m };
    const dest = v.m + delta[d],
      j = v.b.indexOf(dest),
      pull = v.b.indexOf(v.m - delta[d]);
    const stop = (n: number) =>
      walls.has(n) ||
      n === v.other ||
      (n === 18 && !weight(v, 11)) ||
      (n === 37 && weight(v, 32)) ||
      (n === 15 && v.crack);
    if (stop(dest) || !arrow(v.m, dest)) return null;
    const u = { ...v, b: v.b.slice(), m: dest };
    if (j >= 0) {
      let n = dest + delta[d];
      const canSlide = (x: number, y: number) =>
        !stop(y) && y !== 19 && !v.b.includes(y) && arrow(x, y);
      if (!canSlide(dest, n) || (j === 0 && v.heavy)) return null;
      if (j === 0) u.heavy = true;
      else if (canSlide(n, n + delta[d])) n += delta[d];
      while ([31, 38].includes(n) && canSlide(n, n + delta[d])) n += delta[d];
      u.b[j] = n;
      u.pushes++;
    } else if (v.helper && pull === 1) {
      if (!arrow(v.b[pull], v.m)) return null;
      u.b[pull] = v.m;
      u.pushes++;
    }
    if (v.m === 15 || (j >= 0 && dest === 15)) u.crack = true;
    if (dest === 19) {
      if (!weight(u, 11) || v.other === 29 || u.b.includes(29)) return null;
      u.transit = true;
      u.m = 29;
    }
    u.lit = u.m === 36 || u.other === 36 || u.b.includes(36);
    u.open = weight(u, 11);
    if ((!u.open && weight(u, 18)) || (weight(u, 32) && weight(u, 37)))
      return null;
    return u;
  }
  // Reuse checked suffixes when following a route or undoing a move.
  const solutions = new Map<string, number[]>();
  const keyOf = (v: State) =>
    [
      v.m,
      v.other,
      ...v.b,
      +!!v.helper,
      +!!v.crack,
      +!!v.heavy,
      +!!v.transit,
    ].join("/");
  function labPlan() {
    const known = solutions.get(keyOf(s));
    if (known) return known;
    const queue = [{ v: s, path: [] as number[] }],
      seen = new Set<string>();
    for (let i = 0; i < queue.length && i < 8000; i++) {
      const { v, path } = queue[i];
      if (complete(v)) {
        let state = s;
        for (let j = 0; j < path.length; j++) {
          solutions.set(keyOf(state), path.slice(j));
          state = lab(state, path[j])!;
        }
        return path;
      }
      const key = keyOf(v);
      if (seen.has(key)) continue;
      seen.add(key);
      if (v.heavy && v.b[0] !== 11) continue;
      for (const d of [3, 2, 1, 0, 6]) {
        const u = lab(v, d);
        if (u) queue.push({ v: u, path: [...path, d] });
      }
    }
    return null;
  }
  function deliver(j: number) {
    if (!call || s.open) return;
    const ok = j === wanted(),
      w = call.target;
    s.open = ok;
    if (paid) return;
    if (ok) paid = true;
    else miss = true;
    c.answer(ok, X(gate), Y(gate), undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (!ok) {
      c.fx.burst(X(pads[0]), Y(pads[0]), "#ff5837", 19);
      c.say(w.es);
    }
    if (ok) par += 3;
    if (ok) c.fx.burst(X(gate), Y(gate), "#82ffd2", 14);
  }
  function filled(b: number[]) {
    return b.every((a) => pads.includes(a));
  }
  // Flood walkable cells. Each branch is one accessible push, never a pull.
  function plan(priority = false) {
    if (room === 4) return labPlan();
    const q = [{ ...s, path: [] as number[] }],
      seen = new Set<string>();
    for (let i = 0; i < q.length; i++) {
      const { m, b, path, pushes, open } = q[i];
      if (filled(b) && (!call || open)) return path;
      const cells = [m],
        walk = new Map<number, number[]>([[m, []]]);
      let low = m;
      for (const a of cells)
        for (let d = 0; d < 4; d++) {
          const n = a + delta[d];
          if (!blocked(n, open) && !b.includes(n) && !walk.has(n)) {
            cells.push(n);
            walk.set(n, [...walk.get(a)!, d]);
            low = Math.min(low, n);
          }
        }
      const id = [low, ...b, +open].join("/");
      if (seen.has(id)) continue;
      seen.add(id);
      for (let j = 0; j < b.length; j++)
        for (let d = 0; d < 4; d++) {
          const a = b[j],
            n = a + delta[d],
            steps = walk.get(a - delta[d]);
          if (!steps || blocked(n, open) || b.includes(n)) continue;
          if (
            (priority || !paid) &&
            call &&
            !open &&
            n === pads[0] &&
            j !== wanted()
          )
            continue;
          const next = b.slice();
          next[j] = n;
          q.push({
            open: open || (j === wanted() && n === pads[0]),
            m: a,
            b: next,
            path: [...path, ...steps, d],
            pushes: pushes + 1,
          });
        }
    }
    return null;
  }
  function load(retry = false) {
    if (!retry) {
      miss = paid = false;
      call =
        radio && room < 4 && (c.goal === 4 || room % 2 === 0)
          ? c.round(2)
          : undefined;
      if (!call && radio) c.setPrompt({ say: "", sub: "▣ + ▣" });
    }
    if (room === 4 && radio) c.say(T.plumeD);
    else if (retry && call && !paid) c.say(call.target.es);
    const [m, a, b, f, l, key, ...w] =
      room === 4
        ? [8, 10, 30, 11, 32, 18, 22, 23, 24, 25, 26]
        : levels[4 * (level - 1) + room];
    s = { open: false, other: 40, m, b: [a, b], pushes: 0 };
    pads = [f, l];
    gate = key;
    walls.clear();
    for (const i of w) walls.add(i);
    for (let i = 0; i < 49; i++)
      if (i < 7 || i > 41 || i % 7 === 0 || i % 7 === 6) walls.add(i);
    history.length = 0;
    stuck = false;
    clear = 0;
    pace = 0.45;
    last = m;
    if (room === 4) call = undefined;
    par = (plan(true) ?? plan() ?? []).length + 3;
    if (!retry) undos = 0;
    clock = 0;
  }
  load();
  function press(d: number) {
    if (clear || c.over) return;
    if (d === 5) {
      load(true);
      return;
    }
    if (d === 4) {
      if (history.length) {
        undos++;
        s = history.pop()!;
        last = s.m;
        clock = 0;
        stuck = !plan();
        c.sfx("flip");
      }
      return;
    }
    if (room === 4) {
      if (stuck || (d > 3 && d !== 6)) return;
      const u = lab(s, d);
      if (!u) {
        c.sfx("bad");
        return;
      }
      history.push(s);
      last = s.m;
      s = u;
      clock = 0.12;
      if (d === 6 && radio) c.say(T.switchD);
      if (complete(s)) {
        clear = 1.3;
        c.sfx("good");
      } else stuck = !plan();
      return;
    }
    if (stuck || d < 0 || d > 3) return;
    const n = s.m + delta[d],
      j = s.b.indexOf(n),
      end = n + delta[d];
    if (blocked(n) || (j >= 0 && (blocked(end) || s.b.includes(end)))) return;
    history.push(s);
    last = s.m;
    clock = 0.12;
    s = { open: s.open, m: n, b: s.b.slice(), pushes: s.pushes };
    if (j >= 0) {
      if (pads.includes(n)) off++;
      s.b[j] = end;
      s.pushes++;
      if (end === pads[0]) {
        deliver(j);
        if (call && !s.open && !paid) {
          // Reject the wrong push. Leave both pads and the named order playable.
          s = history.pop()!;
          last = s.m;
          clock = 0;
          return;
        }
      }
      c.sfx("pop");
      if (filled(s.b) && (!call || paid)) {
        clear = 1.3;
        c.sfx("good");
        c.fx.burst(X(end), Y(end), "#fcd65c", 16);
      } else if (!plan()) {
        stuck = true;
        c.sfx("bad");
      }
    } else c.sfx("tick");
  }
  function update(dt: number) {
    dt *= c.speed;
    clock = Math.max(0, clock - dt);
    pace -= dt;
    if (clear && !c.over) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (history.length <= par) {
          medals.push(names[room]);
          c.extraCoins++;
        }
        if (!undos) c.extraCoins++;
        if (off === 0) c.extraCoins++;
        if (room === 4) c.finish(true);
        else {
          room++;
          load();
        }
      }
    }
  }
  function solve() {
    if (clear || pace > 0 || c.over) return;
    const path = plan(true) ?? plan();
    if (!path) press(4);
    else if (path.length) press(path[0]);
    pace = 0.52;
  }

  function draw(g: G) {
    g.fillStyle = "#172437";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    msg(g, "▣ " + (room + 1) + " / 5", 119, 180);
    msg(g, "→ " + history.length + " / " + par, 360, 180);
    msg(g, "▤ " + s.pushes, 594, 180);
    for (let i = 0; i < 49; i++) {
      const x = X(i),
        y = Y(i);
      if (blocked(i)) {
        slab(g, x - 45, y - 44, 90, 90, "#1d3046", 8);
        slab(g, x - 45, y - 45, 90, 78, "#536579", 8);
        line(g, x - 34, y - 36, x + 31, y - 36, "#748499", 6);
        if (i === gate)
          for (let dx = -29; dx <= 30; dx += 19)
            line(g, x + dx, y - 31, x + dx, y + 26, "#152c3e", 10);
      } else {
        slab(g, x - 46, y - 46, 92, 92, "#be9d77", 2);
        slab(g, x - 44, y - 44, 88, 88, "#e5c59a", 3);
        if (pads.includes(i)) {
          ring(g, x, y, 37, "#147f7b");
          msg(
            g,
            call && pads[0] === i ? "★" : "●",
            x,
            y,
            49,
            call && pads[0] === i ? "#ae5417" : "#147f7b",
          );
        }
      }
    }
    if (room === 4) {
      if (!s.lit) slab(g, 129, 574, 461, 180, "#1315268f");
      for (const [i, w] of Object.entries({
        9: "solo ida →",
        11: "abre",
        15: s.crack ? "✕" : "frágil",
        18: s.open ? "✓" : "×",
        19: "entrada",
        29: "salida",
        31: "hielo →",
        32: "cierra",
        36: "enciende",
        37: weight(s, 32) ? "×" : "↑",
        38: "hielo",
      }))
        msg(g, w, X(+i), Y(+i) + 20, 16, "#122538");
      const ox = X(s.other!),
        oy = Y(s.other!);
      oval(g, ox, oy, 21, 24, "#edb583");
      slab(g, ox - 26, oy - 25, 52, 15, s.helper ? "#ffbb49" : "#41d8cf");
      for (const j of [-1, 1]) oval(g, ox + j * 8, oy, 4, 4, "#182446");
      for (const i of [11, 32, 36])
        ring(g, X(i), Y(i), 39, weight(s, i) ? "#99ff90" : "#e3972e");
      if (weight(s, 32))
        for (let j = -1; j <= 1; j++)
          line(
            g,
            X(37) + j * 21,
            Y(37) - 29,
            X(37) + j * 21,
            Y(37) + 29,
            "#d94835",
            9,
          );
      if (!s.lit) msg(g, "enciende", X(36), Y(36) - 7, 18, "#fff799");
      msg(g, "→", X(31), Y(31) - 8, 32, "#1e4360");
      slab(g, 245, 753, 230, 72, "#216775");
      msg(g, "cambia ↔", 360, 789, 23);
      msg(
        g,
        (s.helper ? s.m : s.other) === 36
          ? "✓ enciende"
          : "Blue worker → enciende",
        360,
        842,
        19,
        "#9dffef",
      );
    }
    s.b.forEach((a, j) => {
      const x = X(a),
        y = Y(a),
        on = pads.includes(a);
      slab(g, x - 43, y - 42, 86, 86, on ? "#156855" : "#875235", 10);
      slab(g, x - 39, y - 39, 78, 74, on ? "#50cc97" : "#ef9548", 8);
      for (const k of [-1, 1])
        line(
          g,
          x - 31,
          y - 30 * k,
          x + 31,
          y + 30 * k,
          on ? "#72edb6" : "#ffc06b",
          11,
        );
      if (call && !s.open) {
        const w = call.options[j];
        c.item(g, w, call.mode, x, y, 67, {
          hl: +((c.hintOn || miss) && w === call.target),
        });
      } else
        msg(
          g,
          room === 4 ? (j ? "plumas" : "libros") : on ? "✓" : String(j + 1),
          x,
          y,
          room === 4 ? 18 : 35,
          "#553427",
        );
    });
    const k = clock / 0.12,
      x = X(s.m) * (1 - k) + X(last) * k,
      y = Y(s.m) * (1 - k) + Y(last) * k;
    oval(g, x, y + 22, 33, 16, "#56392255");
    slab(g, x - 25, y - 3, 50, 36, "#315076", 14);
    oval(g, x, y - 9, 24, 23, "#f7b781");
    for (const j of [-1, 1]) oval(g, x + j * 9, y - 7, 4, 5, "#302740");
    oval(g, x, y - 25, 27, 15, s.helper ? "#3ee1dd" : "#ffcb51");
    slab(g, x - 32, y - 23, 64, 9, "#da8136", 5);
    for (let i = 0; i < 6; i++) {
      glass(
        g,
        3 + 120 * i,
        865,
        114,
        124,
        stuck && i >= 4 ? "#bc503a" : i >= 4 ? "#88503e" : "#315269",
        16,
      );
      msg(g, ["←", "↑", "↓", "→", "↶", "⟲"][i], 60 + i * 120, 920, 48);
    }
    if (stuck || clear) {
      slab(g, 136, 760, 448, 76, "#122136");
      msg(
        g,
        stuck
          ? "LOCKED  ·  ↶  UNDO"
          : history.length <= par
            ? "★ " + names[room]
            : "✓",
        360,
        798,
        32,
      );
    }
  }
  onSurge(c, () => {
    par += 5;
  });
  return {
    update,
    draw,
    solve,
    dir(d: Dir) {
      press(dirs.indexOf(d));
    },
    down(p: Pt) {
      if (room === 4 && p.y >= 747 && p.y < 850) press(6);
      else if (p.y >= 855) press(Math.floor(p.x / 120));
    },
    act() {
      press(4);
    },
    dbg: () => ({
      ...s,
      call,
      walls: [...walls],
      room,
      par,
      medals,
      paid,
      miss,
      wanted: wanted(),
      stuck,
      clear,
      off,
      history: history.length,
      pads,
      gate,
    }),
  };
}
