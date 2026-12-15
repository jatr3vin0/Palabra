import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { glass, slab, oval, runner, ring, retain, type G } from "./field";
import { clamp } from "../draw";

export const piramide: GameDef = {
  id: "piramide",
  mechanic: "cube-hop",
  icon: "🔺",
  name: { es: "Cumbres de jade", en: "Jade Peaks" },
  goal: 3,
  theme: "night",
  howto: {
    es: "Dora la pirámide. Activa la runa indicada para congelar guardianes.",
    en: "Turn tiles gold. Activate the named rune to freeze guardians.",
  },
  make: (c) => guided(c,"piramide",()=>jade(c, true)),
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
const icons = ["↖", "↗", "↙", "↘"];
function label(g: G, str: string, x: number, y: number, size = 27, col = "#fff", width = 660) {
  g.fillStyle = col;
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(str, x, y, width);
}
export function jade(c: GameCtx, runes = false) {
  c.manualEnd = true;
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
  let marks: number[] = [];
  let pair = 0,
    cross = 0,
    balls = 0,
    streak = 0,
    clean = true,
    chosen = 0;
  const twins: string[] = [T.cleanJade, T.dirtyJade];
  function reveal() {
    spell = c.round(2);
    const row = 2 + ((casts + board) % (rows - 2));
    marks = [index(row, 0), index(row, row)];
    if (marks.includes(at)) marks = [index(rows - 1, 1), index(rows - 1, rows - 2)];
  }
  function cast() {
    if (!spell || jump || fall || clear || c.over) return;
    const i = marks.indexOf(at);
    if (i < 0 || !spell.options[i]) return;
    const w = spell.target,
      ok = spell.options[i] === w,
      p = tiles[at];
    c.answer(ok, p.x, p.y, undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      freeze = 5.5;
      shield = 1;
      c.fx.burst(p.x, p.y, "#baffff", 15);
    } else {
      nextBall = Math.min(clock + 1.2, nextBall);
      shield = 0;
    }
    spell = undefined;
    delay = 3.8;
    casts++;
  }
  function setup() {
    if (spell) {
      spell = undefined;
      delay = 1.8;
    }
    freeze = 0;
    board++;
    chosen = (level + board) % 2;
    pair = 8;
    cross = 12;
    balls = streak = 0;
    clean = true;
    if (runes) c.say(level >= 6 ? T.greenGold : chosen ? T.escapeRight : T.escapeLeft);
    shield = 1;
    clock = 0;
    at = to = 0;
    grace = 3;
    nextBall = 4;
    nextHunter = 9;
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
          y: 331 + r * (454 / (rows - 1)),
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
    c.sfx(lift ? "flip" : "jump");
  }
  function move(i: number) {
    if (jump || clear || fall) return;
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
          c.extraCoins += 6;
          c.fx.popup(p.x, p.y, "+6", "#fff");
        }
        launch(0, true);
        lifts[side].y = 0;
        return;
      }
      fall = 0.001;
      c.sfx("bad");
      return;
    }
    launch(p.links[i]);
  }
  function tap(p: Pt) {
    if (jump || fall || clear) return;
    if (spell && marks.includes(at) && Math.hypot(p.x - tiles[at].x, p.y - tiles[at].y) < 59) {
      cast();
      return;
    }
    if (p.y >= 881) {
      move(clamp(Math.floor(p.x / 180), 0, 3));
      return;
    }
    for (let j = 0; j < lifts.length; j++) {
      const a = lifts[j];
      if (
        a.y &&
        Math.hypot(a.x - p.x, a.y - p.y) < 56 &&
        tiles[at].r === rows - 3 &&
        tiles[at].k === (j ? rows - 3 : 0)
      ) {
        move(j);
        return;
      }
    }
    let nearest = -1,
      r = 85;
    for (const i of tiles[at].links)
      if (i >= 0) {
        const d = Math.hypot(tiles[i].x - p.x, tiles[i].y - p.y);
        if (d < r) {
          nearest = i;
          r = d;
        }
      }
    if (nearest >= 0) launch(nearest);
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
    if (level >= 6 && p.layers === 2 && p.value === 1 && tiles.some((t) => t.layers === 2 && t.value === 0)) {
      p.value = 0;
      c.fx.popup(p.x, p.y, T.greenGold, "#fff");
      streak = 0;
    } else if (p.value < p.layers) {
      if (++streak % 8 === 0) shield = 1;
      p.value++;
      c.fx.burst(p.x, p.y, "#ffe486", 6);
      c.sfx("tick");
    } else if (p.fragile) {
      p.value = 0;
      streak = 0;
    }
    count();
    if (!left) {
      const leftDiscs = lifts.filter((a) => a.y).length;
      c.extraCoins += leftDiscs + (leftDiscs === 2 ? 4 : 0) + (clean ? 2 : 0);
      if (runes) c.say([T.noneJade, T.oneJade, T.twoJade][leftDiscs]);
      clear = 1.65;
      c.sfx("good");
    }
  }
  function lose() {
    const p = tiles[at];
    clean = false;
    streak = 0;
    if (shield > 0 && !fall) {
      shield--;
      c.fx.burst(p.x, p.y, "#a5fff1", 10);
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
      if (
        goal === v ||
        (goal < 0 &&
          tiles[v].value < tiles[v].layers &&
          !(level >= 6 && tiles[v].value === 1 && tiles.some((t) => t.layers === 2 && !t.value)) &&
          v !== pos)
      )
        return first[v];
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
    age += dt;
    clock += dt;
    grace -= dt;
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (board === boards) c.finish(true);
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
    if (runes && !spell && c.progress < c.goal && left > 1 && (delay -= dt) <= 0) reveal();
    if (freeze > 0) {
      freeze = Math.max(0, freeze - dt);
      nextBall += dt;
      nextHunter += dt;
      return;
    }
    if (clock >= pair) {
      pair = Infinity;
      for (let i = 0; i < 2; i++)
        enemies.push({ pos: i + 1, dest: i + 1, step: 0, period: 1.45, ball: true, role: twins[i], gone: false });
      if (runes) c.say(twins[chosen]);
    }
    if (clock >= cross) {
      cross = clock + 11;
      const j = index(rows - 2, 0);
      enemies.push({ pos: j, dest: j, step: 0, period: 0.84, ball: true, role: T.sideHop, gone: false });
    }
    if (clock >= nextBall) {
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
        if (runes)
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
          c.sfx("good");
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
    for (const sign of [-1, 1]) {
      g.fillStyle = gold ? (sign < 0 ? "#c06524" : "#7e3c2c") : sign < 0 ? "#176582" : "#173854";
      g.beginPath();
      g.moveTo(X, Y + h);
      g.lineTo(X + b * sign, Y);
      g.lineTo(X + b * sign, Y + 40);
      g.lineTo(X, Y + h + 40);
      g.fill();
    }
    g.fillStyle = gold ? "#ffce57" : p.value ? "#87eaf2" : "#32b198";
    g.beginPath();
    g.moveTo(X, Y - h);
    g.lineTo(X + b, Y);
    g.lineTo(X, Y + h);
    g.lineTo(X - b, Y);
    g.fill();
    g.strokeStyle = gold ? "#fff3a9" : "#94ffe1";
    g.lineWidth = 3;
    g.stroke();
    if (!gold) label(g, p.layers - p.value === 2 ? "••" : "•", X, Y, 27, "#135168");
    if (p.fragile) label(g, T.jumpAgain, X, Y + h + 16, 16, "#ffc6bd");
  }
  function paint(g: G) {
    const sky = g.createLinearGradient(0, 180, 0, 1000);
    sky.addColorStop(0, "#24355e");
    sky.addColorStop(1, "#151125");
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 110; i++) oval(g, (i * 223) % 720, 240 + ((i * 173 + age * 6) % 650), 1.7, 1.7, "#abfff499");
    for (const p of tiles) tile(g, p);
    if (spell)
      for (let i = 0; i < spell.options.length; i++) {
        const p = tiles[marks[i]];
        const X = clamp(p.x, 92, 628);
        const Y = p.y + (marks[i] === at ? 34 : -8);
        oval(g, X, Y, 43, 40, "#513e88");
        c.item(g, spell.options[i], spell.mode, X, Y, spell.mode === "w2p" ? 68 : 74, {
          hl: +(c.hintOn && spell.target === spell.options[i]),
        });
        if (at === marks[i]) ring(g, X, Y, 46 + Math.sin(age * 6) * 4, "#fff584");
      }
    if (nextBall - clock < 1.25) ring(g, 360, 331, 40, "#ff5854", 1 - (nextBall - clock) / 1.25);
    if (nextHunter - clock < 1.25)
      ring(g, tiles[tiles.length - 1].x, 785, 40, "#b478ff", 1 - (nextHunter - clock) / 1.25);
    for (const p of lifts)
      if (p.y) {
        oval(g, p.x, p.y, 47, 24, "#9461dc");
        oval(g, p.x, p.y - 9, 47, 22, "#c991ff");
        label(g, "arriba", p.x, p.y - 10, 19);
      }
    for (const e of enemies) {
      const a = tiles[e.pos],
        b = tiles[e.dest],
        u = e.step;
      const X = a.x + (b.x - a.x) * u,
        Y = a.y + (b.y - a.y) * u - 24 - 43 * Math.sin(u * Math.PI);
      if (e.ball) {
        oval(
          g,
          X,
          Y,
          24,
          24,
          e.role && twins.includes(e.role) ? "#138849" : e.role === "hatch" ? "#9056dd" : "#e34851",
        );
        if (e.role && e.role !== "hatch") label(g, e.role === T.starJade ? "⭐" : e.role, X, Y - 19, 18);
        oval(g, X - 7, Y - 7, 9, 8, "#ffc596");
      } else {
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
    if (grace > 0 || shield > 0) ring(g, X, Y - 30, 44, "#c2fcff88");
    runner(g, X, Y, age, "#ef6044");
    slab(g, 0, 172, 720, 66, "#10142b", 0);
    label(g, "◆ " + board + " / " + boards, 109, 205, 26, "#8affdc");
    label(g, "▰ " + lit + " / " + tiles.length, 375, 205, 29, "#ffdc65");
    label(
      g,
      (chosen ? "derecha" : "izquierda") + " · " + twins[chosen] + (level >= 6 ? " · " + T.greenGold : ""),
      360,
      259,
      19,
    );
    label(g, "↗ " + moves, 606, 205);
    for (let i = 0; i < 4; i++) {
      glass(g, 11 + i * 179, 890, 161, 98, "#2b3655", 20);
      label(g, icons[i], 91 + i * 179, 937, 55, tiles[at].links[i] < 0 ? "#dd9ea3" : "#9affde");
    }
    if (freeze > 0) {
      slab(g, 0, 222, (720 * freeze) / 5.5, 11, "#76ffff");
      label(g, "❄", 562, 202, 26, "#8effff");
    }
    if (clear || age < 2.1) {
      slab(g, 100, 446, 520, 76, "#102039ee", 17);
      label(g, clear ? "✦  ALL GOLD  ✦" : "TURN EVERY STONE GOLD", 360, 483, 31, "#ffea89");
    }
  }
  function pilot() {
    if (jump || clear || fall || clock < 1.5) return;
    if (spell) {
      const goal = marks[spell.options.indexOf(spell.target)];
      if (at === goal) {
        cast();
        return;
      }
      const route = next(at, goal, true);
      if (route >= 0) {
        launch(route);
        return;
      }
    }
    const dest = next(at, -1, true);
    if (dest >= 0) launch(dest);
    else {
      const alt = tiles[at].links.find((i) => i >= 0 && !enemies.some((e) => i === e.pos || i === e.dest));
      if (alt !== undefined) launch(alt);
      else {
        const escape = tiles[at].links.find((i) => i >= 0);
        if (escape !== undefined) launch(escape);
      }
    }
  }
  onSurge(c, () => { freeze=5.5; shield=1; });
  return {
    update: tick,
    draw: paint,
    down: tap,
    act: cast,
    dir(d: string) {
      move(["left", "up", "down", "right"].indexOf(d));
    },
    solve: pilot,
    dbg: () => ({ gapText: left+" tiles left",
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
