import { plinth, token } from "./relief";
import { vista } from "./distance";
import { stage } from "../stage";
import { placed } from "../draw";
import { art, fill as boxed, floor } from "./paint";
import { surround } from "../stage";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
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
  [15, 23, 30, 32, 9, 11, 38, 39, 40],
  [9, 17, 25, 33, 25, 30, 22, 26, 40],
  [9, 24, 16, 19, 23, 38, 29, 32],
  [10, 18, 30, 38, 16, 32, 9, 25, 36],
  [19, 17, 25, 15, 16, 10, 22, 29, 39],
  [9, 17, 31, 32, 36, 39, 11, 19, 26, 33, 37],
  [24, 17, 23, 10, 40, 11, 12, 15, 25, 38],
  [19, 17, 31, 10, 22, 8, 11, 12, 18, 30],
  [19, 24, 32, 25, 23, 10, 8, 11, 12, 22, 39],
  [11, 16, 31, 22, 10, 36, 12, 39],
  [37, 23, 17, 8, 15, 24, 11, 36, 40],
  [40, 24, 16, 32, 16, 23, 30, 38],
  [16, 18, 23, 40, 25, 33, 12, 26],
  [26, 32, 16, 11, 40, 25, 29, 39],
  [36, 32, 24, 38, 9, 12, 16, 40],
  [22, 24, 16, 17, 29, 8, 30, 32, 33],
  [15, 24, 32, 39, 36, 9, 19, 22],
  [8, 16, 24, 39, 11, 18, 19, 30],
  [9, 23, 31, 40, 18, 36, 17, 19],
  [17, 24, 31, 9, 32, 38, 11, 25],
  [10, 25, 24, 32, 24, 39, 12, 18],
  [10, 24, 23, 25, 23, 26, 16, 19, 38],
  [19, 30, 16, 38, 29, 25, 39, 40],
  [19, 30, 25, 38, 40, 12, 17, 32, 37],
  [18, 25, 31, 10, 17, 32, 8, 9, 15, 36],
  [8, 25, 30, 16, 23, 33, 9, 18, 22, 40],
  [26, 23, 25, 39, 8, 11, 10, 17],
  [36, 25, 23, 22, 11, 29, 19, 24],
  [31, 25, 24, 29, 24, 15, 9, 32],
  [17, 24, 31, 33, 12, 38, 15, 39, 40],
  [12, 25, 31, 23, 8, 33, 17, 38],
  [17, 23, 31, 29, 15, 36, 11, 18, 19, 24],
  [10, 30, 18, 12, 25, 24, 15, 33],
  [32, 16, 18, 12, 11, 36, 8, 25],
  [19, 32, 17, 24, 8, 40, 15, 25],
  [25, 24, 31, 37, 8, 9, 11, 19],
  [26, 16, 17, 33, 17, 15, 8, 25, 32, 39],
  [10, 17, 31, 22, 31, 33, 9, 11, 25],
  [26, 25, 24, 17, 32, 15, 16, 19, 30, 40],
];
const dirs: Dir[] = ["left", "up", "down", "right"],
  delta = [-1, -7, 7, 1];
const X = (a: number) => 84 + 92 * (a % 7),
  Y = (a: number) => 252 + 92 * Math.floor(a / 7);
