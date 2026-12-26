import { flying } from "../hero";
import { art, fill, scene } from "./paint";
import { across, more } from "../stage";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { slab, oval, runner, ring, retain, type G } from "./field";
import { clamp } from "../draw";

export const piramide: GameDef = {
  id: "piramide",
  mechanic: "cube-hop",
  icon: "🔺",
  name: { es: "Cumbres de jade", en: "Jade Peaks" },
  goal: 8,
  theme: "night",
  howto: {
    es: "Dora la pirámide. Activa la runa indicada para congelar guardianes.",
    en: "Turn tiles gold. Activate the named rune to freeze guardians.",
  },
  make: (c) => guided(c, "piramide", () => jade(c, true)),
};
type Tile = {
  r: number;
  k: number;
  x: number;
  y: number;
  layers: number;
  value: number;
  fragile: boolean;
  links: number[];
};
type Hunter = {
  pos: number;
  dest: number;
  step: number;
  period: number;
  ball: boolean;
  role?: string;
  last?: number;
  gone: boolean;
};
const index = (r: number, k: number) => (r * (r + 1)) / 2 + k;

function label(g: G, str: string, x: number, y: number, size = 27, col = "#fff", width = 660) {
  g.fillStyle = col;
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(str, x, y, width);
}
export function jade(c: GameCtx, runes = false) {
  c.manualEnd = true;
  const remove = controls(c, "piramide", ["↗", "↙"]);
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    boards = 2 + Number(level >= 7);
  let rows = 5,
    scale = 120,
    board = 0,
    clock = 0,
    age = 0,
    at = 0,
    to = 0,
    jump = 0,
    fall = 0,
    shield = 0,
    grace = 2,
    nextBall = 0,
    nextHunter = 0,
    clear = 0,
    ride = false,
    moves = 0,
    serial = 0;
  const tiles: Tile[] = [],
    enemies: Hunter[] = [],
    lifts: Pt[] = [];
  let left = 0,
    lit = 0;
  let spell: Round | undefined,
    delay = 2.4,
    freeze = 0,
    casts = 0;
  const zone = Math.floor((level - 1) / 2);
  const stone = ["#32b198", "#479afc", "#b374e7", "#ff8562", "#48dbdd"][zone];
  const skyColor = ["#24355e", "#0b546d", "#502563", "#6b252f", "#113644"][zone];
  let route = -1,
    queued = -1,
    origin = -1,
    flash = 0,
    charges = 0,
    selected = -1;
  const rays: number[] = [];
  function refract(from: number, split: boolean) {
    origin = from;
    flash = 0.9;
    rays.length = 0;
    const start = tiles[from];
    start.value = start.layers;
    for (let side = 0; side < 4; side++) {
      if (!split && side !== 2 && side !== 3) continue;
      let i = start.links[side];
      if (i < 0 && !split) i = start.links[3 - side];
      if (i < 0) continue;
      for (let n = 0; n < (split ? rows : 1); n++) {
        const t = tiles[i];
        t.value = t.layers;
        const j = t.links[side];
        if (j < 0 || !split) break;
        i = j;
      }
      rays.push(i);
      c.fx.burst(tiles[i].x, tiles[i].y, "#fff096", 8);
    }
    count();
  }
  let marks: number[] = [];
  let pair = 0,
    cross = 0,
    balls = 0,
    streak = 0,
    clean = true,
    chosen = 0;
  const twins: string[] = [T.cleanJade, T.dirtyJade];
  const quota = () => Math.floor((board * c.goal) / boards);
  function reveal() {
    let r = 2 + ((board + casts + level) % (rows - 2));
    if (tiles[at].r === r + 1) r++;
    marks = [index(r, 0), index(r, Math.floor(r / 2)), index(r, r)];
    spell = c.round(3);
    read = 3.2;
    selected = -1;
    route = -1;
  }
  function cast() {
    if (read || !spell || jump || fall || clear || c.over) return;
    const i = marks.indexOf(at);
    if (i < 0 || !spell.options[i]) return;
    const w = spell.target,
      ok = spell.options[i] === w,
      p = tiles[at];
    c.answer(ok, p.x, p.y);
    selected = -1;
    route = -1;
    if (ok) {
      refract(at, true);
      charges = 2;
      freeze = 2.6 - 0.18 * zone;
      shield = 1;
      c.fx.burst(p.x, p.y, "#baffff", 15);
    } else {
      c.fx.burst(p.x, p.y, "#ff7042", 44);
      charges = 0;
      grace = 2;
      nextBall = Math.min(clock + 1.2, nextBall);
      shield = 0;
    }
    spell = undefined;
    delay = 2;
    casts++;
    checkClear();
  }
  function routesReset() {
    route = queued = selected = -1;
  }
  function setup() {
    if (spell) {
      spell = undefined;
      delay = 1.8;
    }
    freeze = 0;
    board++;
    routesReset();
    flash = charges = 0;
    chosen = (level + board) % 2;
    pair = 8;
    cross = 12 - zone;
    balls = streak = 0;
    clean = true;

    shield = 1;
    clock = 0;
    at = to = 0;
    grace = 3;
    nextBall = 4;
    nextHunter = zone === 4 ? 4 : 9;
    serial = 0;
    rows = level >= 4 || board === 2 ? 6 : 5;
    scale = 672 / rows;
    tiles.length = enemies.length = lifts.length = 0;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k <= r; k++) {
        const links = [
          r > 0 && k ? index(r - 1, k - 1) : -1,
          r > 0 && k < r ? index(r - 1, k) : -1,
          r + 1 < rows ? index(r + 1, k) : -1,
          r + 1 < rows ? index(r + 1, k + 1) : -1,
        ];
        const layers =
          (level >= 2 && (k * 2 + r + level + board) % 5 === 0) || (level >= 6 && (k + r) % 3 === 0) ? 2 : 1;
        const fragile = level >= 3 && r > 0 && r < rows - 1 && (r + k + board) % 4 === 0;
        tiles.push({
          r,
          k,
          x: 360 + (k - r / 2) * scale,
          y: 331 + r * (397 / (rows - 1)),
          layers,
          value: 0,
          fragile,
          links,
        });
      }
    const row = rows - 3;
    for (const side of [-1, 1]) lifts.push({ x: 360 + side * (row / 2 + 1) * scale, y: tiles[index(row, 0)].y });
    tiles[0].value = tiles[0].layers;
    count();
  }
  function count() {
    left = 0;
    lit = 0;
    for (const p of tiles) {
      left += p.layers - p.value;
      if (p.layers === p.value) lit++;
    }
  }
  setup();
  function launch(dest: number, lift = false) {
    if (jump || clear || fall || c.over) return;
    ride = lift;
    to = dest;
    jump = 0.001;
    moves++;
    c.sfx(lift ? "flip" : "jump", { vol: lift ? 0.65 : 0.38, pan: tiles[dest].x / 360 - 1 });
  }
  function move(i: number) {
    if (clear || fall) return;
    if (jump || read) {
      queued = i;
      return;
    }
    const p = tiles[at];
    if (p.links[i] < 0) {
      const side = p.k === 0 ? 0 : 1;
      if (p.r === rows - 3 && lifts[side].y && i === side) {
        if (chosen === side) shield = 1;
        if (
          enemies.some(
            (e) => !e.ball && Math.abs(tiles[e.pos].x - p.x) < scale * 1.2 && Math.abs(tiles[e.pos].r - p.r) < 2,
          )
        ) {
          c.sfx("coins");
          c.extraCoins += 6;
          c.fx.popup(p.x, p.y, "+6", "#fff");
        }
        launch(0, true);
        lifts[side].y = 0;
        return;
      }
      fall = 0.001;
      c.sfx("fall");
      return;
    }
    launch(p.links[i]);
  }
  function tap(p: Pt) {
    if (fall || clear) return;
    selected = queued = -1;
    for (let i = 0; i < lifts.length; i++) {
      const lift = lifts[i];
      if (lift.y && Math.hypot(lift.x - p.x, lift.y - p.y) < 49) {
        c.sfx("switch", { vol: 0.38 });
        route = -2 - i;
        return;
      }
    }
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (Math.abs(t.x - p.x) / (scale * 0.5) + Math.abs(t.y - p.y) / (scale * 0.35) < 1.1) {
        route = i;
        c.sfx("tick");
        return;
      }
    }
  }
  function activate() {
    if (spell && marks.includes(at) && !jump && !read) {
      cast();
      return;
    }
    if (spell) {
      const p = tiles[jump ? to : at];
      route = marks.reduce((best, i) => (Math.abs(tiles[i].x - p.x) < Math.abs(tiles[best].x - p.x) ? i : best));
      selected = route;
    } else {
      route = next(jump ? to : at, -1);
      if (route < 0) route = 0;
    }
    c.sfx("tick");
  }
  function arrive() {
    at = to;
    jump = 0;
    const p = tiles[at];
    if (ride) {
      grace = 2.8;
      enemies.length = 0;
      nextHunter = clock + 7;
      ride = false;
    }
    if (charges > 0) {
      c.sfx("harp", { pitch: 4 - charges * 2, vol: 0.48 });
      refract(at, false);
      charges--;
    } else if (p.value < p.layers) {
      if (++streak % 8 === 0) shield = 1;
      p.value++;
      c.sfx("pop", { pitch: Math.min(9, streak), vol: 0.45, pan: p.x / 360 - 1 });
      c.fx.burst(p.x, p.y, "#ffe486", 6);
    } else if (p.fragile) {
      c.sfx("stone");
      p.value = 0;
      streak = 0;
    } else c.sfx("tick", { vol: 0.36 });
    count();
    checkClear();
  }
  function checkClear() {
    if (!clear && !left && (!runes || c.progress >= quota())) {
      const leftDiscs = lifts.filter((a) => a.y).length;
      c.extraCoins += leftDiscs + (leftDiscs === 2 ? 4 : 0) + (clean ? 2 : 0);
      if (runes) c.say([T.noneJade, T.oneJade, T.twoJade][leftDiscs]);
      clear = 1.65;
      routesReset();
      c.sfx("gong", { vol: 0.62 });
      for (const t of tiles) c.fx.burst(t.x, t.y, "#ffda49", 8);
    }
  }
  function lose() {
    const p = tiles[at];
    routesReset();
    clean = false;
    streak = 0;
    if (shield > 0 && !fall) {
      shield--;
      effect(c, "guard", p.x, p.y);
      c.sfx("guard");
    } else c.hurt(p.x, p.y);
    at = to = 0;
    grace = 3;
    fall = jump = 0;
    enemies.length = 0;
    nextHunter = clock + 6;
    if (balls % 3 === 0 && runes) c.say(T.starJade);
    nextBall = clock + 3;
  }
  function next(pos: number, goal: number, avoid = false) {
    const q = [pos],
      first: number[] = [];
    first[pos] = pos;
    for (let j = 0; j < q.length; j++) {
      const v = q[j];
      if (goal === v || (goal < 0 && tiles[v].value < tiles[v].layers && v !== pos)) return first[v];
      for (const i of tiles[v].links) {
        if (i < 0 || first[i] !== undefined) continue;
        if (avoid && i === 0 && nextBall - clock < 1.2) continue;
        if (avoid && enemies.some((e) => i === e.pos || i === e.dest)) continue;
        first[i] = j === 0 ? i : first[v];
        q.push(i);
      }
    }
    return -1;
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    flash = Math.max(0, flash - dt);
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    age += dt;
    clock += dt;
    grace -= dt;
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (board === boards) c.finish(c.progress >= c.goal);
        else setup();
      }
      return;
    }
    if (fall) {
      fall += dt;
      if (fall >= 0.63) lose();
      return;
    }
    if (jump) {
      jump += dt / (ride ? 0.95 : level <= 2 ? 0.43 : 0.35);
      if (jump >= 1) arrive();
      if (clear) return;
    }
    if (!jump && queued >= 0) {
      const d = queued;
      queued = -1;
      move(d);
    }
    if (!jump && route !== -1) {
      const side = -route - 2;
      const goal = route >= 0 ? route : index(rows - 3, side === 0 ? 0 : rows - 3);
      if (at === goal) {
        route = -1;
        if (side >= 0) move(side);
        else if (selected === at) cast();
      } else launch(next(at, goal));
    }
    if (runes && !spell && c.progress < quota() && (delay -= dt) <= 0 && !jump && !fall) reveal();
    if (freeze > 0) {
      freeze = Math.max(0, freeze - dt);
      nextBall += dt;
      nextHunter += dt;
      return;
    }
    if (clock >= pair) {
      c.sfx("glock", { vol: 0.5 });
      pair = Infinity;
      for (let i = 0; i < 2; i++)
        enemies.push({ pos: i + 1, dest: i + 1, step: 0, period: 1.45, ball: true, role: twins[i], gone: false });
    }
    if (clock >= cross) {
      c.sfx("swoop", { pan: -0.7, vol: 0.42 });
      cross = clock + 11;
      const j = index(rows - 2 - (zone >= 2 ? board % 2 : 0), 0);
      enemies.push({ pos: j, dest: j, step: 0, period: 0.84, ball: true, role: T.sideHop, gone: false });
    }
    if (clock >= nextBall) {
      c.sfx(balls % 3 === 2 ? "sparkle" : "drum2", { vol: 0.45 });
      if (zone >= 3 && balls % 2 === 0) {
        const flank = index(2, board % 2 ? 0 : 2);
        enemies.push({ pos: flank, dest: flank, step: 0, period: 0.85, ball: true, gone: false });
      }
      enemies.push({
        pos: 0,
        dest: 0,
        step: 0,
        period: 0.69,
        role: ++balls % 3 === 0 ? T.starJade : undefined,
        ball: true,
        gone: false,
      });
      nextBall = clock + 4.6 - level * 0.15;
    }
    if (clock >= nextHunter) {
      c.sfx("roll", { vol: 0.45 });
      enemies.push({
        pos: 0,
        dest: 0,
        role: "hatch",
        step: 0,
        period: 0.65,
        ball: true,
        gone: false,
      });
      nextHunter = Infinity;
    }
    for (const e of enemies) {
      if (!e.ball && e.last === moves && e.step === 0 && e.pos !== at) continue;
      if (!e.ball && !e.step) {
        e.dest = next(e.pos, at);
        if (e.dest < 0) e.dest = e.pos;
        if (runes && !spell)
          c.say(
            tiles[e.dest].r > tiles[e.pos].r
              ? T.jetDown
              : tiles[e.dest].x > tiles[e.pos].x
                ? T.escapeRight
                : T.escapeLeft,
          );
      }
      e.step += dt / e.period;
      if (e.step >= 1) {
        e.pos = e.dest;
        e.step = 0;
        const a = tiles[e.pos];
        if (e.ball) {
          if (e.role && twins.includes(e.role) && a.value === a.layers) {
            a.value--;
            count();
          }
          if (e.role === T.sideHop) {
            if (a.k === a.r) e.gone = true;
            else e.dest = e.pos + 1;
            continue;
          }
          if (a.r === rows - 1) {
            if (e.role === "hatch") {
              c.sfx("growl", { vol: 0.5 });
              e.ball = false;
              e.role = undefined;
              e.period = 0.39;
              e.last = moves;
              continue;
            }
            e.gone = true;
            continue;
          }
          e.dest = a.links[2 + ((serial++ + level + board + a.k) % 2)];
        } else e.last = moves;
      }
      const location = e.step < 0.5 ? e.pos : e.dest;
      if (grace <= 0 && !ride && (jump < 0.1 || jump > 0.88) && location === (jump > 0.88 ? to : at)) {
        if (e.role && (twins.includes(e.role) || e.role === T.starJade)) {
          e.gone = true;
          c.extraCoins++;
          if (e.role === twins[chosen]) freeze = 3;
          c.sfx("coin");
          continue;
        }
        lose();
        return;
      }
    }
    retain(enemies, (e) => !e.gone);
  }
  function tile(g: G, p: Tile) {
    const X = p.x,
      Y = p.y,
      b = scale * 0.47,
      h = scale * 0.26;
    const gold = p.value === p.layers;
    const mine = ["cubeblue", "cubeviolet", "cubeteal", "cubered", "cubeblue"][Math.min(4, Math.floor((level - 1) / 2))];
    if (!fill(g, gold ? "cubegold" : p.value ? (mine === "cubeteal" ? "cubeviolet" : "cubeteal") : mine, X - b - 1, Y - h - 1, b * 2 + 2, h * 2 + 42)) {
    for (const sign of [-1, 1]) {
      g.fillStyle = gold ? (sign < 0 ? "#c06524" : "#7e3c2c") : sign < 0 ? "#176582" : "#173854";
      g.beginPath();
      g.moveTo(X, Y + h);
      g.lineTo(X + b * sign, Y);
      g.lineTo(X + b * sign, Y + 40);
      g.lineTo(X, Y + h + 40);
      g.fill();
    }
    g.fillStyle = gold ? "#ffce57" : p.value ? "#a5f7ff" : stone;
    g.beginPath();
    g.moveTo(X, Y - h);
    g.lineTo(X + b, Y);
    g.lineTo(X, Y + h);
    g.lineTo(X - b, Y);
    g.fill();
    g.strokeStyle = gold ? "#fff3a9" : "#94ffe1";
    g.lineWidth = 3;
    g.stroke();
    }
    if (!gold) label(g, p.layers - p.value === 2 ? "••" : "•", X, Y, 27, "#ffffffc0");
    if (p.fragile) {
      g.strokeStyle = "#ffd2c5";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(X - 22, Y + h - 10);
      g.lineTo(X - 11, Y + h + 4);
      g.lineTo(X - 17, Y + h + 9);
      g.lineTo(X - 6, Y + h + 22);
      g.stroke();
    }
    if (!gold && !spell && !jump && tiles[at].links.includes(tiles.indexOf(p)))
      ring(g, X, Y, 19 + 6 * Math.sin(c.t * 6), "#fff693");
  }
  function paint(g: G) {
    const sky = g.createLinearGradient(0, 180, 0, 1000);
    sky.addColorStop(0, skyColor);
    sky.addColorStop(1, "#151125");
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, ["jungle", "ruins", "lagoon", "volcano", "space"][Math.min(4, Math.floor((level - 1) / 2))]);
    if (painted) { g.fillStyle = "#0a122e30"; g.fillRect(-400, 0, 1520, 1000); }
    for (let i = 0; !painted && i < more(110); i++) oval(g, across(i * 223), 240 + ((i * 173 + age * 6) % 650), 1.7, 1.7, "#abfff499");
    for (const p of tiles) tile(g, p);
    if (flash && origin >= 0) {
      g.save();
      g.globalAlpha = flash;
      const o = tiles[origin];
      for (const i of rays) {
        const t = tiles[i];
        g.beginPath();
        g.moveTo(o.x, o.y);
        g.lineTo(t.x, t.y);
        g.strokeStyle = "#ffa423";
        g.lineWidth = 25;
        g.stroke();
        g.strokeStyle = "#ffffcd";
        g.lineWidth = 10;
        g.stroke();
      }
      g.restore();
    }
    if (route >= 0) ring(g, tiles[route].x, tiles[route].y, 46, "white");
    if (nextBall - clock < 1.25) ring(g, 360, 331, 40, "#ff5854", 1 - (nextBall - clock) / 1.25);
    if (nextHunter - clock < 1.25)
      ring(g, tiles[tiles.length - 1].x, 785, 40, "#b478ff", 1 - (nextHunter - clock) / 1.25);
    for (const p of lifts)
      if (p.y) {
        if (!art(g, "liftdisc", p.x, p.y, 104, { wide: true })) oval(g, p.x, p.y, 47, 24, "#9461dc");
        label(g, "⇈", p.x, p.y - 11, 36);
      }
    for (const e of enemies) {
      const a = tiles[e.pos],
        b = tiles[e.dest],
        u = e.step;
      const X = a.x + (b.x - a.x) * u,
        Y = a.y + (b.y - a.y) * u - 24 - 43 * Math.sin(u * Math.PI);
      if (e.ball) {
        const green = e.role && twins.includes(e.role), hue = green ? "green" : e.role === "hatch" ? "violet" : "red", ball = art(g, `ball${hue}`, X, Y, 54, { rot: u * 6 });
        if (!ball) oval(g, X, Y, 24, 24, green ? "#138849" : e.role === "hatch" ? "#9056dd" : "#e34851");
        if (e.role === T.starJade || e.role === twins[chosen]) label(g, "★", X, Y, 29, "#ffff88");
        if (!ball) oval(g, X - 7, Y - 7, 9, 8, "#ffc596");
      } else {
        if (art(g, "eye1", X, Y + 26, 78, { at: 1, flip: b.x < a.x })) continue;
        oval(g, X, Y, 30, 29, "#994aef");
        oval(g, X, Y - 13, 29, 21, "#c277fe");
        oval(g, X, Y - 17, 13, 13, "white");
        oval(g, X, Y - 17, 7, 7, "#242047");
      }
    }
    const a = tiles[at],
      b = tiles[to],
      X = a.x + (b.x - a.x) * jump,
      Y = a.y + (b.y - a.y) * jump - (ride ? 163 : 76) * Math.sin(Math.PI * jump) + fall * fall * 545;
    slab(g, 0, 172, 720, 66, "#10142b", 0); // (before the hero: on the top cube the head stands in front of the bar, never behind it)
    label(g, "◆ " + board + " / " + boards, 90, 205, 26, "#8affdc");
    label(g, "▰ " + lit + " / " + tiles.length, 232, 205, 29, "#ffdc65");
    label(g, charges ? "✦".repeat(charges) : "↗ " + moves, 624, 205, 28, "#ffed94");
    if (grace > 0 || shield > 0) ring(g, X, Y - 30, 44, "#c2fcff88");
    runner(g, X, Y, 0, "#ef6044", { pose: jump > 0 && jump < 1 ? flying(jump < 0.4 ? -300 : jump < 0.65 ? 0 : 300) : undefined, face: jump > 0 && jump < 1 && b.x !== a.x ? Math.sign(b.x - a.x) : undefined });
    if (spell)
      for (let i = 0; i < spell.options.length; i++) {
        const p = tiles[marks[i]];
        const X = clamp(p.x, 92, 628);
        const Y = p.y - 8;
        if (at === marks[i] || selected === marks[i]) ring(g, X, Y, 54 + Math.sin(age * 6) * 2, "#fff584");
        oval(g, X, Y, 49, 49, "#513e88");
        c.item(g, spell.options[i], spell.mode, X, Y, 86, {
          box: 102,
          hl: +(c.hintOn && spell.target === spell.options[i]),
        });
      }
    if (freeze > 0) {
      slab(g, 0, 222, (720 * freeze) / 5.5, 11, "#76ffff");
      label(g, "❄", 562, 202, 26, "#8effff");
    }
    if (clear) {
      ring(g, 360, 488, 96 + (1.65 - clear) * 125, "#ffdd62");
      label(g, "✦ ✓ ✦", 360, 480, 82);
    }
  }
  function plan(goal: number) {
    if (jump || read || clear || fall || clock < 1.5) return;
    if (at === goal) return 4;
    let dest = goal < 0 ? -1 : next(at, goal, true);
    if (dest < 0) dest = next(at, -1, true);
    if (dest < 0)
      dest =
        tiles[at].links.find((i) => i >= 0 && !enemies.some((e) => i === e.pos || i === e.dest)) ??
        tiles[at].links.find((i) => i >= 0)!;
    return tiles[at].links.indexOf(dest);
  }
  navigate(
    c,
    (word) => {
      const i = spell?.options.indexOf(word) ?? -1;
      if (i >= 0 && route < 0) travelTo(marks[i]);
    },
    (word) => {
      const i = spell?.options.indexOf(word) ?? -1;
      if (i < 0) return;
      queued = -1;
      route = selected = marks[i];
      read = reading(c, 0);
    },
  );
  function pilot() {
    travelTo(spell ? marks[spell.options.indexOf(spell.target)] : -1);
  }
  function travelTo(goal: number) {
    const i = plan(goal);
    if (i === 4) cast();
    else if (i != null && i >= 0) move(i);
  }
  onSurge(c, () => {
    freeze = 5.5;
    shield = 1;
  });
  return {
    update: tick,
    draw: paint,
    down: tap,
    plan,
    act: activate,
    dir(d: string) {
      route = selected = -1;
      move(["left", "up", "down", "right"].indexOf(d));
    },
    solve: pilot,
    destroy: remove,
    dbg: () => ({
      read,
      marks,
      target: spell ? spell.options.indexOf(spell.target) : -1,
      freeze,
      casts,
      board,
      at,
      to,
      jump,
      fall,
      left,
      lit,
      tiles,
      enemies,
      lifts,
      moves,
      clock,
    }),
  };
}
