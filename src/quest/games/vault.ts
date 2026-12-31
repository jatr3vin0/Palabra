import { plinth, token } from "./relief";
import { vista, closeWalker } from "./distance";
import { placed } from "../draw";
import { stage as glass, surround } from "../stage";
import { art, fill, floor } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { line, oval, slab, walker, ring, retain, type G } from "./field";
export const bombas: GameDef = {
  id: "bombas",
  mechanic: "crate-maze",
  name: { es: "Galería de chispas", en: "Spark Vault" },
  theme: "castle",
  icon: "💣",
  goal: 8,
  howto: {
    es: "Atrae guardianes con chispas. Busca la herramienta indicada y escapa.",
    en: "Lure guards with sparks. Retrieve the named tool and escape.",
  },
  make: (c) => guided(c, "bombas", () => vault(c, true)),
};
const N = 81,
  X = (p: number) => 72 + 72 * (p % 9),
  Y = (p: number) => (glass.wide ? 269 : 317) + 59.5 * Math.floor(p / 9);
const dirs: Dir[] = ["left", "up", "down", "right"];
function adj(p: number, d: number) {
  if (
    d < 0 ||
    d > 3 ||
    (d === 0 && p % 9 === 0) ||
    (d === 3 && p % 9 === 8) ||
    (d === 1 && p < 9) ||
    (d === 2 && p >= 72)
  )
    return -1;
  return p + [-1, -9, 9, 1][d];
}
type Seed = { bend: number; pos: number; wait: number; size: number; dir?: number; kicked?: boolean; delay?: number };
type Mask = { pos: number; prev: number; delay: number; slide: number; kind: number; gone: boolean };
function label(g: G, t: string, x: number, y: number, size = 26, col = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function vault(c: GameCtx, radio = false) {
  const remove = controls(c, "bombas", ["↑", "↓"]);
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const sector = Math.min(4, Math.floor((level - 1) / 2));
  const tones = ["#32305a", "#15505c", "#5b365e", "#214775", "#632e43"];
  // A second room changes the lanes as well as the material. Each cut
  // removes a pillar, so it can never seal the route back to the entrance.
  const courses = [
    ["castle", "meadow", "stoneblock", "horned2", "stepgrass", 1, [12,14,30,32,48,50]],
    ["wood", "roof", "cubeteal", "frog", "stepwood", 2, [10,28,46,64]],
    ["desert", "earth", "redrock", "crab", "stepdirt", 3, [28,30,32,34]],
    ["river", "water", "cubeteal", "turtle", "stepwater", 4, [10,28,46,30,32,34]],
    ["snow", "clouds", "icerock", "snowman", "stepsnow", 5, [12,32,48,68]],
    ["brick", "cave", "brick", "bat", "stepstone", 2, [14,30,48]],
    ["night", "asphalt", "cubeviolet", "eye1", "stepstone", 4, [10,16,64,70]],
    ["metal", "dungeon", "cubeblue", "alien1a", "stepmetal", 3, [28,52]],
    ["lava", "sunset", "cubered", "horned1", "stepstone", 5, [12,46,68]],
    ["marble", "night", "cubegold", "alien3a", "stepmetal", 5, [30,50]],
  ] as const;
  const [outer, inner, pillar, sentry, stepSound, bend, cuts] = courses[level - 1];
  const skyline = vista(["castle","city","desert","lagoon","peaks","mine","night","station","volcano","palgate-l"][level-1],
    ["r-castle","r-chimney","cactus","r-sailwhite","snowpine","crystal","r-moongate","r-aerial","deadtree","r-sungate"][level-1], "r-torchpost");
  const frost = level === 5 || level >= 9;
  const relay = level === 4 || level === 8 || level >= 9;
  const boss = level === 5 ? "snowman" : level === 10 ? "bossalien" : "";
  const maxLives = c.lives;
  let charge = 0, heat = 0, reserve = 0, frozen = 0, shock = 0, vent = 0;
  let escaping = false, aim = -1, crown = -1;
  let lesson: Round | undefined, lessonAt = -1, lessonTime = 0, surge = 0;
  const seams = new Uint8Array(N);
  const wall = new Uint8Array(N),
    glow = new Float32Array(N),
    prize = new Uint8Array(N);
  const masks: Mask[] = [],
    seeds: Seed[] = [];
  let pos = 0,
    prev = 0,
    walk = 0,
    tap = -1,
    hold = -1,
    stage = 0,
    exit = 80,
    blink = 0,
    retry = 0,
    clear = 0,
    time = 0,
    left = 0,
    range = 2,
    capacity = 1,
    broke = 0,
    hits = 0,
    linked = 0;
  const stages = 2;
  let call: Round | undefined,
    tool = 0,
    slots: number[] = [],
    wait = 0,
    protect = false,
    flash = 0;
  const numbers = [
    "",
    T.chargeOne,
    T.chargeTwo,
    T.chargeThree,
    T.count4,
    T.count5,
    T.count6,
    T.count7,
    T.count8,
    T.count9,
    T.count10,
  ];
  const trail: number[] = [];
  let remote = false,
    kick = false,
    glove = false,
    face = 3,
    ringStep = 10,
    trap = false,
    perfect = true;
  let read = 0;
  const quota = () => Math.floor((c.goal * stage) / stages);
  function deliver() {
    if (!radio || c.progress >= quota() || seeds.length || c.over || glow.some(t => t > 0 && t <= .48)) return;
    slots = [];
    const n = paths(pos, true);
    // Only offer crates that can each be reached without walking over another.
    // A distant corner behind a closing patrol is a trap even when the
    // static maze has a path. Rank by both travel time and interception.
    const cost = (p: number) => {
      const tiles = (a: number) => Math.abs((p % 9) - (a % 9)) + Math.abs(Math.floor(p / 9) - Math.floor(a / 9));
      let intercept = N;
      for (const m of masks) intercept = Math.min(intercept, tiles(m.pos));
      const distance = tiles(pos);
      return Math.abs(distance - (4 + ((tool + sector) % 3))) + Math.max(0, 3 + distance / 3 - intercept) * 3;
    };
    const candidates = Array.from(q.slice(1, n)).sort((a, b) => cost(a) - cost(b));
    // A locally good choice can cut off both remaining pockets. Try another
    // branch instead of leaving the board without a call.
    // Four routes past the first vault. In a tight pocket, prefer three
    // independent paths over trapping one pickup behind another.
    let places = level === 1 && stage === 1 ? 3 : 4;
    function place(start: number): boolean {
      for (let index = start; index < candidates.length; index++) {
        const p = candidates[index];
        // Leave the exit row for movement. On the shorter phone layouts
        // the edge of a circular pickup there can touch the action pad.
        if (p >= 72 || prize[p] || glow[p] || slots.some((a) => Math.hypot(X(a) - X(p), Y(a) - Y(p)) < 145))
          continue;
        slots.push(p);
        let valid = true;
        for (const goal of slots) {
          paths(pos, true, goal);
          if (step[goal] === -1) {
            valid = false;
            break;
          }
        }
        if (valid && (slots.length === places || place(index + 1))) return true;
        slots.pop();
      }
      return false;
    }
    let fit = place(0);
    if (!fit && places > 3) {
      places = 3;
      fit = place(0);
    }
    if (fit) {
      call = c.round(places);
      slots = placed(slots, X, Y, call.options.map((w) => w.es));
      read = 3.2;
      aim = -1;
    } else slots = [];
  }
  function collect() {
    if (!call) return;
    const i = slots.indexOf(pos);
    if (i < 0) return;
    const w = call.target,
      ok = w === call.options[i];
    c.answer(ok, X(pos), Y(pos));
    shock = .055;
    protect = ok;
    if (ok) capacity = 2;
    if (ok) {
      surge = .85;
      kick = true;
      if (charge) reserve = 1;
      charge = stage === 1 ? bend : 1 + (bend % 5);
      if (frost) {
        frozen = 2.05;
        cue("sleigh", pos);
      }
      // A streak cools the powder magazine. Armor alone cannot keep it
      // from blowing if the player always runs to the nearest picture.
      if (heat && c.combo === 4) {
        heat--;
        if (c.lives < maxLives) c.lives++;
        cue("splash", pos);
      }
      if (c.progress >= quota()) {
        if (wall[exit]) {
          wall[exit] = 0;
          cue("gate", exit, .65);
          c.fx.burst(X(exit), Y(exit), "#ffd963", 38);
        }
        if (boss && crown >= 0) {
          cue("zapbig", crown);
          c.fx.burst(X(crown), Y(crown), "#7cffff", 42);
          crown = -1;
        }
      }
      flash = 1.55;
      for (const m of masks) m.delay = Math.max(m.delay, 1.1);
      left += 9;
      c.fx.burst(X(pos), Y(pos), "#8af8fb", 12);
    }
    if (!ok) {
      charge = reserve = 0;
      heat++;
      vent = .85;
      lesson = call;
      lessonAt = slots[call.options.indexOf(call.target)];
      lessonTime = 1.25;
      if (heat >= 3 && !c.over) {
        c.fx.burst(530, 191, "#ff5e28", 65);
        c.finish(false);
      }
      blink = Math.max(blink, 1.75);
      c.fx.burst(X(pos), Y(pos), "#ff653a", 35);
    }
    call = undefined;
    slots = [];
    tool++;
    wait = 2.6;
  }
  function setup() {
    stage++;
    charge = reserve = frozen = 0;
    escaping = false;
    aim = crown = -1;
    seams.fill(0);
    remote = kick = glove = trap = false;
    ringStep = 10;
    perfect = true;
    trail.length = 0;
    call = undefined;
    tool = 0;
    wait = 0;
    protect = false;
    pos = prev = 0;
    walk = 0;
    hold = tap = -1;
    blink = 1.4;
    left = 62;
    range = 2;
    capacity = 1;
    wall.fill(0);
    prize.fill(0);
    glow.fill(0);
    masks.length = seeds.length = 0;
    exit = (stage + level) % 2 ? 72 : 80;
    for (let p = 0; p < N; p++) {
      const x = p % 9,
        r = Math.floor(p / 9);
      if (x % 2 && r % 2) wall[p] = 1;
      else if (p > 10 && x > 0 && x < 8 && (p * 31 + stage * 13 + level * 7 + r * 5) % 11 < 3) wall[p] = 2;
    }
    for (const p of [3, 27, exit, 42]) wall[p] = 2;
    for (const p of [11, 19, 20, 21, 22, 23, 24, 25, 55, 56, 57, 58, 59, 60, 61, 29, 38, 47, 33, 51]) wall[p] = 0;
    prize[3] = 1;
    wall[42] = 2;
    prize[42] = 3;

    prize[27] = 2;
    wall[36] = 2;
    wall[40] = 2;
    for (const p of cuts) wall[stage === 1 ? p : 80 - p] = 0;
    // Split the top and bottom approaches differently on the return trip.
    if (stage === 2) for (const p of [4, 76]) wall[p] = 2;
    if (level === 2 || level === 4 || level >= 8) glove = true;
    if (level === 3 || level === 4 || level >= 9) range = 3;
    if (level === 6 || level >= 9) kick = true;
    if (level === 7 || level >= 9) remote = true;
    if (relay) for (const p of [3,27,42,40]) seams[p] = 1;
    if (boss) crown = 40;
    const start = [8, exit === 80 ? 72 : 80, 44, 56];
    for (let i = 0; i < 1 + Number(level > 1) + Number(stage === 2) + Number(level >= 6); i++) {
      const p = start[i];
      wall[p] = 0;
      masks.push({ pos: p, prev: p, delay: 1 + i * 0.5, slide: 0, kind: i % 3, gone: false });
    }
  }
  // One footprint for the fuse, navigation and actual damage. Secondary
  // arms turn from the last open tile, never through a solid pillar.
  function rays(p: number, n: number, visit: (i: number) => void, bend = 0) {
    visit(p);
    for (let d = 0; d < 4; d++) {
      let end = p;
      for (let k = 0; k < n; k++) {
        const tile = adj(end, d);
        if (tile < 0 || wall[tile] === 1) break;
        const stop = wall[tile] === 2;
        visit(tile);
        if (stop) break;
        end = tile;
      }
      if (!bend || end === p) continue;
      const clockwise = [1, 3, 0, 2][d];
      for (let side = 0; side < 2; side++) {
        if ((bend === 1 && side === 1) || (bend === 2 && side === 0)) continue;
        if ((bend === 3 && (d === 1 || d === 2)) || (bend === 4 && (d === 0 || d === 3))) continue;
        let branch = end;
        for (let k = 0; k < (bend === 5 ? 2 : 1); k++) {
          branch = adj(branch, side ? 3 - clockwise : clockwise);
          if (branch < 0 || wall[branch] === 1) break;
          const stop = wall[branch] === 2;
          visit(branch);
          if (stop) break;
        }
      }
    }
  }

  const pickups = ["", "campfire", "bomb", "lever"];
  const heard: Record<string, number> = {};
  function cue(name: Parameters<GameCtx["sfx"]>[0], tile: number, vol = 0.46) {
    const now = performance.now();
    if (now - (heard[name] ?? -Infinity) < 140) return;
    heard[name] = now;
    c.sfx(name, { pan: X(tile) / 360 - 1, vol });
  }
  const unlocked = () => !masks.length && (!radio || c.progress >= quota());
  function plant() {
    if (!retry && !clear && !c.over && seeds.length) {
      const s = seeds.find((a) => a.pos === pos);
      if (s && glove) {
        const mid = adj(pos, face),
          t = mid < 0 ? -1 : adj(mid, face);
        if (t >= 0 && !blocked(t)) {
          cue("whoosh", t);
          s.pos = t;
          s.kicked = true;
          if (t === (stage === 1 ? 22 : 58)) {
            wall[40] = 0;
            protect = true;
            left += 5;
            cue("gate", t);
          }
          return;
        }
      }
      if (remote && !s) {
        cue("flip", pos);
        for (const a of seeds) if (a.wait > 0) burst(a);
        return;
      }
    }
    if (retry || clear || c.over) return;
    if (seeds.length >= capacity || seeds.some((s) => s.pos === pos)) {
      cue("block", pos);
      for (const s of seeds) c.fx.burst(X(s.pos), Y(s.pos), "#ffb952", 8);
      return;
    }
    seeds.push({ pos, wait: 1.85, size: range, bend: charge });
    if (reserve) reserve--;
    else charge = 0;
    cue("tick", pos);
  }
  function burst(a: Seed, n = 1) {
    if (n > 1) {
      frozen=Math.max(frozen,1.1+.2*n);
      c.extraCoins += n;
      c.fx.popup(X(a.pos), Y(a.pos), numbers[n] ?? "×" + n, "#fff");
      if (radio && !call) c.say(numbers[Math.min(10, n)]);
    }
    a.wait = -1;
    shock = .065;
    cue(a.bend || n > 1 ? "boombig" : "pop", a.pos, 0.8);
    c.fx.burst(X(a.pos), Y(a.pos), a.bend ? "#55fff5" : "#ff9852", a.bend ? 38 : 19);
    rays(
      a.pos,
      a.size,
      (i) => {
        glow[i] = 0.48;
        if (wall[i] === 2) {
          wall[i] = 0;
          broke++;
          cue("plank", i);
          if (seams[i]) {
            // These safes discharge away from the miner. The discharge
            // breaks neighboring boxes but is never an untelegraphed hit.
            seams[i] = 0;
            cue("zap", i, .55);
            for (let d = 0; d < 4; d++) {
              const j = adj(i, d);
              if (j < 0 || wall[j] !== 2 || j === exit || j === crown) continue;
              wall[j] = 0;
              broke++;
              c.fx.burst(X(j), Y(j), "#7ceeff", 20);
            }
          }
          if (i === crown) {
            // The armored keeper retreats to the sealed door. The last
            // spoken charge breaks the seal even if you never hit its nest.
            crown = exit;
            cue("zapbig", i);
            protect = true;
            c.fx.burst(X(i), Y(i), "#ffeb8b", 39);
          }
          if (i === 42) remote = true;
          if (a.kicked && i === (stage === 1 ? 3 : 27)) {
            protect = true;
            capacity = 2;
          }
          if (!masks.length && i === 36 && !trap) {
            trap = true;
            masks.push({ pos: i, prev: i, kind: 2, gone: false, slide: 0, delay: 1.6 });
            glow[i] = 0;
          }
          c.fx.burst(X(i), Y(i), "#e19c5a", 7);
        }
        for (const b of seeds)
          if (b.wait > 0 && b.pos === i) {
            linked++;
            burst(b, n + 1);
          }
      },
      a.bend,
    );
  }
  const blocked = (p: number) => p < 0 || wall[p] || seeds.some((a) => a.pos === p);
  function hit(force = false) {
    if (retry || clear || (!force && blink > 0) || c.over) return;
    if (protect && !force) {
      protect = false;
      blink = 1.6;
      effect(c, "guard", X(pos), Y(pos));
      cue("guard", pos);
      return;
    }
    perfect = false;
    c.hurt(X(pos), Y(pos));
    retry = 0.9;
  }
  const q = new Int16Array(N),
    step = new Int8Array(N),
    danger = new Uint8Array(N);
  function paths(p: number, avoid = false, goal = -1) {
    step.fill(-1);
    step[p] = 4;
    q[0] = p;
    let n = 1;
    for (let j = 0; j < n; j++)
      for (let d = 0; d < 4; d++) {
        const t = adj(q[j], d);
        if (
          (avoid ? blocked(t) : t < 0 || wall[t]) ||
          step[t] !== -1 ||
          (avoid && ((slots.includes(t) && t !== goal) || glow[t] || masks.some((a) => a.pos === t)))
        )
          continue;
        step[t] = j === 0 ? d : step[q[j]];
        q[n++] = t;
      }
    return n;
  }
  function move(d: number) {
    if (d < 0 || walk) return;
    const t = adj(pos, d);
    face = d;
    const s = seeds.find((a) => a.pos === t);
    if (s && kick && !blocked(adj(t, d))) {
      s.kicked = true;
      cue("swish", t);
      s.dir = d;
      s.pos = adj(t, d);
      s.delay = 0.1;
    }
    if (blocked(t)) {
      if (tap === d && t >= 0) cue("block", t, .34);
      return;
    }
    trail.unshift(pos);
    trail.length = Math.min(6, trail.length);
    prev = pos;
    pos = t;
    walk = 0.168;
    cue(stepSound, pos, 0.36);
  }
  function update(dt: number) {
    if (c.over) return;
    if (shock > 0) { shock = Math.max(0, shock - dt); return; }
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    time += dt;
    blink -= dt;
    wait -= dt;
    flash -= dt;
    surge = Math.max(0, surge - dt);
    lessonTime = Math.max(0, lessonTime - dt);
    if (!lessonTime) lesson = undefined;
    vent = Math.max(0, vent - dt);
    frozen = Math.max(0, frozen - dt);
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (stage === stages) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        blink = 2.8;
        pos = prev = 0;
        walk = 0;
        tap = hold = aim = -1;
        left = Math.max(left, 20);
      }
      return;
    }
    left -= dt * c.calm;
    if (left <= ringStep && ringStep > 0) {
      if (radio && !call) c.say(numbers[ringStep]);
      for (const i of [9 - ringStep + 1, 72 + ringStep - 2])
        if (i !== exit && i > 0 && i < 80 && i !== pos && !masks.some((a) => a.pos === i) && !wall[i])
          glow[i] = Math.max(left, 1);
      ringStep--;
    }
    for (const s of seeds)
      if (s.dir !== undefined) {
        s.delay = (s.delay ?? 0) - dt;
        if (s.delay <= 0) {
          const j = adj(s.pos, s.dir);
          if (blocked(j)) s.dir = undefined;
          else {
            s.pos = j;
            s.delay = 0.1;
          }
        }
      }
    if (left <= 0) {
      hit(true);
      return;
    }
    walk = Math.max(0, walk - dt);
    if (!walk) {
      if (!c.cruising && !call && wait <= 0) {
        deliver();
        if (call) return;
      }
      collect();
      if (prize[pos]) {
        if (prize[pos] === 3) {
          remote = true;
        } else if (prize[pos] === 1) {
          kick = true;
          range = Math.min(4, range + 1);
          if (radio) {
            flash = 1.7;
          }
        } else {
          capacity = 2;
          glove = true;
        }
        cue(prize[pos] === 3 ? "servo" : prize[pos] === 1 ? "fire" : "power", pos, 0.55);
        prize[pos] = 0;
      }
      if (pos === exit && !masks.length && !glow[pos] && (!radio || c.progress >= quota())) {
        if (perfect) c.extraCoins += 3;
        if (left >= 40) c.extraCoins++;
        clear = 1.4;
        if (stage === stages) c.fx.confetti(720);
        for (const k of [18, 26, 54, 62, exit]) c.fx.burst(X(k), Y(k), "#ffdb48", 25);
        cue("door", exit, 0.66);
        return;
      }
      const key = dirs.findIndex((d) => c.held(d));
      if (aim >= 0 && (aim === pos || call || key >= 0)) aim = -1;
      if (aim >= 0) {
        paths(pos, true, aim);
        if (step[aim] >= 0) tap = step[aim];
        else { aim = -1; cue("block", pos); }
      }
      move(key >= 0 ? key : tap >= 0 ? tap : hold);
      tap = -1;
    }
    for (let i = 0; i < N; i++) glow[i] = Math.max(0, glow[i] - dt);
    for (const s of seeds) if (s.wait > 0) {
      s.wait -= dt;
      if (s.wait <= 0) burst(s);
      else if (s.wait <= 0.65 && s.wait + dt > 0.65) cue("clock", s.pos);
    }
    retain(seeds, (a) => a.wait > 0);
    if (glow[pos]) hit();
    for (const a of masks) {
      if (glow[a.pos]) {
        a.gone = true;
        hits++;
        cue(a.kind === 2 ? "troll" : a.kind === 1 ? "squish" : "growl", a.pos);
        c.fx.burst(X(a.pos), Y(a.pos), "#95ffce", 15);
        continue;
      }
      a.slide = Math.max(0, a.slide - dt * 3.6);
      if (!frozen) a.delay -= dt * c.calm;
      if (a.delay <= 0) {
        paths(a.pos);
        const lure = seeds.find(
          (s) =>
            Math.abs(X(s.pos) - X(a.pos)) + 72 * Math.abs(Math.floor(s.pos / 9) - Math.floor(a.pos / 9)) <=
            72 * (a.kind ? 3 : 5),
        );
        let d = step[lure?.pos ?? (a.kind === 2 ? (trail[2] ?? pos) : pos)];
        if (!lure && a.kind === 1 && a.prev !== a.pos && Math.floor(time * 2) % 3 === 1) {
          const k = [0, 1, 2, 3].find((i) => {
            const j = adj(a.pos, i);
            return j !== a.prev && !blocked(j) && [0, 1, 2, 3].some((v) => wall[adj(j, v)] === 1);
          });
          if (k !== undefined) d = k;
        }
        if (d >= 0 && d < 4) {
          const n = adj(a.pos, d);
          if (!(call && slots.includes(n)) && !masks.some((m) => m.pos === n)) {
            a.prev = a.pos;
            a.pos = n;
            a.slide = 1;
          }
        }
        a.delay = (a.kind ? 0.64 : 0.87) - level * 0.016;
      }
      if (!frozen && a.pos === pos && a.slide < 0.45) hit();
    }
    retain(masks, (a) => !a.gone);
    findShelter();
    if (!escaping && unlocked() && !wall[exit]) {
      escaping = true;
      cue("lock", exit, .6);
      c.fx.burst(X(exit), Y(exit), "#aaffdd", 22);
    }
  }
  setup();
  navigate(
    c,
    (word) => {
      const i = call?.options.indexOf(word) ?? -1;
      if (i >= 0) travelTo(slots[i]);
    },
    () => {
      read = reading(c, 0);
      tap = hold = -1;
    },
  );
  let shelter = -1;
  const warn = (i: number) => { danger[i] = 1; };
  function findShelter() {
    shelter = -1;
    if (!seeds.length || call || retry || clear) return;
    danger.fill(0);
    for (const s of seeds) rays(s.pos, s.size, warn, s.bend);
    if (!danger[pos]) return;
    // Use the same walkable cells as a tap. Never direct the player to a word.
    const n = paths(pos, true);
    for (let j = 1; j < n; j++) {
      const cell = q[j];
      if (danger[cell] || cell === exit || prize[cell]) continue;
      shelter = cell;
      return;
    }
  }
  function pilot() {
    travelTo(call ? slots[call.options.indexOf(call.target)] : -1);
  }
  function travelTo(goal: number) {
    const d = plan(goal);
    if (d === 4) plant();
    else if (d !== undefined) tap = d;
  }
  function plan(goal: number) {
    if (read) return;
    if (walk || retry || clear) return;
    danger.fill(0);
    for (const s of seeds) rays(s.pos, s.size, (i) => (danger[i] = 1), s.bend);
    const n = paths(pos, true, goal);
    if (danger[pos] || glow[pos]) {
      for (let j = 1; j < n; j++)
        if (!danger[q[j]]) {
          return step[q[j]];
        }
      return;
    }
    // A safe tile can become a trap while a fuse is burning. Keep moving
    // toward the chosen seal when safe, or retreat from an adjacent mask.
    if (seeds.length) {
      const heading = step[goal];
      if (call && heading >= 0 && heading < 4 && !danger[adj(pos, heading)]) return heading;
      if (masks.some((m) => Math.abs(X(m.pos) - X(pos)) + Math.abs(Y(m.pos) - Y(pos)) <= 72)) {
        for (let j = 1; j < n; j++) {
          const cell = q[j];
          if (
            !danger[cell] &&
            !danger[adj(pos, step[cell])] &&
            !masks.some((m) => Math.abs(X(m.pos) - X(cell)) + Math.abs(Y(m.pos) - Y(cell)) <= 72)
          )
            return step[cell];
        }
      }
      return;
    }
    if (call) {
      const t = goal;
      if (step[t] >= 0 && step[t] < 4) {
        return step[t];
      }
    }
    // Let the previous blast clear before deciding that the route needs another bomb.
    if (call && glow.some((value) => value > 0 && value <= 0.48)) return;
    if (unlocked() && !wall[exit] && step[exit] >= 0) {
      return step[exit] < 4 ? step[exit] : undefined;
    }
    let best = Infinity,
      target = -1;
    for (let j = 0; j < n; j++) {
      const t = q[j];
      if (glow[t]) continue;
      let score = Infinity;
      rays(
        t,
        range,
        (i) => {
          if (masks.some((a) => a.pos === i)) score = -105;
          else if (wall[i] === 2) score = Math.min(score, i === exit ? -70 : 6);
        },
        charge,
      );
      if (score === Infinity) continue;
      score += j * 0.44 + Math.abs(X(t) - X(exit)) / 174 + Math.abs(Y(t) - Y(exit)) / 174;
      if (score < best) {
        best = score;
        target = t;
      }
    }
    if (target === pos) return 4;
    if (target >= 0) return step[target];
  }
  function draw(g: G) {
    g.fillStyle = "#171734";
    g.fillRect(0, 0, 720, 1000);
    const painted = floor(g, stage === 1 ? outer : inner, glass.l - 20, glass.t - 20, glass.r - glass.l + 40, glass.b - glass.t + 40, { size: level === 9 ? 570 : 300, dim: level === 9 ? .58 : .23 });
    g.save();
    if (shock && !call) g.translate(5 * Math.sin(shock * 98), 0);
    skyline(g, 812, 252, c.t);
    if (!glass.wide) for(let j=0;j<7;j++) {
      const phase=(c.t*.54+j*.33)%1;
      oval(g,235+j*34+12*Math.sin(c.t*3+j),924-110*phase,3,4,level===5 ? "#c6fffaac" : "#ffba5aaf");
    }
    surround(g, X(0), X(8), 72, Y(0), Y(80), 61, (x, y, k) => {
      if (fill(g, pillar, x - 36, y - 31, 72, 62)) return;
      slab(g, x - 33, y - 29, 66, 59, "#555b89");
      slab(g, x - 30, y - 27, 60, 45, "#8491bf");
      if (k % 5 === 0) slab(g, x - 17, y - 21, 34, 26, "#ffd66c");
      else slab(g, x - 17, y - 21, 34, 26, "#59648f");
    }, 0.42);
    // The last correct tool opens the crate. If guards remain, pulse the
    // locked door and the guards together until it is safe to leave.
    const guarded = !retry && !clear && !call && !wall[exit] && c.progress >= quota() && masks.length > 0;
    const pulse = 3 * Math.sin(time * 5);
    for (let i = 0; i < N; i++) {
      const x = X(i),
        y = Y(i);
      if (!painted) slab(g, x - 35, y - 30, 70, 60, i % 2 ? tones[(sector + stage - 1) % 5] : "#242342", 8);
      else if (i % 2) { g.fillStyle = "#00000018"; g.fillRect(x - 36, y - 30.5, 72, 61); }
      if(wall[i]===1)plinth(g,x-34,y-30,68,49,1+sector%5,12);
      if (wall[i] === 1 && fill(g, pillar, x - 30, y - 27, 60, 46)) {
        // a stone nobody can blow up
      } else if (wall[i] === 1) {
        slab(g, x - 33, y - 29, 66, 59, "#555b89");
        slab(g, x - 30, y - 27, 60, 45, "#8491bf");
        slab(g, x - 17, y - 21, 34, 26, "#59648f");
      } else if (wall[i] === 2) {
        const box = token(g,0,x,y,72)||fill(g, "crate", x - 34, y - 31, 68, 62, { one: true });
        if (!box) slab(g, x - 33, y - 29, 66, 58, "#bc7347");
        if (!box) slab(g, x - 26, y - 26, 52, 52, "#763947");
        if (!box) for (const k of [-1, 1]) line(g, x - 23, y + k * 23, x + 23, y - k * 23, "#eea955", 9);
        if (i === exit) {
          ring(g, x, y, 30, "#ffea87");
          slab(g, x - 26, y - 15, 52, 30, "#50234c");
          label(g, "➜", x, y, 32, "#fff8b2");
        } else if (prize[i]) art(g, pickups[prize[i]], x, y, 37);
      } else if (i === exit) {
        if (art(g, unlocked() ? "exitdoor" : "lockdoor", x, y + 32, 74, { at: 1 })) { if (unlocked()) ring(g, x, y, 38 + 3 * Math.sin(time * 6), "#7dffd8"); }
        else slab(g, x - 28, y - 31, 56, 62, unlocked() ? "#16b997" : "#82455b");
        if (guarded) ring(g, x, y, 32 + pulse, "#ffba63");
        else if (escaping && !retry && !clear && !glow[i]) {
          // Draw attention back to the door when the last guard falls.
          const rise = 6 * Math.sin(time * 5);
          for (const d of [-1, 1]) {
            line(g, x + d * 16, y - 53 + rise, x, y - 40 + rise, "#0c342e", 12);
            line(g, x + d * 16, y - 53 + rise, x, y - 40 + rise, "#74ffd4", 6);
          }
        }
        if (!painted) label(g, unlocked() ? "➜" : "▥", x, y, 36);
      } else if (prize[i]) art(g, pickups[prize[i]], x, y, 54);
      if (i === 36 && wall[i]) label(g, "⚠", x, y, 21);
      if (wall[i] === 2 && seams[i]) art(g, "bolt", x + 19, y - 12, 32);
      if (i === crown) {
        const energy = quota() - Math.floor(c.goal * (stage - 1) / stages);
        ring(g, x, y, 36, "#ffcd55", (quota() - c.progress) / energy);
        art(g, boss, x, y + 28, 63, { at: 1, rot: Math.sin(c.t * 4) * .12 });
      }
      if (i === exit && escaping) {
        for (let j = 0; j < 3; j++) {
          const t = (c.t * .8 + j / 3) % 1;
          art(g, "e-sparkles", x + 26 * Math.sin(j * 2), y - t * 48, 28, { alpha: 1 - t });
        }
      }
      if (glow[i]) {
        if (art(g, "e-boom", x, y, 80 + Math.sin(time * 28) * 6)) continue;
        oval(g, x, y, 35, 30, "#ff6330");
        oval(g, x, y, 26 + Math.sin(time * 28) * 4, 26, "#ffd66c");
        label(g, "✦", x, y, 46);
      }
    }
    for (const s of seeds) {
      g.save();
      g.globalAlpha = 0.86 + 0.14 * Math.sin(time * (s.wait < 0.65 ? 14 : 10));
      rays(
        s.pos,
        s.size,
        (i) => {
          slab(g, X(i) - 32, Y(i) - 25, 64, 50, "#ad1d32cf", 8);
          line(g, X(i) - 20, Y(i) + 21, X(i) + 20, Y(i) + 21, s.bend ? "#4dfff1" : "#ffb229", 6);
          label(g, "!", X(i), Y(i), 36, "#fff7cd");
        },
        s.bend,
      );
      g.restore();
    }
    if (shelter >= 0 && !call && seeds.length && !retry && !clear) {
      const x = X(shelter), y = Y(shelter);
      ring(g, x, y, 29 + 3 * Math.sin(time * 7), "#85ffd3");
      art(g, "e-boots", x, y - 4 * Math.sin(time * 7), 51);
    }
    for (const a of seeds) {
      const x = X(a.pos),
        y = Y(a.pos);
      const pic = token(g,3,x,y,66+5*Math.sin(time*14),time*.74)||art(g, "bomb", x + 3, y - 3, 60 + 5 * Math.sin(time * 14));
      if (!pic) oval(g, x, y, 26, 26, "#ce4685");
      ring(g, x, y, 32, "#ffe884", a.wait / 1.85);
      if (!pic) label(g, "✦", x, y, 32);
    }
    for (const a of masks) {
      const x = X(a.pos) + (X(a.prev) - X(a.pos)) * a.slide,
        y = Y(a.pos) + (Y(a.prev) - Y(a.pos)) * a.slide;
      if (guarded) ring(g, x, y, 32 + pulse, "#ffba63");
      else if (a.kind === 2) ring(g, x, y, 28, "#ff916b");
      if (frozen) ring(g, x, y, 35, "#8bfcff");
      if(!frozen && a.delay<.24)token(g,55,x,y-32,21,time*4);
      if (art(g, a.kind && level <= 2 ? "horned3" : sentry, x, y + 30, 64, { at: 1, flip: X(a.prev) > X(a.pos) })) continue;
      oval(g, x, y, 30, 27, a.kind ? "#ee9841" : "#cb508b");
      slab(g, x - 25, y - 12, 50, 21, "#40224e");
      for (const k of [-1, 1]) oval(g, x + k * 10, y - 2, 6, 7, "#ffefa7");
    }
    if (!retry) {
      const x = X(pos) + ((X(prev) - X(pos)) * walk) / 0.168,
        y = Y(pos) + ((Y(prev) - Y(pos)) * walk) / 0.168;
      const size = closeWalker(x, y+35, 224, .62, call ? slots : undefined, X, Y);
      oval(g,x,y+30,31,8,"#15102e85");
      walker(g, x, y + 35, "vault", { size });
      if (blink > 0 || protect) ring(g, x, y + 35 - size*54, size*60, protect ? "#fff17e" : "#acfaff");
    }
    if (surge > 0 && !call && !retry) {
      const t = 1 - surge / .85;
      const to = crown < 0 ? exit : crown;
      const x = X(pos) + t * (X(to) - X(pos)), y = Y(pos) + t * (Y(to) - Y(pos));
      art(g, "bolt", x, y - 38 * Math.sin(t * Math.PI), 49, { rot: t * 5 });
    }
    if (charge && !retry) {
      const x = X(pos),
        y = Y(pos);
      ring(g, x, y, 34 + 3 * Math.sin(c.t * 10), "#5cffef");
      label(g, "✦", x + 23, y - 18, 30, "#7afff5");
    }
    for (const s of seeds) {
      const x = X(s.pos),
        y = Y(s.pos),
        r = 35 + 3 * Math.sin(time * 19);
      ring(g, x, y, r, "#ff7637");
      ring(g, x, y, r + 3, "#ffef92", s.wait / 1.85);
      oval(g, x + 22, y - 19, 16, 16, "#9b1641");
      label(g, String(Math.ceil(s.wait)), x + 22, y - 19, 24);
    }
    g.restore();
    if (lesson && !call && !retry && !clear) {
      const x = X(lessonAt), y = Y(lessonAt);
      ring(g, x, y, 47, "#8effbf");
      c.item(g, lesson.target, lesson.mode, x, y, 87, { box: 92, hl: 1 });
    }
    if (call)
      for (let i = 0; i < call.options.length; i++) {
        const x = X(slots[i]),
          y = Y(slots[i]),
          w = call.options[i];
        slab(g, x - 34, y - 30, 68, 60, "#1b7277");
        c.item(g, w, call.mode, x, y, 87, { box: 92, hl: +(c.hintOn && call.target === w) });
      }
    slab(g, 0, 159, 720, 58, "#171734", 0);
    label(g, "◆ " + stage + " / " + stages, 89, 191);
    if (remote) art(g, "lever", 173, 189, 37);
    if (glove) art(g, "e-handup", 211, 189, 36);
    if (kick) art(g, "e-boots", 249, 189, 38);
    art(g, sentry, 299, 190, 36);
    label(g, String(masks.length), 340, 191);
    if (reserve) art(g, "bomb", 374, 190, 32);
    art(g, "bomb", 389, 188, 42 + (charge ? Math.sin(c.t * 6) * 4 : 0));
    for (let i = 0; i < 3; i++) {
      const x = 505 + i * 25;
      if (heat > i) art(g, "campfire", x, 189, vent > 0 ? 39 : 31);
      else ring(g, x, 189, 8, "#8298b8");
    }
    label(
      g,
      (charge ? ["", "↱", "↰", "↔", "↕", "✥"][charge] : "✦") + " " + range,
      454,
      191,
      flash > 0 ? 32 : 26,
      charge ? "#66fff1" : "#ffffff",
    );
    label(g, Math.ceil(left) + " s", 642, 191, 26, left < 10 ? "#ff8051" : "#ffdd92");
    if (retry || clear) {
      slab(g, 138, 445, 444, 84, "#171642");
      label(g, clear ? "✦ ✓ ✦" : "↶", 360, 487, 32);
    }
  }
  onSurge(c, () => {
    capacity = 2;
    protect = true;
  });
  return {
    draw,
    update,
    solve: pilot,
    destroy: remove,
    plan,
    act: plant,
    dir(d: Dir) {
      aim = -1;
      tap = dirs.indexOf(d);
    },
    down(p: Pt) {
      if (p.y >= 866) plant();
      else {
        const dx = p.x - X(pos),
          dy = p.y - Y(pos);
        const col = Math.round((p.x - X(0)) / 72), row = Math.round((p.y - Y(0)) / 59.5);
        const cell = col + row * 9;
        if (Math.hypot(dx, dy) < 41) plant();
        else if (!call && col >= 0 && col < 9 && row >= 0 && row < 9 && !blocked(cell)) {
          aim = cell;
          hold = tap = -1;
        }
        else tap = hold = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 3) : dy < 0 ? 1 : 2;
      }
    },
    up() {
      hold = -1;
    },
    dbg: () => ({
      pos,
      read,
      walk,
      retry,
      clear,
      wall: Array.from(wall),
      prize: Array.from(prize),
      masks,
      stage,
      exit,
      seeds,
      broke,
      hits,
      call,
      slots,
      protect,
      linked,
      glow, heat, reserve, frozen, aim,
      range,
      capacity,
      blink,
      left,
    }),
  };
}