type State = {
  charge?: number;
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
    raised=-1,clock = 0,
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
  let offset = 0, previousSlot = -1, previousSide = -1, slotRun = 0, sideRun = 0;
  const socketFor = (i: number) => (i + offset) % sockets.length;
  const wanted = () => (call ? socketFor(call.options.indexOf(call.target)) : -1);
  const blocked = (a: number, open = s.open) => walls.has(a) || (!open && a === gate);
  let par = 0,
    medals: string[] = [],
    undos = 0;
  const yard = level - 1;
  const twin = () => room === 4 && level >= 5;
  const surfacesByYard = ["wood", "meadow", "cave", "desert", "snow", "river", "metal", "roof", "dungeon", "marble"];
  const barriers = ["stoneblock", "hedge", "r-crackwall", "redrock", "ice", "icerock", "slab2", "brick", "bush", "starblock"];
  const port = vista(["waterworks","meadow","mine","desert","snow","lagoon","station","city","ruins","palace"][level-1],"r-dock","barrel");
  const surface = () => (yard + 3 * room) % 10;
  // First four lifts teach lining up, turning, working across a divider,
  // and routing in reverse before the separated platforms appear.
  const lifts = [
    [23, 24, 31, 26, 33, 10, 11, 15, 40],
    [17, 16, 24, 15, 38, 11, 12, 29, 33],
    [24, 17, 31, 10, 38, 22, 18, 30, 26],
    [32, 31, 17, 29, 19, 25, 9, 33, 37],
  ];
  const relay = level >= 8;
  const lowerBox = [30, 31, 30, 32, 31, 32][level - 5];
  const lowerPad = [32, 33, 33, 30, 29, 29][level - 5];
  const ice = level === 7 ? 32 : level === 10 ? 30 : -1;
  const partner = [40, 40, 40, 33, 40, 39][level - 5];
  const upperStart = [8, 15, 16, 8, 15, 17][level - 5];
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
      (n === 37 && v.b.includes(lowerPad)) ||
      (n === 15 && v.crack);
    if (stop(dest) || (v.m === 9 && d === 0) || (dest === 9 && d !== 3)) return null;
    const u = { ...v, b: v.b.slice(), m: dest };
    if (j >= 0) {
      let n = dest + delta[d];
      if (stop(n) || v.b.includes(n) || (j === 0 && v.heavy)) return null;
      if (j === 0) u.heavy = true;
      else if (!stop(n + delta[d]) && !v.b.includes(n + delta[d])) n += delta[d];
      while (n === ice && !stop(n + delta[d]) && !v.b.includes(n + delta[d])) n += delta[d];
      u.b[j] = n;
      u.pushes++;
    } else if (v.helper && pull === 1) {
      u.b[pull] = v.m;
      u.pushes++;
    }
    if (v.m === 15 || (j >= 0 && dest === 15)) u.crack = true;
    if (!relay && dest === 19) {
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
  // Leave the crate side open on the training yards. Later yards and
  // repairs use all four directions, including the return connection.
  let sockets: number[] = [],
    energy = 0,
    fuses = 0,
    shorts = 0,
    wired = 0,
    job: number[] = [],
    cable = -1,
    flash = 0,
    stride = 0;
  // The lift has a fixed number of connections. The HUD counts all
  // credited answers, including each extra one needed to repair a short.
  const liftGoal = c.goal;
  const quota = () => Math.floor(((room + 1) * liftGoal) / 5);
  function dispatch() {
    if (!radio || wired >= quota() || c.over || call) return;
    // Save the final current for the loaded elevator. The worker has
    // to dock both crates before that connection becomes available.
    if (room === 4 && wired === liftGoal - 1 && !filled(s.b)) return;
    // Below row five the portrait up button and the landscape edge
    // both intrude on the down socket. Reserve it even across rotation.
    sockets = (s.m >= 35 ? [0, 1, 3] : [0, 1, 2, 3])
      .sort((a, b) => {
        const rank = (d: number) => (s.b.includes(s.m + delta[d]) ? 10 : 0) + ((d + loading + room + yard) % 4);
        return rank(a) - rank(b);
      })
      .slice(0, level >= 3 || fuses ? 4 : 3);
    call = c.round(sockets.length);
    sockets.length = call.options.length;
    // Keep the connections in clockwise order. Rotate the whole set
    // when camping on a direction or ordinal would score a third time.
    // The radio still owns every word, option and target.
    const clockwise = [0, 1, 3, 2];
    sockets.sort((a, b) => clockwise[a] - clockwise[b]);
    offset = 0;
    if (call.sides) sockets = placed(sockets, (d) => X(s.m + delta[d]), (d) => Y(s.m + delta[d]), call.options.map((w) => w.es)); // "derecha" hangs on his right hand, "arriba" over his head
    else while (offset < sockets.length - 1 &&
        ((slotRun >= 2 && wanted() === previousSlot) ||
         (sideRun >= 2 && sockets[wanted()] === previousSide))) offset++;
    const slot = wanted();
    slotRun = previousSlot === slot ? slotRun + 1 : 1;
    sideRun = previousSide === sockets[slot] ? sideRun + 1 : 1;
    previousSlot = slot;
    previousSide = sockets[slot];
    read = 3.4 * c.speed;
    stride = 0;
    job = [];
  }
  const maxHearts = c.lives;
  let clean = 0, redeemed = 0, repair = 0;
  function deliver(i: number) {
    if (!call || i < 0) return;
    cable = s.m + delta[sockets[i]];
    const ok = i === wanted();
    // Cash one earned lift medal only after four clean connections.
    clean = ok ? clean + 1 : 0;
    if (clean >= 4 && redeemed < medals.length && c.lives < maxHearts) {
      redeemed++;
      clean = 0;
      repair = 1;
      c.lives++;
      c.sfx("power", { vol: 0.55 });
    }
    if (!ok) {
      if (shorts < Math.min(6, liftGoal / 2)) { // Every mistake is a short that has to be repaired, but six at most, and never more than half the level: a child in full armor who guessed a lot was asked for 28 answers where 14 were announced (30 Dec 2026).
        shorts++;
        fuses++;
        c.goal++; // answer publishes the new total with the penalty
      }
    }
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
    // A short blows a fuse even if armor absorbs the heart cost.
    // A repair restores the powered push but cannot also feed the lift.
    if (fuses) {
      fuses--;
      c.sfx("switch", { vol: 0.5 });
      c.fx.burst(360, 182, "#64ffed", 16);
    } else wired++;
    projected = undefined;
    energy = 1;
    loading++;
    if (room === 4 && filled(s.b)) c.sfx("hydraulic", { vol: 0.58 });
    else if (!twin() && !s.open) {
      s.open = true;raised=c.t;
      c.sfx("flip", { vol: 0.55 });
    } else c.sfx("power", { vol: 0.48 });
    c.setPrompt({ say: "", sub: "▣ + ▣" });
    c.fx.burst(X(s.m), Y(s.m), "#61fff2", 24);
    if (filled(s.b)) finishRoom();
  }
  function finishRoom() {
    if (wired < quota() && radio) {
      dispatch();
      return;
    }
    clear = room === 4 ? 2.55 : 1.45;
    if (room === 4) c.fx.confetti(c.W);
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
    if (push || ++stride >= 4) dispatch();
  }
  function filled(b: number[]) {
    return b.every((a) => pads.includes(a));
  }
  // Flood walkable cells. Each branch is one accessible push, never a pull.
  function plan(origin = s) {
    if (twin()) return labPlan();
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
          const next = b.slice();
          next[j] = n;
          q.push({
            open,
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
      if (wired >= quota() && radio) c.setPrompt({ say: "", sub: "▣ + ▣" });
    }

    const [m, a, b, f, l, key, ...w] =
      twin() ? [upperStart, 10, lowerBox, 11, lowerPad, 18, 22, 23, 24, 25, 26]
        : room === 4 ? lifts[yard] : levels[4 * yard + room];
    s = { open: !twin() && loading > 0, other: twin() ? partner : undefined, m, b: [a, b], pushes: 0 };
    pads = [f, l];
    gate = key;raised=-1;
    walls.clear();
    for (const i of w) walls.add(i);
    for (let i = 0; i < 49; i++) if (i < 7 || i > 41 || i % 7 === 0 || i % 7 === 6) walls.add(i);
    history.length = 0;
    stuck = false;
    clear = 0;
    pace = 0.45;
    last = stood = m;
    moved = -9;
    off = 0;
    energy = 0;
    flash = 0;
    job = [];
    stride = 0;
    dispatch();
    // All valid connections open the same shutter. Estimate from that
    // state so a shuffled picture can never affect the move budget.
    par = (plan({ ...s, open: !twin() && radio }) ?? []).length + 3;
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
      for (const dir of plan(future) ?? []) {
        const next = dest + delta[i];
        if (dir !== i || pads.includes(dest) || blocked(next) || s.b.includes(next)) break;
        dest = next;
      }
      stops[i] = dest;
    }
    return stops[d];
  }
  const steps = ["stepwood", "stepgrass", "stepstone", "stepdirt", "stepsnow", "stepwater", "stepmetal", "stepwood", "stepstone", "stepstone"] as const;
  let footAt = 0, bumpAt = 0;
  function foot() {
    if (performance.now() < footAt) return;
    footAt = performance.now() + 135;
    c.sfx(steps[surface()], { vol: 0.51, pan: (X(s.m) - 360) / 460 });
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
      const saved = energy;
      load(true);
      energy = saved;
      return;
    }
    if (d === 4) {
      if (history.length) {
        undos++;
        s = history.pop()!;
        energy = s.charge ?? 0;
        stood = s.m;
        moved = -9;
        if (!twin() && loading) s.open = true;
        projected = undefined;
        last = s.m;
        clock = 0;
        stuck = !plan();
        c.sfx("servo");
      } else bump();
      return;
    }
    if (twin()) {
      if (stuck || (d > 3 && d !== 6)) { bump(); return; }
      const u = lab(s, d);
      if (!u) {
        job = [];
        c.sfx("bad");
        return;
      }
      history.push({ ...s, charge: energy });
      last = s.m;
      s = u;
      clock = 0.12;
      if (d === 6 || Math.abs(s.m - last) > 7) {
        last = stood = s.m;
        moved = -9;
      }
      if (d === 6) {
        c.sfx("lever");
        if (u.open && relay) stride = 3;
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
    if (stuck || d < 0 || d > 3) { bump(); return; }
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
    history.push({ ...s, charge: energy });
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
        deliver(socketFor(i));
      }
    },
  );
  // Route taps through open floor only. A crate tap while adjacent
  // requests a single push. Other cargo is never moved by pathfinding.
  function route(dest: number) {
    // A painted landing arrow is an action, not a request to walk
    // around the crate and stand on the pad.
    if (!twin() && energy && !stuck) {
      for (let d = 0; d < 4; d++) if (land(d) === dest) {
        press(d);
        return;
      }
    }
    if (twin()) {
      if (dest === s.other) press(6);
      else if (delta.includes(dest - s.m)) press(delta.indexOf(dest - s.m));
      else {
        const path = [{ v: s, steps: [] as number[] }];
        const seen = new Set([s.m]);
        for (const p of path) {
          for (let d = 0; d < 4; d++) {
            const u = lab(p.v, d);
            if (!u || seen.has(u.m) || u.pushes !== s.pushes) continue;
            const steps = [...p.steps, d];
            if (u.m === dest || (s.b.includes(dest) && delta.includes(dest - u.m))) {
              job = steps;
              return;
            }
            seen.add(u.m);
            path.push({ v: u, steps });
          }
        }
        bump();
      }
      return;
    }
    // A star aligned with exactly one crate requests a push from behind.
    // Never pick between two possible loads or steer through another box.
    let push = -1;
    if (pads.includes(dest) && !s.b.includes(dest) && !stuck) {
      for (let d = 0; d < 4; d++) {
        const step = delta[d];
        let box = dest - step;
        while (!blocked(box) && !s.b.includes(box)) box -= step;
        if (!s.b.includes(box) || blocked(box - step) || s.b.includes(box - step)) continue;
        if (push >= 0) { push = -1; break; }
        push = d;
      }
      if (push >= 0) {
        const step = delta[push];
        while (!s.b.includes(dest)) dest -= step;
        dest -= step;
        if (dest === s.m) return press(push);
      }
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
          if (push >= 0) path.push(push);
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
    repair = Math.max(0, repair - dt / c.speed);
    flash = Math.max(0, flash - dt);
    if (!call && !clock && !stuck && !clear && job.length) press(job.shift()!);
    if (read > 0) read = reading(c, read - dt);
    if (clear && !c.over) {
      if (room === 4 && clear > 1.3 && clear - dt <= 1.3) {
        c.sfx("coins", { vol: 0.55 });
        for (const a of pads) c.fx.burst(X(a), Y(a) - 93, "#ffdc5a", 36);
      }
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (history.length <= par) {
          c.sfx("coins", { vol: 0.54 });
          medals.push(names[room]);
          c.extraCoins++;
        }
        if (!undos) c.extraCoins++;
        if (off === 0) c.extraCoins++;
        if (room === 4) c.finish(c.progress >= c.goal && wired >= liftGoal);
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
    if (call) {
      port(g,816,208,c.t);
      if (!stage.wide) {
        if (level===6) art(g,"r-sailwhite",316+73*Math.sin(c.t*.38),904+6*Math.sin(c.t*2),70);
        else {
          line(g, 86, 901, 634, 901, "#241632", 9);
          art(g,"minecart",360+192*Math.sin(c.t*.48),898,79,{at:1});
        }
      }
    }
    const painted = floor(g, surfacesByYard[surface()], X(0), Y(0), 552, 552, { size: 330 });
    const wall = (x: number, y: number) => boxed(g, barriers[yard], x - 47, y - 50, 94, 98);
    msg(g, "▣ " + (room + 1) + " / 5", 119, 180, 29);
    if (fuses) {
      art(g, "r-switch", 313, 179, 46);
      msg(g, "× " + fuses, 385, 180, 32, "#ffbd88");
    } else msg(g, "→ " + history.length + " / " + par, 360, 180);
    msg(g, "◆ " + (Number(pads.includes(s.b[0])) + Number(pads.includes(s.b[1]))) + " / 2", 594, 180, 28);
    surround(g, X(0), X(6), 92, Y(0), Y(48), 92, (x, y) => {
      if (wall(x, y)) return;
      slab(g, x - 45, y - 44, 90, 90, "#1d3046", 8);
      slab(g, x - 45, y - 45, 90, 78, "#536579", 8);
    }, 0.55);
    for (let i = 0; i < 49; i++) {
      const x = X(i),
        y = Y(i);
      if (blocked(i)) {
        plinth(g,x-45,y-45,90,83,1,10);
        if (!wall(x, y)) {
        slab(g, x - 45, y - 44, 90, 90, "#1d3046", 8);
        slab(g, x - 45, y - 45, 90, 78, "#536579", 8);
        line(g, x - 34, y - 36, x + 31, y - 36, "#748499", 6);
        }
        plinth(g,x-44,y+18,88,15,yard%6,10);
        if (i===gate && call) token(g,7,x,y,88,0,.47);
        if (i === gate && !art(g, "grate", x, y, 88)) for (let dx = -29; dx <= 30; dx += 19) line(g, x + dx, y - 31, x + dx, y + 26, "#152c3e", 10);
      } else {
        if (painted) { if (i % 2) slab(g, x - 46, y - 46, 92, 92, "#0000001a", 0); }
        else {
        slab(g, x - 46, y - 46, 92, 92, "#be9d77", 2);
        slab(g, x - 44, y - 44, 88, 88, surfaces[(yard + room) % 5], 3);
        }
        if(i===gate){
          const rise=raised<0?1:Math.min(1,(c.t-raised)*2.8);
          plinth(g,x-43,y-37+15*(1-rise),86,70,2,3+10*rise);
          token(g,7,x,y,59,0,.85);
        }
        if(pads.includes(i))token(g,7,x,y,s.b.includes(i)?73:92);
        if (pads.includes(i) && !(!call && star(g, x, y))) {
          const starPad = call && pads[0] === i;
          oval(g,x,y,37,34,"#10243eeb");
          ring(g, x, y, 36, starPad ? "#ffbb46" : "#56ebef");
          if (!starPad || !art(g,"star",x,y,47)) msg(g, starPad ? "★" : "●", x, y, 49, starPad ? "#ffb340" : "#62e9ec");
        }
      }
    }
    if (twin()) {
      if (!s.lit) slab(g, 129, 574, 461, 180, "#13152655");
      msg(g, "→", X(9), Y(9), 52, "#12546a");
      art(g, s.crack ? "r-crackwall" : "r-switch", X(15), Y(15), 50);
      if (s.open) art(g, "e-unlock", X(18), Y(18), 43);
      if (!relay) {
        art(g, "liftdisc", X(19), Y(19), 72);
        art(g, "liftdisc", X(29), Y(29), 72);
      }
      if (ice >= 0) art(g, "ice", X(ice), Y(ice), 76);
      art(g, "r-plate", X(36), Y(36), 65);
      if (s.b.includes(lowerPad)) art(g, "lock", X(37), Y(37), 49);
      if (s.helper) runner(g, X(s.other!), Y(s.other!) + 32, 0, "empuja", { size: 0.88, pose: { view: "side", f: 8 } });
      else art(g, "robotguard", X(s.other!), Y(s.other!), 80);
      if (!call && !clear) {
        slab(g, 212, 760, 220, 90, "#216775", 17);
        art(g, "robotguard", 269, 803, 70);
        msg(g, "↔", 371, 803, 56);
      }
    }
    if (energy && !call && !twin() && !clear) {
      for (let d = 0; d < 4; d++) {
        const dest = land(d);
        if (dest < 0) continue;
        const box = s.m + delta[d];
        line(g, X(box), Y(box), X(dest), Y(dest), "#167f83", 8);
        token(g,0,X(dest),Y(dest),94,0,.51);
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
      const lift = room === 4 && clear ? Math.min(1, (2.55 - clear) / 1.4) : 0;
      g.save();
      g.translate(0, -lift * lift * 106);
      if (lift) art(g, "lift", x, y + 15, 130);
      if (token(g,twin()&&!j?1:0,x,y,104) || art(g, twin() && !j ? "r-ironbox" : "crate", x, y, 94)) { if (on) ring(g, x, y, 44, "#5dffb0"); }
      else {
      slab(g, x - 43, y - 42, 86, 86, on ? "#156855" : "#875235", 10);
      slab(g, x - 39, y - 39, 78, 74, on ? "#50cc97" : "#ef9548", 8);
      for (const k of [-1, 1]) line(g, x - 31, y - 30 * k, x + 31, y + 30 * k, on ? "#72edb6" : "#ffc06b", 11);
      }
      if (on) msg(g, "✓", x, y, 44, "#bcffb5");
      else if (energy && !call) art(g, "bolt", x, y, 47);
      g.restore();
    });
    const k = clock / 0.12,
      x = X(s.m) * (1 - k) + X(last) * k,
      y = Y(s.m) * (1 - k) + Y(last) * k;
    oval(g, x, y + 22, 33, 16, "#56392255");
    if (s.m !== stood) {
      step = Math.floor(s.m / 7) === Math.floor(stood / 7) ? Math.sign(s.m - stood) : s.m - stood;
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
    if (s.helper) art(g, "robotguard", x, y, 81);
    else runner(g, x, y + 32, 0, "empuja", {
      size: stage.wide ? .88 : call && sockets.includes(1) ? .85 : 1.26,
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
      for (let i = 0; i < sockets.length; i++) {
        const cell = s.m + delta[sockets[i]],
          w = call.options[(i + sockets.length - offset) % sockets.length],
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
      if (!twin()) msg(g, stuck ? "←" : "▣ ➜ ◎", 320, 807, 38);
    }
    if (repair > 0) art(g, "pwheart", 467, 180, 41);
    if (clear) {
      const count = history.length <= par ? 3 : undos === 0 ? 2 : 1;
      for (let i = 0; i < count; i++) art(g, "star", 360 + (i - (count - 1) / 2) * 68, 804, 61);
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
      if (p.y >= 745 && p.y < 854 && (p.x < 205 || p.x > 446)) press(p.x < 205 ? 4 : 5);
      else if (twin() && p.y >= 745 && p.y < 854) press(6);
    },
    destroy: remove,
    next: () => plan()?.[0],
    act() {
      if (call) {
        bump();
        return;
      }
      job = [];
      press(twin() && !stuck ? 6 : 4);
    },
    dbg: () => ({
      ...s,
      sockets, offset,
      energy, wired, fuses,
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
