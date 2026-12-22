import type { GameCtx, Pt } from "../engine";
import { clamp, person, rr, txt, type Look } from "../draw";
import { T } from "../spoken";
import { secondsUntil } from "./coach";
import { timedCue } from "./radio";
const small = { size: 21, color: "#fff", stroke: "#10162e", sw: 5 };
const gold = { ...small, size: 27, color: "#ffe491" };
export const remixes = ["Ruta", "Tiempo", "Intacto", "Monedas"];

type Mark = { time: number; coins?: number; points?: number };
export type Run = Mark & { x: Float32Array; y: Float32Array; podium?: Mark[] };
function validMark(m: Mark) {
  return (
    m &&
    Number.isFinite(m.time) &&
    m.time > 0 &&
    (m.coins === undefined || Number.isFinite(m.coins)) &&
    (m.points === undefined || Number.isFinite(m.points))
  );
}
function mark({ time, coins, points }: Mark): Mark {
  return { time, coins, points };
}
function compare(k: string, a: Mark, b: Mark) {
  // Monedas is a collection race. Intacto rewards skill points on clean runs.
  const lead = k.endsWith("-3")
    ? (b.coins ?? 0) - (a.coins ?? 0)
    : k.endsWith("-2")
      ? (b.points ?? 0) - (a.points ?? 0)
      : 0;
  return lead || a.time - b.time;
}
export function standings(k: string): Mark[] {
  const ghost = bestRun(k);
  return ghost?.podium?.length ? ghost.podium : ghost ? [mark(ghost)] : [];
}
export function recordText(k: string, m: Mark) {
  if (k.endsWith("-3") && m.coins !== undefined) return m.coins + " ◉";
  if (k.endsWith("-2") && m.points !== undefined) return m.points + " pts";
  return m.time.toFixed(1) + " s";
}

