import { clamp } from "../draw";
import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";
import { drawKitchenWall, kitchenNeighbor, kitchenRoute, kitchenX, kitchenY } from "./kitchenRoutes";
import { wordCards } from "./wordCards";

export const gluttonOrders = [
  "Walk across the called ingredient, then let the whole stack fall onto the Glutton",
  "Carry the called order down the ladders and serve it while the oven is open",
  "Take the called ticket, drop both stacks and bring the final serving to the door",
] as const;

export type KitchenKit = { pepper: number; reserve: number; shield: number };
type Event = "none" | "wrong" | "hurt" | "guard" | "drop" | "crush" | "tray" | "dispatch" | "strike";
type Walker = { at: number; to: number; slide: number; face: number; wait: number; stun: number };
type Layer = { col: number; row: number; kind: number; mask: number; height: number; fall: number; warning: number; landed: boolean };
const width = 13, cap = 65;
const rowOf = (i: number) => Math.floor(i / width);
const index = (x: number, y: number) => x + y * width;
const X = (i: number) => kitchenX(i % width);
const Y = (i: number) => kitchenY(rowOf(i));
const directions: readonly Dir[] = ["left", "up", "down", "right"];
const arrows = ["←", "↑", "↓", "→"] as const;
const ticketSites = [[index(2, 1), index(10, 1)], [index(2, 0), index(10, 0)], [index(2, 0), index(10, 0)]] as const;
const colors = ["#fdd590", "#98ffe0", "#ff8d77"] as const;
const phaseHelp = [
  "Cross the whole ingredient. Move clear when it falls.",
  "Carry the order to the oven. Pepper stops pursuers.",
  "Dodge the red steam lanes. Drop both stacks.",
] as const;
const leftStack = 2, rightStack = 10, oven = index(6, 4), door = index(12, 4);
const steamNotice = 1.23, steamReach = 1;
const head = (p: number): Walker => ({ at: p, to: p, slide: 0, face: -1, wait: 0, stun: 0 });
const mix = (a: number, b: number, f: number) => a + (b - a) * f;

const routes = [
  { ...kitchenRoute(10), ladders: [[0, 4, 8, 12], [0, 4, 8, 12], [2, 6, 10, 12], [0, 4, 8, 12]], gaps: [6, 6, 7, 4, -1] },
  { ...kitchenRoute(2), ladders: [[0, 4, 9, 12], [0, 3, 7, 12], [1, 5, 9, 12], [0, 3, 8, 12]], gaps: [5, 4, 7, 6, -1] },
  { ...kitchenRoute(9), ladders: [[0, 4, 8, 12], [1, 5, 9, 12], [0, 3, 8, 12], [0, 4, 8, 12]], gaps: [4, 6, 4, 7, -1] },
];

