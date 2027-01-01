import { plinth, token } from "./relief";
import { stage } from "../stage";
import { art, fill, scene } from "./paint";
import { clamp } from "../draw";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { line, oval, slab, ring, runner, type G } from "./field";
export const hamburguesa: GameDef = {
  id: "hamburguesa",
  mechanic: "recipe-run",
  icon: "🍔",
  theme: "castle",
  name: { es: "Cocina a contrarreloj", en: "Kitchen Rush" },
  goal: 8,
  howto: {
    es: "Cruza las capas. El pedido indicado te da pimienta para escapar.",
    en: "Cross layers. The named order earns pepper to stun pursuers.",
  },
  make: (c) => guided(c, "hamburguesa", () => kitchen(c, true)),
};
const width = 13,
  base = 5,
  pitch = 102,
  plateY = 836,
  X = (p: number) => 48 + 52 * (p % width),
  Y = (p: number) => 298 + pitch * Math.floor(p / width);
const dirs: Dir[] = ["left", "up", "down", "right"],
  offsets = [-1, -width, width, 1],
  orderX = [2, 6, 10];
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
  return { at, old: at, phase: 0, stun: 0, rest: 0, riding: undefined as Layer | undefined, face: 1 };
}
type Walker = ReturnType<typeof walker>;
const px = (a: Walker) => X(a.at) + (X(a.old) - X(a.at)) * a.phase;
const py = (a: Walker) => Y(a.at) + (Y(a.old) - Y(a.at)) * a.phase;
function label(g: G, t: string, x: number, y: number, size = 24, col = "#fff4cf") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
// Fill the space between the orders and the bottom controls with the
// five working shelves. The plate shelf stays below the last ladder.
const viewY = () => stage.wide ? .68 : .7; // the plates stand above the thumb buttons: every finished burger can be seen (28 Dec 2026)
const kitchenY = (y:number) => 170 + viewY() * y;
export function kitchen(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "hamburguesa", ["↑", "↓"]);
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const kitchenStyle = Math.floor((level - 1) / 2);
  const zone = Math.min(9, level - 1);
  const place = ["kitchen","lagoon","meadow","jungle","palace","snow","sea","space","volcano","castle"][zone];
  const beam = ["platwood","platsteel","platgrass","platwood","platbrass","platsnow","platwood","platcloud","platlava","platstone"][zone];
  const guest = ["sausageman","crab","eggman","turtle","giant2","penguin","crab","alien1a","dragonred","giant4"][zone];
  const runs = [
    [6,6,6,6], [0,1,0,1], [2,6,2,6], [0,2,1,2], [5,6,5,6],
    [9,2,4,1], [7,8,7,8], [2,5,2,5], [9,4,2,5], [5,8,7,2],
  ][zone];
  const full = c.lives;
  let last = -1, consecutive = 0, streak = 0, repairs = 0;
  const finishOrder = () => level === 10 && shift === 2 && c.progress === c.goal - 1;
  const wall = ["#36223b", "#173954", "#325141", "#52203a", "#542917"][kitchenStyle];
  let smash = -1,
    steam = 0,
    boots = 0,
    pending = false,
    sweep = -1,
    destination = -1;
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
    food = [T.kC, T.kF, T.kI];
  let bonus = 0,
    snack = 0,
    nextSnack = 7,
    crush = 0,
    flank = 5,
    rush = 0,
    spot = 0;
  const quota = () => Math.floor((shift * c.goal) / 2);
  const nextCue = { stepwood: 0, climb: 0, plank: 0, chop: 0, squish: 0, plate: 0, pot: 0, shaker: 0 };
  function cue(name: keyof typeof nextCue, x: number, vol = 0.47) {
    const now = performance.now();
    if (now < nextCue[name]) return;
    nextCue[name] = now + (name === "stepwood" ? 310 : 170);
    c.sfx(name, { vol, pan: (x - 360) / 400 });
  }
  let quietUntil = 0;
  function announce(line: string) {
    if (!radio || call || time < quietUntil || (c.progress < quota() && wait < 1.6)) return;
    quietUntil = time + 1.65 * c.speed;
    c.say(line);
  }
  function ticket() {
    if (c.cruising) { wait = 0; return; }
    if (!radio || c.progress >= quota()) return;
    plates = [0, 1, 2];
    pending = false;
    sweep = destination = -1;
    read = 3.2;
    shield = Math.max(shield, 2.6);
    call = c.round(3);
    const index = call.options.indexOf(call.target);
    // Move the entire ticket, including its hit area, after two pulls on one chute.
    if (!call.sides && index === last && consecutive >= 2) {
      const other = (index + 1 + (earned % 2)) % 3;
      [plates[index], plates[other]] = [plates[other], plates[index]];
    }
    requested = plates[index];
  }
  // Pull the chute above a stack. It flattens the top layer and sends a chain down.
  function serve(i: number) {
    if (!call || read || player.phase || player.riding) return;
    const ok = i === requested;
    c.answer(ok, X(orderX[i]), 256);
    call = undefined;
    requested = -1;
    wait = 2;
    pending = false;
    if (!ok) {
      streak = 0;
      shield = 2.4;
      boots = 0;
      c.fx.burst(X(orderX[i]), 353, "#ff4c21", 27);
      return;
    }
    consecutive = last === i ? consecutive + 1 : 1;
    last = i;
    if (++streak >= 3 && repairs < 2 && c.lives < full) {
      repairs++;
      c.lives++;
      streak = 0;
      c.sfx("power");
    }
    const top = layers.find((l) => l.stack === i && l.row < base && !l.fall);
    smash = i;
    steam = 1.15;
    if (top) drop(top, 2);
    else {
      // A full plate releases the press on a neighbouring lane.
      const nextLayer = layers.find(l => l.row < base && !l.fall);
      if (nextLayer) drop(nextLayer);
      rush = 3;
    }
    if (level === 10 && c.progress === c.goal) {
      for (const a of foes) a.stun = 4;
      c.sfx("gong");
      for (const j of orderX) c.fx.burst(X(j), 749, "#ffe891", 36);
    }
    boots = top ? 1 : 3;
    c.fx.burst(X(orderX[i]), 384, "#ffce46", 26);
    c.sfx("flip");
    earned++;
    pepper = Math.min(5, pepper + 3);
    shield = Math.max(shield, 4);
    burst = 0.6;
  }
  function setup() {
    shift++;
    steam = boots = 0;
    pending = false;
    sweep = destination = -1;
    bonus = 0;
    player.riding = undefined;
    crush = 0;

    ladders.length = layers.length = foes.length = 0;
    for (let i = 0; i < 4; i++) {
      const ladder = designs[runs[i]];
      ladders.push(shift === 1 ? ladder : ladder.map(x => 12 - x));
    }
    for (let stack = 0; stack < 3; stack++)
      for (let kind = 0; kind < orders; kind++) {
        const row = kind + (kind >= 1 + ((stack + level + shift) % orders) ? 1 : 0);
        layers.push({ stack, kind, row, mask: 0, y: 298 + row * pitch, fall: 0 });
      }
    Object.assign(player, walker(0));
    tap = held = -1;
    pepper = radio ? 3 : 4;
    call = undefined;
    requested = -1;
    wait = 0;
    ticket();
    shield = level === 1 ? 5.5 : 2.8;
    burst = 0;
    for (const p of [64, 52, 38].slice(0, level === 1 ? 1 : 2 + Number(level >= 6 || shift === 2))) foes.push(walker(p));
  }
  setup();
  function next(p: number, d: number) {
    const col = p % width,
      row = Math.floor(p / width);
    if (d < 0 || d > 3 || (d === 0 && !col) || (d === 3 && col === 12)) return -1;
    if ((d === 1 || d === 2) && !ladders[row - Number(d === 1)]?.includes(col)) return -1;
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
    if (a === player) cue(d === 1 || d === 2 ? "climb" : "stepwood", px(a), 0.31);
    a.old = a.at;
    a.at = p;
    a.phase = 1;
  }
  const center = (l: Layer) => 2 + l.stack * 4;
  function recipe(l: Layer) {
    if (!l.kind) return "buntop";
    if (l.kind === orders - 1) return "bunbottom";
    if (l.kind === 1) return [3,4,7,9].includes(level) ? "lettuce" : "patty";
    return level === 5 || level === 9 || level === 10 ? "tomatoslices" : level === 7 ? "patty" : "lettuce";
  }
  function drop(l: Layer, steps = 1) {
    if (l.row >= base || l.fall) return;
    let ride = 0;
    for (const a of foes)
      if (!a.riding && Math.abs(px(a) - X(center(l))) < 78 && Math.abs(py(a) - l.y) < 30) {
        ride++;
        carried++;
        a.riding = l;
        a.stun = 4;
        a.rest = 1.2;
      }
    l.warning = 0.23;
    // A slippery tomato slips one more floor. A lettuce lift can carry the chef.
    l.fall = steps + ride + Number(recipe(l) === "tomatoslices");
    l.depth ??= 1;
    l.mask = 0;
    cue("plank", X(center(l)));
  }
  function press() {
    for (const l of layers) {
      if (l.fall || l.row !== Math.floor(player.at / width)) continue;
      const i = (player.at % width) - center(l) + 1;
      if (i < 0 || i > 2 || l.mask & (1 << i)) continue;
      l.mask |= 1 << i;
      cue("chop", px(player));
      if (boots && l.stack !== smash && !call) {
        boots--;
        l.mask = 7;
        c.fx.burst(px(player), kitchenY(py(player)), "#ffbd4c", 13);
      }
      if (l.mask === 7) {
        if (l.row < 4 && (c.held("down") || held === 2 || (shift === 2 && l.stack === 1 || recipe(l) === "lettuce" && !call))) {
          player.riding = l;
          shield = Math.max(0.65, shield);
        }

        drop(l);
      }
    }
  }
  function fall(dt: number) {
    for (let k = layers.length - 1; k >= 0; k--) {
      const l = layers[k];
      if (!l.fall) continue;
      if (l.warning && l.warning > 0) {
        l.warning -= dt;
        continue;
      }
      const row = l.row + 1;
      const dest = row === base ? plateY - 23 * (orders - 1 - l.kind) : 298 + row * pitch;
      l.y = Math.min(dest, l.y + dt * (player.riding === l ? 850 : 525));
      for (const a of foes)
        if (!a.rest && Math.abs(px(a) - X(center(l))) < 78 && Math.abs(py(a) - l.y) < 30) {
          cue("squish", px(a));
          c.fx.burst(px(a), kitchenY(l.y), "#fa4e3d", 25);
          crush++;
          a.at = a.old = 52 + center(l);
          a.phase = 0;
          c.extraCoins += l.kind === shift ? 4 : 2;
          if (crush % 3 === 0) rush = 5;
          a.stun = 3.4;
          a.rest = 1.1;
        }
      if (l.y < dest) continue;
      const below = l.kind < orders - 1 ? layers[k + 1] : undefined;
      if (below && below.row < base && below.row === row) {
        if (below.fall) continue;
        below.depth = (l.depth ?? 1) + 1;
        drop(below, l.fall);
        announce([T.k2, T.k3, T.k4][Math.min(2, below.depth - 2)]);
        c.fx.popup(X(center(l)), kitchenY(l.y) - 35, "× " + below.depth, "#ffe45c");
        combo++;
        cue("pot", X(center(l)));
      }
      l.row = row;
      l.fall--;
      l.depth = 1;
      if (row === base) {
        l.fall = 0;
        if (!radio) pepper = Math.min(5, pepper + 1);
        cue("plate", X(center(l)));
        c.fx.burst(X(center(l)), kitchenY(l.y), "#fbc05a", 9);
      }
    }
  }
  function spice() {
    if (retry || win || c.over) return;
    if (burst > 0 || !pepper) {
      cue("pot", px(player), 0.32);
      return;
    }
    pepper--;
    if(streak>=2){steam=0;shield=Math.max(shield,.9);}

    burst = 0.65;
    cue("shaker", px(player));
  }
  const distance = (a: Walker) => Math.hypot(px(a) - px(player), py(a) - py(player));
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    time += dt;
    steam = Math.max(0, steam - dt);
    shield -= dt;
    burst -= dt;
    if (win) {
      win -= dt;
      if (win <= 0) {
        win = 0;
        if (shift === 2) c.finish(c.progress >= c.goal);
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
      announce(food[snack]);
    }
    if (bonus > 0 && player.at === spot) {
      bonus = 0;
      pepper = Math.min(5, pepper + 1);
      c.extraCoins += 3;
      c.sfx("coins");
    }
    if (player.riding && !player.riding.fall) {
      player.at = player.old = Math.min(4, player.riding.row) * width + center(player.riding);
      player.phase = 0;
      player.riding = undefined;
      press();
    }
    if (radio && !call && wait >= 0) {
      wait = c.cruising ? Math.max(0, wait - dt) : wait - dt;
      if (wait < 0) {
        if (finishOrder() && layers.some(l => l.row < base)) wait = 0;
        else ticket();
      }
    }
    if ((!radio || c.progress >= quota()) && layers.every((l) => l.row === base)) {
      win = 1.6;
      c.sfx("bell");
      for (const i of orderX) c.fx.burst(X(i), 709, "#ffda65", 34);
      return;
    }
    if (player.phase) {
      player.phase = Math.max(
        0,
        player.phase - dt * (Math.abs(player.at - player.old) > 1 ? 3.75 : rush > 0 ? 9 : 6.3),
      );
      if (!player.phase) press();
    }
    if (!player.phase && !player.riding) {
      if (pending) {
        pending = false;
        action();
      }
      if (destination >= 0) {
        paths(player.at);
        if (destination === player.at) {
          press();
          destination = sweep;
          sweep = -1;
        }
        if (destination >= 0) tap = route[destination];
      }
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
      if (burst > 0 && r < (streak>=2?198:142)) a.stun = 3.2;
      if (a.stun > 0) continue;
      const leader = a === foes[0];
      const skates = leader && level === 6 && Math.floor(a.at / width) % 2 === 0;
      const stride = skates ? 3.6 : 1.85 + level * 0.09;
      a.phase = Math.max(0, a.phase - dt * c.calm * (Math.abs(a.at - a.old) > 1 ? 1.5 : stride));
      if (!a.phase) {
        paths(a.at);
        const k = foes.indexOf(a),
          goal = k === 1 ? next(player.at, player.face === 1 ? 3 : 0) : k === 2 ? next(player.at, 1) : -1;
        if (goal >= 0 && time > flank) {
          flank = time + 6;
          announce(enemies[k]);
        }
        walk(a, route[goal >= 0 && a.at !== goal ? goal : player.at]);
      }
      // A loaded shaker catches a pursuer during a commissioned crossing.
      if (shield <= 0 && r < 90 && destination >= 0 && pepper && burst <= 0) {
        spice();
        a.stun = 3.2;
        continue;
      }
      if (shield <= 0 && r < 39) {
        c.hurt(px(player), kitchenY(py(player) - 36));
        retry = 1;
        break;
      }
    }
  }
  function action() {
    if (player.phase || player.riding) {
      pending = true;
      return;
    }
    const i = orderX.indexOf(player.at);
    if (call && i >= 0) serve(i);
    else spice();
  }
  navigate(
    c,
    (word) => {
      const i = call?.options.indexOf(word) ?? -1;
      if (i >= 0) travelTo(plates[i]);
    },
    () => {
      pending = false;
      held = -1;
      tap = sweep = destination = -1;
      read = reading(c, 0);
    },
  );
  function pilot() {
    travelTo(requested);
  }
  function travelTo(goal: number) {
    const d = plan(goal);
    if (d === 4) action();
    else if (d != null) tap = d;
  }
  function plan(goal: number) {
    if (read || win || retry || player.riding) return;
    if (
      pepper &&
      burst <= 0 &&
      foes.some((a) => a.stun < 0.34 && distance(a) < 114) &&
      (!call || !orderX.includes(player.at))
    )
      return 4;

    if (player.phase || tap >= 0) return;
    paths(player.at);
    if (goal >= 0) return route[orderX[goal]];
    for (const p of q)
      for (const l of layers) {
        if (l.fall || l.row !== Math.floor(p / width) || p === player.at) continue;
        const i = (p % width) - center(l) + 1;
        if (i >= 0 && i <= 2 && !(l.mask & (1 << i))) {
          return route[p];
        }
      }
  }
  function draw(g: G) {
    g.fillStyle = "#27172e";
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, place, 0);
    if (painted) { g.fillStyle = "#1a10265e"; g.fillRect(stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40); }
    g.save();
    g.translate(0, 170);
    g.scale(1, viewY());
    for (let i = 0; i < 5; i++) {
      const y = Y(i * width);
      if (painted && [0, 1, 2].every((j) => fill(g, beam, 14 + j * 230, y - 6, 233, 44))) {
        plinth(g,14,y,688,8,shift===1?3:6,6);
        for (const x of ladders[i] ?? []) fill(g, "ladder", X(x) - 25, y + 2, 50, pitch);
        continue;
      }
      for (let j = Math.floor(stage.l / 60); j < stage.r / 60; j++) slab(g, j * 60 + 2, y - 95, 55, 78, (i + j) % 2 ? wall : "#241d32", 6);
      slab(g, 15, y + 4, 690, 17, "#92546b", 6);
      slab(g, 15, y, 690, 8, "#ffcd89", 4);
      if (stage.wide) for (const [u, w] of [[stage.l - 10, -30 - stage.l], [740, stage.r - 730]]) { slab(g, u, y + 4, w, 17, "#5b3548", 6); slab(g, u, y, w, 8, "#a8855f", 4); }
      for (const x of ladders[i] ?? []) {
        const u = X(x);
        for (let j = 0; j < 6; j++) line(g, u - 17, y + 10 + j * 17, u + 17, y + 10 + j * 17, "#ce895c", 6);
        for (const j of [-17, 17]) line(g, u + j, y + 6, u + j, y + pitch - 4, "#fcbd75", 6);
      }
    }
    if (steam > 0) {
      const sx = X(orderX[smash]),
        u = 1 - steam / 1.15;
      g.save();
      g.globalAlpha = 1 - u;
      slab(g, sx - 75, 216, 150, 120 + u * 473, "#ffd43688", 16);
      for (let i = 0; i < 3; i++) label(g, "▼", sx, 255 + u * 418 - i * 47, 54, "#fff189");
      g.restore();
    }
    for (let j = 0; j < 3; j++) {
      const x = X(2 + 4 * j);
      plinth(g,x-101,plateY+22,202,18,shift%2?3:6,14);
      if (fill(g, "bigplate", x - 104, plateY - 14, 208, 56)) continue;
      oval(g, x, plateY + 10, 98, 14, "#87a1cb");
      oval(g, x, plateY + 5, 98, 10, "#e3f8ff");
    }
    for (const l of layers)
      for (let i = 0; i < 3; i++) {
        const x = X(center(l) + i - 1),
          y = l.y + (l.mask ? Math.sin(14 * time + i) * 3 : 0) + (l.mask & (1 << i) ? 6 : 0);
        if (i === 1 && l.warning && l.warning > 0) label(g, "↓", x, y + 21, 31, "#ffda70");
        const bun = !l.kind || l.kind === orders - 1;
        // one painted slice, shown in three parts: every part sinks when it was stepped on
        const slice = recipe(l), tall = !l.kind ? 56 : bun ? 44 : 38;
        g.save(); g.beginPath(); g.rect(x - 26.4, y - 90, 52.8, 120); g.clip();
        const mid = x - (i - 1) * 52, pic = fill(g, slice, mid - 80, y + 4 - tall, 160, tall);
        if (pic && slice === "patty") fill(g, "cheeseslice", mid - 76, y - tall - 4, 152, 36);
        g.restore();
        if (pic) {
          if (!call && !l.fall && l.row < base && !(l.mask & (1 << i))) oval(g, x, y - 62 + 5 * Math.sin(c.t * 6), 5, 7, "#fff8c2");
          continue;
        }
        slab(g, x - 26, y - 17, 52, 18, bun ? "#d0713a" : l.kind === 2 ? "#459952" : "#732c2a", 7);
        slab(g, x - 26, y - 20, 52, 13, bun ? "#ffb646" : l.kind === 2 ? "#94d744" : "#bf5042", 6);
        if (!l.kind) {
          const h = i === 1 ? 26 : 19;
          oval(g, x, y - 18, 26, h, "#ed922b");
          oval(g, x, y - 23, 23, h * 0.67, "#ffc24c");
          for (let a = -1; a <= 1; a++) oval(g, x + 13 * a, y - h - 5 + 3 * a, 4, 2.5, "#fff3bb");
        } else if (!bun && l.kind === 1) {
          for (let a = -1; a <= 1; a++) oval(g, x + 16 * a, y - 10, 10, 8, "#863e29");
          slab(g, x - 26, y - 25, 52, 9, "#ffdb44", 3);
          oval(g, x + 9, y - 17, 6, 12, "#ffc43e");
        } else if (!bun) {
          for (let a = -1; a <= 1; a++) oval(g, x + 16 * a, y - 15, 12, 9, "#9dda36");
        }
        if (!call && !l.fall && l.row < base && !(l.mask & (1 << i))) {
          oval(g, x, y - 48 + 5 * Math.sin(c.t * 6), 5, 7, "#fff8c2");
        }
        if (l.mask & (1 << i)) line(g, x - 14, y - 7, x + 14, y - 7, "#fff", 4);
      }
    if (bonus > 0) {
      art(g, ["w-cafe", "e-fries", "w-helado"][snack], X(spot), Y(spot) - 34, 58);
      ring(g, X(spot), Y(spot) - 34, 35, "#fff1a6", bonus / 6);
    }
    for (const a of foes) {
      const x = px(a),
        y = (a.riding?.y ?? py(a)) - 27;
      g.save();
      g.translate(x, y);
      if (a.stun > 0) {
        // Keep the sparkle upright on the compressed ladder grid.
        label(g, "✦", 0, -65 + 4 * Math.sin(time * 6), 25, "#ffe676");
        g.rotate(Math.sin(time * 15) * 0.32);
      }
      if (art(g, a === foes[0] ? guest : a === foes[1] ? "eggman" : "sausageman", 0, 28, a === foes[0] && level >= 5 ? 96 : 86, { at: 1, flip: a.face < 0, alpha: a.stun > 0 ? 0.75 : 1 })) {
        g.restore();
        continue;
      }
      oval(g, 0, 17, 25, 8, "#17162c");
      oval(g, 0, -5, 23, 28, a.stun > 0 ? "#846fc0" : "#ef4753");
      for (const j of [-1, 1]) {
        oval(g, j * 9, -8, 8, 9, "#fffae5");
        oval(g, j * 9 + 3 * a.face, -7, 3, 5, "#1a1a33");
      }
      line(g, 0, -33, 8, -43, "#80cf65", 7);
      g.restore();
    }
    if (!retry) {
      const x = px(player),
        y = player.riding?.y ?? py(player);
      if (boots) {
        oval(g, x - 11, y - 5, 13, 8, "#ffd133");
        oval(g, x + 11, y - 5, 13, 8, "#ffd133");
      }
      if (shield > 0) ring(g, x, y - 36, 45, "#80fff4");
      if (burst > 0) {
        ring(g, x, y - 36, streak>=2?198:142, "#ffdc76");
        for (let i = 0; i < 35; i++)
          oval(g, x + Math.cos(i * 7) * i * 4, y - 36 + Math.sin(i * 7) * i * 4, 4, 4, "#ffe591");
      }
      g.save();
      g.translate(x, y);
      g.scale((stage.wide ? .66 : .96) * player.face,stage.wide ? .81 : 1.02);
      runner(g, 0, 0, player.phase ? time : 0, "#19bba3");
      for (let i = -1; i <= 1; i++) oval(g, 4 + i * 11, -108 - (i ? 0 : 5), 11, 10, "#fff9e8");
      slab(g, -9, -105, 26, 9, "#fff9e8", 3);
      g.restore();
    }
    g.restore();
    slab(g, 0, 160, 720, 45, "#151229", 0);
    label(g, "★  " + shift + " / 2", 105, 182);
    let plated = 0;
    for (const layer of layers) if (layer.row === base) plated++;
    art(g, "w-hamburguesa", 272, 182, 38);
    label(g, plated + " / " + layers.length, 356, 182);
    token(g,49,424,182,46,streak>=2?time*5:0);
    label(g, "✦ " + pepper, 480, 182, 20);
    label(g, rush > 0 ? "⚡ " + Math.ceil(rush) : "↳ × " + combo, 601, 182);
    if (!call && !win) {
      for (const l of layers)
        if (l.row < base && !l.fall) {
          const x = X(center(l)),
            y = kitchenY(l.y);
          ring(g, x, y - 11, 23 + 4 * Math.sin(c.t * 7), "#ffdc64");
          break;
        }
    }
    if (finishOrder() && call) {
      for (const i of orderX) ring(g, X(i), 722, 50 + 7 * Math.sin(time * 5), "#ffe778");
      art(g, "bell", 360, 460 + Math.sin(time * 4) * 8, 95);
    }
    if (call)
      for (let i = 0; i < 3; i++) {
        const w = call.options[i],
          x = X(orderX[plates[i]]);
        slab(g, x - 58, 207, 116, 95, !player.phase && !player.riding && player.at === orderX[plates[i]] ? "#fba74b" : "#14445b", 16);
        label(g, "▼", x, 317, 23, "#ffdf77");
        c.item(g, w, call.mode, x, 253, 93, { box: 94, hl: +(c.hintOn && w === call.target) });
      }
    if ((win || retry) && !call) {
      slab(g, 145, 424, 430, 80, "#18162c");
      label(g, win ? "★ ✓ ★" : "↶", 360, 464, 30);
    }
  }
  function down(p: Pt) {
    if (p.y >= 864) action();
    else if (p.y >= 318) {
      const col = clamp(Math.round((p.x - 48) / 52), 0, 12);
      const row = clamp(Math.round(((p.y - 170) / viewY() - 270) / pitch), 0, 4);
      const activeSweep = sweep, prior = destination;
      sweep = -1;
      destination = row * width + col;
      const l = layers.find((l) => l.row === row && Math.abs(center(l) - col) <= 1 && !l.fall);
      if (l) {
        const side = player.at % width <= center(l) ? 1 : -1;
        destination = row * width + center(l) - side;
        sweep = row * width + center(l) + side;
        // A second tap on the same ingredient must not reverse an active sweep.
        if (activeSweep >= 0 && Math.abs(activeSweep - (row * width + center(l))) === 1) {
          destination = prior;
          sweep = activeSweep;
        }
      }
      c.sfx("tick");
    }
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
      sweep = destination = -1;
      tap = dirs.indexOf(d);
    },
    plan,
    act: action,
    down,
    up() {
      held = -1;
    },
    destroy: remove,
    dbg: () => ({ read, player, foes, layers, ladders, shift, pepper, combo, carried, retry, call, plates, requested, earned }),
  };
}