const memory = new Map<string, Run>();
const id = (k: string) => "pal.road.2." + k;
export function bestRun(k: string) {
  const cached = memory.get(k);
  if (cached) return cached;
  try {
    const obj = JSON.parse(localStorage.getItem(id(k)) || "null");
    if (
      obj &&
      validMark(obj) &&
      Array.isArray(obj.y) &&
      Array.isArray(obj.x) &&
      obj.x.length <= 9000 &&
      obj.y.length === obj.x.length
    ) {
      const run: Run = {
        ...mark(obj),
        podium: Array.isArray(obj.podium)
          ? obj.podium.filter(validMark).slice(0, 3).map(mark)
          : undefined,
        x: Float32Array.from(obj.x),
        y: Float32Array.from(obj.y),
      };
      memory.set(k, run);
      return run;
    }
  } catch {
    /* Private browsing can restrict storage. */
  }
}
export function saveRun(k: string, run: Run) {
  if (!validMark(run)) return 0;
  const prev = bestRun(k);
  const entry = mark(run);
  const podium = standings(k)
    .concat(entry)
    .sort((a, b) => compare(k, a, b))
    .slice(0, 3);
  const place = podium.indexOf(entry) + 1;
  if (!place) return 0;
  const leader = prev && place !== 1 ? prev : run;
  const n = Math.min(
    9000,
    leader.x.length,
    leader.y.length,
    Math.ceil(leader.time * 15),
  );
  const saved = {
    ...mark(leader),
    podium,
    x: leader.x.slice(0, n),
    y: leader.y.slice(0, n),
  };
  memory.set(k, saved);
  try {
    localStorage.setItem(
      id(k),
      JSON.stringify({
        ...mark(saved),
        podium,
        x: Array.from(saved.x, Math.round),
        y: Array.from(saved.y, Math.round),
      }),
    );
  } catch {
    /* Keep the in-memory best. */
  }
  return place;
}
export function pilgrimRoad(
  c: GameCtx,
  world: number,
  stage: number,
  skin: Look,
  unlocked: boolean,
  hasHammer: boolean,
) {
  const short = (world + stage) % 2 ? 1 : -1;
  let branch = 0,
    walk = 0,
    clock = 0,
    key = false,
    rock = true,
    patrol = false,
    won = false,
    jump = 0,
    mini = 0,
    hits = 0,
    hit = -1,
    mode = 0,
    auto = false;
  const boards = remixes.map((_, m) => {
    const k = world + "-" + stage + "-" + m;
    return standings(k).map((r) => recordText(k, r));
  });
  const podiumText = boards.map(
    (board) => "Récord   " + board.map((r, i) => i + 1 + ". " + r).join("   "),
  );
  const goals = ["Meta", "Reloj", "Sin daños", "Recoge ◉"];
  const records = remixes.map(
    (_, m) => bestRun(world + "-" + stage + "-" + m)?.time,
  );
  function choose(d: number) {
    if (!branch) {
      branch = d;
      c.say(d === short ? T.avTrail : d < 0 ? T.avLeft : T.avRight);
      c.sfx("flip");
    }
  }
  const roadX = (p: number, d: number) =>
    360 + d * Math.sin(Math.PI * p) * (d === short ? 144 : 220);
  const roadY = (p: number) => 756 - 368 * p;
  function leap() {
    if (jump <= 0) jump = 0.84;
  }
  function tap(p: Pt) {
    if (patrol) {
      leap();
      return;
    }
    if (
      unlocked &&
      !branch &&
      p.x > 190 &&
      p.x < 530 &&
      p.y > 770 &&
      p.y < 940
    ) {
      mode = Number(p.x > 360) + 2 * Number(p.y > 855);
      c.sfx("flip");
      if (records[mode]) c.say(T.avRecord);
      return;
    }
    if (p.y > 300 && p.y < 780) {
      choose(p.x < 360 ? -1 : 1);
      auto = true;
    }
  }
  function use() {
    if (patrol) {
      leap();
      return;
    }
    if (hasHammer && rock && walk < 0.44) {
      rock = false;
      branch = short;
      auto = true;
      walk = Math.max(walk, 0.31);
      c.say(T.avHammer);
      c.fx.burst(360, 584, "#ffc863", 40);
    }
  }
  function update(dt: number, ax: number, bot: boolean) {
    clock += dt;
    jump = Math.max(0, jump - dt);
    if (patrol) {
      mini += dt;
      const i = Math.floor(mini / 1.48),
        phase = mini - i * 1.48;
      if (i >= 3) {
        won = true;
        patrol = false;
        key = true;
        c.sfx("win");
        c.fx.confetti(720);
        return false;
      }
      if (bot && phase > 0.61 && phase < 0.73) leap();
      if (phase >= 1 && hit !== i) {
        hit = i;
        if (jump < 0.12 || jump > 0.73) {
          hits++;
          c.hurt(214, 681);
        } else {
          c.extraCoins++;
          c.fx.burst(214, 665, "#ffd251", 22);
        }
      }
      return false;
    }
    if (bot) ax = -short;
    if (!branch && ax) choose(ax);
    if (!branch) return false;
    if (ax && !bot) auto = false;
    const dx =
      auto || bot || ax === branch || (walk >= 0.5 && ax === -branch)
        ? 1
        : ax
          ? -1
          : 0;
    walk = clamp(
      walk + (dx * dt) / (rock ? (branch === short ? 2.45 : 3.95) : 1.4),
      0,
      1,
    );
    if (walk === 0 && dx < 0) {
      branch = 0;
      return false;
    }
    if (
      !won &&
      rock &&
      branch === short &&
      Math.abs(walk - (0.48 + 0.12 * Math.sin(2.6 * clock))) < 0.061 &&
      jump <= 0.08
    ) {
      patrol = true;
      mini = 0;
      c.say(T.wardJump);
      return false;
    }
    if (!key && walk > 0.69) {
      key = true;
      c.say(T.avKey);
      c.sfx("good");
    }
    return walk >= 1 && key;
  }
  function draw(g: CanvasRenderingContext2D) {
    if (patrol) {
      txt(
        g,
        "Patrulla · " + Math.min(3, 1 + Math.floor(mini / 1.48)) + "/3",
        360,
        360,
        gold,
      );
      txt(g, "¡Salta!", 360, 428, gold);
      g.fillStyle = "#374966";
      g.fillRect(0, 718, 720, 102);
      person(
        g,
        214,
        718 - 166 * Math.sin((Math.PI * jump) / 0.84),
        0.96,
        skin,
        clock,
        { walk: 1 },
      );
      const x = 214 + 440 * (1 - (mini % 1.48));
      g.fillStyle = "#993d54";
      rr(g, x - 32, 661, 64, 57, 18);
      g.fill();
      g.fillStyle = "#ffcd73";
      g.fillRect(x - 22, 675, 13, 7);
      g.fillRect(x + 8, 675, 13, 7);
      return;
    }
    g.fillStyle = "#071b35ab";
    rr(g, 18, 283, 684, 616, 40);
    g.fill();
    for (let i = 0; i < 4; i++) {
      const x = 214 + 98 * i;
      g.fillStyle = i === stage ? "#ffdd72" : "#416387";
      g.beginPath();
      g.arc(x, 316, 23, 0, 6.29);
      g.fill();
      txt(g, String(i + 1), x, 316, small);
    }
    for (let d = -1; d <= 1; d += 2) {
      g.beginPath();
      for (let i = 0; i <= 60; i++) g.lineTo(roadX(i / 60, d), roadY(i / 60));
      g.strokeStyle = "#09182f";
      g.lineWidth = 48;
      g.stroke();
      g.strokeStyle =
        d === branch ? "#ffe091" : d === short ? "#cf8050" : "#61c1b4";
      g.lineWidth = 35;
      g.stroke();
      for (let i = 1; i < 15; i++) {
        g.fillStyle = "#fff5cd";
        g.beginPath();
        g.arc(roadX(i / 15, d), roadY(i / 15), 4, 0, 6.29);
        g.fill();
      }
      const xx = 360 + d * 206;
      txt(g, d === short ? "atajo · peligro" : "seguro", xx, 475, small);
      txt(g, d < 0 ? "← izquierda" : "derecha →", xx, 665, small);
      if (!key) txt(g, "llave", roadX(0.7, d), roadY(0.7), gold);
    }
    if (!won && rock) {
      const a = 0.48 + 0.12 * Math.sin(2.6 * clock),
        x = roadX(a, short),
        y = roadY(a);
      g.fillStyle = "#bb3559";
      rr(g, x - 27, y - 26, 54, 52, 16);
      g.fill();
      g.fillStyle = "#ffe180";
      g.fillRect(x - 16, y - 10, 31, 9);
    }
    if (!rock) {
      g.strokeStyle = "#ffd03f";
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(360, 754);
      g.lineTo(360, 390);
      g.stroke();
    }
    g.fillStyle = key ? "#358778" : "#975631";
    rr(g, 308, 355, 104, 58, 14);
    g.fill();
    txt(g, key ? "pasa" : "cerrado", 360, 384, small);
    if (hasHammer && rock) txt(g, "↓ martillo", 360, 587, gold);
    person(
      g,
      rock ? roadX(walk, branch) : 360,
      roadY(walk) - 58 * Math.sin((Math.PI * jump) / 0.84),
      0.69,
      skin,
      clock,
      { walk: 1 },
    );
    if (!branch && boards[mode].length) {
      g.fillStyle = "#071b35ed";
      rr(g, 81, 501, 558, 54, 20);
      g.fill();
      txt(g, podiumText[mode], 360, 528, small);
    }
    if (unlocked && !branch)
      for (let i = 0; i < 4; i++) {
        const x = i % 2 ? 445 : 275,
          y = i < 2 ? 772 : 858;
        g.fillStyle = mode === i ? "#167674" : "#122947";
        rr(g, x - 82, y, 164, 80, 16);
        g.fill();
        txt(g, remixes[i], x, y + 26, small);
        if (records[i]) txt(g, boards[i][0], x, y + 59, small);
        else txt(g, goals[i], x, y + 59, small);
      }
    else txt(g, "Elige un camino · ← →", 360, 829, gold);
  }
  return {
    draw,
    update,
    leap,
    tap,
    use,
    mode: () => mode,
    damaged: () => hits > 0,
    stats: () => ({
      branch,
      walk,
      short,
      rock,
      patrol,
      won,
      key,
      mode,
      hits,
      unlocked,
      hasHammer,
      records,
      boards,
    }),
  };
}