function text(g: G, line: string, x: number, y: number, size: number, ink: string = colors[0]) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = ink;
  g.fillText(line, x, y, 676);
}
function bun(g: G, x: number, y: number, w: number, kind: number, mask = 0) {
  const fill = kind === 0 ? "#d49656" : kind === 1 ? "#89b35b" : "#bc6a63";
  const high = kind === 0 ? "#fff0b4" : kind === 1 ? "#cff094" : "#ffb08c";
  slab(g, x - w / 2, y - 11, w, 23, "#312537", 9);
  slab(g, x - w / 2, y - 15, w, 23, fill, 9);
  line(g, x - w / 2 + 8, y - 11, x + w / 2 - 8, y - 11, high, 4);
  for (let i = 0; i < 3; i++) {
    const cx = x + (i - 1) * w / 3;
    if (mask & (1 << i)) slab(g, cx - w / 6 + 1, y - 9, w / 3 - 2, 13, "#303348b8", 5);
    else {
      oval(g, cx - 7, y - 6, 3, 2, high);
      oval(g, cx + 8, y - 3, 3, 2, high);
    }
  }
}
function towerSprite() {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 194;
  canvas.height = 165;
  const g = canvas.getContext("2d");
  if (!g) return;
  const brass = g.createLinearGradient(44, 15, 145, 150);
  brass.addColorStop(0, "#fff0b1");
  brass.addColorStop(.35, "#cf9767");
  brass.addColorStop(.65, "#7d4c61");
  brass.addColorStop(1, "#34213c");
  const apron = g.createLinearGradient(61, 60, 151, 139);
  apron.addColorStop(0, "#ded9e8");
  apron.addColorStop(.54, "#a780a3");
  apron.addColorStop(1, "#523a61");
  g.fillStyle = brass;
  g.strokeStyle = "#ffe1a6";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(97, 5);
  g.lineTo(130, 18);
  g.lineTo(137, 36);
  g.lineTo(168, 64);
  g.lineTo(189, 118);
  g.lineTo(155, 137);
  g.lineTo(146, 161);
  g.lineTo(46, 161);
  g.lineTo(29, 134);
  g.lineTo(9, 119);
  g.lineTo(23, 70);
  g.lineTo(53, 38);
  g.lineTo(67, 14);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = apron;
  g.beginPath();
  g.moveTo(63, 96);
  g.lineTo(130, 96);
  g.lineTo(142, 153);
  g.lineTo(53, 153);
  g.closePath();
  g.fill();
  line(g, 50, 101, 145, 101, "#ffedbb", 4);
  line(g, 53, 127, 138, 127, "#ffe6be", 3);
  oval(g, 96, 57, 37, 34, "#ffce83");
  oval(g, 96, 57, 33, 30, "#462841");
  oval(g, 96, 55, 25, 23, "#221c34");
  line(g, 68, 35, 86, 45, "#ffb467", 6);
  line(g, 124, 35, 106, 45, "#ffb467", 6);
  oval(g, 78, 52, 6, 4, "#fff1be");
  oval(g, 114, 52, 6, 4, "#fff1be");
  slab(g, 77, 64, 39, 18, "#1e192d", 5);
  for (let i = 0; i < 4; i++) line(g, 82 + 9 * i, 70, 82 + 9 * i, 76, "#efa46d", 2);
  slab(g, 68, 102, 58, 45, "#593749", 6);
  slab(g, 73, 106, 48, 36, "#311f36", 5);
  for (let i = 0; i < 4; i++) line(g, 79 + 12 * i, 109, 79 + 12 * i, 139, "#b37a65", 3);
  for (let i = 0; i < 4; i++) {
    line(g, 24 + i * 5, 90 + i * 6, 48 + i * 4, 86 + i * 5, "#db9a6d", 3);
    line(g, 169 - i * 4, 91 + i * 6, 146 - i * 5, 87 + i * 5, "#db9a6d", 3);
  }
  return canvas;
}

function bellows(g: G, s: number, lift: number, fire: boolean, charged: boolean) {
  const elbow = -63 - lift * 26, jaw = -38 - lift * 53;
  line(g, s * 51, -67, s * 94, elbow, "#352039", 20);
  line(g, s * 51, -71, s * 94, elbow - 3, "#a06152", 14);
  line(g, s * 94, elbow, s * 113, jaw, "#553246", 17);
  line(g, s * 95, elbow - 2, s * 114, jaw - 3, charged ? "#ffad6d" : "#ba7f64", 9);
  oval(g, s * 94, elbow, 11, 10, "#ffcf9d");
  oval(g, s * 94, elbow, 6, 6, "#3b263d");
  slab(g, s * 113 - 11, jaw - 12, 22, 24, "#cf9270", 6);
  slab(g, s * 113 - 8, jaw - 7, 16, 14, fire ? "#fff3be" : "#492936", 4);
  if (fire) {
    oval(g, s * 125, jaw - 3, 14, 4 + lift * 8, "#ff8b54");
    oval(g, s * 121, jaw - 3, 8, 3, "#ffeda0");
  }
}

function wall(stage: number) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1000;
  const g = canvas.getContext("2d");
  if (!g) return;
  drawKitchenWall(g, routes[stage], stage * 3 + 1);
  const top = g.createLinearGradient(0, 0, 0, 925);
  top.addColorStop(0, "#181331");
  top.addColorStop(.4, routes[stage].wall + "12");
  top.addColorStop(1, "#130e28");
  g.fillStyle = top;
  g.fillRect(0, 0, 720, 1000);
  for (let i = 0; i < 8; i++) {
    const x = 70 + i * 88, y = 259 + (i * 103) % 542;
    oval(g, x, y, 19, 12, "#ffcb6a2c");
    oval(g, x, y - 2, 5, 8, routes[stage].accent);
    line(g, x - 10, y + 6, x + 10, y + 6, routes[stage].beam, 4);
  }
  return canvas;
}

