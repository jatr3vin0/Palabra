import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { actor, slab, line, oval, ring, type G } from "./field";
export const laberinto: GameDef = {
  id: "laberinto",
  mechanic: "maze",
  name: { es: "El Laberinto", en: "The Maze" },
  icon: "🌿",
  theme: "meadow",
  goal: 8,
  howto: {
    es: "Busca llaves en los cofres nombrados. Evita guardianes y alcanza la bandera.",
    en: "Find keys in named chests. Dodge guards and reach the flag.",
  },
  make: (c) => guided(c, "laberinto", () => garden(c, true)),
};
const dirs: Dir[] = ["left", "up", "down", "right"],
  delta = [-1, -11, 11, 1, 0];
const row = (a: number) => Math.floor(a / 11),
  X = (a: number) => 60 + 60 * (a % 11),
  Y = (a: number) => 217 + 60 * row(a);
const start = 104,
  exit = 5;
function label(g: G, t: string, x: number, y: number, size = 26, col = "#fff7d8") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
export function garden(c: GameCtx, radio = false) {
  const remove = controls(c, "laberinto", ["↑", "↓"]);
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  let floor = 1,
    me = start,
    from = start,
    t = 0,
    cool = 0,
    wait = 0,
    dead = false,
    cleared = false,
    keys = 0,
    hops = 0,
    shield = 0,
    queued = -1,
    hold = -1;
  const walls = new Set<number>(),
    seen = new Set<number>(),
    gates: number[] = [],
    tools: number[] = [];
  let call: Round | undefined,
    alarm = 0,
    wrong = -1;
  let torch = false,
    hammer = false,
    map = false,
    age = 0,
    water = 0,
    quiet = true,
    duel = 0,
    lunging = 0,
    found = 0,
    hum = 0;
  const cracks = [82, 38];
  const arenas = [14, 18, 16],
    signs = [T.escapeLeft, T.escapeRight, T.jetUp];
  let chests: number[] = [],
    read = 0;
  const quota = () => Math.floor((((floor - 1) * 2 + keys + 1) * c.goal) / 6);
  function reveal() {
    wrong = -1;
    alarm = 0;
    call = undefined;
    chests = [];
    if (!radio || keys >= 2) return;
    const r = 8 - keys * 4;
    const candidates = [0, 5, 10, 1, 4, 9, 3, 6, 7, 8, 2];
    for (const row of [r, r + 2]) {
      for (const col of candidates) {
        const a = row * 11 + col;
        if (!walls.has(a) && a !== me && !chests.some((b) => Math.hypot(X(a) - X(b), Y(a) - Y(b)) < 111))
          chests.push(a);
        if (chests.length === 3) break;
      }
      if (chests.length === 3) break;
    }
    call = c.round(3);
    read = 3.2;
    tools[keys] = chests[call.options.indexOf(call.target)];
  }
  function open(a: number) {
    if (!call || !chests.includes(a)) return !radio;
    const ok = a === tools[keys];
    c.answer(ok, X(a), Y(a));
    call = undefined;
    if (ok) shield = 6;
    if (ok && c.progress >= quota()) return true;
    reveal();
    if (!ok) {
      wrong = a;
      alarm = 5;
      shield = 0;
    }
    return false;
  }
  function home() {
    me = from = start;
    cool = wait = 0;
    hold = queued = -1;
    shield = 2;
    dead = cleared = false;
  }
  function setup() {
    home();
    torch = hammer = map = false;
    quiet = true;
    found = duel = lunging = age = water = 0;
    seen.clear();
    walls.clear();
    keys = 0;
    for (let i = 0; i < 11; i++) {
      walls.add(77 + i);
      walls.add(33 + i);
    }
    const pattern = level + floor;
    for (let i = 0; i < 2; i++) {
      const left = (pattern + i + (floor === 3 ? i : 0)) % 2 === 0;
      gates[i] = (7 - i * 4) * 11 + (left ? 9 : 1);
      tools[i] = (8 - i * 4) * 11 + (left ? 0 : 10);
      for (const j of [
        [2, 5, 8],
        [3, 4, 7],
        [2, 6, 7],
      ][(pattern + i) % 3])
        walls.add((8 - i * 4) * 11 + j);
      for (const j of [2, 5, 7]) walls.add((10 - i * 4) * 11 + j + ((pattern + i) % 2));
    }
    for (const j of [
      [3, 5, 7],
      [2, 4, 6],
      [3, 6, 8],
    ][floor - 1])
      walls.add(22 + j);
    for (const j of [2, 4, 6, 8]) if (j !== 2 * (1 + Math.floor((level - 1) / 3))) walls.add(j);
    seen.add(me);
    reveal();
  }
  setup();
  const patrols = [9, 5, 1];
  function guard(r: number, at: number) {
    if (r === 1 && Math.floor(at / 3) % 2 === 0) return 9;
    const z = (at * (1.52 + (9 - r) * 0.09 + floor * 0.13) + floor * r + level) % 20;
    return r === 5 && row(me) === 5 ? (10 - Math.abs(10 - z)) * 0.87 + (me % 11) * 0.13 : 10 - Math.abs(10 - z);
  }
  function danger(a: number, at: number) {
    const r = row(a);
    return (r === 9 || r === 5 || r === 1) && Math.abs((a % 11) - guard(r, at)) < 0.72;
  }
  function neighbor(a: number, d: number) {
    const n = a + delta[d];
    return n < 0 || n >= 121 || Math.abs((n % 11) - (a % 11)) > 1 || walls.has(n) ? -1 : n;
  }
  function step(d: number) {
    if (c.over || wait || read > 0 || d < 0 || d > 3) return;
    if (cool) {
      queued = d;
      return;
    }
    const n = neighbor(me, d);
    if (n < 0) {
      if (hammer && cracks.includes(me + delta[d]) && keys > cracks.indexOf(me + delta[d])) {
        walls.delete(me + delta[d]);
        c.sfx("good");
        c.extraCoins++;
      }
      return;
    }
    from = me;
    me = n;
    cool = 0.205;
    hops++;
    seen.add(n);
    if (n === 100 && !torch) {
      torch = true;
      if (radio) c.say(T.torchG);
    }
    if (n === 108 && !hammer) {
      hammer = true;
      if (radio) c.say(T.hammerG);
    }
    if (n === 60 && !(found & 1)) {
      found |= 1;
      map = true;
      shield = 5;
      if (radio) c.say(T.chestG);
    }
    if (n === 101 || n === 58) {
      alarm = 10;
      quiet = false;
      c.sfx("tick");
      if (radio) c.say(T.bellG);
    }
    if (n === 107 || n === 62) {
      alarm = 0;
      shield = Math.max(shield, 2);
    }
    if (floor > 1 && n === gates[1] - 11) {
      walls.add(gates[1]);
      shield = 4;
    }
    if (floor === 3 && keys === 2 && duel < 3 && n === arenas[duel]) {
      duel++;
      shield = 3.5;
      lunging = 0;
      c.sfx("good");
      if (duel < 3 && radio) c.say(signs[duel]);
    }
    c.sfx("tick");
    const unlock = open(n);
    if (unlock && n === tools[keys]) {
      walls.delete(gates[keys]);
      keys++;
      if (keys === 2 && floor === 3 && radio) c.say(signs[0]);
      reveal();
      c.sfx("good");
      c.fx.burst(X(n), Y(n), "#ffda6f", 10);
    }
    if (n === exit && (keys < 2 || (floor === 3 && duel < 3))) {
      me = from;
      c.sfx("bad");
      return;
    }
    if (n === exit) {
      if (quiet) c.extraCoins += 2;
      if (hops < floor * 45) c.extraCoins++;
      cleared = true;
      wait = 1.1;
      c.sfx("good");
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    t += dt * (alarm > 0 ? 1.4 : 1);
    alarm = Math.max(0, alarm - dt);
    if (wait) {
      wait = Math.max(0, wait - dt);
      if (!wait) {
        if (dead) {
          home();
          water = 0;
          for (let i = 0; i < keys; i++) walls.delete(gates[i]);
        } else if (floor === 3) c.finish(c.progress >= c.goal);
        else {
          floor++;
          setup();
        }
      }
      return;
    }
    age += dt;
    hum -= dt;
    if (floor === 2) water += dt * 0.24;
    if (age % 10 < dt && radio) c.say(T.windF);
    if (hum < 0 && cracks.some((q) => Math.abs(X(me) - X(q)) + Math.abs(Y(me) - Y(q)) <= 60)) {
      hum = 2;
      c.sfx("flip");
    }
    if (floor === 3 && keys === 2 && duel < 3 && row(me) < 3) {
      lunging += dt;
      if (lunging > 4.8) {
        lunging = 0;
        if (!shield) {
          dead = true;
          wait = 1.1;
          c.hurt(X(me), Y(me));
          return;
        }
      }
    }
    shield = Math.max(0, shield - dt);
    if (!shield && (danger(me, t) || (floor === 2 && row(me) > 10.8 - water && row(me) > 2))) {
      dead = true;
      wait = 1.1;
      c.hurt(X(me), Y(me));
      return;
    }
    cool = Math.max(0, cool - dt);
    if (!cool) {
      const d = queued >= 0 ? queued : hold >= 0 ? hold : dirs.findIndex((a) => c.held(a));
      queued = -1;
      if (d >= 0) step(d);
    }
  }
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i >= 0) travelTo(chests[i]);
  });
  function solve() {
    travelTo(tools[keys]);
  }
  function travelTo(goal: number) {
    const dir = plan(goal);
    if (dir) step(dirs.indexOf(dir));
  }
  function plan(goal?: number) {
    if (wait || read > 0 || cool || c.over) return;
    const target = goal ?? (floor === 3 && duel < 3 ? arenas[duel] : exit);
    let layer = [{ a: me, first: -1 }];
    const period = (Math.ceil(0.205 / ((8 * c.speed) / 60)) * 8 * c.speed) / 60;
    for (let i = 0; i < 55; i++) {
      const marked = new Set<number>(),
        next: typeof layer = [];
      for (const p of layer)
        for (const d of [1, 0, 3, 2, 4]) {
          const n = neighbor(p.a, d);
          if (n < 0 || marked.has(n) || (chests.includes(n) && n !== target)) continue;
          const now = t + i * period * (alarm > 0 ? 1.4 : 1);
          if (
            shield < (i + 1) * period &&
            (danger(n, now) || danger(n, now + period / 2) || danger(n, now + period + 0.05))
          )
            continue;
          const first = i ? p.first : d;
          if (n === target) {
            return dirs[first];
          }
          marked.add(n);
          next.push({ a: n, first });
        }
      layer = next;
    }
  }
  function draw(g: G) {
    g.fillStyle = "#10292d";
    g.fillRect(0, 0, 720, 1000);
    label(g, "◆ " + floor + " / 3", 112, 167, 24);
    if (!(keys === 2 && floor === 3 && duel < 3)) label(g, "→ " + hops, 360, 167, 23);
    label(g, "◆ " + keys + " / 2", 597, 167, 24, "#ffda65");
    for (let n = 0; n < 121; n++) {
      const x = X(n),
        y = Y(n);
      if (walls.has(n)) {
        const lock = gates.includes(n);
        slab(g, x - 30, y - 29, 60, 59, lock ? "#915933" : "#234d40", 7);
        slab(g, x - 29, y - 30, 58, 50, lock ? "#e19a45" : "#498355", 9);
        if (lock) {
          ring(g, x, y - 9, 9, "#613e29");
          line(g, x, y - 2, x, y + 10, "#613e29", 7);
        } else {
          oval(g, x - 11, y - 14, 13, 8, "#75a961");
          oval(g, x + 9, y, 12, 9, "#5b9859");
        }
      } else {
        g.fillStyle = seen.has(n) ? "#6f6349" : "#424541";
        g.fillRect(x - 30, y - 30, 60, 60);
        if (seen.has(n)) oval(g, x, y, 4, 4, "#e6bf82");
      }
    }
    if (floor > 1 && !map)
      for (let n = 0; n < 121; n++) {
        const reach = age % 10 > 7 && me % 11 > 0 && me % 11 < 10 ? 95 : torch ? 286 : 165;
        if (Math.hypot(X(me) - X(n), Y(me) - Y(n)) > reach && !seen.has(n))
          slab(g, X(n) - 30, Y(n) - 30, 60, 60, "#111927ac");
      }
    for (const [a, t] of [
      [100, "🔥"],
      [108, "🔨"],
      [60, "🪙"],
      [101, "ruido"],
      [107, "silencio"],
      [58, "ruido"],
      [62, "silencio"],
      [82, "martillo"],
      [38, "martillo"],
    ] as const)
      label(g, t === "ruido" ? "🔊" : t === "silencio" ? "🔇" : t === "martillo" ? "🔨" : t, X(a), Y(a), 29);
    if (floor === 2) {
      slab(g, 30, Math.max(370, 849 - water * 60), 660, Math.min(510, water * 60), "#12b7ffaa");
      label(g, "↑", 360, 333, 34);
    }
    if (keys === 2 && floor === 3 && duel < 3) {
      label(g, signs[duel], 360, 170, 26);
      label(g, ["🍎", "🏡", "🌞"][duel], X(arenas[duel]), Y(arenas[duel]), 33);
      ring(g, X(arenas[duel]), Y(arenas[duel]), 30, "#ff6565", 1 - lunging / 4.8);
    }
    for (let j = 0; j < 2; j++) {
      const x = X(gates[j]),
        y = Y(gates[j]);

      if (j < keys) label(g, "↑", x, y, 37, "#72ebaf");
      else {
        if (j === keys && call) {
          call.options.forEach((w, i) => {
            const a = chests[i];
            if (a === wrong) {
              label(g, "×", X(a), Y(a), 38, "#ffa374");
              return;
            }
            slab(g, X(a) - 30, Y(a) - 29, 60, 58, "#d89042");
            c.item(g, w, call!.mode, X(a), Y(a), 68, {
              box: 74,
              hl: +((c.hintOn || wrong >= 0) && w === call!.target),
            });
          });
          continue;
        }
        const a = tools[j];
        ring(g, X(a) - 8, Y(a) - 5, 11, "#ffda62");
        line(g, X(a), Y(a), X(a) + 17, Y(a) + 15, "#ffda62", 7);
        line(g, X(a) + 17, Y(a) + 15, X(a) + 20, Y(a) + 8, "#ffda62", 6);
      }
    }
    label(g, "⚑", X(exit), Y(exit), 46, "#89f8e4");
    for (const r of patrols) {
      const x = 60 + 60 * guard(r, t),
        y = 217 + 60 * r;
      actor(g, x);
      oval(g, x, y, 27, 24, alarm ? "#ff3128" : "#b44855");
      oval(g, x, y - 6, 23, 18, "#ff755e");
      oval(g, x, y - 4, 14, 12, "#fff4d7");
      oval(g, x, y - 4, 6, 10, "#362239");
      g.restore();
    }
    const k = cool / 0.205,
      x = X(me) * (1 - k) + X(from) * k,
      y = Y(me) * (1 - k) + Y(from) * k;
    if (shield) ring(g, x, y, 28, "#89effe", shield / 6);
    if (dead) label(g, "✹", x, y, 49);
    else {
      actor(g, x);
      oval(g, x, y + 12, 22, 15, "#1ad1b8");
      oval(g, x, y - 6, 18, 16, "#ffe1a7");
      slab(g, x - 25, y - 24, 50, 12, "#51efd6");
      for (const d of [-1, 1]) oval(g, x + d * 7, y - 5, 3, 4, "#19373c");
      g.restore();
    }
    if (cleared) label(g, "✓", 360, 510, 83);
  }
  onSurge(c, () => {
    alarm = 0;
    shield = 6;
  });
  return {
    update,
    draw,
    solve,
    dir(d: Dir) {
      step(dirs.indexOf(d));
    },
    destroy: remove,
    plan,
    act() {
      step(1);
    },
    down(p: Pt) {
      const dx = p.x - X(me),
        dy = p.y - Y(me);
      step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 0) : dy > 0 ? 2 : 1);
    },
    dbg: () => ({
      chests,
      read,
      cool,
      floor,
      me,
      tools,
      alarm,
      wrong,
      gates,
      keys,
      hops,
      wait,
      dead,
      seen: seen.size,
      walls: [...walls],
    }),
  };
}
