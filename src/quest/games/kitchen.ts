import { horizon, tone } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { glass, line, oval, slab, ring, runner, type G } from "./field";
export const hamburguesa: GameDef = {
  id: "hamburguesa",
  mechanic: "recipe-run",
  icon: "🍔",
  theme: "castle",
  name: { es: "Cocina a contrarreloj", en: "Kitchen Rush" },
  goal: 3,
  howto: {
    es: "Cruza las capas. El pedido indicado te da pimienta para escapar.",
    en: "Cross layers. The named order earns pepper to stun pursuers.",
  },
  make: (c) => guided(c, "hamburguesa", () => kitchen(c, true)),
};
const width = 13,
  base = 5,
  X = (p: number) => 48 + 52 * (p % width),
  Y = (p: number) => 298 + 120 * Math.floor(p / width);
const dirs: Dir[] = ["left", "up", "down", "right"],
  offsets = [-1, -width, width, 1],
  arrows = ["←", "↑", "↓", "→"];
const designs = [
  [0, 4, 12],
  [0, 8, 12],
  [4, 8],
  [0, 4, 8],
  [4, 8, 12],
  [0, 12],
  [0, 4, 8, 12],
  [4, 12],
  [0, 8],
  [0, 4],
];
type Layer = {
  stack: number;
  kind: number;
  row: number;
  mask: number;
  y: number;
  fall: number;
  depth?: number;
  warning?: number;
};
function walker(at: number) {
  return {
    at,
    old: at,
    phase: 0,
    stun: 0,
    rest: 0,
    riding: undefined as Layer | undefined,
    face: 1,
  };
}
type Walker = ReturnType<typeof walker>;
const px = (a: Walker) => X(a.at) + (X(a.old) - X(a.at)) * a.phase;
const py = (a: Walker) => Y(a.at) + (Y(a.old) - Y(a.at)) * a.phase;
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 24,
  col = "#fff4cf",
) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function kitchen(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const player = walker(0),
    foes: Walker[] = [],
    layers: Layer[] = [],
    ladders: number[][] = [];
  const q = new Int16Array(width * base),
    route = new Int8Array(width * base);
  let shift = 0,
    time = 0,
    pepper = 4,
    burst = 0,
    shield = 0,
    retry = 0,
    win = 0,
    held = -1,
    tap = -1,
    combo = 0,
    carried = 0;
  const orders = 3 + Number(level >= 5);
  let call: Round | undefined,
    plates: number[] = [],
    requested = -1,
    wait = 0,
    earned = 0;
  const enemies = [T.kS, T.kE, T.kP],
    food = [T.kC, T.kF, T.kI],
    zones = ["la cocina", "el horno", "la mesa"],
    items = [T.kB, T.kM, T.kL, T.kB];
  let bonus = 0,
    snack = 0,
    nextSnack = 7,
    crush = 0,
    flank = 5,
    rush = 0,
    spot = 0;
  function ticket() {
    if (!radio || c.progress >= c.goal) return;
    plates = [];
    for (let i = 0; i < 3; i++)
      if (layers[i * orders].row < base) plates.push(i);
    if (plates.length < 2) return;
    call = c.round(plates.length);
    requested = plates[call.options.indexOf(call.target)];
  }
  let reserve = 0;
  function repel() {
    if (!reserve) return false;
    reserve--;
    shield = 2.4;
    burst = 0.85;
    for (const a of foes) if (distance(a) < 173) a.stun = 3.4;
    c.fx.burst(px(player), deckY(player) - 36, "#a1ffe3", 27);
    c.fx.popup(px(player), deckY(player) - 88, "✦ −1", "#ffef82");
    c.sfx("pop");
    return true;
  }
  function serve(l: Layer) {
    if (!call || l.stack !== requested) return;
    const w = call.target;
    c.answer(true, X(center(l)), l.y, undefined, true);
    c.setPrompt({ es: w.es, en: w.en, emoji: w.emoji, say: w.es });
    c.fx.burst(X(center(l)), l.y - 30, "#6bffda", 16);
    call = undefined;
    requested = -1;
    wait = 2.5;
    earned++;
    reserve = Math.min(2, reserve + 1);
    // A correct order accelerates the next delivery, including ladders.
    rush = Math.max(rush, level === 1 ? 16 : 4);
    pepper = Math.min(5, pepper + 3);
    shield = Math.max(shield, 4);
    burst = 0.6;
  }
  function setup() {
    shift++;
    bonus = 0;
    player.riding = undefined;
    crush = 0;
    if (radio) c.say(items[shift]);
    ladders.length = layers.length = foes.length = 0;
    for (let i = 0; i < 4; i++)
      ladders.push(designs[(i * 3 + level + shift * 4) % designs.length]);
    // Bank a head start per named order. Each stack still has all its layers.
    const prepared = level === 1 && shift === 2 ? Math.min(3, earned) : 0;
    if (prepared) c.fx.popup(360, 365, "★ ×" + prepared + "  ↓↓", "#ffcd65");
    for (let stack = 0; stack < 3; stack++)
      for (let kind = 0; kind < orders; kind++) {
        const row =
          kind +
          (stack < prepared
            ? 2
            : kind >= 1 + ((stack + level + shift) % orders)
              ? 1
              : 0);
        layers.push({ stack, kind, row, mask: 0, y: 298 + row * 120, fall: 0 });
      }
    Object.assign(player, walker(0));
    tap = held = -1;
    pepper = radio ? 3 : 4;
    call = undefined;
    requested = -1;
    wait = 0;
    ticket();
    shield = 2;
    burst = 0;
    for (const p of [64, 52, 38].slice(
      0,
      2 + Number(level >= 6 || shift === 2),
    ))
      foes.push(walker(p));
  }
  setup();
  function next(p: number, d: number) {
    const col = p % width,
      row = Math.floor(p / width);
    if (d < 0 || d > 3 || (d === 0 && !col) || (d === 3 && col === 12))
      return -1;
    if ((d === 1 || d === 2) && !ladders[row - Number(d === 1)]?.includes(col))
      return -1;
    return p + offsets[d];
  }
  function paths(p: number) {
    route.fill(-1);
    route[p] = 4;
    q[0] = p;
    let len = 1;
    for (let i = 0; i < len; i++)
      for (let d = 0; d < 4; d++) {
        const n = next(q[i], d);
        if (n < 0 || route[n] !== -1) continue;
        route[n] = i ? route[q[i]] : d;
        q[len++] = n;
      }
  }
  function walk(a: Walker, d: number) {
    const p = next(a.at, d);
    if (p < 0 || a.phase > 0) return;
    if (d === 0 || d === 3) a.face = d === 0 ? -1 : 1;
    a.old = a.at;
    a.at = p;
    a.phase = 1;
  }
  const center = (l: Layer) => 2 + l.stack * 4;
  let ladderCrush = 0,
    ladderCarry = 0,
    refills = 0;
  function climbing(a: Walker, l: Layer) {
    return (
      a.phase > 0 &&
      Math.abs(a.old - a.at) === width &&
      Math.abs((a.at % width) - center(l)) === 2
    );
  }
  function flatten(a: Walker, l: Layer) {
    const x = px(a),
      y = py(a),
      points = l.kind === shift ? 4 : 2;
    crush++;
    a.at = a.old = 52 + center(l);
    a.phase = 0;
    c.extraCoins += points;
    if (crush % 3 === 0) rush = Math.max(rush, 5);
    a.stun = 3.4;
    a.rest = 1.1;
    c.fx.burst(x, y - 30, "#ffea86", 23);
    c.fx.popup(x, y - 66, "+" + points, "#ffea86");
    c.sfx("pop");
  }
  function trap(l: Layer) {
    for (const a of foes) {
      if (a.riding || a.rest || !climbing(a, l)) continue;
      const delta = py(a) - l.y;
      if (delta >= 0 && delta < 120) {
        ladderCrush++;
        flatten(a, l);
      } else if (delta < 0 && delta > -120) {
        ladderCarry++;
        carried++;
        a.riding = l;
        a.stun = 1.1;
        a.rest = 0.8;
        l.fall++;
        c.fx.burst(px(a), py(a), "#ff815a", 12);
      }
    }
  }
  function drop(l: Layer, steps = 1) {
    if (l.row >= base || l.fall) return;
    let ride = 0;
    for (const a of foes)
      if (
        !a.riding &&
        Math.abs(px(a) - X(center(l))) < 78 &&
        Math.abs(py(a) - l.y) < 30
      ) {
        ride++;
        carried++;
        a.riding = l;
        a.stun = 4;
        a.rest = 1.2;
      }
    l.warning = (l.depth ?? 1) > 1 ? 0.25 : 0.5;
    l.fall = steps + ride;
    l.depth ??= 1;
    l.mask = 0;
    c.sfx("pop");
  }
  function press() {
    for (const l of layers) {
      if (l.fall || l.row !== Math.floor(player.at / width)) continue;
      const i = (player.at % width) - center(l) + 1;
      if (i < 0 || i > 2 || l.mask & (1 << i)) continue;
      l.mask |= 1 << i;
      c.sfx("tick");
      if (l.mask === 7) {
        if (
          l.row < 4 &&
          (c.held("down") || held === 2 || (shift === 2 && l.stack === 1))
        ) {
          player.riding = l;
          shield = Math.max(0.65, shield);
        }
        const express = level === 1 && call && l.stack === requested;
        serve(l);
        // Correct opening orders carry the cascade through one extra floor.
        drop(l, express ? 2 : 1);
        if (express) c.fx.popup(X(center(l)), l.y - 60, "↓ ×2", "#ffcd65");
      }
    }
  }
  function fall(dt: number) {
    for (let k = layers.length - 1; k >= 0; k--) {
      const l = layers[k];
      if (!l.fall) continue;
      if (l.warning && l.warning > 0) {
        l.warning -= dt;
        if (l.warning <= 0) trap(l);
        continue;
      }
      const row = l.row + 1;
      const dest =
        row === base ? 850 - 18 * (orders - 1 - l.kind) : 298 + row * 120;
      l.y = Math.min(
        dest,
        l.y + dt * (player.riding === l ? 850 : rush > 0 ? 745 : 525),
      );
      for (const a of foes)
        if (
          !a.rest &&
          Math.abs(px(a) - X(center(l))) < 78 &&
          Math.abs(py(a) - l.y) < 30
        ) {
          if (!a.riding) flatten(a, l);
        }
      if (l.y < dest) continue;
      const below = l.kind < orders - 1 ? layers[k + 1] : undefined;
      if (below && below.row < base && below.row === row) {
        if (below.fall) continue;
        below.depth = (l.depth ?? 1) + 1;
        drop(below, l.fall);
        if (radio) c.say([T.k2, T.k3, T.k4][Math.min(2, below.depth - 2)]);
        c.fx.popup(X(center(l)), l.y - 35, "× " + below.depth, "#ffe45c");
        combo++;
        if (below.depth >= 3) {
          shield = Math.max(shield, 2.5);
          c.fx.burst(X(center(l)), l.y, "#80fff4", 22);
        }
        c.sfx("good");
      }
      l.row = row;
      l.fall--;
      l.depth = 1;
      if (row === base) {
        l.fall = 0;
        if (!radio) pepper = Math.min(5, pepper + 1);
        c.fx.burst(X(center(l)), l.y, "#fbc05a", 9);
        c.sfx("good");
      }
    }
  }
  function spice() {
    if (retry || win || burst > 0 || !pepper || c.over) return;
    pepper--;
    if (radio) c.say(T.kitchenPepper);
    burst = 0.65;
    c.sfx("pop");
  }
  const deckY = (a: Walker) => a.riding?.y ?? py(a);
  const distance = (a: Walker) =>
    Math.hypot(px(a) - px(player), deckY(a) - deckY(player));
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    time += dt;
    shield -= dt;
    burst -= dt;
    if (win) {
      win -= dt;
      if (win <= 0) {
        win = 0;
        if (shift === 2) c.finish(true);
        else setup();
      }
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        Object.assign(player, walker(0));
        shield = 3;
        // Release the spawn route after a loss. Leave the stacks and order intact.
        for (let j = 0; j < foes.length; j++)
          Object.assign(foes[j], walker(j === 0 ? 64 : j === 1 ? 52 : 38));
        pepper = Math.max(2, pepper);
        tap = held = -1;
      }
      return;
    }
    fall(dt);
    rush -= dt;
    bonus -= dt;
    if (time > nextSnack) {
      snack = (snack + 1) % 3;
      spot = [38, 52, 60][snack];
      bonus = 6;
      nextSnack = time + 15;
      if (radio) c.say(food[snack]);
    }
    if (bonus > 0 && player.at === spot) {
      bonus = 0;
      pepper = Math.min(5, pepper + 1);
      c.extraCoins += 3;
      c.sfx("good");
    }
    if (player.riding && !player.riding.fall) {
      player.at = player.old =
        Math.min(4, player.riding.row) * width + center(player.riding);
      player.phase = 0;
      player.riding = undefined;
      press();
    }
    if (radio && !call && wait >= 0) {
      wait -= dt;
      if (wait < 0) ticket();
    }
    if (layers.every((l) => l.row === base)) {
      if (shift === 2 && radio && c.progress < c.goal) {
        // Reopen the pass for outstanding orders without resetting the kitchen.
        for (let stack = 0; stack < 3; stack++) {
          const top = layers[stack * orders];
          top.row = 4;
          top.y = 778;
          top.mask = 0;
          top.fall = 0;
        }
        if (!call) ticket();
        refills++;
        shield = Math.max(shield, 3);
        return;
      }
      win = 0.85;
      return;
    }
    if (player.phase) {
      player.phase = Math.max(
        0,
        player.phase -
          dt *
            (Math.abs(player.at - player.old) > 1
              ? rush > 0
                ? 5.8
                : 3.75
              : rush > 0
                ? 9
                : 6.3),
      );
      if (!player.phase) press();
    }
    if (!player.phase && !player.riding) {
      const d = dirs.findIndex((d) => c.held(d));
      walk(player, tap >= 0 ? tap : d >= 0 ? d : held);
      tap = -1;
    }
    for (const a of foes) {
      if (a.riding) {
        if (a.riding.fall) continue;
        a.at = a.old = Math.min(4, a.riding.row) * width + center(a.riding);
        a.phase = 0;
        a.riding = undefined;
      }
      a.rest = Math.max(0, a.rest - dt);
      a.stun -= dt;
      const r = distance(a);
      if (burst > 0 && r < 142) a.stun = 3.2;
      if (a.stun > 0) continue;
      a.phase = Math.max(
        0,
        a.phase -
          dt * (Math.abs(a.at - a.old) > 1 ? 1.5 : 2.25 + level * 0.075),
      );
      if (!a.phase) {
        paths(a.at);
        const k = foes.indexOf(a),
          goal =
            k === 1
              ? next(player.at, player.face === 1 ? 3 : 0)
              : k === 2
                ? next(player.at, 1)
                : -1;
        if (goal >= 0 && time > flank) {
          flank = time + 6;
          if (radio) c.say(enemies[k]);
        }
        walk(a, route[goal >= 0 && a.at !== goal ? goal : player.at]);
      }
      if (shield <= 0 && r < 39) {
        if (repel()) break;
        c.hurt(px(player), deckY(player) - 36);
        retry = 1;
        break;
      }
    }
  }
  function pilot() {
    if (win || retry || player.riding) return;
    if (foes.some((a) => a.stun < 0.34 && distance(a) < 114)) spice();
    if (player.phase || tap >= 0) return;
    paths(player.at);
    for (let priority = Number(requested >= 0); priority >= 0; priority--)
      for (const p of q)
        for (const l of layers) {
          if (
            (priority && l.stack !== requested) ||
            l.fall ||
            l.row !== Math.floor(p / width) ||
            p === player.at
          )
            continue;
          const i = (p % width) - center(l) + 1;
          if (i >= 0 && i <= 2 && !(l.mask & (1 << i))) {
            tap = route[p];
            return;
          }
        }
  }
  function draw(g: G) {
    g.fillStyle = "#27172e";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 5; i++) {
      const y = Y(i * width);
      for (let j = 0; j < 12; j++)
        slab(
          g,
          j * 60 + 2,
          y - 95,
          55,
          78,
          (i + j) % 2 ? "#2515275c" : "#18133d81",
          6,
        );
      slab(g, 15, y + 4, 690, 17, tone(c, 4), 6);
      slab(g, 15, y, 690, 8, "#ffcd89", 4);
      for (const x of ladders[i] ?? []) {
        const u = X(x);
        for (let j = 0; j < 6; j++)
          line(
            g,
            u - 17,
            y + 10 + j * 20,
            u + 17,
            y + 10 + j * 20,
            "#ce895c",
            6,
          );
        for (const j of [-17, 17])
          line(g, u + j, y + 6, u + j, y + 116, "#fcbd75", 6);
      }
    }
    for (let j = 0; j < 3; j++) {
      const x = X(2 + 4 * j);
      label(g, zones[j], x, 874, 17);
      oval(g, x, 860, 98, 14, "#87a1cb");
      oval(g, x, 855, 98, 10, "#e3f8ff");
    }
    for (const l of layers)
      for (let i = 0; i < 3; i++) {
        const x = X(center(l) + i - 1),
          y =
            l.y +
            (l.mask ? Math.sin(14 * time + i) * 3 : 0) +
            (l.mask & (1 << i) ? 6 : 0);
        if (i === 1 && l.row < base)
          label(
            g,
            l.warning && l.warning > 0
              ? "¡cuidado, cae!"
              : l.mask
                ? "casi"
                : l.kind === shift
                  ? items[l.kind]
                  : "",
            x,
            y + 15,
            17,
          );
        const bun = !l.kind || l.kind === orders - 1;
        slab(
          g,
          x - 26,
          y - 17,
          52,
          18,
          bun ? "#d0713a" : l.kind === 2 ? "#459952" : "#732c2a",
          7,
        );
        slab(
          g,
          x - 26,
          y - 20,
          52,
          13,
          bun ? "#ffb646" : l.kind === 2 ? "#94d744" : "#bf5042",
          6,
        );
        if (!l.kind)
          for (let a = -1; a <= 1; a++)
            oval(g, x + 13 * a, y - 15 + 2 * a, 3, 2, "#fff3bb");
        if (l.mask & (1 << i)) line(g, x - 14, y - 7, x + 14, y - 7, "#fff", 4);
      }
    for (const l of layers)
      if (l.warning && l.warning > 0) {
        for (let r = Math.max(0, l.row - 1); r <= Math.min(3, l.row); r++) {
          for (const col of ladders[r]) {
            if (Math.abs(col - center(l)) !== 2) continue;
            const x = X(col),
              y = Y(r * width),
              u = Math.min(631, Math.max(89, x));
            line(g, x, y + 8, x, y + 113, "#ff6046", 9);
            slab(g, u - 84, y - 42, 168, 39, "#a52d2e", 8);
            label(g, "¡cuidado, cae!", u, y - 23, 21);
            line(
              g,
              u - 76,
              y - 6,
              u - 76 + Math.min(152, l.warning * 304),
              y - 6,
              "#ffec92",
              5,
            );
          }
        }
      }
    if (bonus > 0)
      label(
        g,
        ["☕", "🍟", "🍨"][snack] + Math.ceil(bonus),
        X(spot),
        Y(spot) - 28,
        32,
      );
    if (call) {
      for (let i = 0; i < call.options.length; i++) {
        const l = layers[plates[i] * orders],
          x = X(center(l)),
          y = Math.min(734, l.y - 58);
        const w = call.options[i];
        slab(g, x - 47, y - 35, 94, 70, "#14445b", 14);
        c.item(g, w, call.mode, x, y, 67, {
          hl: +(c.hintOn && w === call.target),
        });
      }
    }
    for (const a of foes) {
      const x = px(a),
        y = (a.riding?.y ?? py(a)) - 27;
      g.save();
      label(g, enemies[foes.indexOf(a)], x, y - 64, 17);
      g.translate(x, y);
      if (a.stun > 0) g.rotate(Math.sin(time * 15) * 0.32);
      oval(g, 0, 17, 25, 8, "#17162c");
      oval(g, 0, -5, 23, 28, a.stun > 0 ? "#846fc0" : "#ef4753");
      for (const j of [-1, 1]) {
        oval(g, j * 9, -8, 8, 9, "#fffae5");
        oval(g, j * 9 + 3 * a.face, -7, 3, 5, "#1a1a33");
      }
      line(g, 0, -33, 8, -43, "#80cf65", 7);
      if (a.stun > 0) label(g, "✦", 0, -54, 25, "#ffe676");
      g.restore();
    }
    if (!retry) {
      const x = px(player),
        y = player.riding?.y ?? py(player);
      if (shield > 0) ring(g, x, y - 36, 45, "#80fff4");
      for (let j = 0; j < reserve; j++) {
        const u = x + (j ? 1 : -1) * 31;
        oval(g, u, y - 66, 15, 15, "#1a5470");
        label(g, "✦", u, y - 66, 23, "#ffe07b");
      }
      if (burst > 0) {
        ring(g, x, y - 36, 142, "#ffdc76");
        for (let i = 0; i < 35; i++)
          oval(
            g,
            x + Math.cos(i * 7) * i * 4,
            y - 36 + Math.sin(i * 7) * i * 4,
            4,
            4,
            "#ffe591",
          );
      }
      g.save();
      g.translate(x, y);
      g.scale(0.78 * player.face, 0.78);
      runner(g, 0, 0, player.phase ? time : 0, "#19bba3");
      for (let i = -1; i <= 1; i++) oval(g, i * 15, -92, 15, 14, "#fff9e8");
      g.restore();
    }
    slab(g, 0, 160, 720, 45, "#151229", 0);
    label(g, "★  " + shift + " / 2", 105, 182);
    label(
      g,
      "🍔   " +
        layers.filter((l) => l.row === base).length +
        " / " +
        layers.length,
      360,
      182,
    );
    label(g, rush > 0 ? "⚡ " + Math.ceil(rush) : "↳ × " + combo, 601, 182);
    for (let i = 0; i < 4; i++) {
      glass(g, 8 + 130 * i, 884, 122, 108, held === i ? "#188580" : "#503955");
      label(g, arrows[i], 69 + 130 * i, 935, 46);
    }
    glass(g, 528, 884, 185, 108, pepper ? "#ffe79c" : "#927381");
    label(g, "✦ × " + pepper, 620, 920, 29, "#432538");
    label(g, T.kitchenPepper, 620, 961, 22, "#432538");
    if (win || retry) {
      slab(g, 145, 424, 430, 80, "#18162c");
      label(g, win ? "ORDER READY" : "BACK TO WORK", 360, 464, 30);
    }
  }
  function down(p: Pt) {
    if (p.y < 880) return;
    if (p.x >= 528) spice();
    else tap = held = Math.min(3, Math.floor(p.x / 130));
  }
  onSurge(c, () => {
    pepper = 5;
    shield = 5;
  });
  return {
    update: tick,
    draw,
    solve: pilot,
    dir(d: Dir) {
      tap = dirs.indexOf(d);
    },
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    act: spice,
    down,
    up() {
      held = -1;
    },
    dbg: () => ({
      ladderCrush,
      ladderCarry,
      crush,
      refills,
      burst,
      player,
      foes,
      layers,
      ladders,
      shift,
      pepper,
      combo,
      carried,
      retry,
      call,
      requested,
      reserve,
      earned,
    }),
  };
}