// Codes describe the physical route, in running order. Every cue is an
// existing clip. Directional turns use the same signs as the road fork.
const events = {
  pit: [T.avDip, "↑", 0],
  branch: [T.avTree, "↓", 0],
  cartL: [T.avCart, "←", -1],
  cartR: [T.avCart, "→", 1],
  vine: [T.avVine, "↓", 0],
  spring: [T.avSpring, "↑  ↑", 0],
  sandL: [T.avLeft, "←  ↓", -1],
  sandR: [T.avRight, "→  ↓", 1],
  surfL: [T.avCurrent, "←  ↑", -1],
  surfR: [T.avCurrent, "→  ↑", 1],
  dive: [T.cmDuck, "↓", 0],
  cloudL: [T.avLeft, "←  ↑", -1],
  cloudR: [T.avRight, "→  ↑", 1],
  fire: [T.duelFire, "↑", 0],
  keyL: [T.avKey, "←", -1],
  keyR: [T.avKey, "→", 1],
  lock: [T.avKey, "↓", 0],
  bellL: [T.avLeft, "←", -1],
  bellR: [T.avRight, "→", 1],
  iceL: [T.avHill, "←  ↓", -1],
  iceR: [T.avHill, "→  ↓", 1],
  rubbleL: [T.avRock, "←  ↑", -1],
  rubbleR: [T.avRock, "→  ↑", 1],
  crush: [T.avRock, "↓  ↑", 0],
} as const;
type EventId = keyof typeof events;
const courses: EventId[][] = [
  ["pit", "branch", "cartR", "spring", "vine", "cartL", "spring"],
  ["cartL", "sandR", "pit", "sandL", "branch", "cartR", "sandL"],
  ["dive", "surfL", "branch", "surfR", "dive", "surfR", "surfL", "dive"],
  ["cloudL", "branch", "cloudR", "cartL", "spring", "cloudR", "cloudL", "fire"],
  ["fire", "keyR", "branch", "lock", "cartL", "keyL", "fire", "lock"],
  ["bellL", "pit", "bellR", "branch", "bellL", "fire", "bellL", "bellR"],
  ["iceL", "cartR", "iceR", "pit", "iceL", "branch", "iceR", "iceL"],
  [
    "rubbleR",
    "crush",
    "cartL",
    "rubbleL",
    "pit",
    "crush",
    "rubbleR",
    "crush",
    "rubbleL",
  ],
];
const roads = [
  "#315b42",
  "#aa572e",
  "#135780",
  "#623569",
  "#4a3041",
  "#20234a",
  "#528ba9",
  "#4b3e3a",
];
const accents = [
  "#a9f386",
  "#ffd07b",
  "#64efff",
  "#ffc28e",
  "#ff7b48",
  "#d3adff",
  "#daeaff",
  "#ffd368",
];
const runPose = { walk: 1 };
const chaseText = { ...small, size: 24 };
const flagText = { ...small, size: 19 };

