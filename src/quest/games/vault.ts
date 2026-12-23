import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { line, oval, slab, runner, ring, retain, type G } from "./field";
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
  Y = (p: number) => 257 + 61 * Math.floor(p / 9);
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
type Seed = { pos: number; wait: number; size: number; dir?: number; kicked?: boolean; delay?: number };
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
    if (!radio || c.progress >= quota() || seeds.length || c.over) return;
    slots = [];
    const n = paths(pos, true);
    // Only offer crates that can each be reached without walking over another.
    const candidates = Array.from(q.slice(1, n)).reverse();
    for (const p of candidates) {
      if (p === exit || prize[p] || glow[p] || slots.some((a) => Math.hypot(X(a) - X(p), Y(a) - Y(p)) < 145)) continue;
      slots.push(p);
      let valid = true;
      for (const goal of slots) {
        paths(pos, true, goal);
        if (step[goal] === -1) {
          valid = false;
          break;
        }
      }
      if (!valid) {
        slots.pop();
        continue;
      }
      if (slots.length === 3) break;
    }
    if (slots.length === 3) {
      call = c.round(3);
      read = 3.2;
    } else slots = [];
  }
  function collect() {
    if (!call) return;
    const i = slots.indexOf(pos);
    if (i < 0) return;
    const w = call.target,
      ok = w === call.options[i];
    c.answer(ok, X(pos), Y(pos));
    protect = ok;
    if (ok) capacity = 2;
    if (ok) {
      kick = true;
      left += 9;
      c.fx.burst(X(pos), Y(pos), "#8af8fb", 12);
    }
    call = undefined;
    slots = [];
    tool++;
    wait = 3;
  }
  function setup() {
    stage++;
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
    const start = [8, exit === 80 ? 72 : 80, 44, 56];
    for (let i = 0; i < 2 + Number(stage === 2) + Number(level >= 6); i++) {
      const p = start[i];
      wall[p] = 0;
      masks.push({ pos: p, prev: p, delay: 1 + i * 0.5, slide: 0, kind: i % 3, gone: false });
    }
  }
  function rays(p: number, n: number, visit: (i: number) => void) {
    visit(p);
    for (let d = 0; d < 4; d++) {
      let i = p;
      for (let k = 0; k < n; k++) {
        i = adj(i, d);
        if (i < 0 || wall[i] === 1) break;
        const stop = wall[i] === 2;
        visit(i);
        if (stop) break;
      }
    }
  }
  function plant() {
    if (!retry && !clear && !c.over && seeds.length) {
      const s = seeds.find((a) => a.pos === pos);
      if (s && glove) {
        const mid = adj(pos, face),
          t = mid < 0 ? -1 : adj(mid, face);
        if (t >= 0 && !blocked(t)) {
          s.pos = t;
          s.kicked = true;
          if (t === (stage === 1 ? 22 : 58)) {
            wall[40] = 0;
            protect = true;
            left += 5;
            c.sfx("good");
          }
          return;
        }
      }
      if (remote && !s) {
        for (const a of seeds) if (a.wait > 0) burst(a);
        return;
      }
    }
    if (retry || clear || c.over || seeds.length >= capacity || seeds.some((s) => s.pos === pos)) return;
    seeds.push({ pos, wait: 1.85, size: range });
    c.sfx("tick");
  }
  function burst(a: Seed, n = 1) {
    if (n > 1) {
      c.extraCoins += n;
      c.fx.popup(X(a.pos), Y(a.pos), numbers[n] ?? "×" + n, "#fff");
      if (radio && !call) c.say(numbers[Math.min(10, n)]);
    }
    a.wait = -1;
    rays(a.pos, a.size, (i) => {
      glow[i] = 0.48;
      if (wall[i] === 2) {
        wall[i] = 0;
        broke++;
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
    });
    c.sfx("pop");
  }
  const blocked = (p: number) => p < 0 || wall[p] || seeds.some((a) => a.pos === p);
  function hit(force = false) {
    if (retry || clear || (!force && blink > 0) || c.over) return;
    if (protect && !force) {
      protect = false;
      blink = 2.1;
      c.sfx("bad");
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
      s.dir = d;
      s.pos = adj(t, d);
      s.delay = 0.1;
    }
    if (blocked(t)) return;
    trail.unshift(pos);
    trail.length = Math.min(6, trail.length);
    prev = pos;
    pos = t;
    walk = 0.168;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    time += dt;
    blink -= dt;
    wait -= dt;
    flash -= dt;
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
        tap = hold = -1;
        left = Math.max(left, 20);
      }
      return;
    }
    left -= dt;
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
      if (!call && wait <= 0) {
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
        prize[pos] = 0;
        c.sfx("good");
      }
      if (pos === exit && !masks.length && !glow[pos] && (!radio || c.progress >= quota())) {
        if (perfect) c.extraCoins += 3;
        if (left >= 40) c.extraCoins++;
        clear = 1.4;
        c.sfx("good");
        return;
      }
      const key = dirs.findIndex((d) => c.held(d));
      move(key >= 0 ? key : tap >= 0 ? tap : hold);
      tap = -1;
    }
    for (let i = 0; i < N; i++) glow[i] = Math.max(0, glow[i] - dt);
    for (const s of seeds) if (s.wait > 0 && (s.wait -= dt) <= 0) burst(s);
    retain(seeds, (a) => a.wait > 0);
    if (glow[pos]) hit();
    for (const a of masks) {
      if (glow[a.pos]) {
        a.gone = true;
        hits++;
        c.fx.burst(X(a.pos), Y(a.pos), "#95ffce", 15);
        continue;
      }
      a.slide = Math.max(0, a.slide - dt * 3.6);
      a.delay -= dt;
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
      if (a.pos === pos && a.slide < 0.45) hit();
    }
    retain(masks, (a) => !a.gone);
  }
  setup();
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i >= 0) travelTo(slots[i]);
  });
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
    for (const s of seeds) rays(s.pos, s.size, (i) => (danger[i] = 1));
    const n = paths(pos, true, goal);
    if (danger[pos] || glow[pos]) {
      for (let j = 1; j < n; j++)
        if (!danger[q[j]]) {
          return step[q[j]];
        }
      return;
    }
    if (seeds.length) return;
    if (call) {
      const t = goal;
      if (step[t] >= 0 && step[t] < 4) {
        return step[t];
      }
    }
    if (!masks.length && !wall[exit] && step[exit] >= 0) {
      return step[exit] < 4 ? step[exit] : undefined;
    }
    let best = Infinity,
      target = -1;
    for (let j = 0; j < n; j++) {
      const t = q[j];
      if (glow[t]) continue;
      let score = Infinity;
      rays(t, range, (i) => {
        if (masks.some((a) => a.pos === i)) score = -105;
        else if (wall[i] === 2) score = Math.min(score, i === exit ? -70 : 6);
      });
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
    for (let i = 0; i < N; i++) {
      const x = X(i),
        y = Y(i);
      slab(g, x - 35, y - 30, 70, 60, i % 2 ? "#32305a" : "#2b2a50", 8);
      if (wall[i] === 1) {
        slab(g, x - 33, y - 29, 66, 59, "#555b89");
        slab(g, x - 30, y - 27, 60, 45, "#8491bf");
        slab(g, x - 17, y - 21, 34, 26, "#59648f");
      } else if (wall[i] === 2) {
        slab(g, x - 33, y - 29, 66, 58, "#bc7347");
        slab(g, x - 26, y - 26, 52, 52, "#763947");
        for (const k of [-1, 1]) line(g, x - 23, y + k * 23, x + 23, y - k * 23, "#eea955", 9);
        if (i === exit) {
          ring(g, x, y, 30, "#ffea87");
          slab(g, x - 26, y - 15, 52, 30, "#50234c");
          label(g, "➜", x, y, 32, "#fff8b2");
        } else if (prize[i]) label(g, prize[i] === 3 ? "📡" : prize[i] === 1 ? "📦" : "🛢️", x, y, 30);
      } else if (i === exit) {
        slab(g, x - 28, y - 31, 56, 62, masks.length ? "#82455b" : "#16b997");
        label(g, masks.length ? "▥" : "➜", x, y, 36);
      } else if (prize[i]) label(g, prize[i] === 3 ? "📡" : prize[i] === 1 ? "🔥" : "💣", x, y, 30, "#ffdd73");
      if (i === 36 && wall[i]) label(g, "⚠", x, y, 21);
      if (glow[i]) {
        oval(g, x, y, 36, 36, "#ffd66c");
        label(g, "✦", x, y, 46);
      }
    }
    if (call)
      for (let i = 0; i < call.options.length; i++) {
        const x = X(slots[i]),
          y = Y(slots[i]),
          w = call.options[i];
        slab(g, x - 34, y - 30, 68, 60, "#1b7277");
        c.item(g, w, call.mode, x, y, 68, { box: 70, hl: +(c.hintOn && call.target === w) });
      }
    for (const a of seeds) {
      const x = X(a.pos),
        y = Y(a.pos);
      oval(g, x, y, 26, 26, "#ce4685");
      ring(g, x, y, 32, "#ffe884", a.wait / 1.85);
      label(g, "✦", x, y, 32);
    }
    for (const a of masks) {
      const x = X(a.pos) + (X(a.prev) - X(a.pos)) * a.slide,
        y = Y(a.pos) + (Y(a.prev) - Y(a.pos)) * a.slide;
      if (a.kind === 2) ring(g, x, y, 28, "#ff916b");
      oval(g, x, y, 30, 27, a.kind ? "#ee9841" : "#cb508b");
      slab(g, x - 25, y - 12, 50, 21, "#40224e");
      for (const k of [-1, 1]) oval(g, x + k * 10, y - 2, 6, 7, "#ffefa7");
    }
    if (!retry) {
      const x = X(pos) + ((X(prev) - X(pos)) * walk) / 0.168,
        y = Y(pos) + ((Y(prev) - Y(pos)) * walk) / 0.168;
      g.save();
      g.translate(x, y + 28);
      g.scale(0.68, 0.68);
      runner(g, 0, 0, walk ? time : 0, "#20c6bd");
      g.restore();
      if (blink > 0 || protect) ring(g, x, y, 33, protect ? "#fff17e" : "#acfaff");
    }
    slab(g, 0, 159, 720, 58, "#171734", 0);
    label(g, "◆ " + stage + " / " + stages, 89, 191);
    label(g, (remote ? "📡" : "") + (glove ? "🧤" : "") + (kick ? "👟" : "") + "◉ " + masks.length, 269, 191);
    label(g, flash > 0 ? T.vaultRange : "✦ " + range, 435, 191, flash > 0 ? 21 : 26);
    label(g, Math.ceil(left) + " s", 621, 191, 26, left < 10 ? "#ff8051" : "#ffdd92");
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
      tap = dirs.indexOf(d);
    },
    down(p: Pt) {
      if (p.y >= 866) plant();
      else {
        const dx = p.x - X(pos),
          dy = p.y - Y(pos);
        if (Math.hypot(dx, dy) < 48) plant();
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
      range,
      capacity,
      blink,
      left,
    }),
  };
}
