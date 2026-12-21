import { horizon } from "./horizons";
import { drawVaultPost, vaultLayout, vaultRoutes } from "./vaultRoutes";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { glass, line, oval, slab, runner, ring, retain, type G } from "./field";
export const bombas: GameDef = {
  id: "bombas",
  mechanic: "crate-maze",
  name: { es: "Galería de chispas", en: "Spark Vault" },
  theme: "castle",
  icon: "💣",
  goal: 3,
  howto: {
    es: "Atrae guardianes con chispas. Busca la herramienta indicada y escapa.",
    en: "Lure guards with sparks. Retrieve the named tool and escape.",
  },
  make: (c) => guided(c, "bombas", () => vault(c, true)),
};
const N = 81,
  X = (p: number) => 72 + 72 * (p % 9),
  Y = (p: number) => 257 + 72 * Math.floor(p / 9);
const dirs: Dir[] = ["left", "up", "down", "right"];
const offsets = [-1, -9, 9, 1];
const actions = ["←", "↑", "↓", "→", "✦"];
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
  return p + offsets[d];
}
type Seed = {
  pos: number;
  wait: number;
  size: number;
  dir?: number;
  kicked?: boolean;
  delay?: number;
};
type Mask = {
  pos: number;
  prev: number;
  delay: number;
  slide: number;
  kind: number;
  gone: boolean;
};
function label(g: G, t: string, x: number, y: number, size = 26, col = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function vault(c: GameCtx, radio = false) {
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
  const route = vaultRoutes[(level - 1) % vaultRoutes.length];
  let caches: number[][] = [],
    favor = false,
    favorFlash = 0,
    daze = 0,
    holdClock = 0;
  let call: Round | undefined,
    tool = 0,
    slots: number[] = [],
    wait = 0,
    protect = false,
    flash = 0,
    missed = -1;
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
  const need = () => radio && c.progress < Math.ceil((c.goal * stage) / stages);
  const color = () => (stage === 1 ? T.powerRed : T.powerBlue);
  function deliver() {
    if (
      !radio ||
      c.progress >= c.goal ||
      (tool >= Math.ceil((c.goal - c.progress + tool) / (stages - stage + 1)) &&
        stage < stages)
    )
      return;
    slots = caches[tool % caches.length];
    if (
      slots.some((i) => Math.abs(X(pos) - X(i)) + Math.abs(Y(pos) - Y(i)) < 130)
    )
      return;
    call = c.round(2);
  }
  function grantFavor() {
    if (favor) return;
    favor = true;
    favorFlash = 2.4;
    const reward = route.favor;
    left += reward.time ?? 0;
    range = Math.min(4, range + (reward.range ?? 0));
    capacity = Math.min(4, capacity + (reward.capacity ?? 0));
    c.extraCoins += reward.coins ?? 0;
    daze = reward.daze ?? 0;
    holdClock = reward.hold ?? 0;
    remote ||= !!reward.remote;
    glove ||= !!reward.glove;
    c.fx.burst(X(pos), Y(pos), route.accent, 60);
    c.fx.popup(X(pos), Y(pos) - 42, reward.label, route.accent);
    c.sfx("win");
  }
  function collect() {
    if (!call) return;
    const i = slots.indexOf(pos);
    if (i < 0 || pos === missed) return;
    const w = call.target,
      ok = w === call.options[i];
    c.answer(ok, X(pos), Y(pos), undefined, true);
    c.setPrompt({ es: w.es, en: w.en, emoji: w.emoji, say: w.es });
    protect = ok;
    if (!ok) {
      missed = pos;
      blink = Math.max(blink, 1.35);
      perfect = false;
      c.fx.burst(X(pos), Y(pos), "#ff796c", 32);
      return;
    }
    capacity = Math.min(4, capacity + 1);
    kick = true;
    left += 9;
    c.fx.burst(X(pos), Y(pos), "#8af8fb", 12);
    grantFavor();
    call = undefined;
    missed = -1;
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
    missed = -1;
    tool = 0;
    wait = 0;
    protect = false;
    pos = prev = 0;
    favor = false;
    favorFlash = daze = holdClock = 0;
    walk = 0;
    hold = tap = -1;
    blink = 1.4;
    left = 62;
    range = 2;
    capacity = 1;
    const plan = vaultLayout(level, stage, wall);
    exit = plan.exit;
    caches = plan.caches;
    prize.fill(0);
    glow.fill(0);
    masks.length = seeds.length = 0;
    deliver();
    prize[3] = 1;
    wall[42] = 2;
    prize[42] = 3;
    if (radio) c.say(stage === 1 ? T.boxV : T.barrelV);
    prize[27] = 2;
    wall[36] = 2;
    wall[40] = 2;
    const firstGuard = [26, 35, 17][(level + stage - 2) % 3];
    const start = [firstGuard, exit === 80 ? 72 : 80, 44, 56];
    for (let i = 0; i < 2 + Number(stage === 2) + Number(level >= 6); i++) {
      const p = start[i];
      wall[p] = 0;
      masks.push({
        pos: p,
        prev: p,
        delay: (stage === 1 ? 2.3 : 1.8) + i * 0.45,
        slide: 0,
        kind: i % 3,
        gone: false,
      });
    }
  }
  setup();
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
    if (
      retry ||
      clear ||
      c.over ||
      seeds.length >= capacity ||
      seeds.some((s) => s.pos === pos)
    )
      return;
    seeds.push({ pos, wait: 1.85, size: range });
    c.sfx("tick");
  }
  function burst(a: Seed, n = 1) {
    if (n > 1) {
      c.extraCoins += n;
      c.fx.popup(X(a.pos), Y(a.pos), numbers[n] ?? "×" + n, "#fff");
      if (radio) c.say(numbers[Math.min(10, n)]);
    }
    a.wait = -1;
    c.fx.burst(X(a.pos), Y(a.pos), route.accent, 30);
    rays(a.pos, a.size, (i) => {
      glow[i] = 0.48;
      if (wall[i] === 2) {
        wall[i] = 0;
        broke++;
        if (i === 42) remote = true;
        if (a.kicked && i === (stage === 1 ? 3 : 27)) {
          protect = true;
          capacity = Math.min(4, capacity + 1);
        }
        if (!masks.length && i === 36 && !trap) {
          trap = true;
          masks.push({
            pos: i,
            prev: i,
            kind: 2,
            gone: false,
            slide: 0,
            delay: 1.6,
          });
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
  const blocked = (p: number) =>
    p < 0 || wall[p] || seeds.some((a) => a.pos === p);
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
  function paths(p: number, avoid = false) {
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
          (avoid &&
            ((call &&
              slots.includes(t) &&
              call.options[slots.indexOf(t)] !== call.target) ||
              glow[t] ||
              masks.some((a) => a.pos === t)))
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
    if (pos !== missed) missed = -1;
    walk = 0.168;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    time += dt;
    blink -= dt;
    wait -= dt;
    flash -= dt;
    favorFlash -= dt;
    daze -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (stage === stages) c.finish(true);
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
    if (holdClock > 0) holdClock -= dt;
    else left -= dt;
    if (left <= ringStep && ringStep > 0) {
      if (radio) c.say(numbers[ringStep]);
      // Sweep the perimeter from opposite corners, keeping the door, spawn and orders reachable.
      for (let k = 0; k < 3; k++) {
        const n = (10 - ringStep) * 3 + k;
        const i =
          n < 8
            ? n + 1
            : n < 16
              ? 8 + 9 * (n - 7)
              : n < 24
                ? 80 - (n - 15)
                : 72 - 9 * (n - 23);
        if (
          i !== exit &&
          i !== 1 &&
          i !== 9 &&
          i !== pos &&
          !masks.some((a) => a.pos === i) &&
          !slots.includes(i) &&
          !wall[i]
        ) {
          glow[i] = Math.max(left, 1);
          c.fx.burst(X(i), Y(i), "#ff8147", 8);
        }
      }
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
      if (!call && wait <= 0 && need()) deliver();
      collect();
      if (prize[pos]) {
        if (prize[pos] === 3) {
          remote = true;
        } else if (prize[pos] === 1) {
          kick = true;
          range = Math.min(4, range + 1);
          if (radio) {
            flash = 1.7;
            if (wait < 1) c.say(T.vaultRange);
          }
        } else {
          capacity = Math.min(4, capacity + 1);
          glove = true;
          if (radio) c.say(color());
        }
        prize[pos] = 0;
        c.sfx("good");
      }
      if (pos === exit && !masks.length && !glow[pos] && !need()) {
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
      if (daze > 0) continue;
      a.delay -= dt;
      if (a.delay <= 0) {
        paths(a.pos);
        const lure = seeds.find(
          (s) =>
            Math.abs(X(s.pos) - X(a.pos)) + Math.abs(Y(s.pos) - Y(a.pos)) <=
            72 * (a.kind ? 3 : 5),
        );
        let d = step[lure?.pos ?? (a.kind === 2 ? (trail[2] ?? pos) : pos)];
        if (
          !lure &&
          a.kind === 1 &&
          a.prev !== a.pos &&
          Math.floor(time * 2) % 3 === 1
        ) {
          const k = [0, 1, 2, 3].find((i) => {
            const j = adj(a.pos, i);
            return (
              j !== a.prev &&
              !blocked(j) &&
              [0, 1, 2, 3].some((v) => wall[adj(j, v)] === 1)
            );
          });
          if (k !== undefined) d = k;
        }
        if (d >= 0 && d < 4) {
          const n = adj(a.pos, d);
          if (!masks.some((m) => m.pos === n)) {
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
  function pilot() {
    if (walk || retry || clear) return;
    danger.fill(0);
    for (const s of seeds) rays(s.pos, s.size, (i) => (danger[i] = 1));
    const n = paths(pos, true);
    if (danger[pos] || glow[pos]) {
      for (let j = 1; j < n; j++)
        if (!danger[q[j]]) {
          tap = step[q[j]];
          return;
        }
      return;
    }
    if (seeds.length) return;
    if (call) {
      const t = slots[call.options.indexOf(call.target)];
      if (step[t] >= 0 && step[t] < 4) {
        tap = step[t];
        return;
      }
    }
    if (!masks.length && !wall[exit] && step[exit] >= 0 && !need()) {
      tap = step[exit];
      return;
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
      score +=
        j * 0.44 +
        Math.abs(X(t) - X(exit)) / 174 +
        Math.abs(Y(t) - Y(exit)) / 174;
      if (score < best) {
        best = score;
        target = t;
      }
    }
    if (target === pos) plant();
    else if (target >= 0) tap = step[target];
  }
  function draw(g: G) {
    g.fillStyle = "#171734";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < N; i++) {
      const x = X(i),
        y = Y(i);
      slab(g, x - 35, y - 35, 70, 70, i % 2 ? route.floor : "#10102a80", 8);
      if (wall[i] === 1) {
        drawVaultPost(g, x, y, route, level);
      } else if (wall[i] === 2) {
        slab(g, x - 33, y - 33, 66, 66, "#bc7347");
        slab(g, x - 26, y - 26, 52, 52, "#763947");
        for (let k = -1; k <= 1; k += 2)
          line(g, x - 23, y + k * 23, x + 23, y - k * 23, "#eea955", 9);
        if (i === exit) {
          ring(g, x, y, 30, "#ffea87");
          slab(g, x - 26, y - 15, 52, 30, "#50234c");
          label(g, "salida", x, y, 19, "#fff8b2");
        } else if (prize[i])
          label(
            g,
            prize[i] === 3 ? "aquí" : prize[i] === 1 ? "✦" : "◈",
            x,
            y,
            21,
          );
      } else if (i === exit) {
        slab(
          g,
          x - 28,
          y - 31,
          56,
          62,
          masks.length || need() ? "#82455b" : "#16b997",
        );
        label(
          g,
          masks.length
            ? "▥"
            : need()
              ? c.progress + "/" + Math.ceil((c.goal * stage) / stages)
              : "➜",
          x,
          y,
          36,
        );
      } else if (prize[i])
        label(
          g,
          prize[i] === 3 ? "◈" : prize[i] === 1 ? "✦ fuego" : "✷ bomba",
          x,
          y,
          14,
          "#ffdd73",
        );
      if (i === (stage === 1 ? 3 : 27) && wall[i])
        label(g, stage === 1 ? T.boxV : T.barrelV, x, y - 21, 13);
      if (i === 36 && wall[i]) label(g, "⚠", x, y, 21);
      if (i === (stage === 1 ? 22 : 58)) label(g, color(), x, y, 18);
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
        slab(g, x - 34, y - 34, 68, 68, "#1b7277");
        c.item(g, w, call.mode, x, y, 63, {
          hl: +(c.hintOn && call.target === w),
        });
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
      if (a.kind === 2) label(g, T.followsV, x, y - 34, 17);
      oval(g, x, y, 30, 27, a.kind ? "#ee9841" : "#cb508b");
      slab(g, x - 25, y - 12, 50, 21, "#40224e");
      for (let k = -1; k <= 1; k += 2)
        oval(g, x + k * 10, y - 2, 6, 7, "#ffefa7");
      if (daze > 0) ring(g, x, y, 34, "#91efff");
    }
    if (!retry) {
      const x = X(pos) + ((X(prev) - X(pos)) * walk) / 0.168,
        y = Y(pos) + ((Y(prev) - Y(pos)) * walk) / 0.168;
      g.save();
      g.translate(x, y + 28);
      g.scale(0.68, 0.68);
      runner(g, 0, 0, walk ? time : 0, "#20c6bd");
      g.restore();
      if (blink > 0 || protect)
        ring(g, x, y, 33, protect ? "#fff17e" : "#acfaff");
    }
    slab(g, 0, 159, 720, 58, "#171734", 0);
    label(g, "◆ " + stage + " / " + stages, 89, 191);
    label(
      g,
      (remote ? "📡" : "") +
        (glove ? "🧤" : "") +
        (kick ? "👟" : "") +
        "◉ " +
        masks.length,
      269,
      191,
    );
    if (seeds.length || capacity > 1)
      label(g, seeds.length + "/" + capacity, 345, 192, 18, "#99ffeb");
    label(
      g,
      flash > 0 ? T.vaultRange : "✦ " + range,
      435,
      191,
      flash > 0 ? 21 : 26,
    );
    label(
      g,
      (holdClock > 0 ? "Ⅱ " : "") + Math.ceil(left) + " s",
      621,
      191,
      26,
      left < 10 ? "#ff8051" : "#ffdd92",
    );
    slab(g, 22, 872, 676, 25, "#151733", 6);
    label(
      g,
      favorFlash > 0 ? route.favor.label : route.name,
      360,
      884,
      19,
      route.accent,
    );
    for (let i = 0; i < 5; i++) {
      glass(g, 7 + i * 142, 900, 134, 91, i === 4 ? "#b94679" : "#424471");
      label(g, actions[i], 74 + i * 142, 945, 44);
    }
    if (retry || clear) {
      slab(g, 138, 445, 444, 84, "#171642");
      label(g, clear ? "VAULT OPEN" : "TRY AGAIN", 360, 487, 32);
    }
  }
  onSurge(c, () => {
    capacity = Math.max(2, capacity);
    protect = true;
  });
  return {
    draw,
    update,
    solve: pilot,
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    act: plant,
    dir(d: Dir) {
      tap = dirs.indexOf(d);
    },
    down(p: Pt) {
      if (p.y >= 877) {
        if (p.x >= 568) plant();
        else tap = hold = Math.floor(p.x / 142);
      } else {
        const dx = p.x - X(pos),
          dy = p.y - Y(pos);
        if (Math.hypot(dx, dy) < 48) plant();
        else
          tap = hold =
            Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 3) : dy < 0 ? 1 : 2;
      }
    },
    up() {
      hold = -1;
    },
    dbg: () => ({
      pos,
      walk,
      sector: route.name,
      favor,
      daze,
      holdClock,
      wall: Array.from(wall),
      prize: Array.from(prize),
      masks,
      stage,
      exit,
      seeds,
      broke,
      hits,
      call,
      missed,
      slots,
      protect,
      linked,
      kick,
      remote,
      glove,
      trap,
      ringStep,
      clear,
      tool,
      range,
      capacity,
      blink,
      left,
    }),
  };
}
