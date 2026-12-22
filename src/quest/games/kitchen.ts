import { voicePhase } from "~/lib/voice";
import { horizon } from "./horizons";
import {
  drawKitchenWall,
  kitchenNeighbor,
  kitchenRoute,
  kitchenShift,
  kitchenWidth as width,
  kitchenRows as base,
  kitchenX,
  kitchenY,
} from "./kitchenRoutes";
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
const X = (p: number) => kitchenX(p % width);
const Y = (p: number) => kitchenY(Math.floor(p / width));
const dirs: Dir[] = ["left", "up", "down", "right"];
const arrows = ["←", "↑", "↓", "→"];
const chainCalls = [T.k2, T.k3, T.k4];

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
    windup: 0,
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
    layers: Layer[] = [];
  const venue = kitchenRoute(level);
  let map = kitchenShift(venue, 1);
  let stocked = false,
    favorPaid = false,
    favorFlash = 0;
  let chainCue = 0,
    shiftCue = false,
    chainVoiceTime = 0;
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
  function sayAuxiliary(word: string) {
    if (radio && voicePhase() === "idle" && !chainCue && !shiftCue) c.say(word);
  }
  function serve(l: Layer) {
    if (!call || l.stack !== requested) return 0;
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
    if (!stocked || favorPaid) return 0;
    favorPaid = true;
    stocked = false;
    favorFlash = 2.5;
    const perk = venue.favor;
    c.extraCoins += perk.coins ?? 0;
    pepper = Math.min(7, pepper + (perk.pepper ?? 0));
    shield = Math.max(shield, perk.shield ?? 0);
    rush = Math.max(rush, perk.rush ?? 0);
    if (perk.stun)
      for (const foe of foes) foe.stun = Math.max(foe.stun, perk.stun);
    c.fx.burst(X(center(l)), l.y - 38, venue.accent, 64);
    c.fx.popup(360, 825, perk.label, venue.accent);
    c.sfx("win");
    return perk.cascade ?? 0;
  }
  function setup() {
    shift++;
    bonus = 0;
    player.riding = undefined;
    crush = 0;
    map = kitchenShift(venue, shift);
    stocked = favorPaid = false;
    favorFlash = chainCue = chainVoiceTime = 0;
    layers.length = foes.length = 0;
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
    shiftCue = radio && !!call;
    if (!call) sayAuxiliary(items[shift]);
    shield = 2;
    burst = 0;
    for (const p of [64, 52, 38].slice(
      0,
      2 + Number(level >= 6 || shift === 2),
    ))
      foes.push(walker(p));
  }
  setup();
  const next = (p: number, direction: number) =>
    kitchenNeighbor(map, p, direction);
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
        const extra = serve(l);
        // Correct opening orders carry the cascade through one extra floor.
        drop(l, (express ? 2 : 1) + extra);
        if (express) c.fx.popup(X(center(l)), l.y - 60, "↓ ×2", "#ffcd65");
      }
    }
    if (
      radio &&
      !stocked &&
      !favorPaid &&
      player.at === map.pantry[0] * width + map.pantry[1]
    ) {
      stocked = true;
      c.fx.burst(px(player), py(player) - 26, venue.accent, 25);
      c.sfx("flip");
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
        if (radio) {
          chainCue |= 1 << Math.min(2, below.depth - 2);
          chainVoiceTime = 4;
        }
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
    sayAuxiliary(T.kitchenPepper);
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
    favorFlash -= dt;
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
      sayAuxiliary(food[snack]);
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
    if (chainCue) {
      chainVoiceTime -= dt;
      if (chainVoiceTime <= 0) chainCue = 0;
    }
    if ((shiftCue || chainCue) && voicePhase() === "idle") {
      if (shiftCue) {
        shiftCue = false;
        c.say(items[shift]);
      } else {
        const slot = chainCue & 1 ? 0 : chainCue & 2 ? 1 : 2;
        chainCue &= ~(1 << slot);
        c.say(chainCalls[slot]);
      }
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
      if (a.stun > 0) {
        a.windup = 0;
        continue;
      }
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
          sayAuxiliary(enemies[k]);
        }
        walk(a, route[goal >= 0 && a.at !== goal ? goal : player.at]);
      }
      // A grab is a committed attack. Show the reach before contact can
      // cost health, including where a ladder opens into a narrow walkway.
      if (shield > 0 || r > 62) a.windup = 0;
      else if (r < 54) a.windup = Math.min(0.46, a.windup + dt);
      if (a.windup >= 0.46 && r < 39) {
        a.windup = 0;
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
    drawKitchenWall(g, venue, level);
    for (let i = 0; i < base; i++) {
      const y = kitchenY(i);
      const cut = map.gaps[i];
      if (cut < 0) {
        slab(g, 15, y + 1, 690, 19, venue.beam, 6);
        line(g, 19, y + 2, 701, y + 2, venue.accent, 4);
      } else {
        const left = kitchenX(cut) + 10;
        const right = kitchenX(cut + 1) - 10;
        slab(g, 15, y + 1, left - 15, 19, venue.beam, 6);
        slab(g, right, y + 1, 705 - right, 19, venue.beam, 6);
        line(g, 19, y + 2, left, y + 2, venue.accent, 4);
        line(g, right, y + 2, 701, y + 2, venue.accent, 4);
        line(g, left, y - 16, left, y + 17, "#ff9857", 6);
        line(g, right, y - 16, right, y + 17, "#ff9857", 6);
      }
      for (const x of map.ladders[i] ?? []) {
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
        for (let j = -17; j <= 17; j += 34)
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
          for (const col of map.ladders[r]) {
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
    if (radio && !favorPaid) {
      const x = kitchenX(map.pantry[1]);
      const y = kitchenY(map.pantry[0]) - 36;
      oval(g, x, y, 22, 22, "#12273e");
      ring(
        g,
        x,
        y,
        20 + Math.sin(time * 6) * 3,
        stocked ? "#77efbf" : venue.accent,
      );
      slab(g, x - 11, y - 12, 22, 24, stocked ? "#77efbf" : venue.accent, 5);
      line(g, x - 7, y - 3, x + 7, y - 3, "#5f493c", 3);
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
    for (let i = 0; i < foes.length; i++) {
      const a = foes[i];
      const x = px(a),
        y = (a.riding?.y ?? py(a)) - 27;
      if (a.windup > 0) {
        ring(g, x, y, 50 - a.windup * 24, "#ff6659", 4);
        line(g, x - 19, y + 28, x + 19, y + 28, "#4f2532", 5);
        line(
          g,
          x - 19,
          y + 28,
          x - 19 + (38 * a.windup) / 0.46,
          y + 28,
          "#ffbd73",
          5,
        );
      }
      g.save();
      label(g, enemies[i], x, y - 64, 17);
      g.translate(x, y);
      const wobble =
        a.stun > 0
          ? Math.sin(time * 15) * 0.32
          : Math.sin(a.phase * Math.PI) * a.face * 0.13;
      g.rotate(wobble);
      oval(g, 0, 19, 25, 8, "#17162c");
      if (i === 0) {
        g.rotate(-0.35);
        slab(g, -18, -38, 36, 57, "#7f293c", 18);
        slab(g, -14, -36, 27, 43, "#e36d63", 15);
        line(g, -4, -37, -9, -45, "#ffc890", 5);
        line(g, 5, 16, 11, 24, "#ffc890", 5);
      } else if (i === 1) {
        oval(g, 0, -9, 23, 31, "#c5b7a8");
        oval(g, -4, -13, 18, 26, "#fff3d1");
        line(g, -14, 9, 12, 12, "#dfa251", 5);
        oval(g, 0, 7, 8, 7, "#e9a153");
      } else {
        slab(g, -17, -39, 33, 59, "#245e47", 16);
        slab(g, -13, -37, 24, 52, "#84b960", 12);
        for (let k = 0; k < 3; k++)
          oval(g, -9 + k * 8, -31 + k * 8, 3, 3, "#326842");
      }
      for (let j = -1; j <= 1; j += 2) {
        oval(g, j * 8, -11, 7, 8, "#fffae5");
        oval(g, j * 8 + 2.5 * a.face, -9, 3, 4, "#1a1a33");
      }
      if (a.stun > 0) {
        ring(g, 0, -15, 31, "#82e7ff");
        label(g, "✦", 0, -45, 21, "#ffe676");
      }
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
    slab(g, 12, 801, 696, 37, "#151229ed", 8);
    label(g, "★ " + shift + "/2", 70, 819, 21, venue.accent);
    label(
      g,
      favorFlash > 0 ? venue.favor.label : venue.name,
      360,
      819,
      23,
      venue.accent,
    );
    let servedLayers = 0;
    for (const layer of layers) if (layer.row === base) servedLayers++;
    label(g, servedLayers + "/" + layers.length, 644, 819, 21, venue.accent);
    if (radio && favorFlash <= 0 && !favorPaid)
      label(
        g,
        stocked ? "Entrega el pedido" : "Despensa opcional",
        360,
        783,
        18,
        venue.accent,
      );
    for (let i = 0; i < 4; i++) {
      glass(g, 8 + 130 * i, 884, 122, 108, held === i ? "#188580" : "#503955");
      label(g, arrows[i], 69 + 130 * i, 935, 46);
    }
    glass(g, 528, 884, 185, 108, pepper ? "#ffe79c" : "#927381");
    label(g, "✦ × " + pepper, 620, 920, 29, "#432538");
    label(g, T.kitchenPepper, 620, 961, 22, "#432538");
    if (win || retry) {
      if (retry) {
        slab(g, 0, 208, 13, 622, "#ff535a99", 4);
        slab(g, 707, 208, 13, 622, "#ff535a99", 4);
      }
      slab(g, 145, 424, 430, 80, retry ? "#7a2941" : "#18162c");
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
    kitchenKit: () => ({ pepper, reserve, shield: Number(shield > 0) }),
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
      ladders: map.ladders,
      gaps: map.gaps,
      pantry: map.pantry,
      venue: venue.name,
      stocked,
      favorPaid,
      favorFlash,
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
