import { clamp } from "../draw";
import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, runner, slab, type G } from "./field";
import { wordCards } from "./wordCards";

export const moleOrders = [
  "Recover the called supply, dig through the prop and pump the cracked shell",
  "Use the called air tank and catch the Mole from a clear tunnel during recovery",
  "Recover the named brace, pump the pursuer and carry the trapped miner to the lift",
] as const;

export type TunnelKit = { helmet: number; hose: number };
type Event = "none" | "guard" | "hurt" | "wrong" | "supply" | "rock" | "crack" | "pump" | "miner" | "strike";
const width = 9, height = 9, size = width * height, lift = 4, mine = 76;
const keyNames: readonly Dir[] = ["left", "up", "down", "right"];
const dx = [-1, 0, 0, 1], dy = [0, -1, 1, 0];
const arrows = ["←", "↑", "↓", "→"];
const teal = "#aaffdf", gold = "#ffdc98", hot = "#ff8975";
const X = (tile: number) => 72 + (tile % width) * 72;
const Y = (tile: number) => 333 + Math.floor(tile / width) * 59;
const cell = (x: number, y: number) => x + y * width;
const blend = (a: number, b: number, t: number) => a + (b - a) * t;
const supplies = [[cell(1, 3), cell(7, 3)], [cell(1, 5), cell(7, 5)], [cell(2, 3), cell(6, 3)]] as const;
const caveColors = [
  ["#1a2236", "#5e4554", "#bb8265", "#6f493e", "#98654f"],
  ["#192a3f", "#36536a", "#88b4b2", "#3b5262", "#55747d"],
  ["#28233c", "#683b51", "#d08b75", "#683b53", "#93596a"],
] as const;

function neighbor(tile: number, dir: number) {
  const x = tile % width + dx[dir], y = Math.floor(tile / width) + dy[dir];
  return x < 0 || x >= width || y < 0 || y >= height ? -1 : cell(x, y);
}

function text(g: G, value: string, x: number, y: number, size: number, ink = teal) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "800 " + size + "px system-ui";
  g.fillStyle = ink;
  g.fillText(value, x, y, 674);
}
function backdrop(stage: number) {
  if (typeof document === "undefined") return;
  const img = document.createElement("canvas");
  img.width = 720;
  img.height = 1000;
  const g = img.getContext("2d");
  if (!g) return;
  const [dark, rock, rim] = caveColors[stage];
  const sky = g.createLinearGradient(0, 120, 0, 1000);
  sky.addColorStop(0, dark);
  sky.addColorStop(.54, rock);
  sky.addColorStop(1, dark);
  g.fillStyle = sky;
  g.fillRect(0, 0, 720, 1000);
  for (let j = 0; j < 5; j++) {
    g.fillStyle = j % 2 ? rock : dark;
    g.beginPath();
    g.moveTo(0, 1000);
    for (let x = 0; x < 760; x += 20) {
      const slope = Math.sin(x / 68 + stage + j) * 41 + Math.cos(x / 29 + j) * 21;
      g.lineTo(x, 294 + j * 133 + slope);
    }
    g.lineTo(720, 1000);
    g.fill();
  }
  for (let i = 0; i < 38; i++) {
    const x = (i * 127 + stage * 73) % 720, y = 268 + (i * 89) % 576;
    line(g, x - 4, y, x + 7, y + 3, rim + "60", 2 + i % 2);
  }
  return img;
}