export function gluttonKitchen(c: GameCtx) {
  const bank = arenaWords(c), words: Word[] = [], card = wordCards(c);
  const walls = routes.map((_, stage) => wall(stage)), skin = towerSprite();
  const search = new Int8Array(cap), seen = new Int8Array(cap);
  const guard = [head(index(0, 4)), head(index(12, 3))];
  const chef = head(index(4, 0)), stamp = { x: X(chef.at), y: Y(chef.at) };
  const layers: Layer[] = Array.from({ length: 6 }, (_, i) => ({
    col: i < 3 ? leftStack : rightStack, row: 0, kind: i % 3, height: 0,
    fall: 0, mask: 0, warning: 0, landed: true,
  }));
  let phase = 0, time = 0, wordIndex = 0, decoyIndex = 1, targetSide = 0;
  let announced = false, heard = false, order = 0, calledAt = 0, playedAt = 0;
  let pepper = 0, reserve = 0, helmet = 0, safe = 0, serving = false, routed = false;
  let layerIndex = 0, cascades = 0, drops = 0, crushed = 0, wrong = 0, served = 0, pepperHits = 0;
  let pepperCooldown = 0, bumpCooldown = 0, warning = 0, heat = 0, lane = 0, beat = 0, sparkle = 0, shelter = 0;
  let hintAt = 0, aim = -1, held = -1, stick = -1, button = -1, anchorX = 0, anchorY = 0;
  let cooking = 0, loaded = false, opened = false, done = false;
  let kit: KitchenKit | undefined;
  const word = () => words[wordIndex].es;
  const side = () => targetSide;
  const ticket = () => ticketSites[phase][side()];
  const ready = () => heard && time - playedAt >= .35 || time - calledAt >= 1.4;
  const chefX = () => mix(X(chef.at), X(chef.to), chef.slide);
  const chefY = () => mix(Y(chef.at), Y(chef.to), chef.slide);
  const bossCol = () => !phase ? side() ? rightStack : leftStack : layerIndex ? rightStack : leftStack;
  const goalLayer = () => layers[(!phase ? side() : layerIndex) * 3];
  const inSteamLane = (tile: number) => rowOf(tile) > 0 && Math.abs(tile % width - lane) <= steamReach;
  function point(x: number, y: number) { stamp.x = x; stamp.y = y; }
  function announce() {
    order++;
    announced = true;
    heard = false;
    calledAt = time;
    c.setPrompt({ say: word(), sub: phase ? "Ve al pedido anunciado" : "Pisa toda la capa anunciada" });
  }
  function reset(stage: number, orderIndex: number, earned: boolean) {
    phase = stage;
    const n = bank.deal(words, Math.max(0, orderIndex - stage));
    wordIndex = stage % n;
    decoyIndex = (wordIndex + 1) % n;
    targetSide = stage % 2;
    const id = String(words[wordIndex].id);
    for (let i = 0; i < id.length; i++) targetSide ^= id.charCodeAt(i) & 1;
    time = pepperCooldown = bumpCooldown = heat = beat = sparkle = hintAt = cooking = shelter = layerIndex = 0;
    aim = held = stick = button = -1;
    serving = routed = opened = loaded = done = false;
    warning = stage === 1 ? 3.8 : stage === 2 ? 3.95 : 6.1;
    lane = orderIndex % 13;
    safe = 3.2;
    Object.assign(chef, head(index(stage === 2 ? 5 : 4, 0)));
    for (let i = 0; i < guard.length; i++) {
      const at = i ? index(12, 3) : index(0, 4);
      Object.assign(guard[i], head(at), { wait: 2.0 + i * .67 });
    }
    for (let j = 0; j < layers.length; j++) {
      const l = layers[j], depth = j % 3;
      l.row = 1 + depth;
      l.height = kitchenY(l.row);
      l.mask = l.warning = l.fall = 0;
      l.landed = stage === 1;
    }
    if (!stage) {
      pepper = Math.max(1, Math.min(5, kit?.pepper ?? 2));
      reserve = Math.min(2, kit?.reserve ?? 0);
      helmet = Math.min(2, +(kit?.shield ?? 0) + Number(earned));
    }
    announce();
  }
  function start(dir: number) {
    if (chef.slide || done || dir < 0) return;
    const to = kitchenNeighbor(routes[phase], chef.at, dir);
    if (to < 0) {
      if (time > .2 && bumpCooldown <= 0) {
        bumpCooldown = .36;
        c.sfx("tick");
      }
      return;
    }
    chef.face = dir === 0 ? -1 : dir === 3 ? 1 : chef.face;
    chef.to = to;
    chef.slide = .001;
  }
  function hurt(tile: number, isWrong = false): Event {
    if (!isWrong && (safe > 0 || shelter > 0)) return "none";
    point(X(tile), Y(tile));
    safe = 1.7;
    if (!isWrong && helmet > 0) {
      helmet--;
      return "guard";
    }
    Object.assign(chef, head(index(4, 0)));
    aim = held = -1;
    safe = 2.65;
    if (isWrong) {
      wrong++;
      if (!phase) {
        layers[(1 - side()) * 3].mask = 0;
        layers[side() * 3].mask = 0;
      }
      announce();
      return "wrong";
    }
    return "hurt";
  }
  function spice() {
    if (pepperCooldown > 0 || done || !pepper && !reserve) return;
    if (pepper) pepper--;
    else reserve--;
    pepperCooldown = .65;
    const x = chefX(), y = chefY();
    for (const g of guard) if (Math.hypot(x - X(g.at), y - Y(g.at)) < 174) {
      g.stun = 3.3;
      pepperHits++;
    }
    point(x, y - 19);
    c.fx.burst(x, y - 18, "#b3ffe6", 62);
    c.fx.burst(x, y - 18, "#ecfff2", 28);
    c.fx.popup(x, y - 63, "PEPPER", "#e7ffd4");
    c.sfx("flip");
  }
  function occupied(tile: number) {
    if (rowOf(tile) === 0 || safe > .45 || shelter > .36) return false;
    for (const g of guard)
      if (g.stun <= .45 && (g.at === tile && g.slide < .70 || g.to === tile && g.slide > .47)) return true;
    return false;
  }
  function find(from: number, to: number, careful = true, escapeSteam = false) {
    if (from === to) return -1;
    seen.fill(-2);
    seen[from] = -1;
    search[0] = from;
    let end = 1;
    for (let i = 0; i < end; i++) {
      const p = search[i];
      for (let d = 0; d < 4; d++) {
        const next = kitchenNeighbor(routes[phase], p, d);
        if (next < 0 || seen[next] !== -2) continue;
        if (careful && (occupied(next) || !routed && (
          phase ? next === ticketSites[phase][1 - side()]
            : rowOf(next) === 1 && Math.abs(next % width - (side() ? leftStack : rightStack)) <= 1))) continue;
        if (careful && !escapeSteam && phase > 0 && (heat > 0 || warning < .65) && inSteamLane(next)) continue;
        seen[next] = p;
        search[end++] = next;
        if (escapeSteam ? !inSteamLane(next) : next === to) {
          let initial = next;
          while (seen[initial] !== from) initial = seen[initial];
          for (let dir = 0; dir < 4; dir++) if (kitchenNeighbor(routes[phase], from, dir) === initial) return dir;
        }
      }
    }
    return -1;
  }
  function drop(): Event {
    const layer = goalLayer();
    layer.warning = .57;
    layer.fall = 1;
    drops++;
    sheltered(.7);
    point(kitchenX(layer.col), layer.height);
    return "drop";
  }
  function sheltered(seconds: number) { shelter = Math.max(shelter, seconds); }
  function speakTask(sub: string) { c.setPrompt({ say: word(), sub }); }
  function serveCell(): Event {
    if (chef.slide || done || !ready()) return "none";
    if (!phase) {
      const row = rowOf(chef.at), x = chef.at % width;
      if (row !== 1 || routed) return "none";
      const slot = Math.abs(x - leftStack) <= 1 ? 0 : Math.abs(x - rightStack) <= 1 ? 1 : -1;
      if (slot < 0) return "none";
      const slice = layers[slot * 3];
      slice.mask |= 1 << (x - slice.col + 1);
      if (slice.mask !== 7) return "none";
      if (slot !== side()) return hurt(chef.at, true);
      routed = true;
      speakTask("La capa cae. Deja el carril libre");
      return drop();
    }
    if (!routed) {
      if (chef.at === ticketSites[phase][1 - side()]) return hurt(chef.at, true);
      if (chef.at !== ticket()) return "none";
      routed = true;
      serving = phase === 1;
      pepper = Math.min(5, pepper + 2);
      point(X(chef.at), Y(chef.at));
      spark();
      speakTask(phase === 1 ? "Lleva el pedido al horno" : "Haz caer las dos capas");
      return "tray";
    }
    if (phase === 1) {
      if (!serving || chef.at !== oven || heat > 0 || warning < .50) return "none";
      serving = false;
      cooking = .65;
      speakTask("El pedido está en el horno");
      return "tray";
    }
    if (opened) {
      if (!loaded && chef.at === oven) {
        loaded = serving = true;
        // Lifting the finished plate releases the oven's pressure and briefly
        // staggers the pursuers, opening a window to sprint for the door.
        heat = 0;
        warning = 3.75;
        for (const g of guard) g.stun = Math.max(g.stun, 2.25);
        pepper = Math.min(5, pepper + 1);
        point(X(chef.at), Y(chef.at));
        speakTask("Lleva el plato a la salida");
        return "dispatch";
      }
      if (serving && chef.at === door) {
        serving = false;
        done = true;
        served++;
        point(X(chef.at), Y(chef.at));
        return "strike";
      }
      return "none";
    }
    const layer = goalLayer();
    if (layer.fall || layer.landed || rowOf(chef.at) !== layer.row ||
      Math.abs(chef.at % width - layer.col) > 1) return "none";
    layer.mask |= 1 << ((chef.at % width) - layer.col + 1);
    return layer.mask === 7 ? drop() : "none";
  }
  function spark() { sparkle = .62; }
  function cascade(dt: number): Event {
    if (phase === 1 || opened) return "none";
    const lead = goalLayer();
    if (!lead.fall || lead.landed) return "none";
    lead.warning -= dt;
    if (lead.warning > 0) return "none";
    // The upper piece must reach each lower ingredient before bringing it down.
    const speed = phase === 2 ? 548 : 495;
    let y = lead.height + speed * dt;
    const start = (!phase ? side() : layerIndex) * 3;
    for (let j = 1; j <= 2; j++) {
      const other = layers[start + j];
      if (y + 23 < other.height) continue;
      if (!other.fall) {
        other.fall = 1;
        cascades++;
        c.fx.burst(kitchenX(other.col), other.height - 17, "#ffbc7d", 20);
        c.sfx("pop");
      }
      other.height = Math.max(y + 22 * j, other.height);
    }
    const impact = kitchenY(4) - 61;
    y = Math.min(impact, y);
    lead.height = y;
    if (y < impact) return "none";
    const at = kitchenX(bossCol());
    if (Math.abs(at - kitchenX(lead.col)) > 44) return "none";
    lead.landed = true;
    crushed++;
    point(at, impact);
    spark();
    for (let j = 0; j <= 2; j++) {
      layers[start + j].landed = true;
      layers[start + j].height = kitchenY(4) - 19 * (3 - j);
    }
    for (const g of guard) {
      const x = mix(X(g.at), X(g.to), g.slide);
      const y = mix(Y(g.at), Y(g.to), g.slide);
      if (Math.abs(x - at) < 112 && y >= kitchenY(2)) {
        g.stun = Math.max(g.stun, 3.5);
        c.fx.burst(x, y - 15, "#ffdb9a", 24);
      }
    }
    sheltered(.89);
    if (!phase) {
      done = true;
      return "strike";
    }
    layerIndex++;
    if (layerIndex === 2) {
      opened = true;
      heat = 0;
      warning = 4.4;
      for (const g of guard) g.stun = Math.max(g.stun, 4.1);
      c.fx.burst(X(oven), Y(oven) - 28, "#ffd38c", 44);
      speakTask("Recoge el plato en el horno");
    } else speakTask("Derriba la otra capa");
    return "crush";
  }
  function patrol(g: Walker, dt: number) {
    g.stun -= dt;
    if (g.stun > 0) return;
    if (g.slide) {
      g.slide += dt * 2.95;
      if (g.slide < 1) return;
      g.at = g.to;
      g.slide = 0;
      g.wait = .63;
      return;
    }
    g.wait -= dt;
    if (g.wait > 0) return;
    const target = rowOf(chef.at) === 0 ? index(chef.at % width, 2) : chef.at;
    const dir = find(g.at, target, false);
    if (dir < 0) {
      g.wait = .25;
      return;
    }
    g.to = kitchenNeighbor(routes[phase], g.at, dir);
    g.face = dir === 0 ? -1 : dir === 3 ? 1 : g.face;
    g.slide = .001;
  }
  function chooseLane() {
    beat++;
    lane = chef.at % width;
    if (phase === 2 && beat % 3 === 0) lane = (lane + 2) % 13;
  }
  function step(dt: number): Event {
    if (done) return "none";
    time += dt;
    safe -= dt;
    shelter -= dt;
    sparkle -= dt;
    pepperCooldown -= dt;
    bumpCooldown -= dt;
    warning -= dt;
    heat -= dt;
    if (phase && warning <= steamNotice && warning + dt > steamNotice) {
      chooseLane();
      c.sfx("tick");
    }
    if (phase && warning <= 0) {
      heat = phase === 2 ? .94 : .73;
      warning = phase === 2 ? 3.6 : 4.05;
    }
    if (cooking > 0) {
      cooking -= dt;
      if (cooking <= 0) {
        served++;
        reserve = Math.min(2, reserve + 1);
        done = true;
        point(X(oven), Y(oven));
        return "strike";
      }
    }
    if (chef.slide) {
      chef.slide += dt * (serving ? 4.02 : 5.05);
      if (chef.slide >= 1) {
        chef.at = chef.to;
        chef.slide = 0;
      }
    }
    if (!chef.slide) {
      const result = serveCell();
      if (result !== "none") return result;
      if (phase > 0 && heat > 0 && inSteamLane(chef.at)) {
        const hit = hurt(chef.at);
        if (hit !== "none") return hit;
      }
      let key = -1;
      for (let d = 0; d < directions.length; d++) if (c.held(directions[d])) { key = d; break; }
      if (key < 0) key = held;
      if (key < 0 && aim >= 0) key = find(chef.at, aim, false);
      if (key >= 0) start(key);
    }
    const impact = cascade(dt);
    if (impact !== "none") return impact;
    const ripe = routed || phase !== 0;
    for (const g of guard) {
      if (ripe) patrol(g, dt);
      if (ripe && g.stun <= 0 && !g.slide && !chef.slide && g.at === chef.at && rowOf(chef.at) > 0) {
        const hit = hurt(chef.at);
        if (hit !== "none") return hit;
      }
    }
    return "none";
  }
  function guide() {
    if (chef.slide || done || cooking > 0) return;
    held = aim = -1;
    let goal = ticket();
    if (!phase || phase === 2 && routed && !opened) {
      const layer = goalLayer();
      if (layer.fall) {
        goal = !phase ? index(layer.col < 6 ? 0 : 12, layer.row - 1)
          : layerIndex === 0 ? index(rightStack - 1, layer.row) : oven;
      } else {
        const segment = layer.mask === 0 ? -1 : !(layer.mask & 2) ? 0 : !(layer.mask & 4) ? 1 : -1;
        goal = index(layer.col + segment, layer.row);
      }
    } else if (phase === 1 && serving || phase === 2 && opened) goal = serving && opened ? door : oven;
    if (pepper > 0 || reserve > 0) {
      for (const g of guard)
        if (g.stun <= .45 && Math.hypot(X(chef.at) - X(g.at), Y(chef.at) - Y(g.at)) <= 132 &&
          rowOf(chef.at) > 0 && safe < 1) {
          spice();
          break;
        }
    }
    if (phase && (heat > 0 || warning <= steamNotice) && inSteamLane(chef.at) &&
      (heat > 0 ? heat : warning + .94) >= safe) {
      const exit = find(chef.at, -1, true, true);
      if (exit >= 0) {
        start(exit);
        return;
      }
    }
    let route = find(chef.at, goal);
    if (route < 0 && safe > .6) route = find(chef.at, goal, false);
    if (route >= 0) start(route);
  }

  function down(p: Pt) {
    if (p.y >= 899) {
      if (p.x >= 505) spice();
      else {
        held = Math.floor(clamp(p.x, 0, 504) / 127);
        aim = -1;
        start(held);
      }
    } else if (p.y > 266) {
      aim = index(clamp(Math.round((p.x - kitchenX(0)) / 52), 0, 12),
        clamp(Math.round((p.y - kitchenY(0)) / 120), 0, 4));
      held = -1;
    }
  }
  function cancel() { aim = held = stick = button = -1; }
  function listen(canvas: HTMLCanvasElement | undefined, live: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const events = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    function touch(event: TouchEvent) {
      if (!live() && stick < 0 && button < 0) return;
      const r = surface.getBoundingClientRect();
      for (let i = 0; i < event.changedTouches.length; i++) {
        const touch = event.changedTouches[i], id = touch.identifier;
        const x = (touch.clientX - r.left) * 720 / r.width, y = (touch.clientY - r.top) * 1000 / r.height;
        if (event.type === "touchstart" && live()) {
          if (x >= 505 && y >= 899) {
            if (button < 0) { button = id; spice(); }
          } else if (stick < 0 && y >= 267) {
            stick = id;
            anchorX = x;
            anchorY = y;
            down({ x, y });
          }
        } else if (event.type === "touchmove" && id === stick) {
          const u = x - anchorX, v = y - anchorY;
          if (Math.hypot(u, v) > 26) {
            held = Math.abs(u) > Math.abs(v) ? u < 0 ? 0 : 3 : v < 0 ? 1 : 2;
            aim = -1;
          }
        } else if (event.type === "touchend" || event.type === "touchcancel") {
          if (id === stick) { stick = -1; held = -1; }
          if (id === button) button = -1;
        }
      }
      if (event.cancelable) event.preventDefault();
    }
    for (const name of events) surface.addEventListener(name, touch, { passive: false, capture: true });
    return () => {
      for (const name of events) surface.removeEventListener(name, touch, true);
      cancel();
    };
  }

  function paint(g: G, title: string, transition: boolean, won: boolean, reduced: boolean) {
    const art = walls[phase], map = routes[phase];
    if (art) g.drawImage(art, 0, 0);
    else { g.fillStyle = map.wall; g.fillRect(0, 0, 720, 1000); }
    const fit = Math.min(1.14, g.canvas.height * .72 / Math.max(1, g.canvas.width));
    for (let row = 0; row < 5; row++) {
      const y = kitchenY(row);
      for (let col = 0; col < 13; col++) {
        const x = kitchenX(col);
        const right = col < 12 && map.gaps[row] !== col ? 30 : 20;
        const left = col > 0 && map.gaps[row] !== col - 1 ? 30 : 20;
        slab(g, x - left, y + 8, left + right, 22, "#1d1831", 5);
        slab(g, x - left, y + 6, left + right, 9, map.beam, 4);
        line(g, x - left + 3, y + 6, x + right - 3, y + 6, "#ffe9ae76", 2);
      }
      if (row < 4) for (const col of map.ladders[row]) {
        const x = kitchenX(col);
        line(g, x - 12, y + 12, x - 12, y + 125, map.accent, 4);
        line(g, x + 12, y + 12, x + 12, y + 125, map.accent, 4);
        for (let r = 0; r < 6; r++) line(g, x - 12, y + 16 + r * 20, x + 12, y + 16 + r * 20, "#a77568", 3);
      }
    }
    if (phase && (heat > 0 || warning <= steamNotice)) {
      const x = kitchenX(lane), y = kitchenY(0) + 38, reach = (steamReach + .5) * 52;
      g.fillStyle = heat > 0 ? "#ff685660" : "#ff645823";
      g.fillRect(x - reach, y, reach * 2, 493);
      line(g, x - reach, y, x - reach, y + 493, colors[2], 3);
      line(g, x + reach, y, x + reach, y + 493, colors[2], 3);
      text(g, "¡CALOR!", clamp(x, 72, 648), y + 23, 20, heat > 0 ? "#fff0aa" : colors[2]);
      for (let row = 1; row <= 4; row++) {
        const floor = kitchenY(row) + 7;
        line(g, x - reach + 6, floor, x + reach - 6, floor, "#562739", 7);
        for (let i = 0; i < 6; i++) {
          const stripe = x - reach + 12 + i * 24;
          line(g, stripe, floor, stripe + 13, floor, heat > 0 ? "#ffdc83" : "#d87766", 4);
        }
      }
      if (!reduced) for (let i = 0; i < 7; i++) {
        const offset = ((time * (heat > 0 ? 320 : 63) + i * 89) % 470);
        oval(g, x + Math.sin(time * 6 + i) * 23, 780 - offset, 5 + i, 5 + i, i % 2 ? "#ffdb9a" : colors[2]);
      }
    }
    if (phase !== 1) for (const l of layers) {
      const x = kitchenX(l.col);
      bun(g, x, l.height - 5, 142, l.kind, l.mask);
      if (l.fall && l.warning > 0 && !l.landed)
        line(g, x, l.height + 8, x, Math.min(kitchenY(4) - 12, l.height + 139), colors[2], 5);
    }
    if (!routed && ready())
      for (let i = 0; i < 2; i++) {
        const at = ticketSites[phase][i], x = X(at), y = Y(at) - 34;
        ring(g, x, y - 3, 31, hintAt > time && i === side() ? colors[1] : colors[0], 1);
        card(g, words[i === side() ? wordIndex : decoyIndex], "w2p", x, y, 55, +(hintAt > time && i === side()));
      }
    if (phase !== 1 && routed && !opened) {
      const l = goalLayer(), x = kitchenX(l.col);
      ring(g, x, l.height - 12, 34, colors[0], .75);
    }
    if (phase) {
      const x = X(oven), y = Y(oven);
      slab(g, x - 40, y - 57, 80, 55, "#503845", 11);
      slab(g, x - 29, y - 46, 58, 29, cooking > 0 || heat > 0 ? "#ff8e6a" : "#73caa8", 7);
      text(g, "HORNO", x, y - 30, 13, "#272136");
      if (opened && serving) {
        ring(g, X(door), Y(door) - 20, 32, colors[1]);
        text(g, "SALIDA", X(door) - 8, Y(door) - 68, 19, colors[1]);
      }
    }
    if (skin) {
      const x = kitchenX(phase === 1 ? 8 : bossCol());
      const charging = phase > 0 && warning <= steamNotice;
      const hot = phase > 0 && heat > 0;
      const recoil = sparkle > 0 && !reduced ? Math.sin(sparkle * 20) * 9 : 0;
      const y = kitchenY(4) - 20 + (reduced ? 0 : Math.sin(time * 6.8) * 6) + recoil;
      g.save();
      g.translate(x, y);
      g.scale(Math.min(.98, 1.22 * fit), .86);
      const lift = hot ? 1 : charging ? 1 - warning / steamNotice : reduced ? .25 : .23 + Math.sin(time * 5.8) * .16;
      bellows(g, -1, lift, hot, charging);
      bellows(g, 1, lift, hot, charging);
      g.drawImage(skin, -97, -142);
      if (hot || charging) {
        const glow = hot ? 1 : lift;
        oval(g, 0, -16, 27, 15, "#ff8b5455");
        oval(g, 0, -16, Math.max(3, 21 * glow), 9, "#ffb368");
        oval(g, 0, -16, Math.max(2, 11 * glow), 5, "#fff2bf");
      }
      g.restore();
      if (sparkle > 0 && !reduced) ring(g, x, y - 39, 32 + (1 - sparkle) * 79, colors[0], sparkle);
    }
    for (const g1 of guard) {
      const x = mix(X(g1.at), X(g1.to), g1.slide), y = mix(Y(g1.at), Y(g1.to), g1.slide);
      oval(g, x, y - 10, 21 * fit, 11, "#30223d");
      runner(g, x, y + 5, g1.slide * 7, g1.stun > 0 ? "#b8e2e9" : "#ec8778");
      if (g1.stun > 0) ring(g, x, y - 23, 28, "#a5f6f0");
    }
    const x = chefX(), y = chefY();
    runner(g, x, y + 5, chef.slide * 7, "#6bddb5");
    if (serving) bun(g, x + chef.face * 25 * fit, y - 32, 36 * fit, 0);
    if (helmet || shelter > 0) ring(g, x, y - 27, 34, colors[1], .62);
    if (pepperCooldown > .40) {
      line(g, x - 28, y - 23, x + 29, y - 64, "#adffe2bb", 6);
      line(g, x + 30, y - 23, x - 30, y - 60, "#f9fff0c4", 4);
    }
    glass(g, 18, 169, 684, 107, "#171b38e0", 14);
    text(g, title, 360, 195, 29);
    const task = won ? "BANQUETE SERVIDO" : opened ? serving ? "Carry the serving to the exit" : "Pick up the serving at the oven"
      : !routed ? (phase ? "Go to the called order" : "Walk across all three parts of the called layer")
      : cooking > 0 ? "Order in the oven" : serving ? "Carry the order to the oven" : "Press the next three gold segments";
    text(g, task, 360, 228, 19, colors[1]);
    text(g, "PIMIENTA " + pepper + "    RESERVA " + reserve + "    ESCUDO " + helmet, 360, 252, 18);
    if (!routed && ready() && (!heard || time - playedAt > 2.5 || hintAt > time))
      text(g, word(), 360, 286, 20);
    for (let i = 0; i < 4; i++) {
      glass(g, 9 + i * 124, 905, 116, 71, "#212b48be", 15);
      text(g, arrows[i], 67 + i * 124, 942, 29, colors[1]);
    }
    glass(g, 512, 905, 199, 71, "#63384bd8", 15);
    text(g, "PEPPER", 611, 942, 25);
    if (transition) {
      slab(g, 57, 451, 606, 64, "#161430e8", 15);
      text(g, phaseHelp[phase], 360, 483, 22, colors[1]);
    }
  }
  return {
    reset, step, guide, paint, down, listen, cancel, word, mark: () => stamp,
    up() { if (stick < 0) held = -1; },
    dir(key: Dir) { aim = -1; start(directions.indexOf(key)); },
    act: spice,
    hint() { hintAt = time + 3; c.hintOn = c.assisted = true; },
    carry(from?: KitchenKit) { kit = from; },
    takeCall() { const pending = announced; announced = false; return pending; },
    version: () => order,
    acknowledge(token: number) { if (token === order) { heard = true; playedAt = time; } },
    caption(token: number) { if (token === order) calledAt = time - 1.4; },
    remember: bank.remember,
    gap: () => !routed ? "Pedido" : opened ? "Salida" : phase === 1 ? "Horno" : crushed + " capas",
    debug: () => ({ phase,time,at:chef.at,to:chef.to,slide:chef.slide,word:word(),side:side(),ticket:ticket(),ready:ready(),heard,
      pepper,reserve,shield:helmet,serving,routed,loaded,opened,done,layerIndex,cascades,drops,crushed,wrong,served,pepperHits,cooking,
      warning,heat,lane,beat,safe,shelter,goalLayer:goalLayer()?.col,stick,button,guard:guard.map(g=>({...g})),
      layers:layers.map(l=>({...l})),ladders:routes[phase].ladders,gaps:routes[phase].gaps,oven,door }),
  };
}
