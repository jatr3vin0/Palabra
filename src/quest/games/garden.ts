import { sidedSpots } from "../draw";
import { vista, closeWalker } from "./distance";
import { stage as glass, surround } from "../stage";
import { art, fill, floor as soil } from "./paint";
import { chosen, navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { actor, slab, line, oval, ring, walker, type G } from "./field";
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
// Surface, masonry and the guard that owns each district.
const grounds = ["earth", "meadow", "cave", "dungeon", "snow", "river", "metal", "roof", "brick", "marble"];
const blocks = ["hedge", "bush", "r-crackwall", "stoneblock", "ice", "icerock", "slab2", "redrock", "brick", "starblock"];
const wardens = ["eye1", "e-beetle", "bat", "pbknight", "e-ghost", "crab", "robotguard", "snakeheadviolet", "dragonblue", "dragonred"];
const ridges = [
  [1, 5, 9], [2, 3, 7, 8], [0, 4, 6, 10], [1, 3, 7, 9], [0, 1, 5, 9, 10],
  [1, 2, 6, 7, 8], [0, 3, 4, 8, 10], [1, 3, 5, 7, 9], [0, 2, 3, 7, 8, 10], [1, 2, 4, 6, 8, 9],
];
const dirs: Dir[] = ["left", "up", "down", "right"],
  delta = [-1, -11, 11, 1, 0];
const row = (a: number) => Math.floor(a / 11),
  X = (a: number) => 60 + 60 * (a % 11),
  Y = (a: number) => 219 + 54 * row(a);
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
  const valley = vista(["jungle","meadow","cave","ruins","snow","lagoon","station","sunset","site","palace"][level-1],
    ["r-hedgetunnel","r-windmill","crystal","ruin","snowpine","r-palm","lamp","r-house","r-torchpost","r-goldtree"][level-1], "rock");
  const district = Math.min(4, Math.floor((level - 1) / 2));
  const footsteps = ["stepdirt", "stepgrass", "stepstone", "stepstone", "stepsnow", "stepwater", "stepmetal", "stepwood", "stepstone", "stepstone"] as const;
  const homeArt = level - 1;
  let bolts = 0, sealed = 0, victory = -1, pulse = 0, impact = 0, lastStep = 0.205;
  let stepAt = 0, bumpAt = 0;
  const stone = ["#35845e", "#437bbe", "#b9693f", "#8656b1", "#bd435f"];
  let beacon = -1,
    flight = 0,
    vault = -1,
    trail = -1,
    stun = 0;
  // Nothing can hit you at the start tile until you take a step (or stand there for eight seconds).
  let rested = 0;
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
  let map = false,
    age = 0,
    water = 0,
    quiet = true,
    duel = 0,
    lunging = 0,
    found = 0;
  const arenas = [
    [14, 18, 16], [19, 13, 15], [12, 19, 15], [18, 11, 17], [20, 13, 16],
    [11, 17, 20], [19, 12, 17], [13, 21, 15], [11, 21, 16], [21, 11, 16],
  ][homeArt];
  const finalSeal = () => floor === 3 && keys === 2 && duel === 3;
  const destination = () => (floor === 3 && duel < 3 ? arenas[duel] : exit);
  let chests: number[] = [],
    read = 0;
  const quota = () => finalSeal() ? c.goal : Math.min(c.goal - 1, Math.floor((((floor - 1) * 2 + keys + 1) * c.goal) / 6));
  let waitingForChests = false;
  const placements: number[] = [];
  function reveal() {
    waitingForChests = false;
    wrong = -1;
    alarm = 0;
    call = undefined;
    chests = [];
    if (!radio || (keys >= 2 && !finalSeal())) return;
    if (c.cruising) { waitingForChests = true; return; }
    const r = finalSeal() ? 2 : 8 - keys * 4;
    const candidates = [
      [0, 5, 10],
      [1, 6, 9],
      [2, 7, 10],
      [0, 4, 8],
      [1, 5, 10],
    ][district].concat(0, 5, 10, 1, 4, 9, 3, 6, 7, 8, 2);
    for (const row of [r, r + 2]) {
      for (const col of candidates) {
        const a = row * 11 + col;
        if (!walls.has(a) && a !== me && !chests.some((b) => Math.hypot(X(a) - X(b), Y(a) - Y(b)) < 111))
          chests.push(a);
        if (chests.length === 3) break;
      }
      if (chests.length === 3) break;
    }
    if (!(level % 2)) chests.reverse();
    call = c.round(3);
    // Mix two of each position per six chests. Camping one side can
    // otherwise clear an entire maze on a lucky run of shuffled boards.
    if (!placements.length) placements.push(0, 1, 2, 0, 1, 2);
    const slot = placements.splice(Math.floor(Math.random() * placements.length), 1)[0];
    const { options, target } = call;
    const at = options.indexOf(target);
    [options[at], options[slot]] = [options[slot], target];
    if (call.sides) chests.splice(0, 3, ...sidedSpots(chests.slice(0, 3), X, options.map(w => w.es)));
    read = 3.2 * c.speed;
    tools[keys] = chests[call.options.indexOf(call.target)];
  }
  const fullHearts = c.lives;
  let repairedFloor = 0, repair = 0;
  function open(a: number) {
    if (!call || !chests.includes(a)) return !radio;
    const ok = a === tools[keys];
    // Stop the previous walk before the next call. The teaching pause
    // otherwise freezes the sprite over the parcel it just approached.
    from = me;
    queued = -1;
    cool = 0;
    // Clearing a jam can save one heart per upper floor.
    if (ok && bolts === 1 && floor >= 2 && repairedFloor !== floor && c.lives < fullHearts) {
      repairedFloor = floor;
      repair = 1;
      c.lives++;
      c.sfx("power", { vol: 0.52 });
    }
    c.answer(ok, X(a), Y(a));
    call = undefined;
    if (ok) {
      sealed++;
      if (bolts) {
        bolts--;
        c.sfx("lock", { vol: 0.55 });
        c.fx.burst(230, 181, "#81ffff", 14);
      } else {
        c.sfx("pop", { vol: 0.46 });
      }
      shield = 6;
      stun = 2;
      alarm = 0;
      water = Math.max(0, water - 1);
      c.fx.burst(X(a), Y(a), "#ffe14f", 25);
    }
    // A jam costs protection. Clearing it still advances the visible goal.
    if (!ok && !c.over) bolts++;
    if (ok && sealed >= quota() && c.progress >= quota()) return true;
    if (c.over) return false;
    reveal();
    if (!ok) {
      wrong = a;
      alarm = 5;
      shield = 1.65;
      c.fx.burst(X(a), Y(a), "#ff5c54", 32);
    }
    return false;
  }
  function home() {
    victory = beacon = trail = vault = -1;
    flight = stun = 0;
    me = from = start;
    cool = wait = 0;
    hold = queued = -1;
    shield = 2;
    rested = 8;
    dead = cleared = false;
  }
  function setup() {
    home();
    map = false;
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
      // Keep the patrol corridors open and give each floor its own
      // safe alcoves. No chest or crystal can spawn behind a partition.
      for (const j of ridges[(homeArt + i + floor - 1) % 10])
        walls.add((10 - i * 4) * 11 + (floor === 2 ? 10 - j : j));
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
    // Continuous motion, including on a turn. The old watchman
    // teleported between his post and a distant tile every three seconds.
    const cycle = at * (1.24 + (9 - r) * 0.071 + floor * 0.1);
    const z = (cycle + floor * r + level) % 20;
    const sweep = 10 - Math.abs(10 - z);
    if (level === 1) return sweep;
    if (r === 1) return 5 + 4.6 * Math.cos(cycle * 0.48 + level);
    if (r === 5 && level % 2 === 0) return 5 + 4.6 * Math.sin(cycle * 0.54);
    if (r === 9 && level === 3) return 5 + 4 * Math.sin(cycle * 0.47) ** 3;
    if (r === 9 && level >= 5) return 5 + 4 * Math.cos(cycle * 0.64 + floor);
    return sweep;
  }
  function danger(a: number, at: number) {
    const r = row(a);
    return (r === 9 || r === 5 || r === 1) && Math.abs((a % 11) - guard(r, at)) < 0.72;
  }
  function neighbor(a: number, d: number) {
    const n = a + delta[d];
    return n < 0 || n >= 121 || Math.abs((n % 11) - (a % 11)) > 1 || walls.has(n) ? -1 : n;
  }
  function takeCrystal(n: number) {
    if (floor === 3 && keys === 2 && duel < 3 && n === arenas[duel]) {
      duel++;
      shield = 3.5;
      lunging = 0;
      c.sfx("shatter", { vol: 0.65, pan: (X(n) - 360) / 460 });
      pulse = 0.36;
      impact = 0.052 * c.speed;
      beacon = -1;
      c.fx.burst(X(n), Y(n), "#49ecff", 32);
      if (finalSeal()) {
        // The third crystal opens the inner chamber. The final Spanish
        // call, never the unmarked exit tile, releases the vault.
        for (let j = 22; j < 44; j++) walls.delete(j);
        stun = 3;
        reveal();
        return true;
      }
    }
    return false;
  }
  function step(d: number) {
    if (flight || read > 0) {
      queued = d;
      return;
    }
    if (c.over || wait || read > 0 || d < 0 || d > 3) return;
    if (cool) {
      queued = d;
      return;
    }
    const n = neighbor(me, d);
    if (n < 0) {
      if (performance.now() >= bumpAt) {
        bumpAt = performance.now() + 470;
        c.sfx("block", { vol: 0.35, pan: (X(me) - 360) / 500 });
      }
      return;
    }
    rested = 0;
    from = me;
    me = n;
    cool = lastStep = shield > 2 ? 0.13 : 0.205;
    hops++;
    seen.add(n);
    if (n === 60 && !(found & 1)) {
      found |= 1;
      map = true;
      shield = 5;
      c.sfx("magic", { vol: 0.58 });
    }
    if (level > 1 && (n === 101 || n === 62)) {
      alarm = 4;
      quiet = false;
      c.sfx("whistle", { vol: 0.57 });
    }
    if (n === 107 || n === 58) {
      alarm = 0;
      c.sfx("field", { vol: 0.54 });
      shield = Math.max(shield, 2);
    }
    if (takeCrystal(n)) return;
    if (performance.now() >= stepAt && !chests.includes(n)) {
      stepAt = performance.now() + 135;
      c.sfx(footsteps[(homeArt + (floor - 1) * 3) % 10], { vol: 0.52, pan: (X(n) - 360) / 500 });
    }
    const unlock = open(n);
    if (unlock && n === tools[keys] && finalSeal()) {
      victory = n;
      cleared = true;
      chests = [];
      wait = 2.15;
      stun = 3;
      c.sfx(level === 10 ? "boombig" : "door", { vol: 0.63 });
      c.fx.confetti(c.W);
      if (quiet) c.extraCoins += 2;
      return;
    }
    if (unlock && n === tools[keys]) {
      walls.delete(gates[keys]);
      // Cut straight through this seal's column. Land in the patrol lane above it.
      vault = (5 - 4 * keys) * 11 + (n % 11);
      trail = n;
      for (let u = n - 11; u > vault; u -= 11) walls.delete(u);
      keys++;
      if (keys === 2) c.setPrompt({ say: "", sub: floor === 3 ? "◆ ◆ ◆" : "↑" });
      flight = 0.55;
      cool = 0;
      queued = -1;
      chests = [];
      c.sfx("flip", { vol: 0.63 });
      c.fx.burst(X(vault), Y(vault) + 106, "#61eafd", 44);
      c.fx.burst(X(n), Y(n), "#ffda6f", 10);
    }
    if (n === exit && (keys < 2 || floor === 3)) {
      me = from;
      c.sfx("bad");
      return;
    }
    if (n === exit) {
      if (quiet) c.extraCoins += 2;
      if (hops < floor * 45) c.extraCoins++;
      for (const i of [12, 16, 20, 48, 50]) c.fx.burst(X(i), Y(i), "#ffde51", 32);
      cleared = true;
      wait = 1.1;
      c.sfx("door");
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (impact > 0) { impact -= dt; return; }
    dt *= c.speed;
    if (waitingForChests && !c.cruising) reveal();
    repair = Math.max(0, repair - dt / c.speed);
    pulse = Math.max(0, pulse - dt);
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    if (flight > 0) {
      flight = Math.max(0, flight - dt);
      if (!flight) {
        me = from = vault;
        seen.add(me);
        c.sfx("jump", { vol: 0.5 });
        reveal();
        takeCrystal(me);
      }
      return;
    }
    stun = Math.max(0, stun - dt);
    if (!stun) t += dt * (alarm > 0 ? 1.4 : 1);
    alarm = Math.max(0, alarm - dt);
    if (wait) {
      if (victory >= 0 && wait > 1.1 && wait - dt <= 1.1) {
        c.sfx("harp", { vol: 0.63 });
        c.fx.burst(X(exit), Y(exit), "#ffe271", 55);
      }
      wait = Math.max(0, wait - dt);
      if (!wait) {
        if (dead) {
          home();
          water = 0;
          for (let i = 0; i < keys; i++) walls.delete(gates[i]);
        } else if (floor === 3) c.finish(c.progress >= c.goal);
        else {
          floor++;
          c.sfx(floor === 2 ? "wave" : "gong", { vol: 0.58 });
          setup();
        }
      }
      return;
    }
    age += dt;
    if (floor === 2) water += dt * 0.24;
    if (floor === 3 && keys === 2 && duel < 3 && row(me) < 3) {
      if (lunging < 3.7 && lunging + dt >= 3.7) c.sfx("growl", { vol: 0.52 });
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
    rested = Math.max(0, rested - dt);
    shield = Math.max(rested ? 1.2 : 0, shield - dt);
    if (!shield && (danger(me, t) || (floor === 2 && row(me) > 10.8 - water && row(me) > 2))) {
      dead = true;
      wait = 1.1;
      c.hurt(X(me), Y(me));
      return;
    }
    cool = Math.max(0, cool - dt);
    if (!cool) {
      // A tapped route owns movement until a new deliberate direction.
      // A thumb resting on the pad must not walk into a different chest.
      if (call && chosen(c)) return;
      const d = queued >= 0 ? queued : hold >= 0 ? hold : dirs.findIndex((a) => c.held(a));
      queued = -1;
      if (d >= 0) step(d);
      else if (beacon >= 0 && keys === 2) travelTo(beacon);
    }
  }
  navigate(
    c,
    (word) => {
      const i = call?.options.indexOf(word) ?? -1;
      if (i >= 0) travelTo(chests[i]);
    },
    () => {
      read = reading(c, 0);
      queued = -1;
      beacon = -1;
    },
  );
  function solve() {
    travelTo(tools[keys]);
  }
  function travelTo(goal: number) {
    const dir = plan(goal);
    if (dir) step(dirs.indexOf(dir));
  }
  function plan(goal?: number) {
    if (flight || wait || read > 0 || cool || c.over) return;
    const target = goal ?? destination();
    // A locked exit bounces the player back. Never route a tapped chest
    // through it, or walk into it repeatedly while waiting for a deal.
    const locked = keys < 2 || floor === 3;
    if (locked && target === exit) return;
    let layer = [{ a: me, first: -1 }];
    const period = (Math.ceil(0.205 / ((8 * c.speed) / 60)) * 8 * c.speed) / 60;
    for (let i = 0; i < 55; i++) {
      const marked = new Set<number>(),
        next: typeof layer = [];
      for (const p of layer)
        for (const d of [1, 0, 3, 2, 4]) {
          const n = neighbor(p.a, d);
          if (n < 0 || (locked && n === exit) || marked.has(n) || (chests.includes(n) && n !== target)) continue;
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
  const pictureY = (a:number) => Y(a) - (row(a) === 2 ? -53 : row(a) === 8 || row(a) === 4 ? 53 : 18);
  function draw(g: G) {
    g.fillStyle = "#10292d";
    g.fillRect(0, 0, 720, 1000);
    const land = (homeArt + (floor - 1) * 3) % 10, wall = blocks[land];
    const painted = soil(g, grounds[land], glass.l - 20, glass.t - 20, glass.r - glass.l + 40, glass.b - glass.t + 40, { size: 280, dim: land === 7 || land === 8 ? 0.46 : land === 4 || land === 9 ? 0.19 : 0.08 });
    valley(g, 727, 304, c.t);
    if (!glass.wide) {
      const u = 350+172*Math.sin(c.t*.42);
      art(g, level===5 ? Math.sin(c.t*7)>0 ? "dove1" : "dove2" : "r-firefly", u, 856+23*Math.sin(c.t*1.9), 40, {alpha:.88});
    }
    surround(g, X(0), X(10), 60, Y(0), Y(120), 54, (x, y, k) => {
      if (fill(g, wall, x - 31, y - 31, 62, 62)) return;
      slab(g, x - 30, y - 29, 60, 59, "#234d40", 7);
      slab(g, x - 29, y - 30, 58, 50, stone[(district + floor - 1) % 5], 9);
      if (k % 3) oval(g, x - 11, y - 14, 13, 8, "#ffffff42");
    }, 0.6);
    for (let n = 0; n < 121; n++) {
      const x = X(n),
        y = Y(n);
      if (walls.has(n)) {
        const lock = gates.includes(n);
        if (fill(g, lock ? "lockdoor" : wall, x - 31, y - 31, 62, 62)) continue;
        slab(g, x - 30, y - 29, 60, 59, lock ? "#915933" : "#234d40", 7);
        slab(g, x - 29, y - 30, 58, 50, lock ? "#e19a45" : stone[(district + floor - 1) % 5], 9);
        if (lock) {
          ring(g, x, y - 9, 9, "#613e29");
          line(g, x, y - 2, x, y + 10, "#613e29", 7);
        } else {
          oval(g, x - 11, y - 14, 13, 8, "#ffffff42");
          oval(g, x + 9, y, 12, 9, "#ffffff21");
        }
      } else {
        if (!painted) { g.fillStyle = seen.has(n) ? "#6f6349" : "#1c2839"; g.fillRect(x - 30, y - 30, 60, 60); }
        if (seen.has(n)) oval(g, x, y, 5, 5, "#ffe0a0");
      }
    }
    if (floor > 1 && !map)
      for (let n = 0; n < 121; n++) {
        const reach = age % 10 > 7 && me % 11 > 0 && me % 11 < 10 ? 95 : 202;
        if (Math.hypot(X(me) - X(n), Y(me) - Y(n)) > reach && !seen.has(n))
          slab(g, X(n) - 30, Y(n) - 30, 60, 60, "#111927ac");
      }
    for (const a of [101, 62, 107, 58]) {
      const hot = a === 101 || a === 62;
      if (level === 1 && hot) continue;
      art(g, hot ? "thorns" : "shieldball", X(a), Y(a), 43);
    }
    if (!map && !art(g, "star", X(60), Y(60), 50)) label(g, "★", X(60), Y(60), 39, "#ffcf53");
    if (flight) {
      line(g, X(vault), Y(trail), X(vault), Y(vault), "#1fb6db", 26);
      line(g, X(vault), Y(trail), X(vault), Y(vault), "#f4ffca", 9);
    }
    if (floor === 2) {
      slab(g, 30, Math.max(370, 786 - water * 54), 660, Math.min(418, water * 54), "#12b7ffaa");
      label(g, "↑", 360, 333, 34);
    }
    g.fillStyle = "#0b1c22ed";
    g.fillRect(glass.l - 20, 150, glass.r - glass.l + 40, 49);
    label(g, "◆ " + floor + " / 3", 112, 180, 22);
    if (repair > 0) art(g, "pwheart", 360, 176, 41);
    if (bolts) {
      art(g, "lock", 196, 177, 42);
      label(g, "× " + bolts, 253, 179, 32, "#ffcd84");
    } else if (keys < 2) for (let j = 0; j < 2; j++)
      art(g, j < keys ? "key" : "lock", 198 + j * 52, 178, 37);
    label(g, "◆ " + keys + " / 2", 597, 180, 22, "#ffda65");
    if (keys === 2 && floor === 3 && duel < 3) {
      label(g, "◆".repeat(duel) + "◇".repeat(3 - duel), 225, 181, 26);
      art(g, duel === 0 ? "gemblue" : duel === 1 ? "gemviolet" : "gemorange", X(arenas[duel]), Y(arenas[duel]), 54);
      ring(g, X(arenas[duel]), Y(arenas[duel]), 30, "#ff6565", 1 - lunging / 4.8);
    }
    if (keys < 2) for (let j = 0; j < keys; j++) label(g, "↑", X(gates[j]), Y(gates[j]), 37, "#72ebaf");
    if (keys === 2 && !call && !flight && !cleared) {
      const u = X(destination()), v = Y(destination());
      ring(g, u, v, 44 + 6 * Math.sin(c.t * 7), "#ffda6a");
      if (!wait && beacon < 0) label(g, "⇧", u, v + 78 + 7 * Math.sin(c.t * 6), 48, "#ffdc57");
    }
    if (!art(g, level === 10 || victory >= 0 ? "doorgold" : keys < 2 ? "r-lockgate" : "exitdoor", X(exit), Y(exit) + 32, 74, { at: 1 })) label(g, "⚑", X(exit), Y(exit), 46, "#89f8e4");
    for (const r of patrols) {
      const x = 60 + 60 * guard(r, t),
        y = Y(r * 11);
      actor(g, x, y);
      if (stun || (keys === 2 && Math.abs(x - X(destination())) < 54 && Math.abs(y - Y(destination())) < 60))
        g.globalAlpha = 0.23;
      if (victory >= 0) { g.restore(); continue; }
      if (art(g, level === 1 && t % 1 > 0.5 ? "eye2" : wardens[homeArt], x, y + 29 + 3 * Math.sin(6 * t + r), alarm ? 74 : 66, { at: 1, flip: guard(r, t + 0.04) < guard(r, t) })) { if (alarm) ring(g, x, y, 34, "#ff3128"); g.restore(); continue; }
      oval(g, x, y, 27, 24, alarm ? "#ff3128" : "#b44855");
      oval(g, x, y - 6, 23, 18, "#ff755e");
      oval(g, x, y - 4, 14, 12, "#fff4d7");
      oval(g, x, y - 4, 6, 10, "#362239");
      g.restore();
    }
    // A walker in front of a chest must keep his face. Only the
    // answer picture belongs in front of the moving character.
    if (call) for (const a of chests)
      if (!fill(g, "chest", X(a) - 31, Y(a) - 30, 62, 60)) slab(g, X(a) - 30, Y(a) - 29, 60, 58, "#d89042");
    if (pulse > 0) ring(g, X(me), Y(me), 30 + 145 * (0.36 - pulse), "#75f8ff");
    const k = Math.min(1, cool / lastStep), escape = Math.min(1, (2.15 - wait) / 1.05),
      x = victory >= 0 ? X(me) + (X(exit) - X(me)) * escape : X(me) * (1 - k) + X(from) * k,
      y = victory >= 0 ? Y(me) + (Y(exit) - Y(me)) * escape : flight ? Y(vault) + (Y(trail) - Y(vault)) * (flight / 0.55) ** 2 : Y(me) * (1 - k) + Y(from) * k;
    if (shield) ring(g, x, y, 28, "#89effe", shield / 6);
    if (dead) label(g, "✹", x, y, 49);
    else {
      const size = closeWalker(x, y+31, 201, .72, call ? chests : undefined, X, pictureY);
      oval(g,x,y+26,31,9,"#102f4788");
      walker(g, x, y + 31, "laberinto", { size });
    }
    // The contents sit above their chests, clear of the patrol lane.
    // A miss belongs to the previous call and never highlights the next.
    if (call) for (let i = 0; i < chests.length; i++) {
      const a = chests[i], w = call.options[i];
      c.item(g, w, call.mode, X(a), pictureY(a), glass.wide ? 90 : 91, {
        box: 97, hl: +(c.hintOn && w === call.target),
      });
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
      beacon = -1;
      step(dirs.indexOf(d));
    },
    destroy: remove,
    plan,
    act() {
      step(1);
    },
    down(p: Pt) {
      if (keys === 2 && !call && !wait && Math.abs(p.x - X(destination())) < 55 &&
          p.y >= Y(destination()) - 55 && p.y <= Y(destination()) + 110) {
        beacon = destination();
        return;
      }
      beacon = -1;
      const dx = p.x - X(me),
        dy = p.y - Y(me);
      step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 0) : dy > 0 ? 2 : 1);
    },
    dbg: () => ({
      chests,
      duel, victory, bolts, sealed,
      read,
      cool: flight || cool,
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