function armorSprite(kind: number) {
  if (typeof document === "undefined") return;
  const img = document.createElement("canvas");
  img.width = 150;
  img.height = 113;
  const g = img.getContext("2d");
  if (!g) return;
  const shell = g.createLinearGradient(60, 19, 82, 104);
  shell.addColorStop(0, kind === 2 ? "#f4ebc3" : kind === 1 ? "#dfc6fa" : "#ffe9b4");
  shell.addColorStop(.38, kind === 2 ? "#65c7a5" : kind === 1 ? "#a16fba" : "#f29b6a");
  shell.addColorStop(1, "#602943");
  for (const sign of [-1, 1]) {
    const arm = 75 + sign * 49, claw = 75 + sign * 65;
    line(g, 75 + sign * 31, 62, arm, 82, "#3b213b", 24);
    line(g, arm, 81, claw, 69, "#b76d83", 12);
    for (let i = 0; i < 3; i++) line(g, claw - sign * 3, 79 - i * 8, claw + sign * 10, 72 - i * 11, "#ffe2b4", 4);
  }
  g.fillStyle = shell;
  g.strokeStyle = "#ecc493";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(75, 10);
  g.lineTo(117, 28);
  g.lineTo(130, 51);
  g.lineTo(115, 91);
  g.lineTo(77, 101);
  g.lineTo(32, 87);
  g.lineTo(20, 50);
  g.lineTo(34, 28);
  g.closePath();
  g.fill();
  g.stroke();
  line(g, 46, 46, 64, 42, "#321c39", 10);
  line(g, 90, 42, 108, 45, "#321c39", 10);
  line(g, 49, 45, 64, 42, "#ffeb83", 4);
  line(g, 91, 42, 104, 43, "#ffeb83", 4);
  oval(g, 76, 68, 22, 13, "#43223d");
  oval(g, 76, 65, 12, 6, "#ffd197");
  line(g, 67, 81, 82, 81, "#fff0c4", 4);
  line(g, 70, 19, 79, 34, "#fff4bb", 3);
  return img;
}

