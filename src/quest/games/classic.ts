import {
  chompLayout,
  chompNeighbor,
  drawChompWall,
  mazeWidth as N,
  mazeStart as start,
} from "./chompRoutes";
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
  make: (c) => guided(c, "comecocos", () => chase(c, true)),
};
const dirs: Dir[] = ["left", "up", "down", "right"];
const rotations = [Math.PI, -Math.PI / 2, Math.PI / 2, 0];
const captureCalls = [T.twoHundredA, T.fourMaze, T.eightMaze, T.sixteenMaze];
const X = (a: number) => 60 + 50 * (a % N),
  Y = (a: number) => 220 + 50 * Math.floor(a / N);
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 26,
  col = "#fff5d6",
) {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
type Hunter = {
  a: number;
  from: number;
  retreat: number;
  eye?: number;
  pause?: boolean;
};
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
    ward = false,
    streak = 0,
    points = 0,
    steps = 0,
    tunnels = 0,
    chain = 0,
    eaten = 0;
  const rate = 0.205,
    slow = () => (fright ? 0.4 : 0.36 - level * 0.008);
  const names = ["Rastro", "Vigía", "Cerco", "Eco"];
  const corners = [156, 12, 168, 0],
    route: number[] = [],
    counts = new Uint8Array(4);
  const traits = ["te persigue", "te espera", "te rodea", "se aleja"],
    palette = ["#ff7856", "#fe84ba", "#8deaff", "#ffce59"];
  const quadrant = (i: number) => +(i % 13 >= 6) + 2 * +(i >= 84);
  let field = chompLayout(level, 1);
  let favorPaid = false,
    favorFlash = 0,
    missedFruit = -1;
  let bonus = 0,
    appear = 0,
    perfect = true,
    runner = 0,
    mode = false;
  // Prefer connected dots in a quiet quadrant. Skip returning eyes, occupied
  // cells and the decoy, even when the shortest route goes through them.
  const parent = new Int16Array(169),
    queue = new Int16Array(169);
  let safe = 0;
  function guide() {
    counts.fill(0);
    route.length = 0;
    parent.fill(-1);
    for (const h of hunters)
      if (!h.retreat && !fright) {
        counts[quadrant(h.a)]++;
        parent[h.a] = -2;
      }
    if (call) parent[fruit[1 - call.options.indexOf(call.target)]] = -2;
    parent[a] = a;
    queue[0] = a;
    let size = 1,
      goal = -1,
      low = 5;
    for (let i = 0; i < size; i++) {
      const x = queue[i];
      if (x !== a && dots.has(x) && counts[quadrant(x)] < low) {
        goal = x;
        low = counts[quadrant(x)];
        if (!low) break;
      }
      for (const b of roads[x])
        if (b >= 0 && parent[b] === -1) {
          parent[b] = x;
          queue[size++] = b;
        }
    }
    safe = goal >= 0 ? quadrant(goal) : -1;
    for (let n = goal; n >= 0 && n !== a; n = parent[n]) route.push(n);
    route.reverse();
  }
  function reset() {
    a = from = start;
    want = d = -1;
    elapsed = enemyT = fright = 0;
    // The initial order starts after two seconds. The entry shield covers
    // hearing it and reaching either nearby fruit, even from a stopped start.
    grace = dead ? 4 : 4.2;
    dead = false;
    hunters.splice(
      0,
      hunters.length,
      ...[6, 84, 0, 12].map((a) => ({ a, from: a, retreat: 0 })),
    );
  }
  let call: Round | undefined,
    fruit: number[] = [],
    delay = 2;
  function drop(dt: number) {
    if (!radio || call || c.progress >= Math.ceil((c.goal * map) / 2)) return;
    delay -= dt;
    if (delay > 0) return;
    let first = -1,
      second = -1,
      firstScore = Infinity,
      secondScore = Infinity;
    for (let i = 0; i < 169; i++) {
      const travel = dist[a][i];
      if (
        !field.mask[i] ||
        travel < 4 ||
        travel > 8 ||
        stars.has(i) ||
        hunters.some((h) => !h.retreat && h.a === i)
      )
        continue;
      const score = travel - (dots.has(i) ? 0.25 : 0);
      if (score >= firstScore) continue;
      firstScore = score;
      first = i;
    }
    if (first < 0) return;
    for (let i = 0; i < 169; i++) {
      const travel = dist[a][i];
      if (
        !field.mask[i] ||
        travel < 4 ||
        dist[first][i] < 5 ||
        travel >= dist[a][first] + dist[first][i] ||
        dist[a][first] >= travel + dist[first][i] ||
        stars.has(i) ||
        hunters.some((h) => !h.retreat && h.a === i)
      )
        continue;
      const score = Math.abs(travel - 6) - (dots.has(i) ? 0.25 : 0);
      if (score >= secondScore) continue;
      secondScore = score;
      second = i;
    }
    if (second < 0) return;
    fruit = [first, second];
    call = c.round(2);
  }
  function collect() {
    if (!call || a === missedFruit || !fruit.includes(a)) return;
    const w = call.target,
      ok = call.options[fruit.indexOf(a)] === w;
    c.answer(ok, X(a), Y(a), undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      fright = 8;
      let addedReach = 0;
      if (!favorPaid) {
        favorPaid = true;
        favorFlash = 2.5;
        const perk = field.theme.favor;
        addedReach = perk.wave ?? 0;
        fright += perk.extend ?? 0;
        points += perk.points ?? 0;
        grace = Math.max(grace, perk.grace ?? 0);
        ward ||= !!perk.ward;
        c.fx.popup(X(a), Y(a) - 28, perk.label, field.theme.light);
        c.fx.burst(X(a), Y(a), field.theme.light, 52);
        c.sfx("win");
      }
      // A correct fruit sends a collection wave through connected corridors.
      const reach = (level === 1 ? 7 : level === 2 ? 3 : 1) + addedReach;
      for (const n of dots) {
        if (dist[a][n] > reach) continue;
        dots.delete(n);
        points += 10;
        eaten++;
        c.fx.burst(X(n), Y(n), "#62f5db", 3);
      }
      chain = 0;
      points += 500;
      if (++streak % 3 === 0) {
        ward = true;
        c.fx.popup(X(a), Y(a) - 36, "×3  ◆", "#ffe587");
        c.fx.burst(X(a), Y(a), "#ffd769", 24);
      }
    } else {
      perfect = false;
      grace = Math.max(grace, 2.2);
      streak = 0;
      missedFruit = a;
      c.fx.burst(X(a), Y(a), "#ff685d", 30);
      return;
    }
    missedFruit = -1;
    call = undefined;
    delay = 3;
  }
  function setup() {
    call = undefined;
    delay = 2;
    field = chompLayout(level, map);
    favorPaid = false;
    favorFlash = 0;
    missedFruit = -1;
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
      if (!field.mask[n]) continue;
      if (n !== start) dots.add(n);
      for (let i = 0; i < 4; i++)
        roads[n][i] = chompNeighbor(field.mask, field.tunnel, n, i);
    }
    for (const n of corners) stars.add(n);
    if (map === 1) {
      stars.add(field.tunnel);
      stars.add(field.tunnel + 12);
    }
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
  guide();
  function catchUp() {
    if (wait || grace > 0) return;
    for (const h of hunters) {
      if (h.retreat || h.a !== a) continue;
      if (fright) {
        const k = Math.min(chain++, 3);
        points += 200 * 2 ** k;
        h.eye = a;
        if (radio) c.say(captureCalls[k]);
        h.retreat = 3.4;
        h.a = h.from = 84;
        c.sfx("good");
      } else {
        perfect = false;
        if (ward) {
          ward = false;
          grace = 2.2;
          c.fx.burst(X(a), Y(a), "#ffdd72", 34);
          c.sfx("pop");
          return;
        }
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
    if (a !== missedFruit) missedFruit = -1;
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
    if (bonus > 0 && a === field.bonus) {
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
    if (!dots.size && (!radio || c.progress >= Math.ceil((c.goal * map) / 2))) {
      if (perfect) c.extraCoins += 3;
      wait = 1.5;
      c.sfx("good");
      return;
    }
    catchUp();
  }
  function targetFor(i: number) {
    if (mode) return corners[i];
    if (i === 0) return a;
    if (i === 1) {
      let goal = a;
      if (d >= 0)
        for (let j = 0; j < 4 && roads[goal][d] >= 0; j++)
          goal = roads[goal][d];
      return goal;
    }
    if (i === 2) {
      // Intercept a crossing on the opposite side from the direct pursuer.
      const side = hunters[0].a % N <= a % N ? 1 : -1;
      const row = Math.floor(a / 26) * 2;
      const x = Math.max(0, Math.min(12, (a % N) + 3 * side));
      for (let offset = 0; offset <= 12; offset++) {
        const left = x - offset,
          right = x + offset;
        if (left >= 0 && field.mask[row * N + left]) return row * N + left;
        if (right < N && field.mask[row * N + right]) return row * N + right;
      }
      return a;
    }
    if (dist[hunters[i].a][a] >= 5) return a;
    let far = corners[0];
    for (const q of corners) if (dist[a][q] > dist[a][far]) far = q;
    return far;
  }
  function hunt() {
    for (let i = 0; i < hunters.length; i++) {
      const h = hunters[i];
      if (h.retreat) continue;
      if ((h.a === field.tunnel || h.a === field.tunnel + 12) && !h.pause) {
        h.pause = true;
        h.from = h.a;
        continue;
      }
      h.pause = false;
      const target = targetFor(i);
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
    favorFlash -= dt;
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
    guide();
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
        if (b !== goal && fruit.includes(b)) cost += 1500;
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

    for (let n = 0; n < 169; n++) {
      if (!roads[n].length) {
        drawChompWall(g, X(n), Y(n), field.theme, n % N, map);
      } else if (stars.has(n)) label(g, "★", X(n), Y(n), 42, "#ffde61");
      else if (dots.has(n))
        oval(
          g,
          X(n),
          Y(n),
          quadrant(n) === safe ? 7 : 5,
          5,
          quadrant(n) === safe ? "#6fffff" : "#ffeaba",
        );
    }
    if (route.length) {
      let prev = a,
        entry = -1;
      for (let j = 0; j < route.length; j++) {
        const b = route[j];
        if (entry < 0 && quadrant(b) === safe) entry = b;
        if (Math.abs(b - prev) !== 12)
          line(g, X(prev), Y(prev), X(b), Y(b), "#5cffe35a", 6);
        oval(g, X(b), Y(b), 8 + 3 * Math.sin(7 * t - j), 8, "#78ffe686");
        prev = b;
      }
      if (entry >= 0 && t > 3)
        label(
          g,
          "por aquí",
          Math.max(80, Math.min(640, X(entry))),
          Y(entry) - 17,
          17,
          "#8bffe1",
        );
    }
    if (call)
      call.options.forEach((w, i) =>
        c.item(g, w, call!.mode, X(fruit[i]), Y(fruit[i]), 57, {
          hl: +(c.hintOn && w === call!.target),
        }),
      );
    const tunnelY = Y(field.tunnel);
    label(g, "↔", 18, tunnelY, 26, field.theme.light);
    label(g, "↔", 702, tunnelY, 26, field.theme.light);
    label(g, "la casa", X(84), Y(84) + 23, 15);
    if (bonus > 0) {
      const x = X(field.bonus),
        y = Y(field.bonus);
      line(g, x - 8, y, x, y - 20, "#8ee16b", 4);
      if (appear === 1) {
        line(g, x + 9, y, x, y - 20, "#8ee16b", 4);
        oval(g, x - 9, y, 10, 11, "#f6466c");
        oval(g, x + 9, y + 3, 10, 11, "#d42552");
      } else {
        oval(g, x, y, 15, 19, "#ff4961");
        oval(g, x, y - 15, 13, 5, "#67c86f");
        for (let j = -1; j <= 1; j++) oval(g, x + j * 7, y, 2, 3, "#fff085");
      }
    }
    label(g, "túnel", 48, tunnelY + 28, 14);
    label(g, "túnel", 672, tunnelY + 28, 14);
    if (t < 3 && Y(a) > 470) {
      for (let i = 0; i < 4; i++) {
        const x = 89 + i * 180;
        slab(g, x - 83, 353, 166, 63, "#10182af0");
        label(g, names[i], x, 371, 20, palette[i]);
        label(g, traits[i], x, 397, 18);
      }
    }
    slab(g, 12, 832, 696, 27, field.theme.hall, 5);
    label(g, mode ? T.scatterMaze : T.huntMaze, 112, 846, 16);
    label(
      g,
      favorFlash > 0 ? field.theme.favor.label : field.theme.name,
      415,
      846,
      20,
      field.theme.light,
    );
    function render(n: number, prev: number, f: number) {
      g.save();
      const k = Math.abs(n - prev) === 12 ? 1 : Math.min(1, f);
      g.translate(
        X(prev) + (X(n) - X(prev)) * k,
        Y(prev) + (Y(n) - Y(prev)) * k,
      );
    }
    for (let i = 0; i < hunters.length; i++) {
      const h = hunters[i];
      if (h.retreat) {
        const k = Math.min(1, (3.4 - h.retreat) / 1.9),
          q = h.eye ?? 84;
        const ex = X(q) + (X(84) - X(q)) * k,
          ey = Y(q) + (Y(84) - Y(q)) * k;
        for (const j of [-1, 1]) {
          oval(g, ex + j * 7, ey, 7, 10, "#fff");
          oval(g, ex + j * 7, ey + 2, 4, 5, "#324399");
        }
        continue;
      }
      if (t < 3)
        label(
          g,
          names[i],
          Math.max(71, Math.min(649, X(h.a))),
          Y(h.a) - 26,
          17,
          palette[i],
        );
      render(h.a, h.from, enemyT / slow());
      const color = fright
        ? fright < 1 && Math.sin(t * 24) > 0
          ? "white"
          : "#5195ef"
        : palette[i];
      for (let j = 0; j < i + 3; j++) {
        g.rotate((2 * Math.PI) / (i + 3));
        line(g, 0, -10, 0, -24, color, 7);
      }
      oval(g, 0, 0, 19, 19, color);
      oval(g, 0, 0, 12, 12, "#202346");
      oval(g, i ? 4 : -4, -2, 6, 6, "#fff9d4");
      g.restore();
    }
    render(a, from, elapsed / rate);
    if (grace || ward) ring(g, 0, 0, 23, ward ? "#ffdd72" : "#78ffda");
    if (dead) label(g, "✹", 0, 0, 53);
    else {
      if (d >= 0) g.rotate(rotations[d]);
      oval(g, 0, 0, 20, 18, "#86f6b2");
      oval(g, -11, -13, 10, 9, "#2fc2a0");
      oval(g, 5, -6, 6, 6, "#193052");
      line(g, 10, 7, 22, 6 + Math.sin(t * 33) * 4, "#144444", 4);
    }
    g.restore();
    if (fright) line(g, 48, 854, 48 + fright * 78, 854, "#6cdbff", 6);
    for (let i = 0; i < 4; i++) {
      glass(
        g,
        6 + i * 180,
        868,
        168,
        121,
        want === i ? "#396e89" : "#26345d",
        19,
      );
      label(g, "←↑↓→"[i], 90 + i * 180, 925, 54);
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
    down(p: Pt) {
      if (p.y >= 861) input(Math.floor(p.x / 180));
    },
    dbg: () => ({
      call,
      fruit,
      missedFruit,
      sector: field.theme.name,
      tunnel: field.tunnel,
      favorPaid,
      grace,
      roads,
      route,
      hunters,
      safe,
      mode,
      gapText: dots.size + " dots left",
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
      ward,
      streak,
    }),
  };
}
