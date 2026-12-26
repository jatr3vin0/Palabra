import { stage } from "../stage";
import { art, fill as boxed, floor } from "./paint";
import { surround } from "../stage";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { line, slab, oval, ring, runner, type G } from "./field";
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
  let stood = -1, // the hero: where he stands, which way he went, did he push, when
    step = 0,
    face = 1,
    heavy = false,
    moved = -9;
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
  const yard = Math.min(4, Math.floor((level - 1) / 2));
  const surfaces = ["#e5c59a", "#8ac9be", "#9db6df", "#d5a5cd", "#ecad81"];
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
  // The three magnetic couplers occupy neighbouring tiles. The fourth
  // side stays free, so the player can see a crate or an already lit dock.
  let sockets: number[] = [],
    energy = 0,
    job: number[] = [],
    cable = -1,
    flash = 0,
    stride = 0;
  const quota = () => Math.floor(((room + 1) * c.goal) / 5);
  function dispatch() {
    if (!radio || c.progress >= quota() || c.over || call) return;
    sockets = [0, 1, 2, 3]
      .sort((a, b) => {
        const rank = (d: number) => (s.b.includes(s.m + delta[d]) ? 10 : 0) + ((d + loading + room + yard) % 4);
        return rank(a) - rank(b);
      })
      .slice(0, 3);
    call = c.round(3);
    read = 3.2;
    stride = 0;
    job = [];
  }
  function deliver(i: number) {
    if (!call || i < 0) return;
    cable = s.m + delta[sockets[i]];
    const ok = i === wanted();
    c.answer(ok, X(cable), Y(cable));
    call = undefined;
    flash = 0.75;
    fork = i;
    if (!ok) {
      energy = 0;
      c.fx.burst(X(cable), Y(cable), "#ff6035", 28);
      dispatch();
      return;
    }
    projected = undefined;
    energy = 1;
    loading++;
    par++;
    if (room < 4 && !s.open) {
      s.open = true;
      c.sfx("flip", { vol: 0.55 });
    } else c.sfx("power", { vol: 0.48 });
    if (c.progress >= quota()) c.setPrompt({ say: "", sub: "▣ + ▣" });
    c.fx.burst(X(s.m), Y(s.m), "#61fff2", 24);
    if (filled(s.b)) finishRoom();
  }
  function finishRoom() {
    if (c.progress < quota() && radio) {
      dispatch();
      return;
    }
    clear = 1.3;
    c.sfx("bell", { vol: 0.62 });
    for (const dock of pads) c.fx.burst(X(dock), Y(dock), "#fcd65c", 30);

  }
  function afterMove(push: boolean) {
    if (push) {
      energy = 0;
      const previous = history[history.length - 1];
      if (s.b.some((a, j) => a !== previous.b[j] && pads.includes(a))) c.sfx("stamp", { vol: 0.62 });
    }
    if (filled(s.b)) {
      finishRoom();
      return;
    }
    if (!plan()) {
      stuck = true;
      job = [];
      c.sfx("brake");
      return;
    }
    if (push || ++stride >= 3) dispatch();
  }
  function filled(b: number[]) {
    return b.every((a) => pads.includes(a));
  }
  // Flood walkable cells. Each branch is one accessible push, never a pull.
  function plan(priority = false, origin = s) {
    if (room === 4) return labPlan();
    const q = [{ ...origin, path: [] as number[] }],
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
      if (c.progress >= quota() && radio) c.setPrompt({ say: "", sub: "▣ + ▣" });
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
    energy = 0;
    flash = 0;
    job = [];
    stride = 0;
    dispatch();
    par = (plan(true) ?? plan() ?? []).length + 3;
    if (!retry) undos = 0;
    clock = 0;
  }
  load();
  // Simulate the charged slide before committing it so the guide and
  // actual landing agree even on boards that require temporary storage.
  let projected: State | undefined;
  const stops = new Int8Array(4);
  function land(d: number) {
    if (projected === s) return stops[d];
    projected = s;
    stops.fill(-1);
    for (let i = 0; i < 4; i++) {
      const tile = s.m + delta[i],
        j = s.b.indexOf(tile);
      if (j < 0) continue;
      let dest = tile + delta[i];
      if (blocked(dest) || s.b.includes(dest)) continue;
      const future = { ...s, m: tile, b: s.b.slice() };
      future.b[j] = dest;
      for (const dir of plan(false, future) ?? []) {
        const next = dest + delta[i];
        if (dir !== i || pads.includes(dest) || blocked(next) || s.b.includes(next)) break;
        dest = next;
      }
      stops[i] = dest;
    }
    return stops[d];
  }
  const steps = ["stepwood", "stepstone", "stepdirt", "stepgrass", "stepsnow"] as const;
  let footAt = 0, bumpAt = 0;
  function foot() {
    if (performance.now() < footAt) return;
    footAt = performance.now() + 135;
    c.sfx(steps[(yard + room) % 5], { vol: 0.51, pan: (X(s.m) - 360) / 460 });
  }
  function bump() {
    if (performance.now() < bumpAt) return;
    bumpAt = performance.now() + 220;
    c.sfx("tick", { vol: 0.42 });
  }
  function press(d: number) {
    if (clear || c.over) return;
    if (call) {
      const index = sockets.indexOf(d);
      if (index < 0) {
        bump();
        return;
      }
      deliver(index);
      return;
    }
    if (d === 5) {
      c.sfx("ratchet");
      load(true);
      return;
    }
    if (d === 4) {
      if (history.length) {
        undos++;
        s = history.pop()!;
        if (room < 4 && loading) s.open = true;
        projected = undefined;
        last = s.m;
        clock = 0;
        stuck = !plan();
        c.sfx("servo");
      } else bump();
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
      if (d === 6) {
        c.sfx("lever");
        if (radio) c.say(T.switchD);
      } else {
        const prev = history[history.length - 1];
        if (u.crack && !prev.crack) c.sfx("shatter");
        else if (u.open && !prev.open) c.sfx("gate");
        else if (u.lit && !prev.lit) c.sfx("switch");
        else if (u.m === 29 && prev.m + delta[d] === 19) c.sfx("warp");
        else if (u.pushes > prev.pushes) c.sfx("drag", { vol: 0.55 });
        else foot();
      }
      afterMove(u.pushes > history[history.length - 1].pushes);
      return;
    }
    if (stuck || d < 0 || d > 3) return;
    const n = s.m + delta[d],
      j = s.b.indexOf(n),
      end = n + delta[d];
    if (blocked(n) || (j >= 0 && (blocked(end) || s.b.includes(end)))) {
      bump();
      c.fx.burst(X(n), Y(n), "#ff6635", 12);
      job = [];
      return;
    }
    const destination = j >= 0 && energy ? land(d) : end;
    history.push(s);
    last = s.m;
    clock = 0.12;
    s = { open: s.open, m: n, b: s.b.slice(), pushes: s.pushes };
    if (j >= 0) {
      if (pads.includes(n)) off++;
      s.b[j] = end;
      s.pushes++;
      if (energy) {
        while (s.b[j] !== destination && destination >= 0) {
          s.m = s.b[j];
          s.b[j] += delta[d];
          s.pushes++;
        }
        c.sfx("jump", { vol: 0.56 });
        c.fx.burst(X(s.b[j]), Y(s.b[j]), "#66fff7", 20);
      } else c.sfx("pop", { vol: 0.6 });
    } else foot();
    afterMove(j >= 0);
  }
  navigate(
    c,
    () => {},
    (word) => {
      const i = call?.options.indexOf(word) ?? -1;
      if (i >= 0) {
        read = reading(c, 0);
        deliver(i);
      }
    },
  );
  // Route taps through open floor only. A crate tap while adjacent
  // requests a single push. Other cargo is never moved by pathfinding.
  function route(dest: number) {
    // A painted landing arrow is an action, not a request to walk
    // around the crate and stand on the pad.
    if (room < 4 && energy && !stuck) {
      for (let d = 0; d < 4; d++) if (land(d) === dest) {
        press(d);
        return;
      }
    }
    if (room === 4) {
      if (dest === s.other) press(6);
      else if (delta.includes(dest - s.m)) press(delta.indexOf(dest - s.m));
      return;
    }
    const cells = [s.m],
      paths = new Map<number, number[]>([[s.m, []]]);
    for (const a of cells)
      for (let d = 0; d < 4; d++) {
        const b = a + delta[d];
        if (blocked(b) || paths.has(b)) continue;
        const path = [...paths.get(a)!, d];
        if (b === dest) {
          if (s.b.includes(b) && path.length > 1) path.pop();
          job = path;
          return;
        }
        if (!s.b.includes(b)) {
          cells.push(b);
          paths.set(b, path);
        }
      }
    bump();
  }
  function update(dt: number) {
    dt *= c.speed;
    clock = Math.max(0, clock - dt);
    pace -= dt;
    flash = Math.max(0, flash - dt);
    if (!call && !clock && !stuck && !clear && job.length) press(job.shift()!);
    if (read > 0) read = reading(c, read - dt);
    if (clear && !c.over) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (history.length <= par) {
          c.sfx("coins", { vol: 0.54 });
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
      if (!read) press(sockets[wanted()]);
      pace = 0.3;
      return;
    }
    const path = plan();
    if (!path) press(4);
    else if (path.length) press(path[0]);
    pace = 0.52;
  }

  const star = (g: G, x: number, y: number) => art(g, "plate", x, y, 88);
  function draw(g: G) {
    if (!floor(g, "dungeon", stage.l, stage.t, stage.r - stage.l, stage.b - stage.t, { size: 360, dim: 0.45 })) { g.fillStyle = "#172437"; g.fillRect(0, 0, 720, 1000); }
    const painted = floor(g, ["wood", "castle", "desert", "meadow", "snow"][(yard + room) % 5], X(0), Y(0), 552, 552, { size: 330 });
    const wall = (x: number, y: number) => boxed(g, "stoneblock", x - 47, y - 50, 94, 98);
    msg(g, "▣ " + (room + 1) + " / 5", 119, 180);
    msg(g, "→ " + history.length + " / " + par, 360, 180);
    msg(g, "▤ " + s.pushes, 594, 180);
    surround(g, X(0), X(6), 92, Y(0), Y(48), 92, (x, y) => {
      if (wall(x, y)) return;
      slab(g, x - 45, y - 44, 90, 90, "#1d3046", 8);
      slab(g, x - 45, y - 45, 90, 78, "#536579", 8);
    }, 0.55);
    for (let i = 0; i < 49; i++) {
      const x = X(i),
        y = Y(i);
      if (blocked(i)) {
        if (!wall(x, y)) {
        slab(g, x - 45, y - 44, 90, 90, "#1d3046", 8);
        slab(g, x - 45, y - 45, 90, 78, "#536579", 8);
        line(g, x - 34, y - 36, x + 31, y - 36, "#748499", 6);
        }
        if (i === gate && !art(g, "grate", x, y, 88)) for (let dx = -29; dx <= 30; dx += 19) line(g, x + dx, y - 31, x + dx, y + 26, "#152c3e", 10);
      } else {
        if (painted) { if (i % 2) slab(g, x - 46, y - 46, 92, 92, "#0000001a", 0); }
        else {
        slab(g, x - 46, y - 46, 92, 92, "#be9d77", 2);
        slab(g, x - 44, y - 44, 88, 88, surfaces[(yard + room) % 5], 3);
        }
        if (pads.includes(i) && !(!call && star(g, x, y))) {
          ring(g, x, y, 37, "#147f7b");
          msg(g, call && pads[0] === i ? "★" : "●", x, y, 49, call && pads[0] === i ? "#ae5417" : "#147f7b");
        }
      }
    }
    if (room === 4) {
      if (!s.lit) slab(g, 129, 574, 461, 180, "#1315268f");
      for (const [i, w] of Object.entries({
        9: "→",
        11: "🔓",
        15: s.crack ? "✕" : "⚠",
        18: s.open ? "✓" : "🔒",
        19: "↘",
        29: "↖",
        31: "❄",
        32: "🔒",
        36: "☀",
        37: s.b.includes(32) ? "🔒" : "↑",
        38: "❄",
      }))
        msg(g, w, X(+i), Y(+i) + 9, 30, "#122538");
      msg(g, s.helper ? "👷" : "🧑‍🔧", X(s.other!), Y(s.other!), 34);
      slab(g, 245, 753, 230, 72, "#216775");
      msg(g, "↔", 360, 789, 30);
    }
    if (energy && !call && room < 4 && !clear) {
      for (let d = 0; d < 4; d++) {
        const dest = land(d);
        if (dest < 0) continue;
        const box = s.m + delta[d];
        line(g, X(box), Y(box), X(dest), Y(dest), "#167f83", 8);
        ring(g, X(dest), Y(dest), 31 + 3 * Math.sin(c.t * 6), "#008f7f");
        msg(g, ["←", "↑", "↓", "→"][d], X(dest), Y(dest), 43, "#09465b");
      }
    }
    s.b.forEach((a, j) => {
      const before = history[history.length - 1]?.b[j] ?? a;
      const slide = Math.pow(clock / 0.12, 2);
      const x = X(a) + (X(before) - X(a)) * slide,
        y = Y(a) + (Y(before) - Y(a)) * slide,
        on = pads.includes(a);
      if (art(g, "crate", x, y, 94)) { if (on) ring(g, x, y, 44, "#5dffb0"); }
      else {
      slab(g, x - 43, y - 42, 86, 86, on ? "#156855" : "#875235", 10);
      slab(g, x - 39, y - 39, 78, 74, on ? "#50cc97" : "#ef9548", 8);
      for (const k of [-1, 1]) line(g, x - 31, y - 30 * k, x + 31, y + 30 * k, on ? "#72edb6" : "#ffc06b", 11);
      }
      msg(g, room === 4 ? (j ? "🪶" : "▥") : on ? "✓" : energy ? "⚡" : "", x, y, 31, "#553427");
    });
    const k = clock / 0.12,
      x = X(s.m) * (1 - k) + X(last) * k,
      y = Y(s.m) * (1 - k) + Y(last) * k;
    oval(g, x, y + 22, 33, 16, "#56392255");
    if (s.m !== stood) {
      step = s.m - stood;
      if (step === 1 || step === -1) face = step;
      heavy = !!history.length && history[history.length - 1].pushes < s.pushes;
      stood = s.m;
      moved = c.t;
    }
    if (c.held("left")) face = -1; else if (c.held("right")) face = 1; // (also in front of a wall)
    const go = c.t - moved < 0.26;
    // He looks where he goes: his back when he goes up, his face when he comes down, and he leans into a crate.
    const up = step < -1,
      down = step > 1,
      frame = Math.floor(c.t * 9) % 4;
    runner(g, x, y + 32, 0, "empuja", {
      size: 0.88,
      face,
      pose: !go ? { view: "side", f: 8 } : up ? { view: "rear", f: [0, 6, 3, 1][frame] } : down ? { view: "front", f: [0, 1, 3, 4][frame] } : heavy ? { view: "act", f: 6 } : { view: "side", f: [0, 2, 3, 6][frame] },
    });
    if (flash > 0 && cable >= 0) {
      g.save();
      g.globalAlpha = flash / 0.75;
      line(
        g,
        X(cable),
        Y(cable),
        x + (X(cable) - x) * 0.42,
        y + (Y(cable) - y) * 0.42,
        energy ? "#55fff9" : "#ff5a40",
        11,
      );
      if (energy) ring(g, x, y, 43, "#77fff8");
      g.restore();
    }
    if (call) {
      for (let i = 0; i < 3; i++) {
        const cell = s.m + delta[sockets[i]],
          w = call.options[i],
          u = X(cell),
          v = Y(cell) + (sockets[i] === 1 ? -18 : 0);
        line(g, x + (u - x) * 0.42, y + (v - y) * 0.42, u, v, "#215d63", 7);
        ring(g, u, v, 50 + Math.sin(c.t * 5) * 2, "#58fff1");
        c.item(g, w, call.mode, u, v, 86, { box: 88, hl: +(c.hintOn && w === call.target) });
      }
    } else if (!clear) {
      for (const px of [124, 514]) {
        slab(g, px - 57, 760, 114, 90, stuck && px === 124 ? "#da6138" : "#285776", 17);
        msg(g, px === 124 ? "↶" : "⟲", px, 801, 64);
      }
      if (room !== 4) msg(g, stuck ? "←" : "▣ ➜ ◎", 320, 807, 38);
    }
    if (clear) msg(g, history.length <= par ? "★ ★ ★" : "✓", 360, 803, 43);
  }
  onSurge(c, () => {
    par += 5;
  });
  return {
    update,
    draw,
    solve,
    dir(d: Dir) {
      job = [];
      press(dirs.indexOf(d));
    },
    down(p: Pt) {
      if (call || clear) return;
      job = [];
      if (p.y < 745) {
        const col = Math.round((p.x - 84) / 92),
          row = Math.round((p.y - 252) / 92);
        if (col >= 1 && col <= 5 && row >= 1 && row <= 5) route(row * 7 + col);
        return;
      }
      if (p.y > 745 && p.y < 854 && (p.x < 220 || p.x > 475)) press(p.x < 220 ? 4 : 5);
      else if (room === 4 && p.y >= 747 && p.y < 850) press(6);
    },
    destroy: remove,
    next: () => plan()?.[0],
    act() {
      if (call) {
        bump();
        return;
      }
      job = [];
      press(room === 4 && !stuck ? 6 : 4);
    },
    dbg: () => ({
      ...s,
      sockets,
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
