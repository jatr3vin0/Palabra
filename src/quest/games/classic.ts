import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { glass, slab, line, oval, ring, type G } from "./field";
export const comecocos: GameDef = {
  id: "comecocos",
  mechanic: "maze-chase",
  name: { es: "Comecocos de Palabras", en: "Word Chomp" },
  icon: "👻",
  theme: "night",
  goal: 3,
  howto: {
    es: "Recoge todos los puntos. La fruta nombrada invierte la persecución.",
    en: "Eat every dot. Named fruit turns hunters into prey.",
  },
  make: (c) => guided(c,"comecocos",()=>chase(c, true)),
};
const N = 13,
  dirs: Dir[] = ["left", "up", "down", "right"],
  delta = [-1, -N, N, 1],
  start = 162;
const X = (a: number) => 60 + 50 * (a % N),
  Y = (a: number) => 220 + 50 * Math.floor(a / N);
function label(g: G, t: string, x: number, y: number, size = 26, col = "#fff5d6") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
type Hunter = { a: number; from: number; retreat: number; eye?: number; pause?: boolean };
export function chase(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const dots = new Set<number>(),
    stars = new Set<number>(),
    roads: number[][] = [],
    dist: number[][] = [];
  const hunters: Hunter[] = [];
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
  const traits = ["te persigue", "te espera", "te rodea", "se aleja"],
    palette = ["#ff7856", "#fe84ba", "#8deaff", "#ffce59"];
  const quadrant = (i: number) => +(i % 13 >= 6) + 2 * +(i >= 84);
  let bonus = 0,
    appear = 0,
    perfect = true,
    runner = 0,
    mode = false;
  function reset() {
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
    delay = 2;
  function drop(dt: number) {
    if (!radio || call || c.progress >= Math.ceil((c.goal * map) / 2)) return;
    delay -= dt;
    if (delay > 0) return;
    const options = [30, 34, 54, 62, 108, 112, 132, 140, 80, 88, 4, 8, 158, 166];
    fruit = options.filter((b) => dist[a][b] >= 4 && dist[a][b] <= 8).sort((m, n) => dist[a][m] - dist[a][n]);
    const u = fruit[0],
      v = fruit.find((b) => dist[u][b] >= 5);
    if (u === undefined || v === undefined) return;
    fruit = [u, v];
    call = c.round(2);
  }
  function collect() {
    if (!call || !fruit.includes(a)) return;
    const w = call.target,
      ok = call.options[fruit.indexOf(a)] === w;
    c.answer(ok, X(a), Y(a), undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      fright = 8;
      // A correct fruit sends a collection wave through connected corridors.
      const reach = level === 1 ? 7 : level === 2 ? 3 : 1;
      for (const n of dots) {
        if (dist[a][n] > reach) continue;
        dots.delete(n);
        points += 10;
        eaten++;
        c.fx.burst(X(n), Y(n), "#62f5db", 3);
      }
      chain = 0;
      points += 500;
      streak++;
    } else {
      points += 25;
      streak = 0;
    }
    call = undefined;
    delay = 3;
  }
  function setup() {
    call = undefined;
    delay = 2;
    reset();
    bonus = appear = 0;
    perfect = true;
    runner = 0;
    mode = false;
    if (map === 2 && radio) c.say(T.bigMaze);
    dots.clear();
    stars.clear();
    t = 0;
    for (let n = 0; n < N * N; n++) {
      roads[n] = [];
      if (!open(n)) continue;
      if (n !== start) dots.add(n);
      for (let i = 0; i < 4; i++) {
        let b = n + delta[i];
        if (Math.abs((b % N) - (n % N)) > 1) b = n === 78 ? 90 : n === 90 ? 78 : -1;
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
    if (wait || grace > 0) return;
    for (const h of hunters) {
      if (h.retreat || h.a !== a) continue;
      if (fright) {
        const k = Math.min(chain++, 3);
        points += 200 * 2 ** k;
        h.eye = a;
        if (radio) c.say([T.twoHundredA, T.fourMaze, T.eightMaze, T.sixteenMaze][k]);
        h.retreat = 3.4;
        h.a = h.from = 84;
        c.sfx("good");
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
    if (Math.abs(a - from) === 12) tunnels++;
    if (dots.delete(a)) {
      eaten++;
      points += 10;
      if (++runner % 24 === 0) {
        points += 120;
        grace = Math.max(grace, 1.5);
        c.fx.popup(X(a), Y(a), "+120", "#fff");
      }
      c.sfx("tick");
    }
    if (bonus > 0 && a === 110) {
      bonus = 0;
      points += 600;
      fright = Math.max(fright, 3);
      c.sfx("good");
    }
    collect();
    if (stars.delete(a)) {
      fright = Math.max(fright, 3.7, 6.5 - 0.18 * level - map * 0.35);
      chain = 0;
      c.sfx("jump");
    }
    if (!dots.size) {
      if (perfect) c.extraCoins += 3;
      wait = 1.5;
      c.sfx("good");
      return;
    }
    catchUp();
  }
  function hunt() {
    for (let i = 0; i < hunters.length; i++) {
      const h = hunters[i];
      if (h.retreat) continue;
      if ((h.a === 78 || h.a === 90) && !h.pause) {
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
        else if (map === 2) c.finish(true);
        else {
          map++;
          setup();
        }
      }
      return;
    }
    t += dt;
    drop(dt);
    bonus -= dt;
    if (mode !== t % 15 > 10) {
      mode = !mode;
      if (radio && !call) c.say(mode ? T.scatterMaze : T.huntMaze);
    }
    if (appear < 2 && t > 8 + appear * 14) {
      bonus = 6;
      appear++;
      if (radio) c.say(appear === 1 ? T.cherryMaze : T.berryMaze);
    }
    grace = Math.max(0, grace - dt);
    fright = Math.max(0, fright - dt);
    for (const h of hunters) h.retreat = Math.max(0, h.retreat - dt);
    elapsed += dt;
    enemyT += dt;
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
  function solve() {
    if (wait || c.over) return;
    let best = Infinity,
      turn = -1;
    for (let i = 0; i < 4; i++) {
      const b = roads[a][i];
      if (b < 0) continue;
      let cost = 999;
      for (const n of dots) cost = Math.min(cost, dist[b][n] * 4);
      if (call) {
        const goal = fruit[call.options.indexOf(call.target)];
        cost = dist[b][goal] * 4;
        if (b !== goal && fruit.includes(b)) cost += 15;
      }
      if (b === from) cost += 2;
      if (stars.has(b)) cost -= 12;
      if (fright < 0.65 && grace < 0.5 && !stars.has(b))
        for (const h of hunters)
          if (!h.retreat) {
            const away = dist[b][h.a];
            cost += away === 0 ? 1000 : away === 1 ? 90 : away === 2 ? 9 : 0;
          }
      if (cost < best) {
        turn = i;
        best = cost;
      }
    }
    input(turn);
  }
  function draw(g: G) {
    g.fillStyle = "#0d132c";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    label(g, "⚑ " + map + " / 2", 96, 172, 23);
    label(g, String(points).padStart(6, "0"), 360, 172, 24, "#ffd271");
    label(g, "● " + dots.size, 618, 172, 24);
    const counts = [0, 0, 0, 0];
    for (const h of hunters) counts[quadrant(h.a)]++;
    const safe = counts.indexOf(Math.min(...counts));
    for (let n = 0; n < 169; n++) {
      if (!roads[n].length) {
        slab(g, X(n) - 24, Y(n) - 24, 48, 48, map === 1 ? "#496cb7" : "#8562bd", 10);
        slab(g, X(n) - 19, Y(n) - 19, 38, 38, "#192555", 8);
      } else if (stars.has(n)) label(g, "★", X(n), Y(n), 42, "#ffde61");
      else if (dots.has(n))
        oval(g, X(n), Y(n), quadrant(n) === safe ? 7 : 5, 5, quadrant(n) === safe ? "#6fffff" : "#ffeaba");
    }
    if (call)
      call.options.forEach((w, i) =>
        c.item(g, w, call!.mode, X(fruit[i]), Y(fruit[i]), 57, { hl: +(c.hintOn && w === call!.target) }),
      );
    for (const u of [18, 702]) label(g, "↔", u, 520, 28, "#75ebd8");
    label(g, "la casa", X(84), Y(84) + 23, 15);
    if (bonus > 0) label(g, appear === 1 ? "🍒" : "🍓", X(110), Y(110), 37);
    for (const u of [48, 672]) label(g, "túnel", u, 548, 15);
    label(g, "por aquí", safe % 2 ? 540 : 180, safe < 2 ? 348 : 695, 17, "#75ffea");
    label(g, mode ? T.scatterMaze : T.huntMaze, 360, 845, 17);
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
        label(g, "👀", X(q) + (X(84) - X(q)) * k, Y(q) + (Y(84) - Y(q)) * k, 19);
        continue;
      }
      if (t < 3) label(g, traits[i], Math.max(71, Math.min(649, X(h.a))), Y(h.a) - 26, 17, palette[i]);
      render(h.a, h.from, enemyT / slow());
      const color = fright ? (fright < 1 && Math.sin(t * 24) > 0 ? "white" : "#5195ef") : palette[i];
      for (let j = 0; j < 6; j++) {
        g.rotate(Math.PI / 3);
        line(g, 0, -10, 0, -24, color, 7);
      }
      oval(g, 0, 0, 19, 19, color);
      oval(g, 0, 0, 12, 12, "#202346");
      oval(g, i ? 4 : -4, -2, 6, 6, "#fff9d4");
      g.restore();
    }
    render(a, from, elapsed / rate);
    if (grace) ring(g, 0, 0, 23, "#78ffda");
    if (dead) label(g, "✹", 0, 0, 53);
    else {
      if (d >= 0) g.rotate([Math.PI, -Math.PI / 2, Math.PI / 2, 0][d]);
      oval(g, 0, 0, 20, 18, "#86f6b2");
      oval(g, -11, -13, 10, 9, "#2fc2a0");
      oval(g, 5, -6, 6, 6, "#193052");
      line(g, 10, 7, 22, 6 + Math.sin(t * 33) * 4, "#144444", 4);
    }
    g.restore();
    if (fright) line(g, 48, 854, 48 + fright * 78, 854, "#6cdbff", 6);
    for (let i = 0; i < 4; i++) {
      glass(g, 6 + i * 180, 868, 168, 121, want === i ? "#396e89" : "#26345d", 19);
      label(g, "←↑↓→"[i], 90 + i * 180, 925, 54);
    }
  }
  onSurge(c, () => { fright=8; });
  return {
    draw,
    update,
    solve,
    dir(k: Dir) {
      input(dirs.indexOf(k));
    },
    down(p: Pt) {
      if (p.y >= 861) input(Math.floor(p.x / 180));
    },
    dbg: () => ({ gapText: dots.size+" dots left", a, d, from, want, steps, eaten, tunnels, dead, map, left: dots.size, fright, wait, points, streak }),
  };
}
