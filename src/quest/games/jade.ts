import { S } from "../store";
import { chimeBus } from "./radio";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { glass, line, slab, oval, runner, ring, retain, type G } from "./field";
import { clamp } from "../draw";
import {
  jadeIndex as index,
  jadeRelief,
  jadeRoute,
  jadeSeams,
} from "./jadeRoutes";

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
  sign?: string;
  sidestep?: number;
  ice?: number;
  diving?: boolean;
  windup?: number;
  spoken?: boolean;
};
const icons = ["↖", "↗", "↙", "↘"];
function label(
  g: G,
  str: string,
  x: number,
  y: number,
  size = 27,
  col = "#fff",
  width = 660,
) {
  g.fillStyle = col;
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(str, x, y, width);
}
export function jade(c: GameCtx, runes = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    boards = 2 + Number(level >= 7),
    route = jadeRoute(level);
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
    chosen = 0,
    swap = 0;
  const twins: string[] = [T.cleanJade, T.dirtyJade];
  const totals = [T.noneJade, T.oneJade, T.twoJade],
    signs = [T.escapeLeft, T.escapeRight],
    sides = [-1, 1];
  let quota = 0,
    goldPhase = false,
    remaining = 0,
    dividend = 0,
    priority = false,
    thaw = 0,
    chasers = 0,
    rescued = 0,
    starred = 0,
    turn = 1,
    fallHunter = 0,
    edge = 0,
    rideSide = 0,
    announcement = 0,
    discCall = false,
    preview = false,
    pairActive = false,
    doubleCatch = 0,
    hopCount = 0,
    paidCorners = 0,
    vaults = 0,
    vault = false,
    stageStart = 0,
    relief: HTMLCanvasElement | undefined,
    seams: ReturnType<typeof jadeSeams>,
    runePowered = false,
    perkFlash = 0,
    steady = 0,
    deflect = false;
  const openings = new Float32Array(2);
  function openRunePaths() {
    if (runePowered) return;
    runePowered = true;
    for (const seam of seams) {
      if (!seam.reopens) continue;
      const a = tiles[seam.from],
        b = tiles[seam.to];
      a.links[seam.slot] = seam.to;
      b.links[seam.back] = seam.from;
      c.fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, route.edge, 16);
    }
  }
  function reveal() {
    spell = c.round(2);
    announcement = clock + 1.7;
    const row = 2 + ((casts + board) % (rows - 2));
    marks = [index(row, 0), index(row, row)];
    if (marks.includes(at))
      marks = [index(rows - 1, 1), index(rows - 1, rows - 2)];
  }
  function cast() {
    if (!spell || jump || fall || clear || c.over) return;
    const i = marks.indexOf(at);
    if (i < 0 || !spell.options[i]) return;
    const w = spell.target,
      ok = spell.options[i] === w,
      p = tiles[at];
    c.answer(ok, p.x, p.y, w);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      const firstRune = !runePowered;
      const reward = route.reward;
      freeze = 5.5 + (firstRune ? (reward.ice ?? 0) : 0);
      shield = firstRune ? 1 + (reward.cover ?? 0) : Math.max(1, shield);
      if (firstRune) {
        openRunePaths();
        perkFlash = 2.2;
        steady = reward.steady ?? 0;
        deflect = !!reward.dismissBall;
        c.extraCoins += reward.coins ?? 0;
        if (reward.restoreDisc) {
          const spent = lifts.findIndex((lift) => !lift.y);
          if (spent < 0) c.extraCoins++;
          else lifts[spent].y = openings[spent];
        }
        if (reward.respite) {
          nextBall = Math.max(nextBall, clock + reward.respite);
          nextHunter = Math.max(nextHunter, clock + reward.respite);
        }
      }
      c.fx.burst(p.x, p.y, route.edge, firstRune ? 74 : 38);
      c.fx.popup(p.x, p.y, "❄ +" + freeze + " s", "#afffff");
      grace = Math.max(grace, 1);
    } else {
      clean = false;
      streak = 0;
      freeze = 0;
      // Keep the correction and its return route clear before another
      // spoken interception. The missed rune already consumed a life.
      grace = 2.7;
      if (!preview) pair = Math.max(pair, clock + 5.55);
      nextBall = Math.max(clock + 3.1, nextBall);
      shield = 0;
    }
    spell = undefined;
    delay = ok ? 4.8 : 1.7;
    casts++;
    complete();
  }
  function setup() {
    spell = undefined;
    freeze = 0;
    board++;
    chosen = (level + board) % 2;
    // Separate the disc direction from the word on the moving creature.
    swap = (Math.floor((level - 1) / 2) + board - 1) % 2;
    quota = runes ? Math.ceil((board * c.goal) / boards) : 0;
    stageStart = age;
    delay = level >= 6 ? 3 : 2.4;
    discCall = level >= 6;
    preview = pairActive = false;
    announcement = 1.5;
    goldPhase = level < 6;
    priority = true;
    turn = chosen ? 1 : -1;
    thaw = 0;
    fallHunter = 0;
    dividend = 0;
    paidCorners = 0;
    pair = 5.8;
    cross = 9.4;
    balls = streak = 0;
    clean = true;
    if (runes)
      c.say(level >= 6 ? T.greenGold : chosen ? T.escapeRight : T.escapeLeft);
    shield = 1;
    clock = 0;
    at = to = 0;
    grace = 4.4;
    // Keep the first twin landing clear of the red ball on both paths.
    nextBall = 6.85;
    nextHunter = 1.65;
    serial = 0;
    rows = level >= 4 || board === 2 ? 6 : 5;
    scale = 672 / rows;
    relief = jadeRelief(route, level, board);
    seams = jadeSeams(route, rows, board);
    runePowered = deflect = false;
    perkFlash = steady = 0;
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
          (level >= 2 && (k * 2 + r + level + board) % 5 === 0) ||
          (level >= 6 && (k + r) % 3 === 0)
            ? 2
            : 1;
        const fragile =
          level >= 3 && r > 0 && r < rows - 1 && (r + k + board) % 4 === 0;
        const shift = route.centers[r] * (board === 2 ? -1 : 1);
        const pitch = scale * route.spreads[r];
        const x = 360 + shift + (k - r / 2) * pitch;
        const y =
          360 +
          r * (425 / (rows - 1)) +
          (r > 1 ? (k - r / 2) * (((level + board) % 3) - 1) * 7 : 0);
        tiles.push({
          r,
          k,
          x,
          y,
          layers,
          value: 0,
          fragile,
          links,
        });
      }
    for (const seam of seams) {
      tiles[seam.from].links[seam.slot] = -1;
      tiles[seam.to].links[seam.back] = -1;
    }
    const row = rows - 3;
    for (let side = 0; side < 2; side++) {
      const edge = tiles[index(row, side ? row : 0)];
      openings[side] = edge.y;
      lifts.push({
        x: clamp(edge.x + (side ? 1 : -1) * 95, 53, 667),
        y: openings[side],
      });
    }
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
  // The bottom corners have only one exit. A stationary serpent on
  // that exit dives into the vacated corner under a counter-jump.
  function cornerHunter() {
    const p = tiles[at];
    if (jump || freeze || p.r !== rows - 1 || (p.k !== 0 && p.k !== p.r))
      return;
    const exit = p.links[p.k === 0 ? 1 : 0];
    for (const e of enemies)
      if (
        !e.gone &&
        !e.ball &&
        !e.step &&
        e.pos === exit &&
        (e.last === moves || (e.dest === at && e.windup))
      )
        return e;
  }
  function launch(dest: number, lift = false) {
    if (jump || clear || fall || c.over) return;
    const snake = cornerHunter();
    vault = !!snake && snake.pos === dest;
    if (snake && vault) {
      snake.diving = true;
      snake.windup = 0;
      snake.dest = at;
      snake.step = 0.001;
      snake.sign = T.jetDown;
      vaults++;
      grace = Math.max(grace, 0.85);
      const bit = tiles[at].k ? 2 : 1;
      if (!(paidCorners & bit)) {
        paidCorners |= bit;
        c.extraCoins++;
        c.fx.popup(tiles[at].x, tiles[at].y - 60, "+1", "#ffda65");
      }
      c.fx.burst(tiles[at].x, tiles[at].y, "#7dfff8", 28);
      hiss();
    }
    ride = lift;
    to = dest;
    jump = 0.001;
    moves++;
    c.sfx(lift ? "flip" : "jump");
  }
  function sealed(slot: number) {
    if (runePowered) return -1;
    for (const seam of seams) {
      if (!seam.reopens) continue;
      if (seam.from === at && seam.slot === slot) return seam.to;
      if (seam.to === at && seam.back === slot) return seam.from;
    }
    return -1;
  }
  function move(i: number) {
    if (i < 0 || jump || clear || fall) return;
    const p = tiles[at];
    if (p.links[i] < 0) {
      const guarded = sealed(i);
      if (guarded >= 0) {
        const q = tiles[guarded];
        c.fx.popup((p.x + q.x) / 2, (p.y + q.y) / 2 - 40, "◆", route.edge);
        c.sfx("tick");
        return;
      }
      const side = p.k === 0 ? 0 : 1;
      if (p.r === rows - 3 && lifts[side].y && i === side) {
        rideSide = side;
        if (chosen === side) {
          shield = 1;
          c.fx.popup(p.x, p.y, "+ ◈", "#7fffff");
        }
        for (const e of enemies) {
          if (
            e.ball ||
            e.gone ||
            (e.step && e.dest !== at) ||
            (!tiles[e.pos].links.includes(at) && e.dest !== at)
          )
            continue;
          e.gone = true;
          edge = side;
          fallHunter = 1;
          rescued++;
          nextHunter = clock + 8;
          c.extraCoins += 6;
          c.fx.popup(p.x, p.y - 60, "+6", "#ffda65");
          c.fx.burst(lifts[side].x, lifts[side].y, "#ffaa54", 36);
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
    if (
      spell &&
      marks.includes(at) &&
      p.y < 881 &&
      (Math.hypot(p.x - tiles[at].x, p.y - tiles[at].y) < 46 ||
        Math.hypot(p.x - clamp(tiles[at].x, 92, 628), p.y - tiles[at].y - 34) <
          51)
    ) {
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
    else {
      for (let slot = 0; slot < 4; slot++) {
        const i = sealed(slot);
        if (i >= 0 && Math.hypot(tiles[i].x - p.x, tiles[i].y - p.y) < 45) {
          move(slot);
          return;
        }
      }
    }
  }
  function arrive() {
    vault = false;
    at = to;
    jump = 0;
    const p = tiles[at];
    if (ride) {
      grace = 2.8;
      retain(enemies, (e) => !e.gone);
      ride = false;
    }
    if (!left) {
      complete();
      return;
    }
    if (!goldPhase && p.layers === 2 && p.value === 1) {
      p.value = 0;
      c.fx.popup(p.x, p.y, T.greenGold, "#fff");
      streak = 0;
    } else if (p.value < p.layers) {
      if (++streak % 8 === 0) {
        shield = 1;
        c.fx.popup(p.x, p.y - 48, "8 × ◈", "#a4ffff");
      }
      p.value++;
      c.fx.burst(p.x, p.y, "#ffe486", 6);
      c.sfx("tick");
    } else if (p.fragile && steady <= 0) {
      p.value = 0;
      streak = 0;
    }
    count();
    if (!goldPhase && !tiles.some((t) => t.layers === 2 && !t.value)) {
      goldPhase = true;
      c.fx.burst(360, 450, "#ffce57", 32);
      c.fx.popup(360, 401, "◆ ORO", "#ffda65");
    }
    complete();
  }
  function complete() {
    if (clear || left || c.progress < quota || c.over) return;
    remaining = Number(!!lifts[0].y) + Number(!!lifts[1].y);
    dividend = remaining + (remaining === 2 ? 4 : 0) + (clean ? 2 : 0);
    c.extraCoins += dividend;
    if (runes) c.say(totals[remaining]);
    clear = 2.15;
    c.fx.burst(360, 505, "#ffdc61", 56);
    c.sfx("good");
  }
  function lose() {
    const p = tiles[at];
    clean = false;
    streak = 0;
    if (shield > 0 && !fall) {
      shield--;
      c.fx.burst(p.x, p.y, "#a5fff1", 10);
    } else {
      c.fx.burst(p.x, p.y, "#ff4d47", 38);
      c.hurt(p.x, p.y);
    }
    at = to = 0;
    grace = 3;
    vault = false;
    fall = jump = 0;
    enemies.length = 0;
    if (priority && pairActive && pair === Infinity) {
      pair = clock + 3;
      preview = false;
    }
    pairActive = false;
    nextHunter = clock + 4;
    if (spell) c.say(spell.target.es);
    nextBall = clock + 3;
  }
  const queue: number[] = [],
    first = new Int16Array(21);
  function dangerous(e: Hunter) {
    return (
      !e.gone &&
      !e.ice &&
      e.role !== T.starJade &&
      !(e.role === twins[chosen] && priority)
    );
  }
  function next(pos: number, goal: number, avoid = false) {
    const q = queue;
    q.length = 0;
    q.push(pos);
    first.fill(-1);
    first[pos] = pos;
    for (let j = 0; j < q.length; j++) {
      const v = q[j];
      if (
        goal === v ||
        (goal < 0 &&
          tiles[v].value < tiles[v].layers &&
          !(!goldPhase && tiles[v].value === 1) &&
          v !== pos)
      )
        return first[v];
      for (const i of tiles[v].links) {
        if (i < 0 || first[i] !== -1) continue;
        if (avoid && i === 0 && Math.min(nextBall, nextHunter) - clock < 1.2)
          continue;
        if (avoid && preview && i === 1 + ((1 - chosen) ^ swap)) continue;
        if (
          avoid &&
          freeze < 0.65 &&
          enemies.some((e) => dangerous(e) && (i === e.pos || i === e.dest))
        )
          continue;
        first[i] = j === 0 ? i : first[v];
        q.push(i);
      }
    }
    return -1;
  }
  // Reuse one filtered noise source for the coiling sound. The recording
  // and this effect share the audio context unlocked by the player.
  let breath: AudioBufferSourceNode | undefined,
    breathGain: GainNode | undefined;
  function hiss() {
    if (typeof window === "undefined" || S().muted) return;
    const ac = chimeBus();
    if (!ac) return;
    if (!breath) {
      const buffer = ac.createBuffer(
        1,
        Math.ceil(ac.sampleRate * 0.36),
        ac.sampleRate,
      );
      const data = buffer.getChannelData(0);
      let state = 3458;
      for (let i = 0; i < data.length; i++) {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        data[i] = state / 2147483648 - 1;
      }
      breath = ac.createBufferSource();
      breath.buffer = buffer;
      breath.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 4200;
      filter.Q.value = 2;
      breathGain = ac.createGain();
      breathGain.gain.value = 0;
      breath.connect(filter).connect(breathGain).connect(ac.destination);
      breath.start();
    }
    const a = breathGain!.gain,
      t = ac.currentTime;
    a.cancelScheduledValues(t);
    a.setValueAtTime(0, t);
    a.linearRampToValueAtTime(0.09, t + 0.045);
    a.linearRampToValueAtTime(0, t + 0.29);
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    perkFlash -= dt;
    age += dt;
    fallHunter = Math.max(0, fallHunter - dt);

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
    if (discCall && clock >= 1.48) {
      discCall = false;
      if (runes) c.say(signs[chosen]);
    }
    if (runes && !spell && c.progress < quota && (delay -= dt) <= 0) reveal();
    if (freeze > 0) {
      freeze = Math.max(0, freeze - dt);
      if (freeze === 0) grace = Math.max(grace, 0.85);
      nextBall += dt;
      nextHunter += dt;
      pair += dt;
      cross += dt;
      return;
    }
    steady = Math.max(0, steady - dt);
    thaw = Math.max(0, thaw - dt);
    if (!preview && pair - clock <= 1.55 && clock >= announcement) {
      preview = true;
      pair = Math.max(pair, clock + 1.5);
      if (runes) c.say(twins[chosen]);
      announcement = clock + 1.3;
    }
    if (preview && clock >= pair) {
      preview = false;
      pairActive = true;
      pair = Infinity;
      priority = true;
      for (let i = 0; i < 2; i++)
        enemies.push({
          pos: i + 1,
          dest: i + 1,
          step: 0,
          period: 1.45,
          ball: true,
          role: twins[i ^ swap],
          gone: false,
        });
    }
    if (clock >= cross) {
      cross = clock + 11;
      const row = rows - 2 - (level >= 5 ? (board + turn + 2) % 2 : 0);
      const j = index(row, turn === 1 ? 0 : row);
      enemies.push({
        pos: j,
        dest: j,
        step: 0,
        period: 1.02 - level * 0.022,
        ball: true,
        role: T.sideHop,
        gone: false,
        sidestep: turn,
      });
      turn = -turn;
      if (runes && clock >= announcement) {
        c.say(T.sideHop);
        announcement = clock + 1.35;
      }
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
      if (balls % 3 === 0 && runes) {
        c.say(T.starJade);
        announcement = clock + 1.5;
      }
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
      if (e.gone) continue;
      if (e.ice) {
        e.ice = Math.max(0, e.ice - dt);
        if (!jump && !ride && e.pos === at) {
          e.gone = true;
          thaw = 0;
          doubleCatch++;
          c.extraCoins += 2;
          shield = 1;
          c.sfx("good");
          const p = tiles[at];
          c.fx.burst(p.x, p.y, "#79fbff", 42);
          c.fx.popup(p.x, p.y - 55, "+2  ◈", "#7bffff");
        }
        continue;
      }
      if (!e.ball && !e.step) {
        if (e.last === moves) {
          if (!ride && !jump && e.pos === at && grace <= 0) {
            lose();
            return;
          }
          continue;
        }
        if (!e.sign) {
          e.dest = next(e.pos, jump ? to : at);
          if (e.dest < 0 || e.dest === e.pos) {
            if (e.pos === at && !jump && !ride && grace <= 0) {
              lose();
              return;
            }
            e.last = (e.last ?? moves - 1) + 1;
            continue;
          }
          const a = tiles[e.pos],
            b = tiles[e.dest];
          e.sign =
            b.r > a.r ? T.jetDown : b.x > a.x ? T.escapeRight : T.escapeLeft;
          e.windup = (0.64 - 0.017 * level) * Math.max(1, c.speed);
          e.spoken = false;
          hiss();
        }
        if (runes && !e.spoken && clock >= announcement && e.windup! > 0.24) {
          c.say(e.sign);
          e.spoken = true;
          announcement = clock + 0.95;
        }
        e.windup = Math.max(0, (e.windup ?? 0) - dt);
        if (e.windup > 0) {
          if (e.pos === at && !jump && !ride && grace <= 0) {
            lose();
            return;
          }
          continue;
        }
      }
      e.step += dt / (e.diving ? (level <= 2 ? 0.43 : 0.35) : e.period);
      if (e.step >= 1) {
        e.pos = e.dest;
        e.step = 0;
        const a = tiles[e.pos];
        if (e.ball) {
          if (
            left &&
            e.role &&
            twins.includes(e.role) &&
            a.value === a.layers
          ) {
            a.value--;
            c.fx.burst(a.x, a.y, "#ff975a", 10);
            count();
          }
          if (e.role === T.sideHop) {
            if (a.k === (e.sidestep === 1 ? a.r : 0)) e.gone = true;
            else e.dest = e.pos + e.sidestep!;
            continue;
          }
          if (a.r === rows - 1) {
            if (e.role === "hatch") {
              e.ball = false;
              e.role = undefined;
              e.period = 0.34 - level * 0.008;
              chasers++;
              c.fx.burst(a.x, a.y, "#d482ff", 18);
              e.last = moves;
              continue;
            }
            e.gone = true;
            continue;
          }
          const turn = (serial++ + level + board + a.k) % 2;
          const dest =
            a.links[2 + turn] >= 0 ? a.links[2 + turn] : a.links[3 - turn];
          if (dest < 0) {
            e.gone = true;
            continue;
          }
          e.dest = dest;
        } else {
          e.last = (e.last ?? moves - 1) + 1;
          e.sign = undefined;
          e.diving = false;
          hopCount++;
        }
      }
      if (e.step > 0.28 && e.step < 0.72 && e.pos !== e.dest) continue;
      const location = e.step < 0.5 ? e.pos : e.dest;
      if (
        grace <= 0 &&
        !ride &&
        (jump < 0.1 || jump > 0.88) &&
        location === (jump > 0.88 ? to : at)
      ) {
        if (e.role && (twins.includes(e.role) || e.role === T.starJade)) {
          const p = tiles[location];
          if (e.role === T.starJade) {
            starred++;
            shield = 1;
            c.extraCoins += 2;
            c.fx.popup(p.x, p.y, "★ +2", "#ffde68");
          } else if (priority && e.role === twins[chosen]) {
            priority = false;
            thaw = 4;
            c.extraCoins += 3;
            for (const other of enemies)
              if (other !== e && other.role && twins.includes(other.role)) {
                if (other.step >= 0.5) other.pos = other.dest;
                other.step = 0;
                other.ice = 4;
              }
            c.fx.popup(p.x, p.y, "❄ +3", "#7bffff");
          } else if (priority) {
            swap ^= 1;
            pair = clock + 2.4;
            shield = 0;
            lose();
            return;
          } else c.extraCoins++;
          e.gone = true;
          c.fx.burst(p.x, p.y, "#99fff4", 25);
          c.sfx("good");
          continue;
        }
        if (deflect && e.ball && !e.role) {
          e.gone = true;
          deflect = false;
          c.fx.burst(tiles[location].x, tiles[location].y, route.edge, 38);
          c.sfx("flip");
          continue;
        }
        lose();
        return;
      }
    }
    retain(enemies, (e) => !e.gone);
    if (
      priority &&
      pairActive &&
      pair === Infinity &&
      !enemies.some((e) => e.role === twins[chosen])
    ) {
      retain(enemies, (e) => !e.role || !twins.includes(e.role));
      pairActive = false;
      pair = clock + 5.2;
    }
  }
  function tile(g: G, p: Tile) {
    const X = p.x,
      Y = p.y,
      b = scale * route.spreads[p.r] * 0.465,
      h = scale * 0.26;
    const gold = p.value === p.layers;
    for (const sign of sides) {
      g.fillStyle = gold
        ? sign < 0
          ? "#c06524"
          : "#7e3c2c"
        : sign < 0
          ? route.rock
          : "#173047";
      g.beginPath();
      g.moveTo(X, Y + h);
      g.lineTo(X + b * sign, Y);
      g.lineTo(X + b * sign, Y + 40);
      g.lineTo(X, Y + h + 40);
      g.fill();
    }
    g.fillStyle = gold ? "#ffce57" : p.value ? "#87eaf2" : route.stone;
    g.beginPath();
    g.moveTo(X, Y - h);
    g.lineTo(X + b, Y);
    g.lineTo(X, Y + h);
    g.lineTo(X - b, Y);
    g.fill();
    g.strokeStyle = gold ? "#fff3a9" : route.edge;
    g.lineWidth = 3;
    g.stroke();
    if (!gold)
      label(g, p.layers - p.value === 2 ? "••" : "•", X, Y, 27, "#135168");
    if (p.fragile)
      label(
        g,
        steady > 0 ? "◆" : T.jumpAgain,
        X,
        Y + h + 16,
        16,
        steady > 0 ? route.edge : "#ffc6bd",
      );
  }
  function serpent(g: G, x: number, y: number, spin: number) {
    g.save();
    g.translate(x, y);
    g.rotate(spin * 10);
    for (let i = 5; i > 0; i--) {
      const k = Math.sin(age * 8 + i) * i * 3;
      oval(g, k, 14 + i * 2, 22 - i * 2, 10, i % 2 ? "#6c39b2" : "#ad68ec");
    }
    oval(g, 0, -7, 27, 21, "#642ea0");
    oval(g, 0, -12, 26, 17, "#c083ff");
    for (const j of sides) {
      oval(g, j * 10, -13, 7, 9, "#ffe8ae");
      oval(g, j * 10, -13, 2, 7, "#211531");
    }
    line(g, 0, 4, Math.sin(age * 16) * 4, 16, "#ff739c", 4);
    g.restore();
  }
  const highlights = [{ hl: 0 }, { hl: 1 }];
  function paint(g: G) {
    g.fillStyle = "#151125";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    if (relief) g.drawImage(relief, 0, 282);
    for (let i = 0; i < 110; i++)
      oval(
        g,
        (i * 223) % 720,
        240 + ((i * 173 + age * 6) % 650),
        1.7,
        1.7,
        "#abfff499",
      );
    for (const p of tiles) {
      for (let slot = 2; slot < 4; slot++) {
        const dest = p.links[slot];
        if (dest < 0) continue;
        const q = tiles[dest];
        line(g, p.x, p.y + 12, q.x, q.y - 10, "#081326", 13);
        line(g, p.x, p.y + 12, q.x, q.y - 10, route.edge, 4);
      }
    }
    for (const p of tiles) tile(g, p);
    for (const seam of seams) {
      const a = tiles[seam.from],
        b = tiles[seam.to];
      const x = (a.x + b.x) / 2,
        y = (a.y + b.y) / 2;
      if (a.links[seam.slot] === seam.to) ring(g, x, y, 11, route.edge);
      else
        label(
          g,
          seam.reopens ? "◆" : "×",
          x,
          y,
          27,
          seam.reopens ? "#aff8ff" : "#ffad9e",
        );
    }
    if (spell)
      for (let i = 0; i < spell.options.length; i++) {
        const p = tiles[marks[i]];
        const X = clamp(p.x, 92, 628);
        const Y = p.y + (marks[i] === at ? 34 : -8);
        oval(g, X, Y, 43, 40, "#513e88");
        c.item(
          g,
          spell.options[i],
          spell.mode,
          X,
          Y,
          spell.mode === "w2p" ? 68 : 74,
          highlights[+(c.hintOn && spell.target === spell.options[i])],
        );
        if (at === marks[i])
          ring(g, X, Y, 46 + Math.sin(age * 6) * 4, "#fff584");
      }
    if (freeze > 0) {
      const pulse = 0.5 + Math.sin(age * 7) * 0.16;
      g.save();
      g.globalAlpha = pulse;
      for (const e of enemies) {
        if (e.gone) continue;
        const a = tiles[e.pos],
          b = tiles[e.dest],
          u = e.step;
        ring(
          g,
          a.x + (b.x - a.x) * u,
          a.y +
            (b.y - a.y) * u +
            (e.sidestep ? 36 : -24 - 43 * Math.sin(u * Math.PI)),
          36,
          "#92feff",
          freeze / 5.5,
        );
      }
      g.restore();
    }
    if (preview) {
      for (let i = 0; i < 2; i++) {
        const p = tiles[i + 1];
        ring(
          g,
          p.x,
          p.y,
          34 + 7 * Math.sin(age * 10),
          "#92ffd4",
          Math.min(1, Math.max(0, pair - clock) / 1.55),
        );
        slab(g, p.x - 46, p.y - 60, 92, 28, "#063833", 9);
        label(g, twins[i ^ swap], p.x, p.y - 46, 20);
      }
    }
    if (nextBall - clock < 1.25)
      ring(
        g,
        tiles[0].x,
        tiles[0].y,
        41,
        (balls + 1) % 3 ? "#ff6454" : "#fff493",
        1 - (nextBall - clock) / 1.25,
      );
    if (nextHunter - clock < 1.25)
      ring(
        g,
        tiles[0].x,
        tiles[0].y,
        50,
        "#c399ff",
        1 - (nextHunter - clock) / 1.25,
      );
    for (let i = 0; i < 2; i++) {
      const p = lifts[i];
      if (!p.y) continue;
      const y = p.y + 5 * Math.sin(age * 4 + i);
      oval(g, p.x, y + 7, 48, 21, "#502573");
      oval(g, p.x, y, 48, 22, chosen === i ? "#84fff0" : "#d9b6ff");
      oval(g, p.x, y - 2, 43, 16, "#7134b1");
      label(g, "arriba", p.x, y - 3, 20);
      if (chosen === i) label(g, "◈", p.x, y - 36, 25, "#98fff4");
    }
    if (fallHunter > 0) {
      const x = lifts[edge].x,
        y = tiles[index(rows - 3, 0)].y + (1 - fallHunter) ** 2 * 540;
      serpent(g, x, y, 1 - fallHunter);
    }
    for (const e of enemies) {
      if (e.gone) continue;
      const a = tiles[e.pos],
        b = tiles[e.dest],
        u = e.step;
      const X = a.x + (b.x - a.x) * u,
        base = a.y + (b.y - a.y) * u,
        Y = base - 24 + (e.diving ? 32 : -43) * Math.sin(u * Math.PI);
      if (e.sidestep) {
        const h = base + 36 - 17 * Math.sin(u * Math.PI);
        const dir = e.sidestep;
        for (const j of sides) {
          line(
            g,
            X + j * 11,
            h,
            X + j * 24,
            h - 14 + j * 6 * Math.sin(age * 17),
            "#ffa767",
            6,
          );
          oval(
            g,
            X + j * 24,
            h - 14 + j * 6 * Math.sin(age * 17),
            5,
            5,
            "#ffe2a6",
          );
        }
        oval(g, X, h, 22, 18, "#8d2147");
        oval(g, X, h - 6, 21, 14, "#ff7048");
        label(g, dir > 0 ? "➜" : "⬅", X, h - 5, 24);
        slab(g, X - 47, base - 45, 94, 26, "#662037", 8);
        label(g, T.sideHop, X, base - 32, 18);
        if (a !== b) line(g, X + dir * 28, h, b.x, base + 36, "#ff7947", 3);
      } else if (!e.ball) {
        if (e.sign) {
          if (e.windup) {
            oval(g, b.x, b.y, 44, 23, "#ff475275");
            ring(g, b.x, b.y, 41 + Math.sin(16 * age) * 5, "#ffbe4a");
          }
          ring(g, b.x, b.y, 35, "#ff6982", 1 - u);
          line(g, X, base - 10, b.x, b.y, "#fa97ab", 3);
          const cx = clamp(X, 68, 652);
          slab(g, cx - 62, Y - 77, 124, 28, "#3e215f", 8);
          label(g, e.sign, cx, Y - 63, 19);
        }
        serpent(g, X, Y + (e.windup ? 6 * Math.sin(29 * age) : 0), 0);
      } else if (e.role && twins.includes(e.role)) {
        const tint = e.ice ? "#93e8ff" : "#51d192";
        oval(g, X, Y + 5, 26, 24, "#074142");
        oval(g, X, Y - 4, 24, 21, tint);
        for (const j of sides) {
          line(g, X + j * 11, Y - 15, X + j * 24, Y - 29, tint, 7);
          oval(g, X + j * 9, Y - 6, 6, 9, "#152a38");
          oval(g, X + j * 9, Y - 9, 2, 3, "white");
        }
        if (e.ice) {
          ring(g, X, Y, 34, "#7efaff", e.ice / 4);
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3 + age * 1.5;
            line(
              g,
              X + 29 * Math.cos(a),
              Y + 29 * Math.sin(a),
              X + 40 * Math.cos(a),
              Y + 40 * Math.sin(a),
              "#c6ffff",
              5,
            );
          }
          slab(g, X - 36, Y + 24, 72, 24, "#12384a", 7);
          label(g, "+2 ◈", X, Y + 36, 18, "#9affff");
        }
        slab(g, X - 40, Y - 57, 80, 26, "#062d31", 8);
        label(g, e.role, X, Y - 44, 19);
      } else {
        const hat = e.role === "hatch";
        oval(g, X, base, 20, 7, "#19113666");
        oval(g, X, Y, 24, 24, hat ? "#56258f" : "#9e2037");
        oval(g, X, Y - 5, 22, 19, hat ? "#af62ee" : "#f94e5a");
        oval(g, X - 8, Y - 13, 8, 6, "#fff6d7");
        if (e.role === T.starJade) {
          g.beginPath();
          for (let j = 0; j < 10; j++) {
            const r = j % 2 ? 10 : 22,
              a = (j * 0.2 - 0.5) * Math.PI;
            g.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r);
          }
          g.closePath();
          g.fillStyle = "#ffe552";
          g.fill();
          g.strokeStyle = "#913919";
          g.lineWidth = 2;
          g.stroke();
        }
      }
    }
    const a = tiles[at],
      b = tiles[to],
      X =
        a.x +
        (b.x - a.x) * jump +
        (ride ? (rideSide ? 1 : -1) * 130 * Math.sin(jump * Math.PI) : 0),
      Y =
        a.y +
        (b.y - a.y) * jump -
        (ride ? 163 : vault ? 142 : 76) * Math.sin(Math.PI * jump) +
        fall * fall * 545;
    const trapped = cornerHunter();
    if (trapped) {
      const p = tiles[trapped.pos];
      ring(g, p.x, p.y, 46 + 5 * Math.sin(age * 10), "#88fff1");
      slab(g, p.x - 60, p.y - 95, 120, 37, "#042f42", 12);
      label(g, T.crJump, p.x, p.y - 77, 24, "#88ffda");
    }
    if (ride) {
      oval(g, X, Y + 4, 44, 18, "#a662ee");
      oval(g, X, Y, 39, 11, "#cdfaff");
    }
    if (grace > 0 || shield > 0) ring(g, X, Y - 30, 44, "#c2fcff88");
    if (shield || deflect)
      label(
        g,
        shield > 1 ? "◈◈" : deflect ? "★" : "◈",
        X + 31,
        Y - 58,
        24,
        "#8cffff",
      );
    runner(g, X, Y, age, "#ef6044");
    slab(g, 0, 172, 720, 66, "#10142b", 0);
    label(g, "◆ " + board + " / " + boards, 109, 205, 26, "#8affdc");
    label(g, "▰ " + lit + " / " + tiles.length, 375, 205, 29, "#ffdc65");
    const status = left
      ? (priority
          ? preview || pairActive
            ? twins[chosen] + "   ·   "
            : ""
          : thaw > 0
            ? "❄ " + Math.ceil(thaw) + "   ·   "
            : "✓   ·   ") +
        "◈ " +
        signs[chosen] +
        (level >= 6 ? "   ·   " + (goldPhase ? "ORO" : T.greenGold) : "")
      : "◆ " +
        c.progress +
        " / " +
        quota +
        "   ·   " +
        (spell?.target.es ?? "…");
    slab(g, 46, 239, 628, 36, "#10142bea", 12);
    label(g, status, 360, 257, 22, "#fff5c4", 608);
    slab(g, 99, 846, 522, 34, "#10142bea", 10);
    label(
      g,
      perkFlash > 0 ? route.perk : route.name,
      360,
      863,
      22,
      route.edge,
      488,
    );
    label(g, "↗ " + moves, 606, 205);
    for (let i = 0; i < 4; i++) {
      glass(g, 11 + i * 179, 890, 161, 98, "#2b3655", 20);
      label(
        g,
        icons[i],
        91 + i * 179,
        937,
        55,
        i < 2 &&
          tiles[at].r === rows - 3 &&
          tiles[at].k === (i ? rows - 3 : 0) &&
          lifts[i].y
          ? "#e497ff"
          : tiles[at].links[i] < 0
            ? sealed(i) >= 0
              ? "#91c7ff"
              : "#dd9ea3"
            : "#9affde",
      );
    }
    if (freeze > 0) {
      slab(g, 0, 222, 720 * Math.min(1, freeze / 5.5), 11, "#76ffff");
      label(g, "❄", 562, 202, 26, "#8effff");
    }
    if (clear) {
      slab(g, 67, 407, 586, 180, "#0a1536f7", 24);
      label(g, "✦  ALL GOLD  ✦", 360, 446, 32, "#ffda63");
      label(g, totals[remaining] + "    +" + dividend, 360, 497, 31, "#8fffff");
      label(
        g,
        "◆ " +
          remaining +
          (remaining === 2 ? "   •   +4" : "") +
          (clean ? "   •   ◈ +2" : ""),
        360,
        548,
        24,
      );
      for (let j = 0; j < remaining; j++)
        oval(g, 280 + j * 160, 400 - (2.15 - clear) * 42, 34, 14, "#ba99ff");
    } else if (age - stageStart < 1.45) {
      slab(g, 100, 403, 520, 61, "#102039ee", 17);
      label(
        g,
        "◆ " + board + " / " + boards + "    TURN STONES GOLD",
        360,
        433,
        26,
        "#ffea89",
      );
    }
  }
  function pilot() {
    if (jump || clear || fall || clock < 1.5) return;
    const escape = cornerHunter();
    if (escape) {
      launch(escape.pos);
      return;
    }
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
    if (!left && !spell) return;
    const dest = next(at, -1, true);
    if (dest >= 0) launch(dest);
    else {
      const alt = tiles[at].links.find(
        (i) =>
          i >= 0 &&
          !(i === 0 && Math.min(nextBall, nextHunter) - clock < 1.2) &&
          !(preview && i === 1 + ((1 - chosen) ^ swap)) &&
          !enemies.some((e) => i === e.pos || i === e.dest),
      );
      if (alt !== undefined) launch(alt);
      else {
        // A blocked corner often opens as a wall climber passes. Hold
        // the stone unless a pursuer is already committed to this tile.
        const p = tiles[at];
        if (p.r === rows - 3 && (p.k === 0 || p.k === p.r)) {
          const side = p.k === 0 ? 0 : 1;
          if (lifts[side].y) {
            move(side);
            return;
          }
        }
        if (
          !enemies.some((e) => dangerous(e) && (e.pos === at || e.dest === at))
        )
          return;
        const escape = p.links.find(
          (i) => i >= 0 && !enemies.some((e) => dangerous(e) && e.dest === i),
        );
        if (escape !== undefined) launch(escape);
      }
    }
  }
  onSurge(c, () => {
    freeze = 5.5;
    shield = 1;
  });
  return {
    update: tick,
    destroy() {
      breath?.stop();
      breath?.disconnect();
      breathGain?.disconnect();
    },
    draw: paint,
    down: tap,
    act: cast,
    dir(d: string) {
      move(["left", "up", "down", "right"].indexOf(d));
    },
    solve: pilot,
    sphinxKit: () => ({ armor: shield, discs: Number(!!lifts[0]?.y) + Number(!!lifts[1]?.y) }),
    hint() {
      c.assisted = c.hintOn = true;
      if (spell) c.say(spell.target.es);
    },
    dbg: () => ({
      route: route.name,
      runePowered,
      seams,
      steady,
      deflect,
      gapText: left
        ? left + " tiles left"
        : Math.max(0, quota - c.progress) + " runes left",
      quota,
      chosen,
      swap,
      priority,
      thaw,
      chasers,
      preview,
      pair,
      doubleCatch,
      hopCount,
      vaults,
      vault,
      rescued,
      starred,
      clear,
      remaining,
      dividend,
      shield,
      grace,
      goldPhase,
      ride,
      fallHunter,
      word: spell?.target.es,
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
