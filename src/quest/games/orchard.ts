import { plinth, token } from "./relief";
// CONTRACT fixed: [nearO, fastO, hotO] swappable: [orchard pickups]
import { placed } from "../draw";
import { vista } from "./distance";
import { stage } from "../stage";
import { art, floor, hasArt } from "./paint";
import { surround } from "../stage";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { slab, line, oval, ring, type G } from "./field";
export const serpiente: GameDef = {
  id: "serpiente",
  mechanic: "snake",
  name: { es: "La Serpiente Hambrienta", en: "The Hungry Snake" },
  icon: "🐍",
  theme: "desert",
  goal: 8,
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
  Y = (a: number) => 222 + row(a) * 48;
const distance = (a: number, b: number) => Math.abs((a % N) - (b % N)) + Math.abs(row(a) - row(b));
function step(a: number, d: number) {
  const b = a + delta[d];
  return b < 0 || b >= 144 || distance(a, b) !== 1 ? -1 : b;
}
export function bites(body: number[], head: number, grow: boolean) {
  const i = body.indexOf(head);
  return i >= 0 && (grow || i < body.length - 1);
}
function msg(g: G, t: string, x: number, y: number, size = 25, col = "#fdf3ce") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function orchard(c: GameCtx, radio = false) {
  const remove = controls(c, "serpiente", ["↑", "↓"]);
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const body: number[] = [],
    turns: number[] = [],
    rocks = new Set<number>(), bridges=new Set<number>();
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
    read = 0,
    extra = 0,
    slow = 0,
    rest = 0;
  const biome = Math.min(4, Math.floor((level - 1) / 2));
  const colors = ["#235847", "#22467a", "#643372", "#78432c", "#692946"];
  // Ground, obstacle, fringe, side gates, vertical gates and the first orchard.
  const [land, obstacle, fringe, gates, shafts, beds] = [
    ["meadow", "rock", "bush", [3, 8], [], [28, 29, 114, 115]],
    ["snow", "icerock", "snowpine", [2, 9], [], [27, 39, 51, 92, 104, 116]],
    ["desert", "cactus", "deadtree", [], [2, 9], [28, 29, 30, 31, 112, 113, 114, 115]],
    ["wood", "log", "treetop", [1, 10], [5], [27, 39, 51, 52, 91, 92, 104, 116]],
    ["cave", "crystal", "gemviolet", [2, 6, 9], [6], [29, 40, 43, 50, 57, 86, 93, 100, 103, 114]],
    ["river", "r-hollowlog", "r-swamptree", [1, 4, 9], [3], [25, 26, 27, 44, 45, 46, 97, 98, 99, 116, 117, 118]],
    ["castle", "stoneblock", "ruin", [3, 8], [2, 6, 9], [26, 27, 32, 33, 38, 45, 98, 105, 110, 111, 116, 117]],
    ["lava", "redrock", "r-nighttree", [1, 5, 9], [4, 7], [26, 39, 52, 29, 30, 43, 56, 87, 100, 113, 114, 91, 104, 117]],
    ["night", "r-manastar", "r-moongate", [1, 4, 7, 10], [2, 5, 9], [28, 31, 38, 45, 52, 55, 18, 125, 88, 91, 98, 105, 112, 115]],
    ["marble", "r-goldtree", "r-sungate", [2, 5, 8, 10], [2, 5, 8, 10], [26, 28, 31, 33, 39, 41, 42, 44, 51, 56, 87, 92, 99, 104, 112, 115]],
  ][level-1] as [string,string,string,number[],number[],number[]];
  const grove = vista(["meadow","peaks","desert","jungle","cave","lagoon","castle","volcano","night","palace"][level-1],fringe,obstacle);
  const side = (i: number) => (i % 12 === 0 || i % 12 === 11) && gates.includes(row(i));
  const shaft = (i: number) => (i < 12 || i >= 132) && shafts.includes(i%12);
  const portal = (i: number) => side(i) || shaft(i);
  const threshold = () => Math.floor(zone*c.goal/3);
  const full = c.lives;
  let restored = 0, linked = 0, repairs = 0, freeze = 0, exit = -1;
  let bank = 0,
    ride = 0,
    drift = false,
    lastPlan = -1;
  let egg = -1,
    chili = -1,
    birth = 0,
    heat = 0,
    fresh = 0,
    mobile = false,
    stolen = 0,
    molt = 0;
  const rival: number[] = [];
  function travel(a: number, d: number) {
    if (shaft(a)) {
      if (d === 1 && a < 12) return a + 132;
      if (d === 2 && a >= 132) return a - 132;
    }
    if (side(a)) {
      if (a % 12 === 0 && d === 0) return a + 11;
      if (a % 12 === 11 && d === 3) return a - 11;
    }
    return step(a, d);
  }
  function target() {
    return call ? spots[call.options.indexOf(call.target)] : food;
  }
  // A fruit or exit needs an approach and a way back out.
  function routes(n: number) {
    let exits = 0;
    for (let d = 0; d < 4; d++) {
      const a = travel(n, d);
      if (a >= 0 && !rocks.has(a)) exits++;
    }
    return exits;
  }
  function drop() {
    if (c.cruising || !radio || call || c.progress >= Math.floor((zone * c.goal) / 3) || rest > 0) return;
    if (zone === 3 && c.progress === c.goal - 1 && eaten < quota()) return;
    const free = Array.from({ length: 144 }, (_, i) => i).filter(
      (i) =>
        !rocks.has(i) &&
        row(i) >= 1 &&
        row(i) <= 10 &&
        i % 12 > 0 &&
        i % 12 < 11 &&
        !(i % 12 === 1 && portal(i - 1)) &&
        !(i % 12 === 10 && portal(i + 1)) &&
        !(row(i) === 1 && shaft(i-12)) &&
        !(row(i) === 10 && shaft(i+12)) &&
        routes(i) >= 3 &&
        distance(i, food) > 2 &&
        distance(i, body[0]) >= 4 &&
        body.every((b) => distance(i, b) > 1) &&
        i !== egg &&
        i !== chili &&
        !rival.includes(i),
    );
    const start = (moves + zone * 19 + level * 11) % 144;
    for (let j = 0; j < 144; j++) {
      const k = (j + start) % 144;
      if (!free.includes(k) || spots.some((a) => distance(a, k) < 4 || Math.hypot(X(a) - X(k), Y(a) - Y(k)) < 120) || [0, 11, 132, 143].includes(k)) continue;
      spots.push(k);
      if (spots.length === 3) break;
    }
    if (spots.length < 3) {
      spots = [];
      return;
    }
    drift = false;
    turns.length = 0;
    lastPlan = -1;
    // A word may arrive between steps, even one frame before a wall.
    // Discard steering aimed at the old fruit and wait for a new direction.
    ready = true;
    elapsed = 0;
    call = c.round(3);
    spots = placed(spots, X, Y, call.options.map(w => w.es));
    read = 3.2;
  }
  function take(n: number) {
    if (!call || !spots.includes(n)) return;
    const ok = n === target();
    c.answer(ok, X(n), Y(n));
    freeze = 0.048;
    if (ok) {
      if (++linked === 4 && c.lives < full && repairs < 2) {
        c.lives++;
        repairs++;
        restored = 1.35;
        c.sfx("power");
      }
      if (eaten < quota()) eaten++;
      if (c.progress >= c.goal && zone === 3) {
        exit = n;
        clear = 2.1;
        c.sfx("warp");
        c.fx.confetti(720);
      }
      if(body.length>4 || eaten%3===0){
        const distance=(i:number)=>Math.abs(X(n)-X(i))+Math.abs(Y(n)-Y(i));
        const nearest=[...rocks].sort((a,b)=>distance(a)-distance(b))[0];
        if(nearest!==undefined){rocks.delete(nearest);bridges.add(nearest);c.fx.burst(X(nearest),Y(nearest),"#ffe883",14)}
      }
      if (body.length > 4) body.length = Math.max(4,body.length-4);
      bank = Math.min(3, bank + 2);
      c.fx.burst(X(n), Y(n), "#79fff3", 30);
      slow = 24;
      extra = 0;
      score += 250;
    } else {
      // A miss adds a growth penalty. Give the next turn back to the
      // player before advancing, especially when a seal borders a rock.
      ready = true;
      elapsed = 0;
      linked = 0;
      extra += 3;
      bank = 0;
      c.fx.burst(X(n), Y(n), "#ff804f", 29);
    }
    turns.length = 0;
    drift = false;
    call = undefined;
    spots = [];
    rest = 2;
  }
  const quota = () => threshold() - Math.floor((zone - 1)*c.goal/3) + 1;
  const tempo = () =>
    0.278 +
    (slow > 0 ? 0.068 : 0) -
    0.009 * zone -
    0.003 * eaten -
    0.025 * Math.floor(eaten / 5) -
    (heat > 0 ? 0.06 : 0);
  function spawn(theft = false) {
    const open = [];
    for (let n = 0; n < 144; n++)
      if (
        n !== egg &&
        n !== chili &&
        !rival.includes(n) &&
        !spots.some((a) => distance(a, n) < 2) &&
        !rocks.has(n) &&
        !portal(n) &&
        routes(n) >= 3 &&
        !body.includes(n) &&
        distance(body[0], n) >= 5
      )
        open.push(n);
    food = open[Math.floor(Math.random() * open.length)] ?? open[0];
    fresh = 0;
    mobile = level >= 2 && eaten < quota() && (level === 6 || eaten % 2 === 1);
    if (!theft && mobile && radio && !call && eaten > 0 && c.progress >= threshold()) c.say(T.fastO);
    if (!theft && level >= 5 && eaten < quota() && egg < 0 && !rival.length) {
      egg = open.find((n) => n !== food) ?? -1;
      birth = level === 10 ? 9 : 16;
    }
    if (!theft && level >= 8 && chili < 0 && !eaten) {
      chili = open.find((n) => n !== food && n !== egg) ?? -1;
    }
  }
  const lastVisit = new Int32Array(144);
  function start() {
    lastVisit.fill(-100);
    read = 0;
    body.splice(0, body.length, 76, 75, 74, 73);
    turns.length = 0;
    heading = 3;
    elapsed = 0;
    ready = true;
    bank = ride = 0;
    drift = false;
    lastPlan = -1;
    spots = [];
    extra = slow = rest = 0;
    call = undefined;
    rocks.clear();bridges.clear();
    egg = chili = -1;
    heat = 0;
    rival.length = 0;

    for (const a of beds) rocks.add(zone === 1 ? a : zone === 2 ? row(a)*12+11-a%12 : 143-a);
    if (zone === 2) for (const a of [18,125]) rocks.add(a);
    if (zone === 3) for (const a of [16,19,124,127]) rocks.add(a);
    exit = -1;
    spawn();
  }
  start();
  function turn(d: number) {
    const prev = turns[turns.length - 1] ?? heading;
    if (dead || clear || c.over || turns.length >= 2 || d < 0 || d > 3 || (body.length > 1 && prev + d === 3)) return;
    ready = false;
    if (d !== prev) turns.push(d);
  }
  let rustle = -Infinity;
  function advance() {
    const prev = heading;
    heading = turns.shift() ?? heading;
    if (heading !== prev && performance.now() - rustle > 155) {
      rustle = performance.now();
      c.sfx("tick", { vol: 0.32, pan: (X(body[0]) - 360) / 480, pitch: heading - 1 });
    }
    let n = travel(body[0], heading),
      grow = !call && n === food && (eaten < quota() || c.progress >= threshold());
    if (bank && (n < 0 || rocks.has(n) || bites(body, n, grow || extra > 0))) {
      const dir = plan(food);
      if (dir) {
        const next = travel(body[0], dirs.indexOf(dir));
        if (next >= 0 && !rocks.has(next) && !bites(body, next, next === food || extra > 0)) {
          bank--;
          turns.length = 0;
          heading = dirs.indexOf(dir);
          n = next;
          grow = !call && n === food && (eaten < quota() || c.progress >= threshold());
          ride = 0.7;
          c.sfx("jump");
          c.fx.burst(X(body[0]), Y(body[0]), "#81eaff", 28);
        }
      }
    }
    if (n < 0 || rocks.has(n) || bites(body, n, grow || extra > 0)) {
      if (c.t < 5) { ready = true; turns.length = 0; c.sfx("guard"); return; }
      dead = 1.1;
      freeze = 0.05;
      c.hurt(X(body[0]), Y(body[0]));
      c.fx.burst(X(body[0]), Y(body[0]), "#f95969", 20);
      return;
    }
    if (distance(body[0], n) > 1) {
      ride = 0.75;
      c.sfx("flip", { pan: (X(n) - 360) / 520 });
      c.fx.burst(X(n), Y(n), "#eb81ff", 24);
      c.fx.burst(X(body[0]), Y(body[0]), "#7fdbff", 18);

    }
    lastVisit[body[0]] = moves++;
    fresh++;
    if (body.slice(3).filter((b) => distance(b, n) === 1).length >= 2) {
      score += 125;

      c.fx.popup(X(n), Y(n), T.nearO, "#ff8");
    }
    if (n === egg) {
      egg = -1;
      score += 500;
      c.sfx("magic");
      slow = Math.max(14, slow);
    }
    if (n === chili) {
      chili = -1;
      heat = 10;
      if (radio && !call && c.progress >= threshold()) c.say(T.hotO);
      c.sfx("sizzle");
    }
    if (heat && --heat % 3 === 0 && body.length > 4) {
      body.pop();
      molt++;
      c.sfx("cloth", { vol: 0.4 });
      score += 50;
    }
    if (egg >= 0 && --birth <= 0) {
      c.sfx("woodbig");
      rival.push(egg);
      egg = -1;
    }
    if (!call && rival.length && moves % 3 === 0 && !grow && eaten < quota()) {
      const j = [0, 1, 2, 3]
        .map((d) => travel(rival[0], d))
        .filter((b) => b >= 0 && !rocks.has(b) && !body.includes(b) && !rival.includes(b) && !spots.includes(b))
        .sort((a, b) => distance(food, a) - distance(food, b))[0];
      if (j !== undefined) {
        rival.unshift(j);
        if (rival.length > 3) rival.pop();
        if (j === food) {
          stolen++;
          c.sfx("swish");
          spawn(true);
        }
      }
    }
    if (!call && !grow && mobile && distance(n, food) < 3) {
      const j = [0, 1, 2, 3]
        .map((d) => step(food, d))
        .find(
          (b) =>
            b >= 0 &&
            routes(b) >= 3 &&
            !rocks.has(b) &&
            !spots.includes(b) &&
            !body.includes(b) &&
            distance(n, b) > distance(n, food),
        );
      if (j !== undefined) {
        food = j;
        c.sfx("boing", { vol: 0.38 });
      }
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

      c.sfx("pop");
      c.fx.burst(X(n), Y(n), "#ffd45b", 9);
      if (eaten >= quota()) {
        clear = 1.15;
        c.sfx("confetti");
        for (const a of body) c.fx.burst(X(a), Y(a), "#ffd54a", 12);

        return;
      }
      eaten++;
      if (drift) {
        // A tap books only the requested trip, never the next fruit or exit.
        drift = false;
        ready = true;
        elapsed = 0;
        turns.length = 0;
      }
      spawn();
    }
    drop();
  }
  function update(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    dt *= c.speed;
    restored = Math.max(0,restored-dt);
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) {
        // Keep the exact question and its three locations. Shed the tail
        // in place and wait for a safe turn, even if the last input was held.
        body.length = 1;
        turns.length = 0;
        drift = false;
        ready = true;
        elapsed = extra = bank = linked = 0;
        lastPlan = -1;
        if (call) read = reading(c,0.6);
      }
      return;
    }
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (exit >= 0 && clear <= 1.35 && clear + dt > 1.35) {
        c.fx.burst(X(exit),Y(exit),"#fff079",48);
        c.sfx("confetti");
      }
      if (!clear) {
        if (zone === 3) {
          c.finish(c.progress >= c.goal);
          return;
        }
        zone++;
        eaten = 0;
        start();
      }
      return;
    }
    ride = Math.max(0, ride - dt);
    drop();
    if (call && read > 0) {
      read = reading(c, read - dt);
      return;
    }
    if (ready) return;
    if (drift && !call && lastPlan !== moves) {
      lastPlan = moves;
      const d = plan(food);
      if (d) turn(dirs.indexOf(d));
    }
    elapsed += dt;
    if (elapsed >= tempo()) {
      elapsed -= tempo();
      advance();
    }
  }
  // Replan after each step. Compare escape space as well as distance to fruit.
  navigate(
    c,
    (word) => {
      const i = call?.options.indexOf(word) ?? -1;
      if (i < 0 || lastPlan === moves) return;
      lastPlan = moves;
      const d = plan(spots[i]);
      if (d) turn(dirs.indexOf(d));
    },
    () => {
      read = reading(c, 0);
      turns.length = 0;
      lastPlan = -1;
      ready = false;
    },
  );
  function solve() {
    const d = plan(target());
    if (d) turn(dirs.indexOf(d));
  }
  function plan(goal: number) {
    if (dead || clear || turns.length || c.over) return;
    // Search through the moving tail, including the first three steps past the fruit.
    const queue = [{ tail: body, first: -1, depth: 0, after: -1 }],
      visited = new Set<string>();
    for (let i = 0; i < queue.length && i < 4000; i++) {
      const { tail, first, depth, after } = queue[i];
      if (after >= 3) return dirs[first];
      for (let d = 0; d < 4; d++) {
        const n = travel(tail[0], d);
        if (n < 0 || rocks.has(n) || (spots.includes(n) && n !== goal) || bites(tail, n, n === food || depth < extra))
          continue;
        const next = [n, ...tail.slice(0, n === food || depth < extra ? tail.length : -1)];
        const since = n === goal ? 0 : after < 0 ? -1 : after + 1;
        const key = next.slice(0, 4).join(",") + ":" + since;
        if (visited.has(key)) continue;
        visited.add(key);
        queue.push({ tail: next, first: first < 0 ? d : first, depth: depth + 1, after: since });
      }
    }
    let best = -Infinity,
      choice = heading;
    for (let d = 0; d < 4; d++) {
      const n = travel(body[0], d);
      if (n < 0 || rocks.has(n) || bites(body, n, n === food || extra > 0)) continue;
      const seen = new Set([
        ...body.slice(0, n === food ? body.length : -1),
        ...rocks,
        ...spots.filter((i) => i !== goal),
        n,
      ]);
      const path = [n],
        dist = [0];
      let length = 999;
      for (let i = 0; i < path.length; i++) {
        if (path[i] === goal) length = dist[i];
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
        (n === goal ? 0 : Math.max(0, 12 - (moves - lastVisit[n])) * 2) -
        (length === 999 ? 100 + distance(n, goal) : length) -
        (spots.includes(n) && n !== goal ? 1200 : 0) +
        (d === heading ? 0.2 : 0);
      if (rank > best) {
        best = rank;
        choice = d;
      }
    }
    return dirs[choice];
  }
  function draw(g: G) {

    const painted = floor(g, land, stage.l, stage.t, stage.r - stage.l, stage.b - stage.t, { size: 420, dim: level === 8 ? 0.74 : 0.42 });
    if (!painted) { g.fillStyle = "#112c30"; g.fillRect(0, 0, 720, 1000); }
    else floor(g, land, X(0) - 28, Y(0) - 24, 56 * N, 48 * N, { size: 420, dim: level === 8 ? 0.60 : 0 });
    grove(g,772,260,c.t);
    if (!stage.wide) {
      const u = 360+208*Math.cos(c.t*.56);
      art(g, level>=7 ? "r-firefly" : Math.sin(c.t*10)>0 ? "butterfly1" : "butterfly2",u,868+19*Math.cos(c.t*3),41);
    }
    msg(g, "◆ " + zone + " / 3", 95, 181, 23);
    msg(g, String(score).padStart(6, "0"), 360, 181, 23, "#fdd971");
    art(g,"apple",565,179,31);
    msg(g, eaten + " / " + quota(), 627, 181, 25, "#fff");

    surround(g, X(0), X(N - 1), 56, Y(0), Y(143), 48, (x, y, k) => {
      if (art(g, fringe, x, y + 26, 62, { at: 1 })) return;
      oval(g, x, y + 10, 34, 24, "#0b2024");
      oval(g, x, y - 2, 32, 26, k % 3 ? "#2c6b4a" : "#3b8158");
      if (k % 4 === 1) oval(g, x + 8, y - 6, 6, 6, "#e2574c");
    }, 0.42);
    for (let i = 0; i < 144; i++) {
      const x = X(i),
        y = Y(i);
      g.fillStyle = painted ? ((row(i) + i) % 2 ? "#ffffff" : "#0a2a1a") : colors[(zone + biome - 1) % 5];
      g.globalAlpha = painted ? 0.1 : (row(i) + i) % 2 ? 0.85 : 0.61;
      g.fillRect(x - 28, y - 24, 56, 48);
      g.globalAlpha = 1;
      if(bridges.has(i))plinth(g,x-26,y-16,52,28,3,6);
      if (rocks.has(i) && !art(g, obstacle, x, y + 24, 56, { at: 1 })) {
        plinth(g,x-25,y-22,50,39,2,10);
        line(g, x - 18, y - 18, x + 14, y - 18, "#b9c8b9", 5);
      }
    }
    for (let i = 0; i < 144; i++)
      if (portal(i)) {
        const color = shaft(i) ? "#ffaeff" : "#58efff";
        if (art(g, "portal", X(i), Y(i), 56, { rot: c.t * 1.5 })) { ring(g, X(i), Y(i), 25 + 2 * Math.sin(c.t * 6), color); continue; }
        ring(g, X(i), Y(i), 21 + 3 * Math.sin(c.t * 6), color);
        msg(g, i % 12 ? "»" : "«", X(i), Y(i) - 2, 34, color);
      }
    if (egg >= 0) {
      art(g, "eggsteel", X(egg), Y(egg), 42);
      ring(g, X(egg), Y(egg), 21, "#ffdb6d", birth / (level === 10 ? 9 : 16));
    }
    if (chili >= 0) art(g, "pepper", X(chili), Y(chili), 43);
    for (let i=0; i<rival.length; i++) {
      const a = rival[i];
      if (!art(g, i ? "snakeviolet" : "snakeheadviolet", X(a), Y(a), i ? 38 : 46)) oval(g, X(a), Y(a), 17, 17, "#c294ff");
    }
    for (let i = 0; i < bank; i++) msg(g, "↱", 315 + i * 46, 812, 36, "#63faff");
    const x = X(food),
      y = Y(food);
    if (!call && exit < 0) {
      if (eaten >= quota() && c.progress >= threshold()) {
        art(g,"doorgold",x,y,52);
      } else if (!token(g,16,x,y-2,zone===2&&fresh>14?38:55) && !art(g, "apple", x, y - 2, zone === 2 && fresh > 14 ? 34 : 50)) {
        oval(g, x, y + 4, zone === 2 && fresh > 14 ? 13 : 21, zone === 2 && fresh > 14 ? 13 : 20, "#ff525a");
        oval(g, x - 7, y - 3, 5, 7, "#ffbfa4");
        oval(g, x + 8, y - 18, 11, 5, "#ace66d");
      }
      ring(g, x, y, 24 + Math.sin(c.t * 6) * 3, "#ffdf8a");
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
      const skin = hasArt("snakebody");
      if (b !== undefined && distance(a, b) === 1) line(g, x, y, X(b), Y(b), skin && !dead && (i || (!slow && !extra)) ? "#2f9a3c" : col, skin ? 26 : 32);
      if (skin) {
        if ((i || dead) && !token(g,bridges.has(a)?11:18,x,y,47,0,dead?.7:1)) art(g, "snakebody", x, y, 42 - (i > body.length - 4 ? (4 - body.length + i) * 5 : 0), { alpha: dead ? 0.75 : 1 });
        if (!i) { if (slow || extra) ring(g, x, y, 28, col); if (token(g, 17, x, y, 63, [-.28, 0, 0, .28][heading])) {
            const dx = [-1, 0, 0, 1][heading], dy = [0, -1, 1, 0][heading];
            for (const s of [-1, 1]) line(g, x+dx*32, y+dy*32, x+dx*26+s*dy*7, y+dy*26+s*dx*7, "#fff8a3", 4);
          } else art(g, "snakehead", x, y, 68, { rot: [Math.PI, -Math.PI / 2, Math.PI / 2, 0][heading], flip: false }); if (ride > 0 || bank) ring(g, x, y, 29, "#79fcff"); continue; }
      } else {
      oval(g, x, y, i ? 20 : 25, i ? 20 : 25, col);
      oval(g, x - 6, y - 8, 9, 5, "#ffffff50");
      }
      if (ride > 0 || (!i && bank)) ring(g, x, y, i ? 20 : 27, "#79fcff");
      if (!i)
        for (const s of [-1, 1]) {
          const dx = heading === 0 ? -1 : heading === 3 ? 1 : 0,
            dy = heading === 1 ? -1 : heading === 2 ? 1 : 0;
          oval(g, x + dx * 10 + s * dy * 11, y + dy * 10 + s * dx * 11, 6, 6, "#0e3436");
        }
    }
    if (call && !dead)
      call.options.forEach((w, i) => {
        const x = X(spots[i]),
          y = Y(spots[i]);
        ring(g, x, y, 55, "#ffd476");
        c.item(g, w, call!.mode, x, y, 93, { box: 101, hl: +(c.hintOn && w === call!.target) });
      });
    if (ready && !call && !clear) {
      for (let d = 0; d < 4; d++) {
        const n = travel(body[0], d);
        if (n >= 0 && n !== food && !rocks.has(n) && !bites(body, n, extra > 0))
          msg(g, ["←", "↑", "↓", "→"][d], X(n), Y(n), 30 + 4 * Math.sin(c.t * 5), "#96f5ff");
      }
    }
    if (restored) art(g,"pwheart",464,179,34);
    if (clear && exit >= 0) {
      const x = X(exit), y = Y(exit);
      const q = Math.min(1,(2.1-clear)/0.85);
      for (const a of rocks) {
        ring(g,X(a)+(x-X(a))*q,Y(a)+(y-Y(a))*q,12,"#ffdf86");
      }
      for (let j=0;j<3;j++) ring(g,x,y,38+((2.1-clear)*180+j*65)%195,j===1?"#7dfaff":"#ffd476");
      art(g,"r-sungate",x,y,65+52*q);
    } else if (dead || clear) {
      slab(g, 204, 441, 312, 77, "#0d2433ec");
      msg(g, dead ? "×" : "✓", 360, 480, 37);
    }
  }
  onSurge(c, () => {
    body.length = Math.min(body.length, Math.max(4, body.length - 6));
    slow = 28;
    extra = 0;
  });
  return {
    draw,
    update,
    solve,
    dir(d: Dir) {
      drift = false;
      turn(dirs.indexOf(d));
    },
    destroy: remove,
    plan,
    act() {
      turn(heading);
    },
    down(p: Pt) {
      if (!call && Math.hypot(p.x - X(food), p.y - Y(food)) < 44) {
        ready = false;
        drift = true;
        lastPlan = -1;
        turns.length = 0;
        return;
      }
      if (call && Math.hypot(p.x-X(body[0]),p.y-Y(body[0])) < 32) {
        c.sfx("tick");
        for (const i of spots) c.fx.burst(X(i), Y(i), "#70fff4", 8);
        read = reading(c, 3.2);
        return;
      }
      drift = false;
      const dx = p.x - X(body[0]),
        dy = p.y - Y(body[0]);
      turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 0) : dy > 0 ? 2 : 1);
    },
    dbg: () => ({
      body,
      read,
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
