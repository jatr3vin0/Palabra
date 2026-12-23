import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { line, slab, oval, ring, type G } from "./field";
export const empuja: GameDef = {
  id: "empuja",
  mechanic: "sokoban",
  name: { es: "Empuja la Palabra", en: "Push the Word" },
  icon: "📦",
  theme: "castle",
  goal: 8,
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
  open: boolean;
  m: number;
  b: number[];
  pushes: number;
};
function msg(g: G, t: string, x: number, y: number, size = 24, col = "#fff5d8") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
export function depot(c: GameCtx, radio = false) {
  const remove = controls(c, "empuja", ["↑", "↓"]);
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
  const blocked = (a: number, open = s.open) => walls.has(a) || (!open && a === gate);
  let par = 0,
    medals: string[] = [],
    undos = 0;
  const names = ["mapa", "puente", "carga", "torre", "plumas"];
  function lab(v: State, d: number): State | null {
    if (d === 6) return { ...v, helper: !v.helper, m: v.other!, other: v.m };
    const dest = v.m + delta[d],
      j = v.b.indexOf(dest),
      pull = v.b.indexOf(v.m - delta[d]);
    const stop = (n: number) =>
      walls.has(n) ||
      n === v.other ||
      (n === 18 && !v.b.includes(11)) ||
      (n === 37 && v.b.includes(32)) ||
      (n === 15 && v.crack);
    if (stop(dest) || (v.m === 9 && d === 0) || (dest === 9 && d !== 3)) return null;
    const u = { ...v, b: v.b.slice(), m: dest };
    if (j >= 0) {
      let n = dest + delta[d];
      if (stop(n) || v.b.includes(n) || (j === 0 && v.heavy)) return null;
      if (j === 0) u.heavy = true;
      else if (!stop(n + delta[d]) && !v.b.includes(n + delta[d])) n += delta[d];
      while ([31, 38].includes(n) && !stop(n + delta[d]) && !v.b.includes(n + delta[d])) n += delta[d];
      u.b[j] = n;
      u.pushes++;
    } else if (v.helper && pull === 1) {
      u.b[pull] = v.m;
      u.pushes++;
    }
    if (v.m === 15 || (j >= 0 && dest === 15)) u.crack = true;
    if (dest === 19) {
      if (!v.b.includes(11) || v.other === 29 || u.b.includes(29)) return null;
      u.m = 29;
    }
    u.lit = u.m === 36 || u.other === 36 || u.b.includes(36);
    u.open = u.b.includes(11);
    return u;
  }
  function labPlan() {
    const queue = [{ v: s, path: [] as number[] }],
      seen = new Set<string>();
    for (let i = 0; i < queue.length && i < 8000; i++) {
      const { v, path } = queue[i];
      if (filled(v.b)) return path;
      const key = [v.m, v.other, ...v.b, +!!v.helper, +!!v.crack, +!!v.heavy].join("/");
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
  let fork = 1,
    read = 0,
    loading = 0;
  const dock = (i: number) => 180 + i * 180;
  function dispatch() {
    call = radio && room < 4 && c.progress < Math.floor(((room + 1) * c.goal) / 4) ? c.round(3) : undefined;
    read = call ? 3.2 : 0;
  }
  function deliver() {
    if (!call || read > 0) return;
    const ok = fork === wanted();
    c.answer(ok, dock(fork), 244);
    call = undefined;
    if (ok) {
      loading++;
      par++;
      s.open = true;
      c.fx.burst(X(s.b[(loading - 1) % 2]), Y(s.b[(loading - 1) % 2]), "#82ffd2", 18);
    }
    if (!c.over) dispatch();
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
      if (filled(b)) return path;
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
          if (priority && call && !open && n === pads[0] && j !== wanted()) continue;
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
      loading = 0;
      dispatch();
      if (!call && radio) c.setPrompt({ say: "", sub: "▣ + ▣" });
    }

    const [m, a, b, f, l, key, ...w] =
      room === 4 ? [8, 10, 30, 11, 32, 18, 22, 23, 24, 25, 26] : levels[4 * (level - 1) + room];
    s = { open: room < 4 && loading > 0, other: 40, m, b: [a, b], pushes: 0 };
    pads = [f, l];
    gate = key;
    walls.clear();
    for (const i of w) walls.add(i);
    for (let i = 0; i < 49; i++) if (i < 7 || i > 41 || i % 7 === 0 || i % 7 === 6) walls.add(i);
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
    if (call) {
      if (d === 0 || d === 3) fork = (fork + (d === 0 ? 2 : 1)) % 3;
      else if (d === 2 || d === 6) deliver();
      return;
    }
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
      if (filled(s.b)) {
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

      c.sfx("pop");
      if (filled(s.b)) {
        clear = 1.3;
        c.sfx("good");
        c.fx.burst(X(end), Y(end), "#fcd65c", 16);
      } else if (!plan()) {
        stuck = true;
        c.sfx("bad");
      }
    } else c.sfx("tick");
  }
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i >= 0) {
      fork = i;
      deliver();
    }
  });
  function update(dt: number) {
    dt *= c.speed;
    clock = Math.max(0, clock - dt);
    pace -= dt;
    if (read > 0) read = reading(c, read - dt);
    if (clear && !c.over) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (history.length <= par) {
          medals.push(names[room]);
          c.extraCoins++;
        }
        if (!undos) c.extraCoins++;
        if (off === 0) c.extraCoins++;
        if (room === 4) c.finish(c.progress >= c.goal);
        else {
          room++;
          load();
        }
      }
    }
  }
  function solve() {
    if (clear || pace > 0 || c.over) return;
    if (call) {
      if (!read) press(fork === wanted() ? 2 : 3);
      pace = 0.3;
      return;
    }
    const path = plan();
    if (!path) press(4);
    else if (path.length) press(path[0]);
    pace = 0.52;
  }

  function draw(g: G) {
    g.fillStyle = "#172437";
    g.fillRect(0, 0, 720, 1000);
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
        if (i === gate) for (let dx = -29; dx <= 30; dx += 19) line(g, x + dx, y - 31, x + dx, y + 26, "#152c3e", 10);
      } else {
        slab(g, x - 46, y - 46, 92, 92, "#be9d77", 2);
        slab(g, x - 44, y - 44, 88, 88, "#e5c59a", 3);
        if (pads.includes(i)) {
          ring(g, x, y, 37, "#147f7b");
          msg(g, call && pads[0] === i ? "★" : "●", x, y, 49, call && pads[0] === i ? "#ae5417" : "#147f7b");
        }
      }
    }
    if (room === 4) {
      if (!s.lit) slab(g, 129, 574, 461, 180, "#1315268f");
      for (const [i, w] of Object.entries({
        9: "solo ida →",
        11: "abre",
        15: s.crack ? "✕" : "frágil",
        18: s.open ? "✓" : "🔒",
        19: "entrada",
        29: "salida",
        31: "hielo",
        32: "cierra",
        36: "enciende",
        37: s.b.includes(32) ? "🔒" : "↑",
        38: "hielo",
      }))
        msg(g, w, X(+i), Y(+i) + 20, 16, "#122538");
      msg(g, s.helper ? "👷" : "🧑‍🔧", X(s.other!), Y(s.other!), 34);
      slab(g, 245, 753, 230, 72, "#216775");
      msg(g, "↔", 360, 789, 30);
    }
    s.b.forEach((a, j) => {
      const x = X(a),
        y = Y(a),
        on = pads.includes(a);
      slab(g, x - 43, y - 42, 86, 86, on ? "#156855" : "#875235", 10);
      slab(g, x - 39, y - 39, 78, 74, on ? "#50cc97" : "#ef9548", 8);
      for (const k of [-1, 1]) line(g, x - 31, y - 30 * k, x + 31, y + 30 * k, on ? "#72edb6" : "#ffc06b", 11);
      msg(g, room === 4 ? (j ? "🪶" : "▥") : on ? "✓" : j < loading ? "⚡" : "", x, y, 31, "#553427");
    });
    const k = clock / 0.12,
      x = X(s.m) * (1 - k) + X(last) * k,
      y = Y(s.m) * (1 - k) + Y(last) * k;
    oval(g, x, y + 22, 33, 16, "#56392255");
    slab(g, x - 25, y - 3, 50, 36, "#315076", 14);
    oval(g, x, y - 9, 24, 23, "#f7b781");
    for (const j of [-1, 1]) oval(g, x + j * 9, y - 7, 4, 5, "#302740");
    oval(g, x, y - 25, 27, 15, "#ffcb51");
    slab(g, x - 32, y - 23, 64, 9, "#da8136", 5);
    if (call) {
      for (let i = 0; i < 3; i++) {
        const x = dock(i),
          w = call.options[i];
        slab(g, x - 56, 190, 112, 104, i === fork ? "#ffcc57" : "#795139", 12);
        c.item(g, w, call.mode, x, 240, 94, { box: 98, hl: +(c.hintOn && w === call.target) });
      }
      msg(g, read ? "▾" : "↓", dock(fork), 302, 37, "#ffed86");
      ring(g, X(s.b[loading % 2]), Y(s.b[loading % 2]), 40, "#ffed86");
    } else if (!clear) {
      msg(g, "↶", 125, 810, 48);
      msg(g, "⟲", 510, 810, 48);
    }
    if (stuck || clear) {
      slab(g, 136, 760, 448, 76, "#122136");
      msg(g, stuck ? "↶" : history.length <= par ? "★ " + names[room] : "✓", 360, 798, 32);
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
      if (call) {
        if (Math.abs(p.y - 240) < 65) {
          fork = Math.max(0, Math.min(2, Math.round((p.x - 180) / 180)));
          deliver();
        }
        return;
      }
      if (p.y > 745 && p.y < 854 && (p.x < 220 || p.x > 475)) press(p.x < 220 ? 4 : 5);
      else if (room === 4 && p.y >= 747 && p.y < 850) press(6);
    },
    destroy: remove,
    next: () => plan()?.[0],
    act() {
      press(call || (room === 4 && !stuck) ? 6 : 4);
    },
    dbg: () => ({
      ...s,
      fork,
      read,
      clock,
      dock: !!call,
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