export function pursuit(
  c: GameCtx,
  world: number,
  skin: Look,
  spend: () => boolean,
  earn: () => void,
  balance: () => number,
  gear: () => string = () => "",
) {
  const route = courses[world],
    limit = route.length,
    half = Math.floor(limit / 2),
    accent = accents[world];
  let index = 0,
    failed: EventId = route[0],
    t = 0,
    run = 0,
    lane = 0,
    vx = 0,
    jump = 0,
    duck = 0,
    saved = 0,
    chain = 0,
    misses = 0,
    paid = false,
    key = false,
    savedKey = false,
    leaps = 0,
    crouched = false,
    passed = false,
    tapSide = 0,
    flash = 0,
    shake = 0,
    denied = 0,
    award = 0;
  const event = () => route[Math.min(index, limit - 1)];
  const destination = () => events[event()][2];
  const interval = () =>
    2.34 -
    world * 0.064 +
    (event() === "crush" || event() === "spring" ? 0.42 : 0) +
    (index === half ? 0.45 : 0);
  function hint() {
    const gate = index, attempt = misses;
    timedCue(c, events[event()][0], () => {
      if (c.over || index !== gate || misses !== attempt || passed) return 0;
      // The platformer's pursuit clock already receives the coached frame delta.
      return secondsUntil(c, interval() * 0.9 - t, 1);
    });
  }
  const late = () => t / interval();
  function buy() {
    // A checkpoint is a deliberate purchase at the marked arch. Never charge
    // for ducking. Save the key state of the arch, not a later door.
    if (paid || index !== half || passed) return;
    if (!spend()) {
      denied = 0.72;
      c.sfx("tick");
      return;
    }
    paid = true;
    saved = half;
    savedKey = key;
    c.sfx("good");
    c.fx.burst(360, 806, accent, 25);
  }
  function leap() {
    if (jump > 0 && !(event() === "spring" && leaps === 1 && jump < 0.53))
      return;
    if (event() === "crush" && !crouched) return;
    jump = 0.96;
    duck = 0;
    leaps++;
    c.sfx("jump");
    if (leaps === 2) c.fx.burst(360 + lane * 158, 618, accent, 20);
  }
  function low() {
    duck = 0.78;
    if (event() === "crush" && late() >= 0.19 && late() <= 0.54)
      crouched = true;
  }
  function tap(p: Pt) {
    if (
      index === half &&
      p.y >= 755 &&
      p.y <= 855 &&
      Math.abs(p.x - 360) < 124
    ) {
      buy();
      return;
    }
    if (destination() && (p.x < 240 || p.x > 480)) {
      tapSide = p.x < 240 ? -1 : 1;
      // An early steering tap must not use up the jump for the rock.
      if (late() < 0.52) return;
    }
    if (p.y > 690) low();
    else leap();
  }
  function reset() {
    t = jump = duck = leaps = tapSide = 0;
    crouched = passed = false;
  }
  function protection() {
    const k = gear(),
      d = event();
    if (k === "botas" && world === 6) return T.avBoot;
    if (k === "chaqueta" && (world === 1 || world === 2)) return T.avJack;
    if (k === "antorcha" && (world === 5 || d === "vine")) return T.torchG;
    if (k === "capa" && events[d][1].endsWith("↑")) return T.avCape;
    return "";
  }
  function test() {
    const d = event(),
      side = destination(),
      up = jump > 0.065 && jump < 0.955;
    if (side && lane * side < 0.62) return false;
    switch (d) {
      case "pit":
      case "fire":
      case "cloudL":
      case "cloudR":
      case "surfL":
      case "surfR":
      case "rubbleL":
      case "rubbleR":
        return up;
      case "branch":
      case "dive":
      case "sandL":
      case "sandR":
        return duck > 0;
      case "vine":
        return duck > 0 || gear() === "antorcha";
      case "lock":
        return key && duck > 0;
      case "spring":
        return leaps >= 2 && up;
      case "crush":
        return crouched && up;
      case "iceL":
      case "iceR":
        return duck > 0 && Math.abs(vx) < 0.48;
      default:
        return true;
    }
  }
  function update(dt: number, ax: number, bot: boolean) {
    if (!t) {
      hint();
      c.sfx("tick");
    }
    t += dt;
    run += dt;
    duck -= dt;
    jump = Math.max(0, jump - dt * (gear() === "capa" ? 0.83 : 1));
    flash -= dt;
    shake -= dt;
    denied -= dt;
    const d = event(),
      p = late(),
      side = destination(),
      pads = events[d][1];
    if (bot) {
      ax = side;
      if (p > 0.36 && p < 0.41) {
        if (d === "spring" && !leaps) leap();
        if (d === "crush") low();
      }
      if (p > 0.65 && p < 0.74) {
        if (pads.endsWith("↑")) leap();
        else if (pads.endsWith("↓")) low();
      }
    }
    const target = ax || tapSide;
    if (world === 6) {
      const brake = duck > 0 || (!target && gear() === "botas");
      vx =
        clamp(vx + target * dt * (brake ? 2 : 8), -3, 3) *
        Math.exp(-dt * (brake ? (gear() === "botas" ? 22 : 14) : 1.22));
      lane = clamp(lane + vx * dt, -1, 1);
    } else {
      const drift =
        gear() === "chaqueta"
          ? 0
          : world === 1
            ? -side * 1.32
            : world === 2
              ? 1.06
              : 0;
      lane = clamp(
        lane + clamp(target - lane, -dt * 4.2, dt * 4.2) + dt * drift,
        -1,
        1,
      );
    }
    if (!passed && p >= 0.9) {
      if (!test()) {
        failed = d;
        c.hurt(360 + lane * 158, 710);
        c.fx.burst(360 + lane * 158, 667, "#ff5629", 48);
        misses++;
        shake = 0.45;
        index = saved;
        key = savedKey;
        chain = lane = vx = 0;
        reset();
        return false;
      }
      passed = true;
      chain++;
      flash = 0.42;
      if (d === "keyL" || d === "keyR") key = true;
      if (d === "lock") key = false;
      // Previously the chase paid outside the spendable wallet, and each
      // failed run could mint the same coins again.
      if (index >= award) {
        earn();
        award = index + 1;
      }
      c.sfx("good");
      c.fx.burst(360 + lane * 158, 670, accent, 34);
    }
    if (p >= 1) {
      reset();
      index++;
      if (index >= limit) {
        c.fx.confetti(720);
        return true;
      }
    }
    return false;
  }

  function draw(g: CanvasRenderingContext2D) {
    const d = event(),
      p = late(),
      side = destination(),
      s = clamp((p - 0.26) / 0.64, 0, 1.22) ** 2;
    const night = d === "bellL" || d === "bellR",
      dark = night && p > 0.51 && !c.hintOn && gear() !== "antorcha";
    g.save();
    if (shake > 0)
      g.translate(
        12 * shake * Math.sin(run * 97),
        10 * shake * Math.cos(run * 93),
      );
    // The two illuminated edges converge on the pursuer. The track scroll
    // is continuous across obstacles, including the longer checkpoint beat.
    g.fillStyle = roads[world];
    g.beginPath();
    g.moveTo(296, 368);
    g.lineTo(424, 368);
    g.lineTo(850, 896);
    g.lineTo(-130, 896);
    g.fill();
    for (let i = 0; i < 25; i++) {
      const f = ((i / 25 + run * 0.53) % 1) ** 2,
        r = 63 + 425 * f,
        y = 368 + 528 * f;
      g.fillStyle = i % 2 ? "#ffffff12" : "#04092120";
      g.fillRect(360 - r, y, 2 * r, 2 + 12 * f);
      g.fillStyle = accent;
      g.fillRect(352 - r, y, 8 + 8 * f, 5 + 25 * f);
      g.fillRect(360 + r, y, 8 + 8 * f, 5 + 25 * f);
      if (i % 2 === 0) {
        g.fillStyle = "#ffffff65";
        g.fillRect(360 - r / 3, y, 2 + 3 * f, 2 + 14 * f);
        g.fillRect(360 + r / 3, y, 2 + 3 * f, 2 + 14 * f);
      }
    }
    g.save();
    g.translate(360, 426 + 6 * Math.sin(run * 4));
    if (world === 0) {
      // Rolling stone tangled in thorns.
      g.rotate(-run * 3);
      for (let i = 0; i < 12; i++) {
        g.rotate(Math.PI / 6);
        g.fillStyle = "#43743a";
        g.beginPath();
        g.moveTo(-20, -75);
        g.lineTo(0, -111);
        g.lineTo(12, -76);
        g.fill();
      }
      disc(g, 0, 0, 87, "#172e34");
      disc(g, -7, -8, 78, "#587464");
      disc(g, -22, -20, 54, "#8ea373");
      g.lineWidth = 14;
      g.strokeStyle = "#31564a";
      g.beginPath();
      g.arc(0, 0, 54, 0, 4.9);
      g.stroke();
    } else if (world === 1) {
      for (let i = 0; i < 22; i++) {
        const r = 145 - i * 5;
        g.fillStyle = i % 2 ? "#ffc05d" : "#ab5329";
        g.beginPath();
        g.ellipse(
          Math.sin(run * 6 + i * 0.31) * 26,
          -80 + i * 8,
          r,
          13,
          0.08 * Math.sin(i + run * 5),
          0,
          6.29,
        );
        g.fill();
        disc(g, Math.cos(i + run * 10) * r, -84 + i * 8, 6, "#ffdf9a");
      }
    } else if (world === 2 || world === 6) {
      for (let i = 0; i < 17; i++) {
        const h =
          world === 6 ? -64 + Math.abs(i - 8) * 12 : 18 * Math.sin(run * 5 + i);
        disc(g, -400 + i * 50, h, 50, world === 6 ? "#d4f3ff" : "#248dc5");
        disc(g, -400 + i * 50, h - 25, 29, "#f2feff");
        disc(g, -400 + i * 50, h - 63 - 17 * Math.sin(i + run * 8), 6, accent);
      }
      if (world === 6)
        for (let i = 0; i < 7; i++)
          shard(g, (i - 3) * 48, 4 + 9 * Math.cos(run * 5 + i), 35, accent);
    } else if (world === 3) {
      // Furnace sun and beating wings.
      disc(g, 0, -12, 85, "#ff624c");
      disc(g, 0, -18, 70, "#ffba54");
      for (let i = -2; i <= 2; i++) {
        const x = i * 86,
          y = Math.sin(run * 4 + i) * 26;
        g.lineWidth = 10;
        g.strokeStyle = "#452044";
        g.beginPath();
        g.moveTo(x - 42, y + 27 * Math.sin(run * 10 + i));
        g.quadraticCurveTo(x - 15, y - 12, x, y + 12);
        g.quadraticCurveTo(
          x + 15,
          y - 12,
          x + 42,
          y + 27 * Math.sin(run * 10 + i),
        );
        g.stroke();
      }
    } else if (world === 4) {
      for (let j = -2; j <= 2; j++) {
        g.fillStyle = "#402239";
        g.fillRect(j * 78 - 33, -72, 66, 137);
        g.fillStyle = "#ac5856";
        g.fillRect(j * 78 - 31, -72, 61, 14);
        g.fillStyle = "#ffab35";
        g.fillRect(j * 78 - 7, -36, 14, 36);
      }
      fireline(g, 73, 210, run);
    } else if (world === 5) {
      disc(g, 0, -5, 79, "#ccbaff");
      disc(g, 20, -17, 70, "#231739");
      for (let i = -4; i <= 4; i++) {
        const x = i * 55 + Math.sin(i + run * 3) * 23,
          y = Math.cos(i + run * 4) * 21;
        disc(g, x, y, 28, "#16132e");
        disc(g, x - 8, y, 4, accent);
        disc(g, x + 8, y, 4, accent);
      }
    } else {
      for (let i = -4; i <= 4; i++) {
        const h = 74 + 58 * Math.sin(i + run * 3);
        g.fillStyle = "#2c2334";
        g.beginPath();
        g.moveTo(i * 58 - 42, -84);
        g.lineTo(i * 58 + 32, -84);
        g.lineTo(i * 58, h);
        g.fill();
        shard(g, i * 58, ((run * 160 + i * 71 + 500) % 193) - 66, 23, accent);
      }
    }
    g.restore();
    if (world === 1 || world === 2 || world === 6)
      for (let i = 0; i < 27; i++) {
        g.fillStyle = "#ffffff66";
        const flow = world === 1 ? -side : 1;
        g.fillRect(
          ((((i * 119 + flow * run * 298) % 790) + 790) % 790) - 30,
          422 + ((i * 57) % 287),
          world === 6 ? 5 : 32,
          4,
        );
      }
    if (side && !dark) {
      const x = 360 + side * 158;
      g.fillStyle = "#80ffe737";
      g.beginPath();
      g.moveTo(360, 452);
      g.lineTo(x - 81, 746);
      g.lineTo(x + 81, 746);
      g.fill();
      ringAt(g, x, 729, 56 + 6 * Math.sin(run * 8), accent);
    }
    if (p > 0.26 && !passed) {
      g.save();
      g.translate(360, 414 + 319 * s);
      g.scale(0.16 + 0.84 * s, 0.16 + 0.84 * s);
      if (
        d === "pit" ||
        d === "spring" ||
        d === "cloudL" ||
        d === "cloudR" ||
        d === "surfL" ||
        d === "surfR"
      ) {
        g.fillStyle = "#0b1026";
        g.beginPath();
        g.ellipse(0, 0, 352, d === "spring" ? 85 : 42, 0, 0, 6.29);
        g.fill();
        if (d === "spring") {
          for (let j = 0; j < 5; j++)
            bar(g, -56, -14 - j * 10, 112, 7, j % 2 ? accent : "#ea6553");
          bar(g, -72, -66, 144, 18, accent);
        } else if (side) {
          const x = side * (158 + 38 * Math.cos(p * 7));
          if (world === 2)
            for (let j = -6; j <= 6; j++)
              disc(g, j * 56, -10 + 12 * Math.sin(run * 8 + j), 44, "#68d9ed");
          for (let j = -2; j <= 2; j++)
            disc(g, x + j * 28, -44 + 4 * j * j, 31, "#fff3d1");
        }
      } else if (d === "fire") fireline(g, 14, 340, run);
      else if (d === "lock" || d === "keyL" || d === "keyR") {
        if (side) {
          g.translate(side * 158, -80);
          ringAt(g, 0, -34, 29, "#ffdb49");
          bar(g, -7, -12, 14, 77, "#ffdb49");
          bar(g, -5, 42, 36, 13, "#fff3a1");
        } else {
          for (let i = -5; i <= 5; i++)
            bar(g, i * 60 - 12, -215, 24, 218, "#b66944");
          bar(g, -332, -122, 664, 26, "#eb9d53");
          bar(g, -52, -139, 104, 94, "#f9c452");
          disc(g, 0, -108, 13, "#482433");
          bar(g, -8, -99, 16, 30, "#482433");
        }
      } else if (night) {
        if (!dark) {
          disc(g, side * 158, -74, 42, accent);
          disc(g, side * 158, -80, 30, "#fffce9");
        } else
          for (let j = -6; j <= 6; j++)
            disc(g, j * 55, -73 + Math.sin(j + run * 7) * 15, 70, "#191931e8");
      } else if (d === "cartL" || d === "cartR") {
        g.translate(-side * 119, 0);
        bar(g, -180, -120, 360, 96, "#ae493a");
        bar(g, -186, -121, 372, 15, "#ffb451");
        for (let j = -1; j <= 1; j += 2) {
          disc(g, j * 123, -20, 39, "#21263b");
          disc(g, j * 123, -20, 24, "#ae6c46");
          disc(g, j * 123, -20, 9, "#ffda71");
        }
      } else if (
        d === "rubbleL" ||
        d === "rubbleR" ||
        (d === "crush" && p > 0.54)
      ) {
        for (let j = -5; j <= 5; j++)
          shard(g, 56 * j, -12, side * j < 0 ? 88 : 37, "#be8768");
      } else {
        if (side)
          for (let j = 0; j < 5; j++)
            shard(g, -side * (36 + 49 * j), -51, 86, accent);
        const y = d === "crush" ? -235 * (1 - p) : -139;
        bar(
          g,
          -348,
          y,
          696,
          58,
          world === 2 ? "#196a84" : world === 6 ? accent : "#824432",
        );
        bar(g, -343, y + 5, 686, 10, accent);
        for (let j = -5; j <= 5; j++) {
          if (d === "vine")
            disc(g, j * 58, y + 22 * Math.sin(run * 8 + j), 26, "#3eba70");
          else bar(g, j * 58, y, 7, 56, "#0c192d60");
        }
      }
      g.restore();
    }
    const x = 360 + 158 * lane;
    g.fillStyle = "#080d227a";
    g.beginPath();
    g.ellipse(x, 742, 39, 10, 0, 0, 6.29);
    g.fill();
    g.save();
    g.translate(x, 740 - 151 * Math.sin((Math.PI * jump) / 0.96));
    if (duck > 0) g.scale(1, 0.54);
    person(g, 0, 0, 1.18, skin, run * 4, runPose);
    g.restore();
    if (key) txt(g, T.avKey, x, 555, gold);
    if (flash > 0) ringAt(g, x, 665, 111 - 122 * flash, accent);
    // Keep signs and timing outside the thumb controls.
    bar(g, 128, 251, 464, 82, "#101529ed");
    txt(
      g,
      dark ? "Campana" : events[d][0] + "    " + events[d][1],
      360,
      282,
      gold,
    );
    bar(g, 152, 308, 416, 9, "#394265");
    bar(
      g,
      152,
      308,
      416 * Math.min(1, p / 0.9),
      9,
      p >= 0.6 ? "#59f8bd" : accent,
    );
    const combo = d === "spring" || d === "crush";
    if (combo) {
      // The first gate is earlier than the normal impact window.
      const first = d === "spring" ? leaps > 0 : crouched;
      bar(g, 240, 342, 240, 47, "#101529ed");
      txt(
        g,
        first ? "✓    ↑" : d === "spring" ? "↑    ·    ↑" : "↓    ·    ↑",
        360,
        366,
        chaseText,
      );
      ringAt(
        g,
        first ? 393 : 327,
        366,
        17,
        (first ? p >= 0.6 : p >= 0.2 && p <= 0.54) ? "#64ffba" : "#ffa255",
      );
    }
    if (protection()) txt(g, protection(), 126, 513, small);
    if (flash > 0) {
      txt(g, "✓  ×" + chain, x, 565, chaseText);
    }
    if (shake > 0) {
      bar(g, 178, 481, 364, 76, "#892432");
      txt(
        g,
        "×   " + events[failed][0] + "   " + events[failed][1],
        360,
        519,
        gold,
      );
      g.strokeStyle = "#ff553b";
      g.lineWidth = 24 * shake;
      g.strokeRect(6, 232, 708, 626);
    }
    txt(
      g,
      index + 1 + " / " + limit + "   ×" + chain + "   ● " + balance(),
      360,
      766,
      chaseText,
    );
    if (index === half || paid) {
      bar(
        g,
        240,
        788,
        240,
        57,
        denied > 0 ? "#9a2828" : paid ? "#144e46" : "#21243c",
      );
      txt(g, paid ? "✓ Bandera" : "Bandera · 3  [B]", 360, 818, flagText);
    }
    g.restore();
  }
  return {
    draw,
    update,
    leap,
    low,
    hint,
    buy,
    tap,
    // Keep the start of each obstacle clear for its Spanish warning.
    canCount: () => t > 0.82 && interval() - t > 0.65,
    mistakes: () => misses,
    runnerX: () => 360 + 158 * lane,
    runnerY: () => 740 - 151 * Math.sin((Math.PI * jump) / 0.96),
    stats: () => ({
      index,
      kind: destination() ? 2 : events[event()][1].endsWith("↑") ? 0 : 1,
      event: event(),
      protection: protection(),
      cue: events[event()][0],
      action: events[event()][1],
      destination: destination(),
      lane,
      t,
      misses,
      interval: interval(),
      paid,
      saved,
      limit,
      key,
      leaps,
      crouched,
      passed,
      award,
    }),
  };
}
type Paint = CanvasRenderingContext2D;
function disc(g: Paint, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function bar(
  g: Paint,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  if (w <= 0) return;
  g.fillStyle = color;
  rr(g, x, y, w, h, Math.min(h / 3, w / 3, 10));
  g.fill();
}
function ringAt(g: Paint, x: number, y: number, r: number, color: string) {
  g.strokeStyle = color;
  g.lineWidth = 7;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();
}
function shard(g: Paint, x: number, y: number, r: number, color: string) {
  g.fillStyle = "#241d36";
  g.beginPath();
  g.moveTo(x - r, y);
  g.lineTo(x - r * 0.3, y - r);
  g.lineTo(x + r * 0.78, y - r * 0.57);
  g.lineTo(x + r, y + r * 0.33);
  g.lineTo(x - r * 0.38, y + r * 0.5);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - r, y);
  g.lineTo(x - r * 0.3, y - r);
  g.lineTo(x + r * 0.5, y - r * 0.6);
  g.lineTo(x, y);
  g.fill();
}
function fireline(g: Paint, y: number, width: number, t: number) {
  for (let i = -width; i < width; i += 32) {
    const h = 67 + 21 * Math.sin(i + t * 12);
    g.fillStyle = "#ff5823";
    g.beginPath();
    g.moveTo(i - 27, y);
    g.lineTo(i + Math.sin(t * 10 + i) * 18, y - h);
    g.lineTo(i + 27, y);
    g.fill();
    disc(g, i, y - 8, 18, "#ffcd49");
  }
}