export function moleTunnels(c: GameCtx) {
  const bank = arenaWords(c), words: Word[] = [], cards = wordCards(c);
  const ground = new Uint8Array(size), queue = new Int8Array(size), seen = new Int8Array(size);
  const backgrounds = caveColors.map((_, i) => backdrop(i));
  const armor = caveColors.map((_, i) => armorSprite(i));
  const spot = { x: X(lift), y: Y(lift) };
  const hunter = { pos: cell(1, 7), to: cell(1, 7), hop: 0, wait: 0, alive: true };
  const mole = { pos: cell(4, 6), to: cell(4, 6), hop: 0, wait: 0, hp: 0 };
  let phase = 0, time = 0, pos = lift, to = lift, walk = 0, travel = .19, facing = 2;
  let bore = 0, shell = 0, helmet = 0, hose = 3, stock = 0, shield = 0;
  let called = false, heard = false, token = 0, calledAt = 0, heardAt = 0, named = 0, decoy = 1;
  let ore = 0, prop = 0, rockY = 0, rockWind = 0, rockAt = 0, dropped = false;
  let routed = false, freed = false, carrying = false, ended = false;
  let aimCell = -1, arrow = -1, press = false, pulse = 0, valve = 0, pressure = 0, spark = 0;
  let safe = 0, stun = 0, warn = 0, eruption = 0, dangerLane = 0, turn = 0, hintUntil = 0;
  let stickId = -1, pumpId = -1, stickX = 0, stickY = 0;
  let cracks = 0, digs = 0, tanked = 0, rescues = 0, misses = 0, blasts = 0;
  let loadout: TunnelKit | undefined;
  const word = () => words[named].es;
  const side = () => named % 2;
  const ready = () => heard && time - heardAt >= .36 || time - calledAt >= 1.43;
  const kit = () => supplies[phase][side()];
  const hotColumn = () => Math.round(dangerLane) % width;
  const underRock = () => cell(ore % width, Math.round((rockY - Y(0)) / 59));
  const core = () => mole.hp > 0 && !shell && !ended;
  const exposed = () => !phase || stun > 0 || eruption <= 0 && warn > 1.36;
  function mark(tile: number) { spot.x = X(tile); spot.y = Y(tile); }
  function announce() {
    called = true;
    heard = false;
    calledAt = time;
    token++;
    c.setPrompt({ say: word(), sub: "Excava hasta el suministro anunciado" });
  }
  function open(x: number, y: number) { ground[cell(x, y)] = 1; }
  function reset(stage: number, index: number, earned: boolean) {
    phase = stage;
    const n = bank.deal(words, Math.max(0, index - stage));
    named = stage % n;
    decoy = (named + 1) % n;
    time = walk = spark = rockWind = rockAt = pressure = eruption = pulse = valve = stun = hintUntil = 0;
    press = dropped = routed = freed = carrying = ended = false;
    pos = to = lift;
    facing = 2;
    safe = 3.75;
    aimCell = arrow = -1;
    stickId = pumpId = -1;
    turn = 0;
    ground.fill(0);
    for (let y = 0; y <= 4; y++) open(4, y);
    for (let x = 1; x <= 7; x++) open(x, stage === 1 ? 2 : 1);
    for (let x = 2; x <= 6; x++) open(x, 6);
    if (!stage) {
      for (let y = 4; y <= 6; y++) open(3, y);
      ground[cell(2, 5)] = ground[cell(6, 5)] = 2;
    } else if (stage === 1) {
      for (let y = 3; y <= 6; y++) open(6, y);
      for (let y = 3; y <= 4; y++) ground[cell(3, y)] = 2;
      ground[cell(6, 4)] = 0;
    } else {
      for (let y = 2; y <= 7; y++) open(7, y);
      ground[cell(2, 5)] = ground[cell(3, 5)] = ground[cell(5, 5)] = 2;
      ground[cell(4, 5)] = 2;
      open(4, 8);
    }
    ore = stage === 1 ? cell(6, 3) : stage === 2 ? cell(1, 3) : cell(4, 3);
    prop = ore + width;
    // The supporting cell has to be excavated before the boulder starts to fall.
    ground[ore] = ground[prop] = 0;
    if (!stage) {
      open(5, 3); // A lower detour reaches the wooden prop from the side.
      open(4, 5); // The shaft below the prop leads directly to the armored Mole.
    }
    rockY = Y(ore);
    const den = stage === 1 ? cell(6, 6) : stage === 2 ? cell(4, 7) : cell(4, 6);
    mole.pos = mole.to = den;
    mole.hop = 0;
    mole.wait = 1.5;
    mole.hp = stage === 2 ? 3 : stage === 1 ? 2 : 1;
    shell = +(!stage);
    hunter.pos = hunter.to = stage === 2 ? cell(7, 6) : cell(2, 6);
    hunter.hop = 0;
    hunter.wait = 3.1;
    hunter.alive = true;
    warn = stage === 1 ? 3.9 : 4.2;
    if (!stage) {
      helmet = Math.min(2, (loadout?.helmet ?? 0) + Number(earned));
      hose = clamp(loadout?.hose ?? 3, 3, 5);
      stock = shield = 0;
    }
    announce();
  }
  function hurt(tile: number, wrong = false): Event {
    if (!wrong && safe > 0) return "none";
    mark(tile);
    safe = 1.7;
    pressure = 0;
    if (wrong) {
      misses++;
      pos = to = lift;
      walk = 0;
      aimCell = -1;
      carrySafe();
      announce();
      return "wrong";
    }
    if (helmet || shield) {
      if (helmet) helmet--;
      else shield--;
      return "guard";
    }
    pos = to = lift;
    walk = 0;
    aimCell = -1;
    carrySafe();
    return "hurt";
  }
  function carrySafe() {
    // A rescued miner stays with the player through a checkpoint recovery.
    safe = 2.6;
    arrow = -1;
  }
  function blocked(tile: number) {
    return tile < 0 || ground[tile] === 2 || (!dropped && tile === ore);
  }
  function start(dir: number) {
    if (walk || dir < 0 || ended) return;
    facing = dir;
    const tile = neighbor(pos, dir);
    if (blocked(tile)) return;
    travel = ground[tile] ? .156 : carrying ? .33 : bore > 0 ? .145 : .235;
    if (carrying) travel *= 1.28;
    to = tile;
    walk = .001;
  }
  function lineOfSight(origin: number, end: number, reach: number) {
    for (let dir = 0; dir < 4; dir++) {
      let head = origin;
      for (let step = 0; step < reach; step++) {
        head = neighbor(head, dir);
        if (blocked(head) || ground[head] !== 1) break;
        if (head === end) return dir;
      }
    }
    return -1;
  }
  function safeTile(tile: number) {
    if (tile === lift || safe > .52) return true;
    if (phase && tile % width === hotColumn() && (eruption > 0 || warn < .42)) return false;
    if (rockAt && !dropped && tile % width === ore % width && tile > ore && Y(tile) >= rockY - 17) return false;
    if (hunter.alive && (hunter.pos === tile && !hunter.hop || hunter.hop > .06 && hunter.to === tile)) return false;
    if (mole.hp && stun <= 0 && mole.pos === tile) return false;
    return true;
  }
  function next(from: number, goal: number, dig = true, careful = false, awayFromRock = false) {
    if (from === goal) return -1;
    seen.fill(-2);
    seen[from] = -1;
    queue[0] = from;
    let end = 1;
    for (let i = 0; i < end; i++) {
      const n = queue[i];
      for (let d = 0; d < 4; d++) {
        const tile = neighbor(n, d);
        if (blocked(tile) || seen[tile] !== -2 || !dig && !ground[tile]) continue;
        if (awayFromRock && tile % width === ore % width && tile > ore) continue;
        if (careful && (!safeTile(tile) || !routed && tile === supplies[phase][1 - side()])) continue;
        queue[end++] = tile;
        seen[tile] = n;
        if (tile === goal) {
          let first = tile;
          while (seen[first] !== from) first = seen[first];
          for (let d = 0; d < 4; d++) if (neighbor(from, d) === first) return d;
        }
      }
    }
    return -1;
  }
  function collect(): Event {
    if (!ready() || routed || walk) return "none";
    if (pos === supplies[phase][1 - side()]) return hurt(pos, true);
    if (pos !== kit()) return "none";
    mark(pos);
    routed = true;
    bore = 9;
    stun = phase === 0 ? 1.5 : 1.8;
    if (phase === 1) {
      hose = Math.min(6, hose + 1);
      stock = 1;
      tanked++;
    } else {
      helmet = Math.min(2, helmet + 1);
      if (phase === 2) ground[cell(4, 5)] = 1;
    }
    c.setPrompt({ say: word(), sub: !phase ? "Excava bajo la roca" : phase === 1 ? "Infla al topo por un túnel abierto" : "Rescata al minero y vuelve al ascensor" });
    return "supply";
  }
  function stone(dt: number): Event {
    if (dropped || !ground[prop]) return "none";
    if (!rockAt) {
      rockAt = ore;
      rockWind = .88;
      mark(prop);
      return "rock";
    }
    rockWind -= dt;
    if (rockWind > 0) return "none";
    rockY += 361 * dt;
    const tile = underRock();
    if (tile <= ore) return "none";
    if (tile >= size || ground[tile] !== 1) {
      dropped = true;
      mark(clamp(tile - width, 0, size - 1));
      return "rock";
    }
    if (!phase && shell && tile === mole.pos) {
      shell = 0;
      cracks++;
      dropped = true;
      stun = 3.3;
      mark(tile);
      return "crack";
    }
    if (hunter.alive && tile === hunter.pos) {
      hunter.alive = false;
      mark(tile);
      return "rock";
    }
    if (pos === tile && !walk) return hurt(tile);
    return "none";
  }
  function chase(actor: typeof hunter | typeof mole, dt: number, main: boolean) {
    if (actor.hop > 0) {
      actor.hop += dt;
      if (actor.hop < .30) return;
      actor.pos = actor.to;
      actor.hop = 0;
      actor.wait = main ? 1.03 : 1.10;
      return;
    }
    actor.wait -= dt;
    if (actor.wait > 0) return;
    const dir = next(actor.pos, pos === lift ? cell(4, 2) : pos, main);
    if (dir < 0) {
      actor.wait = .34;
      return;
    }
    const tile = neighbor(actor.pos, dir);
    if (main) ground[tile] = 1;
    actor.to = tile;
    actor.hop = .001;
  }
  function warned() {
    turn++;
    const row = Math.floor(pos / width);
    const column = pos % width;
    dangerLane = phase === 2 && turn % 3 === 0 ? (column + (turn % 2 ? 2 : width - 2)) % width : column;
    if (phase === 2 && row >= 5 && dangerLane === 4 && !freed) dangerLane = 5;
    blasts++;
  }
  function step(dt: number): Event {
    if (ended) return "none";
    time += dt;
    safe -= dt;
    bore -= dt;
    stun -= dt;
    spark -= dt;
    valve -= dt;
    pulse -= dt;
    if (phase > 0 && routed) {
      warn -= dt;
      eruption -= dt;
      if (warn < .82 && warn + dt >= .82) warned();
      if (warn <= 0) {
        eruption = phase === 1 ? .72 : .87;
        warn = phase === 1 ? 4.35 : carrying ? 3.36 : 3.96;
      }
    }
    if (walk) {
      walk += dt;
      if (walk >= travel) {
        pos = to;
        walk = 0;
        if (!ground[pos]) {
          ground[pos] = 1;
          digs++;
          c.fx.burst(X(pos), Y(pos), "#df9461", 16);
          c.sfx("tick");
        }
      }
    }
    if (!walk) {
      let keyboard = -1;
      for (let d = 0; d < keyNames.length; d++) if (c.held(keyNames[d])) {
        keyboard = d;
        break;
      }
      let dir = keyboard >= 0 ? keyboard : arrow;
      if (dir < 0 && aimCell >= 0 && aimCell !== pos) dir = next(pos, aimCell, true, false);
      if (dir >= 0) start(dir);
    }
    if (!walk) {
      const result = collect();
      if (result !== "none") return result;
      if (phase === 2 && freed && pos === mine && !carrying) {
        carrying = true;
        rescues++;
        mark(pos);
        shield = 1;
        c.setPrompt({ say: word(), sub: "Lleva al minero al ascensor" });
        return "miner";
      }
      if (phase === 2 && carrying && pos === lift) {
        ended = true;
        mark(pos);
        return "strike";
      }
      if (phase && routed && eruption > 0 && pos !== lift && pos % width === hotColumn()) {
        const hit = hurt(pos);
        if (hit !== "none") return hit;
      }
    }
    const rock = stone(dt);
    if (rock !== "none") return rock;
    const pump = press || pumpId >= 0 || pulse > 0;
    const lined = lineOfSight(pos, mole.pos, hose);
    const enemyLine = lineOfSight(pos, hunter.pos, hose);
    if (pump && !walk && !carrying && valve <= 0) {
      if (core() && routed && exposed() && lined === facing) {
        pressure += dt * (stock ? 1.47 : 1);
        if (pressure > .54) {
          pressure = 0;
          valve = .46;
          stun = Math.max(.96, stun);
          spark = .55;
          mark(mole.pos);
          mole.hp--;
          if (!mole.hp) {
            if (phase < 2) {
              ended = true;
              return "strike";
            }
            freed = true;
            hunter.wait = Math.max(hunter.wait, .9);
            c.setPrompt({ say: word(), sub: "Recoge al minero en la jaula" });
          }
          return "pump";
        }
      } else if (hunter.alive && enemyLine === facing && enemyLine >= 0) {
        hunter.wait = Math.max(hunter.wait, .4);
        pressure += dt * 1.9;
        if (pressure > .63) {
          hunter.alive = false;
          pressure = 0;
          mark(hunter.pos);
          return "pump";
        }
      } else pressure = Math.max(0, pressure - dt * 2);
    } else pressure = Math.max(0, pressure - dt * 2.3);
    if (stun <= 0 && routed) {
      if (core() && phase > 0 && eruption <= 0 && warn < 2.3) chase(mole, dt, true);
      if (hunter.alive) chase(hunter, dt, false);
    }
    if (routed && !walk && stun <= 0 && pos !== lift &&
      (hunter.alive && !hunter.hop && hunter.pos === pos || mole.hp > 0 && !mole.hop && mole.pos === pos)) {
      const hit = hurt(pos);
      if (hit !== "none") return hit;
    }
    return "none";
  }
  function guide() {
    if (walk || ended) return;
    arrow = -1;
    aimCell = -1;
    if (phase && routed && pos !== lift && (eruption > 0 || warn < .33) && pos % width === hotColumn() && safe < .55) {
      for (const dir of [0, 3, 1, 2]) {
        const tile = neighbor(pos, dir);
        if (!blocked(tile) && tile % width !== hotColumn() && safeTile(tile)) {
          start(dir);
          return;
        }
      }
    }
    let goal = !routed ? kit() : !phase && shell ? prop : freed ? carrying ? lift : mine : -1;
    if (!phase && shell && rockWind > 0 && pos % width === ore % width && pos > ore) {
      for (const dir of [0, 3]) if (!blocked(neighbor(pos, dir))) {
        start(dir);
        return;
      }
    }
    if (goal < 0 && core()) {
      const line = lineOfSight(pos, mole.pos, hose);
      const canPump = exposed();
      if (line >= 0 && canPump) {
        facing = line;
        pulse = .22;
        return;
      }
      if (line >= 0 && safeTile(pos)) return;
      let best = Infinity;
      for (let i = 0; i < size; i++) {
        if (blocked(i) || lineOfSight(i, mole.pos, hose) < 0 || !safeTile(i)) continue;
        const dist = Math.abs(X(i) - X(pos)) + Math.abs(Y(i) - Y(pos));
        if (dist < best) { best = dist; goal = i; }
      }
      if (goal < 0) {
        for (let dir = 0; dir < 4; dir++) {
          const i = neighbor(mole.pos, dir);
          if (blocked(i) || !safeTile(i)) continue;
          const dist = Math.abs(X(i) - X(pos)) + Math.abs(Y(i) - Y(pos));
          if (dist < best) { best = dist; goal = i; }
        }
      }
    }
    if (goal >= 0 && goal !== pos) {
      const dir = next(pos, goal, true, true);
      if (dir >= 0) start(dir);
      else if (safe > .7) start(next(pos, goal));
    }
  }

  function down(p: Pt) {
    if (p.y >= 899) {
      if (p.x >= 495) { press = true; pulse = .24; }
      else {
        arrow = Math.floor(clamp(p.x, 0, 494) / 124);
        aimCell = -1;
      }
      return;
    }
    if (p.y >= 305) {
      const tile = cell(clamp(Math.round((p.x - X(0)) / 72), 0, 8), clamp(Math.round((p.y - Y(0)) / 59), 0, 8));
      const hook = tile === mole.pos || tile === hunter.pos && hunter.alive;
      const line = hook ? lineOfSight(pos, tile, hose) : -1;
      if (line >= 0) {
        aimCell = -1;
        facing = line;
        pulse = .32;
      } else if (tile !== pos && !blocked(tile)) {
        aimCell = tile;
        arrow = -1;
      } else if (tile === pos) pulse = .28;
    }
  }
  function cancel() { arrow = aimCell = -1; press = false; stickId = pumpId = -1; pulse = 0; }
  function listen(canvas: HTMLCanvasElement | undefined, live: () => boolean) {
    if (!canvas) return;
    const surface = canvas;
    const types = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
    function touch(event: TouchEvent) {
      if (!live() && stickId < 0 && pumpId < 0) return;
      const rect = surface.getBoundingClientRect();
      for (let i = 0; i < event.changedTouches.length; i++) {
        const press = event.changedTouches[i], id = press.identifier;
        const x = (press.clientX - rect.left) * 720 / rect.width, y = (press.clientY - rect.top) * 1000 / rect.height;
        if (event.type === "touchstart" && live()) {
          if (x >= 495 && y >= 899) {
            if (pumpId < 0) pumpId = id;
          } else if (stickId < 0 && y >= 300) {
            stickId = id;
            stickX = x;
            stickY = y;
            down({ x, y });
          }
        } else if (event.type === "touchmove" && id === stickId) {
          const horizontal = x - stickX, vertical = y - stickY;
          if (Math.hypot(horizontal, vertical) > 26) {
            aimCell = -1;
            arrow = Math.abs(horizontal) > Math.abs(vertical) ? horizontal < 0 ? 0 : 3 : vertical < 0 ? 1 : 2;
          }
        } else if (event.type === "touchend" || event.type === "touchcancel") {
          if (id === stickId) { stickId = -1; arrow = -1; }
          if (id === pumpId) pumpId = -1;
        }
      }
      if (event.cancelable) event.preventDefault();
    }
    for (const type of types) surface.addEventListener(type, touch, { passive: false, capture: true });
    return () => {
      for (const type of types) surface.removeEventListener(type, touch, true);
      cancel();
    };
  }

  function paint(g: G, title: string, transition: boolean, won: boolean, reduced: boolean) {
    const art = backgrounds[phase], boss = armor[phase];
    if (art) g.drawImage(art, 0, 0);
    else { g.fillStyle = caveColors[phase][0]; g.fillRect(0, 0, 720, 1000); }
    const [night, , rim, soil, highlight] = caveColors[phase];
    const scale = Math.min(1.12, g.canvas.height * .72 / Math.max(1, g.canvas.width));
    for (let i = 0; i < size; i++) {
      const x = X(i), y = Y(i), tile = ground[i];
      slab(g, x - 37, y - 30, 74, 60, tile === 1 ? night : tile === 2 ? "#52617a" : soil, 3);
      if (tile !== 1) {
        line(g, x - 29, y - 24, x + 26, y - 24, highlight, 3);
        line(g, x - 4, y - 12, x - 13, y + 4, rim + "73", 2);
        line(g, x + 15, y + 11, x + 25, y + (i % 4 ? 17 : -8), rim + "55", 3);
      }
    }
    if (phase && routed && (warn < .82 || eruption > 0)) {
      const x = X(hotColumn());
      g.fillStyle = eruption > 0 ? "#ff695951" : "#ffab7732";
      g.fillRect(x - 32, 305, 64, 532);
      line(g, x - 30, 304, x - 30, 838, hot, 2);
      line(g, x + 30, 304, x + 30, 838, hot, 2);
      if (!reduced) for (let i = 0; i < 7; i++) {
        const y = 326 + (i * 103 + (eruption > 0 ? time * 413 : time * 80)) % 486;
        oval(g, x + 19 * Math.sin(i + time), y, (6 + i) * scale, 6 + i, i % 2 ? hot : gold);
      }
    }
    const a = X(lift), b = Y(lift);
    slab(g, a - 26, b - 36, 52, 66, "#214c59", 6);
    line(g, a - 13, b - 29, a - 13, b + 22, "#a69486", 5);
    line(g, a + 11, b - 29, a + 11, b + 22, "#a69486", 5);
    if (carrying) ring(g, a, b, 33, teal);
    if (!dropped) {
      const x = X(ore);
      oval(g, x + 2, rockY + 5, 28 * scale, 24, "#493246");
      oval(g, x - 2, rockY, 25 * scale, 22, "#c59a7d");
      line(g, x - 11, rockY - 12, x + 12, rockY + 3, "#ead2ae", 5);
      if (!rockAt) slab(g, x - 18, Y(prop) - 24, 36, 47, "#daa36d", 6);
      else line(g, x, Y(ore) + 22, x, Y(rockAt) + 168, hot, 4);
    }
    if (!routed && ready()) for (let i = 0; i < 2; i++) {
      const tile = supplies[phase][i];
      ring(g, X(tile), Y(tile), 29, hintUntil > time && i === side() ? teal : gold);
      cards(g, words[i === side() ? named : decoy], "w2p", X(tile), Y(tile), 52, +(hintUntil > time && i === side()));
    }
    if (phase === 2 && !carrying) {
      const x = X(mine), y = Y(mine);
      runner(g, x, y + 12, 0, "#d9b47c");
      if (!freed) {
        slab(g, x - 27, y - 58, 55, 8, "#c9bc9b", 4);
        for (let i = -21; i <= 21; i += 14) line(g, x + i, y - 54, x + i, y + 8, "#9c91a2", 4);
      } else ring(g, x, y - 18, 30, gold);
    }
    if (hunter.alive) {
      const t = hunter.hop ? Math.min(1, hunter.hop / .30) : 0;
      const x = blend(X(hunter.pos), X(hunter.to), t), y = blend(Y(hunter.pos), Y(hunter.to), t);
      oval(g, x, y, 23 * scale, 16, "#8d4f6d");
      oval(g, x + 11 * scale, y - 8, 14 * scale, 13, "#de8d92");
      oval(g, x + 15 * scale, y - 9, 3 * scale, 3, gold);
    }
    if (mole.hp > 0) {
      const t = mole.hop ? Math.min(1, mole.hop / .30) : 0;
      const x = blend(X(mole.pos), X(mole.to), t), y = blend(Y(mole.pos), Y(mole.to), t);
      if (boss) {
        g.save();
        g.translate(x, y - 13);
        g.scale((.68 + pressure * .42) * scale, .68 + pressure * .42);
        g.drawImage(boss, -75, -55);
        g.restore();
      }
      for (let i = 0; i < mole.hp; i++) oval(g, x + (i - (mole.hp - 1) / 2) * 14 * scale, y + 26, 5 * scale, 4, gold);
      if (shell) ring(g, x, y - 8, 40, gold);
      else if (routed && phase > 0) {
        const open = exposed();
        ring(g, x, y - 7, 37, open ? teal : hot, open ? .66 : 1);
        if (phase === 2 && !reduced && pressure > .25)
          oval(g, x + Math.sin(time * 18) * 22 * scale, y - 36, 7 * scale, 7, gold);
      }
      if (pressure > 0) ring(g, x, y - 10, 31, teal, Math.min(1, pressure / .54));
    }
    const travelMix = walk ? Math.min(1, walk / travel) : 0;
    const x = blend(X(pos), X(to), travelMix), y = blend(Y(pos), Y(to), travelMix);
    if (carrying) runner(g, x - 18 * scale, y + 8, time * 3, "#cda36b");
    runner(g, x, y + 13, walk ? time * 8 : 0, "#5fcec0");
    if (press || pulse > 0 || pumpId >= 0) {
      let end = pos;
      for (let i = 0; i < hose; i++) {
        const tile = neighbor(end, facing);
        if (blocked(tile) || ground[tile] !== 1) break;
        end = tile;
      }
      line(g, x, y, X(end), Y(end), "#6effda9f", 10);
      line(g, x, y, X(end), Y(end), "#caffe1", 3);
    }
    if (spark > 0 && !reduced) ring(g, spot.x, spot.y, 28 + (1 - spark) * 46, teal, spark * 1.6);
    glass(g, 23, 174, 674, 103, "#142336e9", 13);
    text(g, title, 360, 199, 29, gold);
    const task = won ? "ASCENSOR SEGURO" : !routed ? "Dig to the called supply"
      : shell ? "Dig through the wooden prop, then leave the shaft" : carrying ? "Return to the lift with the miner"
      : freed ? "Reach the trapped miner" : "Face the Mole through an open tunnel and hold Pump";
    text(g, task, 360, 231, 20);
    text(g, "CASCO " + (helmet + shield) + "      ALCANCE " + hose, 360, 256, 17);
    if (!routed && ready() && (!heard || time - heardAt > 2.5 || hintUntil > time))
      text(g, word(), 360, 294, 22, gold);
    for (let i = 0; i < 4; i++) {
      glass(g, 9 + i * 122, 909, 116, 65, "#152b42bd", 16);
      text(g, arrows[i], 67 + i * 122, 941, 29);
    }
    glass(g, 504, 909, 202, 65, "#254948cc", 16);
    text(g, "PUMP", 605, 941, 23, gold);
    if (transition) {
      slab(g, 60, 512, 600, 72, "#14182fec", 14);
      text(g, "Tap a tunnel or use the arrows  ·  Hold PUMP to trap", 360, 546, 21);
    }
  }
  return {
    reset, step, guide, paint, down, listen, cancel, word, mark: () => spot,
    up() { press = false; arrow = -1; },
    dir(key: Dir) { aimCell = -1; start(keyNames.indexOf(key)); },
    act() { pulse = .72; },
    hint() { hintUntil = time + 3; c.hintOn = c.assisted = true; },
    carry(payload?: TunnelKit) { loadout = payload; },
    takeCall() { const pending = called; called = false; return pending; },
    version: () => token,
    acknowledge(version: number) { if (version === token) { heard = true; heardAt = time; } },
    caption(version: number) { if (version === token) calledAt = time - 1.43; },
    remember: bank.remember,
    gap: () => !routed ? "Suministro" : shell ? "Derrumbe" : carrying ? "Ascensor" : freed ? "Minero" : mole.hp + " / Topo",
    debug: () => ({ phase,time,pos,to,walk,facing,ore,prop,rockY,rockWind,dropped,routed,freed,carrying,ended,
      ready:ready(),heard,word:word(),side:side(),kit:kit(),decoy:supplies[phase][1-side()],shell,helmet,hose,stock,shield,
      digCount:digs,cracks,pumpId,stickId,tanked,rescues,misses,blasts,pressure,warn,eruption,dangerLane,safe,stun,
      mole:{...mole},hunter:{...hunter},ground:[...ground] }),
  };
}
