import { surround, stage } from "../stage";
import { art, fill, floor } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { slab, line, oval, ring, type G } from "./field";
export const comecocos: GameDef = {
  id: "comecocos",
  mechanic: "maze-chase",
  name: { es: "Comecocos de Palabras", en: "Word Chomp" },
  icon: "👻",
  theme: "night",
  goal: 8,
  howto: {
    es: "Recoge todos los puntos. La fruta nombrada invierte la persecución.",
    en: "Eat every dot. Named fruit turns hunters into prey.",
  },
  make: (c) => guided(c, "comecocos", () => chase(c, true)),
};
const N = 13,
  dirs: Dir[] = ["left", "up", "down", "right"],
  delta = [-1, -N, N, 1],
  start = 162;
const X = (a: number) => 60 + 50 * (a % N),
  Y = (a: number) => 258 + 40 * Math.floor(a / N);
function label(g: G, t: string, x: number, y: number, size = 26, col = "#fff5d6") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
type Hunter = { a: number; from: number; retreat: number; eye?: number; pause?: boolean };
export function chase(c: GameCtx, radio = false) {
  const remove = controls(c, "comecocos", ["↑", "↓"]);
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const dots = new Set<number>(),
    stars = new Set<number>(),
    roads: number[][] = [],
    dist: number[][] = [];
  const hunters: Hunter[] = [];
  const zone = Math.min(4, Math.floor((level - 1) / 2));
  const walls = ["#437ee0", "#099b86", "#cf763d", "#ac53da", "#e14b78"];
  const passages = [[6], [2, 10], [4, 8], [2, 6, 10], [2, 4, 8, 10]][zone];
  let source = -1,
    wave = 0,
    radius = 0;
  let map = 1,
    t = 0,
    a = start,
    from = start,
    d = -1,
    want = -1,
    elapsed = 0,
    enemyT = 0,
    fright = 0,
    grace = 0,
    wait = 0,
    dead = false,
    streak = 0,
    points = 0,
    steps = 0,
    tunnels = 0,
    chain = 0,
    eaten = 0;
  const rate = 0.205,
    slow = () => (fright ? 0.4 : 0.36 - level * 0.008);
  const palette = ["#ff7856", "#fe84ba", "#8deaff", "#ffce59"];
  const quadrant = (i: number) => +(i % 13 >= 6) + 2 * +(i >= 84);
  let bonus = 0,
    appear = 0,
    perfect = true,
    runner = 0;
  let lastBite = -Infinity, lastHunter = -Infinity;
  const pan = () => (X(a) - 360) / 440;
  function reset() {
    source = -1;
    a = from = start;
    want = d = -1;
    elapsed = enemyT = fright = 0;
    grace = 2;
    dead = false;
    hunters.splice(0, hunters.length, ...[6, 84, 0, 12].map((a) => ({ a, from: a, retreat: 0 })));
  }
  function open(n: number) {
    if (n < 0 || n >= N * N) return false;
    const x = n % N,
      r = Math.floor(n / N);
    if (r % 2 === 0 || x === 0 || x === 12) return true;
    if (x === 6) return r !== 3 && r !== 9;
    return x % 2 === 0 && (x + r + map + level) % 3 !== 0;
  }
  let call: Round | undefined,
    fruit: number[] = [],
    delay = 1.25,
    read = 0;
  function drop(dt: number) {
    if (!radio || call || c.progress >= Math.ceil((c.goal * map) / 2)) return;
    delay -= dt;
    if (delay > 0) return;
    const options = [30, 34, 54, 62, 108, 112, 132, 140, 80, 88, 28, 36, 56, 60, 106, 114, 82, 86, 32, 136];
    fruit = [];
    for (const b of options.sort((m, n) => dist[a][m] - dist[a][n])) {
      if ((bonus > 0 && dist[110][b] < 2) || dist[a][b] < 4 || !open(b) || fruit.some((u) => dist[u][b] < 5 || Math.hypot(X(u) - X(b), Y(u) - Y(b)) < 125)) continue;
      fruit.push(b);
      if (fruit.length === 3) break;
    }
    if (fruit.length !== 3) {
      fruit = [];
      return;
    }
    call = c.round(3);
    read = 3.2;
    want = -1;
  }
  // A first-timer meets one thing at a time: at level 1 the ghosts sleep until the first answer, 20 seconds at most.
  let answered = false;
  const asleep = () => radio && level === 1 && map === 1 && !answered && t < 20;
  function collect() {
    if (!call || !fruit.includes(a)) return;
    answered = true;
    const w = call.target,
      ok = call.options[fruit.indexOf(a)] === w;
    c.answer(ok, X(a), Y(a));
    if (ok) {
      source = a;
      wave = 0;
      radius = c.progress >= Math.ceil((c.goal * map) / 2) ? 9 : 4 + Math.min(3, streak);
      fright = 8;
      chain = 0;
      points += 500;
      streak++;
    } else {
      grace = Math.max(2, grace);
      c.fx.burst(X(a), Y(a), "#ff6f32", 30);
      streak = 0;
    }
    call = undefined;
    delay = 3;
  }
  function setup() {
    call = undefined;
    ((delay = 1.25), (read = 0));
    reset();
    bonus = appear = 0;
    perfect = true;
    runner = 0;

    dots.clear();
    stars.clear();
    t = 0;
    for (let n = 0; n < N * N; n++) {
      roads[n] = [];
      if (!open(n)) continue;
      if (n !== start) dots.add(n);
      for (let i = 0; i < 4; i++) {
        let b = n + delta[i];
        if (Math.abs((b % N) - (n % N)) > 1) b = passages.includes(Math.floor(n / N)) ? n + (i === 0 ? 12 : -12) : -1;
        roads[n][i] = open(b) ? b : -1;
      }
    }
    for (const n of map === 1 ? [0, 12, 156, 168, 78, 90] : [0, 12, 156, 168]) stars.add(n);
    for (let n = 0; n < 169; n++) {
      const row = (dist[n] = Array(169).fill(999));
      row[n] = 0;
      const q = [n];
      for (const u of q)
        for (const b of roads[u])
          if (b >= 0 && row[b] === 999) {
            row[b] = row[u] + 1;
            q.push(b);
          }
    }
  }
  setup();
  function catchUp() {
    if (wait || grace > 0 || asleep()) return;
    for (const h of hunters) {
      if (h.retreat || h.a !== a) continue;
      if (fright) {
        const k = Math.min(chain++, 3);
        points += 200 * 2 ** k;
        if (performance.now() - lastHunter > 140) {
          lastHunter = performance.now();
          c.sfx("pop", { pitch: k * 3, pan: pan() });
        }
        c.fx.popup(X(a), Y(a), "+" + 200 * 2 ** k, "#6fffee");
        c.fx.burst(X(a), Y(a), "#62ffee", 28);
        h.eye = a;

        h.retreat = 3.4;
        h.a = h.from = 84;

      } else {
        perfect = false;
        runner = 0;
        dead = true;
        wait = 1.15;
        c.hurt(X(a), Y(a));
        return;
      }
    }
  }
  function move() {
    if (want >= 0 && roads[a][want] >= 0) {
      d = want;
      want = -1;
    }
    if (d < 0 || roads[a][d] < 0) {
      from = a;
      d = -1;
      return;
    }
    from = a;
    a = roads[a][d];
    steps++;
    if (Math.abs(a - from) === 12) {
      tunnels++;
      c.sfx("flip", { pan: pan(), vol: 0.48 });
    }
    if (dots.delete(a)) {
      eaten++;
      points += 10;
      if (++runner % 24 === 0) {
        points += 120;
        c.sfx("coins", { vol: 0.55 });
        grace = Math.max(grace, 1.5);
        c.fx.popup(X(a), Y(a), "+120", "#fff");
      }
      if (!stars.has(a) && !(call && fruit.includes(a)) && performance.now() - lastBite > 135) {
        lastBite = performance.now();
        c.sfx("tick", { pitch: eaten % 2 ? 5 : -1, vol: 0.38, pan: pan() });
      }
    }
    if (bonus > 0 && a === 110) {
      bonus = 0;
      points += 600;
      fright = Math.max(fright, 3);
      c.sfx("sparkle", { pan: pan() });
    }
    collect();
    if (stars.delete(a)) {
      fright = Math.max(fright, 3.7, 6.5 - 0.18 * level - map * 0.35);
      chain = 0;
      c.sfx("jump");
    }
    if (!complete()) catchUp();
  }
  function complete() {
    if (dots.size || (radio && c.progress < Math.ceil((c.goal * map) / 2))) return false;
    if (perfect) c.extraCoins += 3;
    wait = 1.5;
    c.sfx("confetti");
    for (const corner of [28, 36, 132, 140]) c.fx.burst(X(corner), Y(corner), "#ffdb55", 36);

    return true;
  }
  function pulse(dt: number) {
    if (source < 0) return;
    wave += dt * 7;
    for (const n of dots) {
      if (dist[source][n] > Math.min(radius, wave)) continue;
      dots.delete(n);
      points += 10;
      eaten++;
    }
    if (wave > radius + 1) source = -1;
  }
  function hunt() {
    for (let i = 0; i < hunters.length; i++) {
      const h = hunters[i];
      if (h.retreat) continue;
      if ((h.a % N === 0 || h.a % N === 12) && passages.includes(Math.floor(h.a / N)) && !h.pause) {
        h.pause = true;
        h.from = h.a;
        continue;
      }
      h.pause = false;
      let target = a;
      if (i === 1 && d >= 0) for (let j = 0; j < 4 && roads[target][d] >= 0; j++) target = roads[target][d];
      if (i === 2) {
        const flank = a % 13 < 6 ? 12 : 0;
        target = flank + 13 * (Math.floor(a / 26) * 2);
      }
      if (i === 3 && dist[h.a][a] < 5) target = 168;
      if (t % 15 > 10) target = [156, 12, 168, 0][i];
      let best = Infinity,
        to = h.from;
      for (const b of roads[h.a]) {
        if (b < 0 || b === h.from) continue;
        const cost = fright ? -dist[b][a] : dist[b][target];
        if (cost < best) {
          best = cost;
          to = b;
        }
      }
      h.from = h.a;
      h.a = to;
    }
    catchUp();
  }
  function input(i: number) {
    if (!wait && i >= 0 && i < 4) want = i;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (wait) {
      wait = Math.max(0, wait - dt);
      if (!wait) {
        if (dead) reset();
        else if (map === 2) c.finish(c.progress >= c.goal);
        else {
          map++;
          setup();
        }
      }
      return;
    }
    drop(dt);
    if (call && read > 0) {
      read = reading(c, read - dt);
      return;
    }
    t += dt;
    bonus -= dt;
    if (source >= 0) {
      pulse(dt);
      if (complete()) return;
    }
    if (appear < 2 && !call && t > 8 + appear * 14) {
      c.sfx("triangle", { vol: 0.42 });
      bonus = 6;
      appear++;
    }
    grace = Math.max(0, grace - dt);
    fright = Math.max(0, fright - dt);
    for (const h of hunters) h.retreat = Math.max(0, h.retreat - dt);
    elapsed += dt;
    if (!asleep()) enemyT += dt;
    if (elapsed >= rate) {
      elapsed -= rate;
      move();
    }
    if (!wait && enemyT >= slow()) {
      enemyT -= slow();
      hunt();
    }
    catchUp();
  }
  navigate(
    c,
    (word) => {
      const i = call?.options.indexOf(word) ?? -1;
      if (i >= 0 && want < 0) travelTo(fruit[i]);
    },
    () => {
      want = -1;
      read = reading(c, 0);
    },
  );
  function solve() {
    travelTo(call ? fruit[call.options.indexOf(call.target)] : -1);
  }
  function travelTo(goal: number) {
    const turn = plan(goal);
    if (turn) input(dirs.indexOf(turn));
  }
  // Ordinary maze distances can run through a different fruit. Recompute the
  // route for the selected destination with the other two choices blocked.
  const route = new Int16Array(169),
    queue = new Int16Array(169);
  function plan(goal: number) {
    if (wait || c.over) return;
    if (call && goal >= 0) {
      route.fill(999);
      route[goal] = 0;
      queue[0] = goal;
      for (let i = 0, end = 1; i < end; i++) {
        const u = queue[i];
        for (const b of roads[u])
          if (b >= 0 && route[b] === 999 && !fruit.includes(b)) {
            queue[end++] = b;
            route[b] = route[u] + 1;
          }
      }
    }
    // Look beyond the next junction. Avoid a corridor if hunters can seal both ends.
    function escape(n: number, prev: number, steps: number): number {
      if (stars.has(n) || n === goal) return 6;
      let nearest = 10;
      for (const h of hunters) if (h.retreat < steps * rate) nearest = Math.min(nearest, dist[n][h.a]);
      if (nearest <= Math.floor((steps * rate) / slow())) return steps - 1;
      if (steps === 5) return steps;
      let longest = steps;
      for (const u of roads[n]) if (u >= 0 && u !== prev) longest = Math.max(longest, escape(u, n, steps + 1));
      return longest;
    }
    let best = Infinity,
      turn = -1;
    for (let i = 0; i < 4; i++) {
      const b = roads[a][i];
      if (b < 0) continue;
      let cost = 999;
      for (const n of dots) cost = Math.min(cost, dist[b][n] * 4);
      if (call && goal >= 0) {
        cost = route[b] * 4;
        if (b !== goal && fruit.includes(b)) cost += 1200;
      }
      if (b === from) cost += 2;
      if (stars.has(b)) cost -= 16;
      if (fright < 0.8 && grace < 0.6 && !stars.has(b)) {
        const danger = hunters.filter((h) => !h.retreat).map((h) => dist[b][h.a]);
        if (Math.min(...danger) < 5) {
          const star = Math.min(...Array.from(stars, (k) => dist[b][k]));
          if (star <= 5) cost += star * 3;
          const exits = roads[b].filter(
            (e) => e >= 0 && e !== a && !hunters.some((h) => !h.retreat && dist[e][h.a] < 2),
          );
          if (!exits.length) cost += 17;
          cost += Math.max(0, 5 - escape(b, a, 1)) * 11;
        }
      }
      if (fright < 0.65 && grace < 0.5 && !stars.has(b) && b !== goal)
        for (const h of hunters)
          if (!h.retreat) {
            const away = dist[b][h.a];
            cost += away === 0 ? 1000 : away === 1 ? 90 : away === 2 ? 16 : away === 3 ? 5 : 0;
          }
      if (cost < best) {
        turn = i;
        best = cost;
      }
    }
    return dirs[turn];
  }
  function draw(g: G) {
    g.fillStyle = "#0d132c";
    g.fillRect(0, 0, 720, 1000);
    const land = [["meadow", "hedge"], ["dungeon", "stoneblock"], ["snow", "ice"], ["night", "slab2"], ["castle", "slab1"]][(zone + map - 1) % 5];
    floor(g, land[0], stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40, { size: 340, dim: 0.42 });
    slab(g, X(0) - 26, 189, X(N - 1) - X(0) + 52, 38, "#0d132cd9", 14);
    label(g, "⚑ " + map + " / 2", 96, 209, 22);
    label(g, String(points).padStart(6, "0"), 360, 209, 22, "#ffd271");
    label(g, "● " + dots.size, 618, 209, 22);
    const counts = [0, 0, 0, 0];
    for (const h of hunters) counts[quadrant(h.a)]++;
    const safe = counts.indexOf(Math.min(...counts));
    surround(g, X(0) - 26, X(N - 1) + 26, 50, Y(0), Y(168), 40, (x, y) => {
      if (fill(g, land[1], x - 25, y - 22, 50, 46)) return;
      slab(g, x - 24, y - 21, 48, 42, walls[(zone + map - 1) % 5], 10);
      slab(g, x - 19, y - 19, 38, 38, "#192555", 8);
    }, 0.45);
    for (let n = 0; n < 169; n++) {
      if (!roads[n].length) {
        if (!fill(g, land[1], X(n) - 26, Y(n) - 23, 53, 48)) {
          slab(g, X(n) - 24, Y(n) - 21, 48, 42, walls[(zone + map - 1) % 5], 10);
          slab(g, X(n) - 19, Y(n) - 19, 38, 38, "#192555", 8);
        }
      } else if (stars.has(n)) { if (!art(g, "star", X(n), Y(n), 46 + 4 * Math.sin(c.t * 5))) label(g, "★", X(n), Y(n), 42, "#ffde61"); }
      else if (dots.has(n))
        oval(g, X(n), Y(n), quadrant(n) === safe ? 7 : 5, 5, quadrant(n) === safe ? "#6fffff" : "#ffeaba");
    }
    if (source >= 0)
      for (let n = 0; n < 169; n++) {
        const range = dist[source][n];
        const fade = 1 - Math.abs(wave - range);
        if (range > radius || fade <= 0) continue;
        g.globalAlpha = fade;
        oval(g, X(n), Y(n), 22, 20, "#1476b0");
        ring(g, X(n), Y(n), 17, "#6bffef");
        oval(g, X(n), Y(n), 7, 7, "white");
      }
    g.globalAlpha = 1;
    for (const row of passages) for (const u of [18, 702]) label(g, "↔", u, Y(row * N), 28, "#75ebd8");
    if (bonus > 0) art(g, appear === 1 ? "gemred" : "gemgreen", X(110), Y(110), 39);
    function render(n: number, prev: number, f: number) {
      g.save();
      const k = Math.abs(n - prev) === 12 ? 1 : Math.min(1, f);
      g.translate(X(prev) + (X(n) - X(prev)) * k, Y(prev) + (Y(n) - Y(prev)) * k);
    }
    for (let i = 0; i < hunters.length; i++) {
      const h = hunters[i];
      if (h.retreat) {
        const k = Math.min(1, (3.4 - h.retreat) / 1.9),
          q = h.eye ?? 84;
        art(g, "germscared", X(q) + (X(84) - X(q)) * k, Y(q) + (Y(84) - Y(q)) * k, 30 - 12 * k);
        continue;
      }
      render(h.a, h.from, enemyT / slow());
      if (asleep()) g.globalAlpha = 0.62;
      // The game is paused during the listening preview. Keep all cards readable.
      if (call && fruit.some((v) => Math.min(dist[h.a][v], dist[h.from][v]) <= 1)) g.globalAlpha = 0.17;
      const color = fright ? (fright < 1 && Math.sin(t * 13) > 0 ? "white" : "#5195ef") : palette[i];
      if (fright) ring(g, 0, 0, 24 + Math.sin(t * 9) * 3, "#65fff3");
      if (!(fright && fright < 1 && Math.sin(t * 13) > 0) && art(g, fright ? "germscared" : "germ" + ["yellow", "purple", "blue", "green"][i % 4], 0, -3, 56, { rot: Math.sin(t * 7 + i) * 0.14 })) { g.restore(); continue; }
      g.save();
      g.rotate(t * (fright ? -4 : 2));
      for (let j = 0; j < 6; j++) {
        g.rotate(Math.PI / 3);
        line(g, 0, -10, 0, -24, color, 7);
      }
      g.restore();
      oval(g, 0, 0, 19, 19, color);
      oval(g, 0, 0, 12, 12, "#202346");
      oval(g, i ? 4 : -4, -2, 6, 6, "#fff9d4");
      g.restore();
    }
    render(a, from, elapsed / rate);
    if (grace) ring(g, 0, 0, 23, "#78ffda");
    if (dead) label(g, "✹", 0, 0, 53);
    else {
      if (d >= 0) g.rotate([0, -Math.PI / 2, Math.PI / 2, 0][d]);
      if (!art(g, Math.sin(t * 22) > 0 ? "muncher1" : "muncher2", 0, 0, 56, { flip: d === 0 }))
      oval(g, 0, 0, 20, 18, "#86f6b2");
    }
    g.restore();
    if (call)
      call.options.forEach((w, i) =>
        c.item(g, w, call!.mode, X(fruit[i]), Y(fruit[i]), 95, { box: 99, hl: +(c.hintOn && w === call!.target) }),
      );
    if (fright) {
      line(g, 241, 181, 241 + fright * 29, 181, "#6cdbff", 6);
    }
  }
  onSurge(c, () => {
    fright = 8;
  });
  return {
    draw,
    update,
    solve,
    dir(k: Dir) {
      input(dirs.indexOf(k));
    },
    destroy: remove,
    plan,
    act() {
      input(d < 0 ? 3 : 3 - d);
    },
    down(p: Pt) {
      const dx = p.x - X(a),
        dy = p.y - Y(a);
      input(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 3 : 0) : dy > 0 ? 2 : 1);
    },
    dbg: () => ({
      fruit: call ? fruit : [],
      read,
      a,
      d,
      from,
      want,
      steps,
      eaten,
      tunnels,
      dead,
      map,
      left: dots.size,
      fright,
      wait,
      points,
      streak,
    }),
  };
}
