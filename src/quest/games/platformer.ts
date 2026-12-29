import { stage } from "../stage";
import { art, chasm, fill, floor, post, scene, who } from "./paint";
import { actor } from "./field";
import { flying } from "../hero";
import { navigate, chosen } from "./listening";
import { mission, onSurge, tier } from "./review";
/**
 * AVENTURA DEL PEREGRINO — a real side-scrolling platformer with worlds and levels.
 * Run, jump (hold for higher), bump bricks and "?" blocks, stomp bichos, dodge piranha plants, grab coins,
 * reach the flag. Spanish supply stations grant gear on the move —
 *   · bloques: bump the block that holds the word you heard,
 *   · puertas: stand at the right door and press ↑,
 *   · bichos: stomp the critter that carries the word.
 * Original art, drawn as vectors (no Nintendo characters or assets).
 */
import { PAL, backdrop, card, clamp, cloud, emoji, hills, lin, person, pilgrimLook, rng, rr, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import type { Word } from "../words";

const records = new Map<string, { time: number; x: Float32Array; y: Float32Array }>();
const powers = ["botas", "chaqueta", "antorcha"];
const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

export const TS = 64,
  ROWS = 12,
  GR = 8,
  OY = 232;
const GROUND_Y = OY + GR * TS; // y of the ground's top surface
export const WORLDS = [
  { id: "meadow", es: "La Pradera", en: "The Meadow", icon: "🌳" },
  { id: "desert", es: "El Desierto", en: "The Desert", icon: "🏜️" },
  { id: "water", es: "El Lago", en: "The Lake", icon: "🏞️" },
  { id: "sunset", es: "El Atardecer", en: "The Sunset", icon: "🌅" },
  { id: "castle", es: "El Castillo", en: "The Castle", icon: "🏰" },
  { id: "night", es: "La Noche", en: "The Night", icon: "🌙" },
  { id: "snow", es: "La Nieve", en: "The Snow", icon: "❄️" },
  { id: "cave", es: "La Cueva", en: "The Cave", icon: "🕳️" },
] as const;
export const LEVELS_PER_WORLD = 4;
export const levelKey = (w: number, n: number) => `${w}-${n}`;
export const levelName = (w: number, n: number) => `Mundo ${w + 1}-${n + 1} · ${WORLDS[w].es}`;
/** Chosen on the world map before the game starts. */
export const sel = { world: 0, level: 0 };

// tile ids
const AIR = 0,
  GROUND = 1,
  BRICK = 2,
  QBLOCK = 3,
  WBLOCK = 4,
  PIPE_BL = 5,
  PIPE_TL = 6,
  STONE = 7,
  USED = 8,
  BARRIER = 10,
  PIPE_BR = 15,
  PIPE_TR = 16;
const solidTile = (t: number) => t !== AIR;

type Coin = { x: number; y: number; got: boolean };
type En = {
  kind: "walker" | "flyer" | "piranha" | "spiky" | "wbug";
  x: number;
  y: number;
  dir: number;
  dead: number;
  x0: number;
  x1: number;
  ph: number;
  gate?: number;
  idx?: number;
};
type Gate = {
  type: "bloques" | "puertas" | "bichos";
  c0: number;
  barrierCol: number;
  solved: boolean;
  active: boolean;
  rd: Round | null;
  miss: number;
  shake: number[];
};
type Level = {
  W: number;
  tiles: Uint8Array;
  coins: Coin[];
  ens: En[];
  gates: Gate[];
  checks: number[];
  flagX: number;
  spawn: number;
  d: number;
};

export function build(world: number, n: number, rank = 0): Level {
  const d = Math.max(world * LEVELS_PER_WORLD + n, rank * 3);
  const rnd = rng(900 + d * 131);
  const cols: Uint8Array[] = [];
  const col = (c: number) => (cols[c] ??= new Uint8Array(ROWS));
  const set = (c: number, r: number, t: number) => {
    if (r >= 0 && r < ROWS) col(c)[r] = t;
  };
  const coins: Coin[] = [],
    ens: En[] = [],
    gates: Gate[] = [],
    checks: number[] = [];
  let c = 0;
  const px = (cc: number) => cc * TS + TS / 2;
  const floor = (len: number) => {
    for (let i = 0; i < len; i++) for (let r = GR; r < ROWS; r++) set(c + i, r, GROUND);
    c += len;
  };
  const hole = (len: number) => {
    for (let i = 0; i < len; i++) col(c + i);
    c += len;
  };
  const coin = (cc: number, r: number) => coins.push({ x: px(cc), y: OY + r * TS + TS / 2, got: false });
  const walker = (cc: number, kind: En["kind"] = "walker") =>
    ens.push({
      kind,
      x: px(cc),
      y: GROUND_Y,
      dir: rnd() < 0.5 ? -1 : 1,
      dead: 0,
      x0: px(cc - 2),
      x1: px(cc + 2),
      ph: rnd() * 6,
    });
  const pipe = (cc: number, h: number) => {
    for (let j = 0; j < h; j++) {
      const r = GR - 1 - j;
      set(cc, r, j === h - 1 ? PIPE_TL : PIPE_BL);
      set(cc + 1, r, j === h - 1 ? PIPE_TR : PIPE_BR);
    }
  };

  floor(5);
  for (let j = 4; j < 8; j++) coin(j, GR - 1);
  const K = 8 + Math.min(2, Math.floor(d / 4));
  const maxGap = d >= 16 ? 4 : 3;
  const kinds = ["flat", "blocks", "gap", "pipe", "stairs", "walkers"] as const;
  type K2 = (typeof kinds)[number] | "flyers" | "piranha" | "spiky" | "platforms";
  const chunk = (k: K2) => {
    const c0 = c;
    if (k === "flat") {
      floor(8);
      for (let i = 0; i < 5; i++) coin(c0 + 2 + i, GR - 1 - (i === 2 ? 1 : 0));
    } else if (k === "blocks") {
      floor(12);
      const row = GR - 4;
      set(c0 + 3, row, BRICK);
      set(c0 + 4, row, QBLOCK);
      set(c0 + 5, row, BRICK);
      set(c0 + 6, row, QBLOCK);
      set(c0 + 7, row, BRICK);
      for (let i = 0; i < 3; i++) coin(c0 + 4 + i * 1, row - 1 - (i === 1 ? 1 : 0));
      if (d >= 1) walker(c0 + 9);
    } else if (k === "gap") {
      floor(3);
      const w = Math.min(maxGap, 2 + (rnd() < 0.5 ? 1 : 0) + (d >= 12 && rnd() < 0.4 ? 1 : 0)),
        g0 = c;
      hole(w);
      if (d >= 3 && rnd() < 0.55 && w >= 3) set(g0 + 1, GR - 3, BRICK);
      for (let i = 0; i < w; i++) coin(g0 + i, GR - 4 - (i % 2));
      floor(4);
    } else if (k === "pipe") {
      floor(6);
      const h = 1 + Math.floor(rnd() * 3);
      pipe(c0 + 3, h);
      for (let i = 0; i < 2; i++) coin(c0 + 3 + i, GR - 2 - h);
      floor(3);
    } else if (k === "piranha") {
      floor(7);
      const h = 2 + Math.floor(rnd() * 2);
      pipe(c0 + 3, h);
      ens.push({
        kind: "piranha",
        x: px(c0 + 3) + TS / 2,
        y: OY + (GR - h) * TS,
        dir: 1,
        dead: 0,
        x0: 0,
        x1: 0,
        ph: rnd() * 6,
      });
      floor(3);
    } else if (k === "stairs") {
      floor(3);
      const h = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < h; i++) for (let j = 0; j <= i; j++) set(c + i, GR - 1 - j, STONE);
      floor(h);
      for (let i = 0; i < h; i++) coin(c0 + 3 + i, GR - 2 - i - 1);
      for (let i = 0; i < h; i++) for (let j = 0; j < h - i; j++) set(c + i, GR - 1 - j, STONE);
      floor(h + 2);
    } else if (k === "walkers") {
      floor(11);
      walker(c0 + 4);
      walker(c0 + 7);
      if (d >= 6) walker(c0 + 9);
      for (let i = 0; i < 4; i++) coin(c0 + 3 + i * 2, GR - 3);
    } else if (k === "flyers") {
      floor(10);
      ens.push({
        kind: "flyer",
        x: px(c0 + 4),
        y: OY + (GR - 3) * TS,
        dir: -1,
        dead: 0,
        x0: px(c0 + 1),
        x1: px(c0 + 9),
        ph: rnd() * 6,
      });
      if (d >= 10)
        ens.push({
          kind: "flyer",
          x: px(c0 + 8),
          y: OY + (GR - 4) * TS,
          dir: 1,
          dead: 0,
          x0: px(c0 + 3),
          x1: px(c0 + 10),
          ph: rnd() * 6,
        });
    } else if (k === "spiky") {
      floor(9);
      walker(c0 + 5, "spiky");
      set(c0 + 3, GR - 3, BRICK);
      set(c0 + 4, GR - 3, QBLOCK);
    } else if (k === "platforms") {
      floor(3);
      const w = 5,
        g0 = c;
      hole(w);
      for (let i = 0; i < w; i++) {
        set(g0 + i, GR - 3, BRICK);
        if (i % 2) coin(g0 + i, GR - 5);
      } // a brick bridge: hop up, walk across
      floor(4);
    }
  };
  const pool = (): K2[] => {
    const p: K2[] = ["flat", "blocks", "gap", "pipe", "stairs", "walkers"];
    if (d >= 2) p.push("flyers", "platforms");
    if (d >= 3) p.push("piranha");
    if (d >= 6) p.push("spiky");
    return p;
  };
  // Rehearse each new crossing alone before mixing it with earlier ones.
  const courses: K2[][] = [
    ["flat", "pipe", "flat", "pipe"],
    ["stairs", "flat", "blocks", "stairs", "pipe"],
    ["gap", "walkers", "gap", "flyers"],
    ["stairs", "gap", "platforms", "walkers", "blocks"],
    ["piranha", "platforms", "flyers", "pipe", "gap"],
    ["flyers", "gap", "stairs", "walkers", "piranha"],
    ["spiky", "blocks", "walkers", "stairs", "spiky"],
    ["platforms", "spiky", "piranha", "gap", "stairs"],
    ["walkers", "gap", "blocks", "stairs", "piranha", "flyers", "platforms", "spiky"],
    ["flyers", "platforms", "stairs", "gap", "piranha", "spiky", "walkers"],
  ];
  const course = courses[d];
  let obstacle = 0;
  const gateTypes = ["bloques", "puertas", "bichos"] as const;
  for (let s = 0; s < K; s++) {
    const nObs = s === 0 ? 0 : 1 + Number(d >= 8 && s % 3 === 0);
    for (let o = 0; o < nObs; o++) {
      const p = pool();
      chunk(course ? course[obstacle++ % course.length] : p[Math.floor(rnd() * p.length)]);
    }
    // A longer coin run between groups. Keep the arena clear until its
    // pictures appear so a fast runner cannot land on top of a closed block.
    if (s && s % 3 === 0) {
      chunk("flat");
      chunk(d % 2 ? "pipe" : "walkers");
      chunk("flat");
    }
    // the Spanish gate: a flat arena closed by a barrier that opens when the word is right
    floor(3);
    const type = d === 0 ? "bloques" : gateTypes[(s + n + world) % 3],
      gs = c;
    floor(17);
    const bc = gs + 15;
    for (let r = 0; r < GR; r++) set(bc, r, BARRIER);
    if (type === "bloques")
      for (const [i, off] of [4, 8, 12].entries()) {
        set(gs + off, GR - 4, WBLOCK);
        ens.push({ kind: "wbug", x: -1, y: 0, dir: 0, dead: -2, x0: 0, x1: 0, ph: 0, gate: s, idx: i });
        ens.pop();
      }
    if (type === "bichos")
      for (let i = 0; i < 3; i++)
        ens.push({
          kind: "wbug",
          x: px(gs + 3 + i * 4),
          y: GROUND_Y,
          dir: i % 2 ? 1 : -1,
          dead: 0,
          x0: px(gs + 2 + i * 4),
          x1: px(gs + 4 + i * 4),
          ph: i,
          gate: s,
          idx: i,
        });
    gates.push({ type, c0: gs, barrierCol: bc, solved: false, active: false, rd: null, miss: 0, shake: [0, 0, 0] });
    floor(4);
    if (s === Math.floor(K / 2) - 1) checks.push(px(c - 3));
  }
  floor(5);
  const flagC = c;
  floor(14);
  const W = c;
  const tiles = new Uint8Array(W * ROWS);
  for (let cc = 0; cc < W; cc++) {
    const cl = cols[cc];
    if (cl) for (let r = 0; r < ROWS; r++) tiles[cc * ROWS + r] = cl[r];
  }
  return { W, tiles, coins, ens, gates, checks, flagX: flagC * TS + 20, spawn: 3 * TS, d };
}

export const aventura: GameDef = mission({
  id: "aventura",
  mechanic: "platformer",
  name: { es: "Aventura del Peregrino", en: "Pilgrim's Adventure" },
  icon: "🍄",
  howto: {
    es: "Corre hasta la bandera. Consigue equipo con la palabra que oyes.",
    en: "Reach the flag. Jump and collect gear using the word you hear.",
  },
  goal: 8,
  theme: "meadow",
  dpad: true,
  repeat: false,
  make(ctx) {
    const world = sel.world,
      n = sel.level;
    const lev = build(world, n, tier(ctx));
    const theme = WORLDS[world % WORLDS.length].id;
    const pal = PAL[theme];
    const route = world * LEVELS_PER_WORLD + n;
    const landmark = ["r-haystack","r-windmill","r-arch","r-willow","r-palm","r-sandheap","r-mount","r-sungate","r-buoy","r-whirlpool"][route];
    const prize = ["r-acorn","r-firefly","r-manastar","r-lily","r-drop","r-crest","r-sparkbomb","r-salt","r-seashell","e-bubble"][route];
    const guardianArt = route === 4 ? "dragonred" : route === 9 ? "dragonblue" : "";
    const duel = guardianArt ? lev.gates.length - (route === 9 ? 3 : 2) : Infinity;
    let strike = 0, retreat = 0, sun = 0, shake = 0, stop = 0, chainNotes = 0, lastNote = -1;
    let stride = 0, bubblesAt = 0;
    const sounds = new Map<string, number>();
    function cue(name: Parameters<typeof ctx.sfx>[0], vol = 0.45, pan = 0) {
      const now = performance.now();
      if (now - (sounds.get(name) ?? -Infinity) < 135) return;
      sounds.set(name, now);
      ctx.sfx(name, { vol, pan: clamp(pan, -1, 1) });
    }
    ctx.goal = lev.gates.length;
    ctx.manualEnd = true;
    const HW = 18,
      PH = 82,
      RUN = 350,
      JV = 1150,
      GRAV = 2650;
    const P = {
      x: lev.spawn,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      on: true,
      face: 1,
      inv: 0,
      coyote: 0,
      buf: 0,
      run: 0,
      win: 0,
      doorBuf: 0,
    };
    let cam = 0,
      check = lev.spawn,
      coinsGot = 0,
      wait = 0,
      gi = 0,
      bump: Record<number, number> = {},
      parts: Array<{ x: number; y: number; vx: number; vy: number; life: number; c: string }> = [];
    onSurge(ctx, () => {
      P.inv = Math.max(P.inv, 6);
    });
    let calledAt = 0;
    let wind = 0,
      runway = 0,
      launch = 0,
      sprint = 0,
      impulse = 0,
      taps = 0;
    const colors = ["#ffdf48", "#08e0d1", "#ee74ff"];
    // Start the spring before a gap so the rising arc clears the bridge lip.
    const pads = lev.gates.map((g) => {
      for (let k = 21; k < 30; k++) {
        const i = (g.c0 + k) * ROWS + GR;
        if (lev.tiles[i] === AIR || lev.tiles[i - 1] !== AIR) return (g.c0 + k - 2) * TS;
      }
      return (g.c0 + 18) * TS;
    });
    const winds = pads.map((start) => {
      const path = [];
      for (let j = 0; j < 7; j++) {
        const phase = j / 6,
          height = [150, 206, 235, 184, 205][Math.min(4, Math.floor((ctx.level - 1) / 2))];
        path.push({
          x: start + j * 58,
          y:
            GROUND_Y -
            54 -
            Math.max(
              height * Math.sin(phase * Math.PI),
              lev.tiles[Math.floor((start + j * 58) / TS) * ROWS + GR - 3] === BRICK ? 192 : 0,
            ),
          got: false,
        });
      }
      return path;
    });
    let botOn = false,
      botHold = 0,
      banner = 3.2;
    const T = (c: number, r: number) =>
      c < 0 || c >= lev.W ? STONE : r < 0 ? AIR : r >= ROWS ? AIR : lev.tiles[c * ROWS + r];
    const setT = (c: number, r: number, t: number) => {
      if (c >= 0 && c < lev.W && r >= 0 && r < ROWS) lev.tiles[c * ROWS + r] = t;
    };
    const gateWords = (g: Gate) => g.rd?.options ?? [];
    const activate = (g: Gate) => {
      sun = wind = sprint = 0;
      g.active = true;
      g.rd = ctx.round(3);
      calledAt = ctx.t;
      // bugs of this gate get their words
      lev.ens.filter((e) => e.kind === "wbug" && e.gate === lev.gates.indexOf(g)).forEach((e) => (e.ph = e.idx ?? 0));
    };
    const doorX = (g: Gate, i: number) => (g.c0 + 4 + i * 4) * TS + TS / 2;
    const blockX = (g: Gate, i: number) => (g.c0 + 4 + i * 4) * TS + TS / 2;
    const solve = (g: Gate, x: number, y: number) => {
      g.solved = true;
      for (let r = 0; r < ROWS; r++) setT(g.barrierCol, r, T(g.barrierCol, r) === BARRIER ? AIR : T(g.barrierCol, r));
      for (let i = 0; i < 12; i++)
        parts.push({
          x: g.barrierCol * TS + 32,
          y: GROUND_Y - 100 + i * 8,
          vx: (Math.random() - 0.3) * 260,
          vy: -Math.random() * 360,
          life: 1,
          c: "#b9a98a",
        });
      lev.ens
        .filter((e) => e.gate === lev.gates.indexOf(g) && e.kind === "wbug")
        .forEach((e) => {
          if (!e.dead) e.dead = 0.001;
        });
      void x;
      void y;
    };
    const skin = look();
    const key = levelKey(world, n),
      ghost = records.get(key),
      trail = { time: 0, x: new Float32Array(3600), y: new Float32Array(3600) };
    const lifts = lev.gates.map((g, i) => ({
      x: (g.c0 + 16) * TS,
      y: 605,
      base: (g.c0 + 16) * TS,
      kind: (world + n + i) % 5,
      t: 0,
    }));
    let pocket = 0,
      vault = 0,
      slide = 0,
      secret = -1,
      found = 0,
      chart = false;
    const stash = new Set<number>();
    const offerings = ["pan", "mapa", "escudo"];
    function buy(i: number) {
      if (coinsGot < 5 || i < 0 || i > 2) return;
      if (i === 0 && ctx.lives >= 3) return;
      if (i === 1 && chart) return;
      if (i === 2 && reserve) return;
      coinsGot -= 5;
      ctx.extraCoins -= 5;
      if (i === 0) ctx.lives++;
      else if (i === 1) chart = true;
      else reserve = "escudo";
      cue("bag");
      call(offerings[i]);
    }
    let pace = 0,
      chain = 0,
      points = 0,
      elapsed = 0,
      gear = "",
      reserve = "",
      air = 7,
      wet = false,
      slam = false,
      throwX = 0,
      throwY = 0,
      throwV = 0,
      held = false;
    let guardian = n === 3,
      attack = 0,
      dodges = 0,
      rock = 0,
      perfect = true;
    const lair = lev.flagX - 380;
    const caches = lev.gates.map((g) => ({ x: g.c0 * TS - 80, taken: false }));
    const icons: [RegExp, string][] = [
      [/resbala/, "💨"], [/llave/, "🔑"], [/ligero/, "💨"], [/^pan/, "❤ +1"], [/mapa/, "🗺"], [/escudo/, "🛡️"],
      [/secreto/, "⭐"], [/llegaste/, "🏁"], [/botas/, "👢"], [/chaqueta/, "🧥"], [/antorcha/, "🔥"],
    ];
    const call = (msg: string) =>
      ctx.fx.popup(P.x - cam, P.y - 130, icons.find(([k]) => k.test(msg))?.[1] ?? msg, "#fff295");
    const use = () => {
      if (P.on && T(Math.floor(P.x / TS), Math.round((P.y - OY) / TS)) === STONE) {
        slide = 0.9;
        pace = 2;
        cue("slide");
        call("resbala");
        return;
      }
      if (held) {
        held = false;
        throwX = P.x;
        throwY = P.y - 54;
        throwV = P.face * 810;
        cue("whoosh");
        return;
      }
      if (guardian && Math.abs(P.x - lair) < 300) {
        held = true;
        cue("key");
        call("llave");
        return;
      }
      for (const box of caches)
        if (!box.taken && Math.abs(P.x - box.x) < 90) {
          box.taken = held = true;
          cue("open");
          call("ligero");
          return;
        }
      if (!P.on) {
        slam = true;
        P.vy = 1350;
        return;
      }
      if (reserve) {
        P.inv = 6;
        cue("guard");
        call(reserve);
        reserve = "";
        return;
      }
      if (coinsGot >= 5 && ctx.lives < 3) {
        coinsGot -= 5;
        ctx.extraCoins -= 5;
        ctx.lives++;
        call("pan +1");
        cue("power");
      }
    };
    let destination: number | undefined;
    navigate(ctx, (word) => {
      const gate = lev.gates[gi];
      if (!gate?.active || !gate.rd) return;
      const i = gateWords(gate).indexOf(word);
      if (i >= 0) destination = i;
    });
    const answerGate = (g: Gate, i: number, sx: number, sy: number): boolean => {
      if (ctx.t - calledAt < 1 || (chosen(ctx) && gateWords(g)[i] !== chosen(ctx))) return false;
      destination = undefined;
      stop = .052;
      shake = .18;
      const ok = gateWords(g)[i]?.id === g.rd?.target.id;
      if (guardianArt && gi >= duel) {
        strike = ok ? .58 : -.58;
        cue(ok ? "metal" : route === 9 ? "splash" : "sizzle", .49, .4);
        if (!ok) {
          reserve = "";
          chainNotes = 0;
        }
      }
      if (ok) {
        gear = powers[gi % 3];
        reserve = "escudo";
        runway = pads[gi];
        wind = gi + 1;
        chainNotes = launch = 0;
        if (guardianArt && gi === lev.gates.length - 1) {
          retreat = 1.55;
          cue(route === 9 ? "wave" : "giantfall", .7);
          ctx.fx.burst(P.x - cam + 155, 505, "#ffe885", 64);
          ctx.fx.confetti(720);
        }
        if (chosen(ctx)) sprint = runway + 356;
        cue(g.type === "bichos" ? "squish" : g.type === "puertas" ? "door" : "brick");
        ctx.fx.burst(P.x - cam, P.y - 54, colors[gi % 3], 36);
        points += 250;
        P.inv = Math.max(P.inv, 2.4);
        ctx.answer(true, sx - cam, sy);
        ctx.setPrompt({ say: "", sub: "➜" });
        solve(g, sx, sy);
        wait = 0.3;
        gi = Math.min(gi + 1, lev.gates.length);
      } else {
        perfect = false;
        sprint = wind = 0;
        gear = "";
        ctx.answer(false, sx - cam, sy, undefined);
        ctx.fx.burst(sx - cam, sy, "#ff6534", 30);
        g.miss++;
        if (!ctx.over) { g.active = false; g.rd = null; }
        P.inv = 1.2;
        g.shake[i] = 0.5;
      }
      return ok;
    };
    const hurt = () => {
      if (P.inv > 0 || P.win > 0) return;
      perfect = false;
      gear = "";
      ctx.hurt(P.x - cam, P.y - 60);
      P.inv = 1.7;
      P.vy = -620;
      P.on = false;
      P.vx = -P.face * 240;
    };
    const respawn = () => {
      sprint = launch = 0;
      P.x = check;
      P.y = GROUND_Y;
      P.vx = P.vy = 0;
      P.on = true;
      P.inv = 1.8;
    };
    const jumpPress = () => {
      if (ctx.over || P.win > 0) return;
      if (wet && !P.on) {
        P.vy = -700;
        cue("splash");
        return;
      }
      // ↑ at a door enters it
      const g = lev.gates[gi];
      // A boosted jump can land on top of a word block. A deliberate
      // jump from its centre should activate it just like a head bump.
      if (g?.active && !g.solved && g.type === "bloques" && P.on && Math.abs(P.y - (GROUND_Y - 4 * TS)) < 3) {
        const col = Math.floor(P.x / TS);
        if (T(col, GR - 4) === WBLOCK && Math.abs(P.x - (col + .5) * TS) <= TS / 3 && ctx.t - calledAt >= 1) {
          bumpTile(col, GR - 4);
          return;
        }
      }
      if (g && g.active && !g.solved && g.type === "puertas" && P.on) {
        for (let i = 0; i < 3; i++)
          if (Math.abs(P.x - doorX(g, i)) < 46) {
            answerGate(g, i, doorX(g, i), GROUND_Y - 80);
            if (!g.solved) P.vx = -P.face * 200;
            return;
          }
      }
      P.buf = 0.13;
      impulse = 0.22;
    };
    const solidAt = (x0: number, y0: number, x1: number, y1: number): boolean => {
      for (let c = Math.floor(x0 / TS); c <= Math.floor((x1 - 0.01) / TS); c++)
        for (let r = Math.floor((y0 - OY) / TS); r <= Math.floor((y1 - OY - 0.01) / TS); r++)
          if (solidTile(T(c, r))) return true;
      return false;
    };
    const bumpTile = (c: number, r: number) => {
      const t = T(c, r);
      bump[c * 100 + r] = 0.001;
      if (t === QBLOCK) {
        setT(c, r, USED);
        coinsGot++;
        ctx.extraCoins++;
        cue("coin");
        ctx.fx.burst(c * TS + 32 - cam, OY + r * TS, "#ffd93d", 8);
        ctx.fx.popup(c * TS + 32 - cam, OY + r * TS - 20, "+1", "#ffe27a");
      } else if (t === BRICK) {
        setT(c, r, AIR);
        ctx.sfx("pop");
        for (let i = 0; i < 6; i++)
          parts.push({
            x: c * TS + 32,
            y: OY + r * TS + 32,
            vx: (i - 2.5) * 70,
            vy: -300 - (i % 3) * 90,
            life: 1.2,
            c: "#c9702e",
          });
      } else if (t === WBLOCK) {
        const g = lev.gates[gi];
        if (g && g.active && !g.solved && g.type === "bloques") {
          const idx = [0, 1, 2].find((i) => g.c0 + 4 + i * 4 === c);
          if (idx !== undefined) {
            setT(c, r, USED);
            const ok = answerGate(g, idx, c * TS + 32, OY + r * TS);
            if (!ok) setT(c, r, WBLOCK);
          }
        }
      }
    };
    return {
      update(dt) {
        if (ctx.over) return;
        if (stop > 0) { stop -= dt / ctx.speed; return; }
        shake = Math.max(0, shake - dt);
        strike = Math.sign(strike) * Math.max(0, Math.abs(strike) - dt);
        retreat = Math.max(0, retreat - dt);
        const t = ctx.t;
        banner = Math.max(0, banner - dt);
        // ---- gates wake up when they come into view
        const g = lev.gates[gi];
        if (!ctx.cruising && g && !g.active && P.x + 160 > g.c0 * TS && P.on) activate(g);
        for (const k in bump) {
          bump[k] += dt * 4;
          if (bump[k] > 1) delete bump[k];
        }
        for (const p of parts) {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 1400 * dt;
        }
        for (let i = parts.length - 1; i >= 0; i--)
          if (parts[i].life <= 0) {
            parts[i] = parts[parts.length - 1];
            parts.pop();
          }
        for (const gg of lev.gates)
          for (let i = 0; i < gg.shake.length; i++) gg.shake[i] = Math.max(0, gg.shake[i] - dt);
        if (wait > 0) wait -= dt;
        // ---- finish run
        if (P.win > 0) {
          P.win += dt;
          P.vx = 120;
          P.x += P.vx * dt;
          if (P.win > 1.8) ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        // ---- input
        let ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0),
          jumpHeld = ctx.held("up");
        impulse -= dt;
        taps -= dt;
        if (ax < 0) sprint = 0;
        if (!ax && taps > 0) ax = 1;
        if (!ax && !gi && !g?.active) ax = 1;
        if (!ax && sprint && P.x < sprint && !g?.active) ax = 1;
        if (sprint && P.x >= sprint) sprint = 0;
        if (wind && P.x > runway + 420 && P.on && T(Math.floor(P.x / TS), GR) === GROUND) wind = 0;
        if (wind && P.x > runway - 30 && P.x < runway + 56 && P.on && ax > 0 && !launch) {
          launch = 1;
          P.buf = 0.15;
          impulse = 0.6;
          cue("wind");
          ctx.fx.burst(P.x - cam, P.y - 15, "#79ffff", 30);
        }
        if (chosen(ctx) && destination !== undefined) {
          const gate = lev.gates[gi];
          const x =
            gate.type === "bichos"
              ? lev.ens.find((e) => e.gate === gi && e.idx === destination)?.x
              : doorX(gate, destination);
          if (x != null) {
            const error = x - P.x - (P.vx * Math.abs(P.vx)) / 6400;
            ax = Math.abs(error) < 5 ? 0 : Math.sign(error);
            if (
              P.on &&
              ctx.t - calledAt > 1 &&
              Math.abs(P.x - x) < (gate.type === "bichos" ? 50 : 16) &&
              Math.abs(P.vx) < 100
            )
              jumpPress();
            jumpHeld = P.vy < 0;
          }
        } else if (botOn) {
          const gg = lev.gates[gi];
          ax = 1;
          jumpHeld = botHold > 0;
          botHold = Math.max(0, botHold - dt);
          const wall =
            solidAt(P.x + HW + 70, P.y - 60, P.x + HW + 80, P.y - 8) ||
            solidAt(P.x + HW + 12, P.y - 60, P.x + HW + 20, P.y - 8);
          const edge = P.on && !solidAt(P.x + HW + 40, P.y + 4, P.x + HW + 48, P.y + 30);
          const foe = lev.ens.find(
            (e) => !e.dead && e.kind !== "wbug" && e.x > P.x && e.x - P.x < 150 && Math.abs(e.y - P.y) < 100,
          );
          if ((wall || edge || foe) && P.on && P.buf <= 0) {
            P.buf = 0.13;
            botHold = 0.55;
          }
          if (gg && gg.active && !gg.solved && wait <= 0) {
            const k = gateWords(gg).findIndex((w) => w.id === gg.rd?.target.id);
            if (gg.type === "bloques") {
              const tx = blockX(gg, k);
              ax = Math.abs(P.x - tx) < 14 ? 0 : Math.sign(tx - P.x);
              if (Math.abs(P.x - tx) < 22 && P.on && P.buf <= 0) {
                P.buf = 0.13;
                botHold = 0.5;
              }
            } else if (gg.type === "puertas") {
              const tx = doorX(gg, k);
              ax = Math.abs(P.x - tx) < 10 ? 0 : Math.sign(tx - P.x);
              if (Math.abs(P.x - tx) < 14 && P.on) {
                P.vx = 0;
                jumpPress();
              }
            } else {
              const bug = lev.ens.find((e) => e.kind === "wbug" && e.gate === gi && e.idx === k && !e.dead);
              if (bug) {
                const dx = bug.x - P.x;
                ax = Math.abs(dx) < 30 ? 0 : Math.sign(dx);
                if (Math.abs(dx) < 135 && P.on && P.buf <= 0) {
                  P.buf = 0.13;
                  botHold = 0.35;
                }
              }
            }
          }
        }
        elapsed += dt;
        slide -= dt;
        const frame = Math.floor(elapsed * 15);
        if (frame < trail.x.length) {
          trail.x[frame] = P.x;
          trail.y[frame] = P.y;
        }
        if (vault > 0) {
          vault -= dt;
          P.x = clamp(P.x + ax * RUN * dt, secret - 240, secret + 240);
          for (let j = 0; j < 7; j++)
            if (!(pocket & (1 << j)) && Math.abs(P.x - (secret + 60 * (j - 3))) < 23) {
              pocket |= 1 << j;
              ctx.extraCoins++;
              coinsGot++;
              cue("coin");
            }
          if (vault <= 0 || pocket === 127) {
            vault = 0;
            P.x = secret;
            P.y = GROUND_Y;
            P.inv = 2;
          }
          return;
        }
        if (slide > 0) ax = P.face;
        for (const lift of lifts) {
          const old = lift.x;
          lift.x = lift.base + Math.sin(elapsed * 2) * 95;
          lift.y =
            605 +
            (lift.kind === 1
              ? lift.t * 170
              : lift.kind === 3
                ? Math.cos(elapsed * 2) * 90
                : lift.kind === 0
                  ? (lift.x - lift.base) * 0.4
                  : 0);
          if (lift.t > 0) {
            lift.t += dt;
            if (lift.t > 2) lift.t = 0;
          }
          if (P.on && Math.abs(P.y - lift.y) < 8 && Math.abs(P.x - old) < 73)
            P.x += lift.x - old + (lift.kind === 2 ? dt * 150 : 0);
        }
        // The approach is a sheltered place to listen, including on the water and desert maps.
        const shelter = g?.active && P.x >= (g.c0 - 3) * TS && P.x < g.barrierCol * TS;
        if (g && !g.solved) P.x = Math.min(P.x, (g.active || g.miss ? g.barrierCol : g.c0 + 1) * TS - HW);
        if (P.on) chain = 0;
        pace = clamp(pace + (ax && ax === P.face ? dt : -3 * dt), 0, 2);
        wet = !shelter && theme === "water" && P.y > GROUND_Y - 20 && pace < 2;
        if (wet) {
          air -= dt;
          if (air <= 0) {
            hurt();
            air = 7;
          }
          if (Math.abs((P.x % 900) - 400) < 32) {
            air = 7;
            if (elapsed >= bubblesAt) {
              bubblesAt = elapsed + 0.42;
              cue("bubbles", 0.32);
              ctx.fx.burst(P.x - cam, P.y - 50, "#68f3ff", 2);
            }
          }
        } else air = 7;
        if (throwV) {
          throwX += throwV * dt;
          for (const e of lev.ens)
            if (!e.dead && e.kind !== "wbug" && Math.abs(e.x - throwX) < 42 && Math.abs(e.y - throwY) < 100) {
              e.dead = 0.001;
              points += 200;
              cue("punch");
              ctx.fx.burst(e.x - cam, e.y - 40, "#ffb735", 36);
            }
          if (Math.abs(throwX - P.x) > 820) throwV = 0;
        }
        if (guardian && P.x > lair - 300) {
          P.x = Math.min(P.x, lair);
          if (dodges < 3) {
            if (!attack) { rock = P.x; cue("giant", 0.55, 0.6); }
            attack += dt;
            if (botOn && attack > 0.74 && P.on) P.buf = 0.12;
            if (attack > 1.23) {
              cue("bigdrum", 0.65);
              if (P.on && (dodges === 1 || Math.abs(P.x - rock) < 54) && !P.inv) hurt();
              else dodges++;
              attack = 0;
            }
          } else {
            if (botOn && P.on && !throwV && P.x >= lair - 60) use();
            if (throwV > 0 && throwX >= lair + 105) {
              guardian = false;
              throwV = 0;
              points += 1500;
              ctx.fx.burst(lair + 105 - cam, 630, "#ffad38", 85);
              call("¡llave!");
              cue("giantfall", 0.75);
            }
          }
        }
        const tvx = ax * RUN * (slide > 0 ? 1.45 : 1) * (held ? 0.88 : pace === 2 ? 1.14 : 1) + (wet && ax ? 24 : 0); // the shoes perk slows the enemies only: scaling the pilgrim's run would shorten his jump below the widest gaps
        P.vx += clamp(tvx - P.vx, -(ax ? 2600 : 3200) * dt, (ax ? 2600 : 3200) * dt);
        if (ax) P.face = ax;
        P.run += (dt * Math.abs(P.vx)) / 200;
        P.buf = Math.max(0, P.buf - dt);
        P.coyote = P.on ? 0.1 : Math.max(0, P.coyote - dt);
        if (P.buf > 0 && (P.on || P.coyote > 0)) {
          P.vy = -JV * (gear === "botas" ? 1.09 : 1);
          P.on = false;
          P.coyote = 0;
          P.buf = 0;
          ctx.sfx("jump");
        }
        P.vy += GRAV * (P.vy < 0 && !jumpHeld && impulse <= 0 ? 2.3 : 1) * dt;
        P.vy = Math.min(P.vy, 1500);
        // ---- move X
        let nx = P.x + P.vx * dt;
        nx = Math.max(HW + 4, nx);
        if (solidAt(nx - HW, P.y - PH + 4, nx + HW, P.y - 2)) {
          nx = P.x;
          P.vx = 0;
        }
        P.x = nx;
        // ---- move Y
        const grounded = P.on;
        const py0 = P.y;
        let ny = P.y + P.vy * dt;
        if (P.vy >= 0) {
          if (
            solidAt(P.x - HW + 2, ny - 2, P.x + HW - 2, ny + 1) &&
            !solidAt(P.x - HW + 2, py0 - 8, P.x + HW - 2, py0 - 2)
          ) {
            ny = Math.floor((ny - OY) / TS) * TS + OY; // land on the top of the tile
            if (ny < py0 - 1) ny = py0;
            P.vy = 0;
            P.on = true;
            if (P.x > check + 700 && T(Math.floor(P.x / TS), GR) === GROUND && T(Math.floor(P.x / TS), GR - 1) === AIR)
              check = Math.floor(P.x / TS) * TS + TS / 2;
          } else {
            P.on = false;
          }
        } else {
          P.on = false;
          if (solidAt(P.x - HW + 3, ny - PH, P.x + HW - 3, ny - PH + 4)) {
            const r = Math.floor((ny - PH - OY) / TS),
              cc = Math.floor(P.x / TS);
            const cand =
              [cc, P.x % TS < 20 ? cc - 1 : P.x % TS > 44 ? cc + 1 : cc].find((c2) => solidTile(T(c2, r))) ?? cc;
            bumpTile(cand, r);
            ny = OY + (r + 1) * TS + PH + 1;
            P.vy = 160;
          }
        }
        for (const lift of lifts)
          if (P.vy >= 0 && py0 <= lift.y + 6 && ny >= lift.y && Math.abs(P.x - lift.x) < 77 && lift.y < GROUND_Y) {
            P.on = true;
            P.vy = 0;
            ny = lift.y;
            if (lift.kind === 1 && !lift.t) lift.t = 0.01;
          }
        if (pace === 2 && theme === "water" && P.vy >= 0 && py0 <= GROUND_Y && ny >= GROUND_Y) {
          P.on = true;
          P.vy = 0;
          ny = GROUND_Y;
        }
        if (wind) {
          const path = winds[wind - 1];
          for (const orb of path)
            if (!orb.got && Math.abs(orb.x - P.x) < 48 && Math.abs(orb.y - ny + 46) < 105) {
              orb.got = true;
              points += 40;
              P.inv = Math.max(P.inv, 0.65);
              chainNotes++;
              if (ctx.t - lastNote >= .145) {
                lastNote = ctx.t;
                ctx.sfx("glock", { vol: .31, pitch: chainNotes - 4 });
              }
              if (chainNotes === 5) {
                cue("power", .52);
                P.inv = Math.max(P.inv, 2.5);
                ctx.extraCoins++;
                ctx.fx.burst(P.x - cam, ny - 32, "#ffdf75", 32);
              }
              ctx.fx.burst(orb.x - cam, orb.y, colors[(wind - 1) % 3], 12);
            }
          // An energized trail catches one short landing over open space.
          if (
            ny >= GROUND_Y &&
            P.vy > 0 &&
            T(Math.floor(P.x / TS), GR) === AIR &&
            P.x > runway &&
            path.some((o) => o.got)
          ) {
            ny = GROUND_Y - 8;
            P.vy = -1060;
            P.on = false;
            impulse = 0.45;
            ctx.fx.burst(P.x - cam, ny, "#5aeaff", 45);
            ctx.sfx("jump");
            wind = 0;
          }
        }
        P.y = ny;
        if (!P.on) stride = 0;
        else if (!grounded) {
          cue(slam ? "bigdrum" : wet ? "splash" : ny < GROUND_Y ? "landwood" : "land");
          stride = 0;
        } else if ((stride += Math.abs(P.vx) * dt) >= 85) {
          stride %= 85;
          cue(theme === "water" ? "stepwater" : ny < GROUND_Y ? "stepwood" : theme === "snow" ? "stepsnow" :
            theme === "desert" ? "stepdirt" : theme === "castle" || theme === "cave" ? "stepstone" : "stepgrass", 0.32);
        }
        if (P.on && slam && !g?.active)
          for (const box of caches)
            if (Math.abs(box.x - P.x) < 88 && !stash.has(box.x)) {
              stash.add(box.x);
              found++;
              secret = box.x;
              vault = 4;
              pocket = 0;
              cue("magic");
              call("secreto");
            }
        if (P.on && slam) {
          slam = false;
          ctx.fx.burst(P.x - cam, P.y, "#ffc53c", 27);
          for (const e of lev.ens)
            if (!e.dead && e.kind !== "wbug" && Math.abs(e.x - P.x) < (gear === "botas" ? 240 : 125)) {
              e.dead = 0.001;
              points += 150;
            }
        }
        // Count exposure only after leaving the listening shelter. Sprinting
        // through a shower, getting airborne or wearing the jacket keeps it off.
        if (theme === "desert" && !shelter && gear !== "chaqueta" && !P.win && !(guardian && P.x > lair - 300)) {
          const prev = sun;
          sun += dt;
          if (prev < 2 && sun >= 2) cue("thunder", .38);
          if (sun >= 4.2) {
            if (P.on && pace < 1) {
              cue("sizzle");
              ctx.fx.burst(P.x - cam, P.y - 80, "#eed54c", 20);
              hurt();
            }
            sun = 0;
          }
        } else sun = 0;
        if (guardian && P.x > lair) P.x = lair;
        for (const cp of lev.checks)
          if (P.x > cp && cp > check) {
            check = cp;
            points += 500;
            call("¡llegaste!");
            cue("bell");
            reserve = "escudo";
          }
        // ---- coins
        for (const k of lev.coins)
          if (!k.got && Math.abs(k.x - P.x) < 34 && Math.abs(k.y - (P.y - 40)) < 54) {
            k.got = true;
            coinsGot++;
            ctx.extraCoins++;
            cue("coin");
            ctx.fx.burst(k.x - cam, k.y, "#ffd93d", 6);
          }
        // ---- enemies
        P.inv = Math.max(0, P.inv - dt);
        for (const e of lev.ens) {
          if (e.dead > 0) {
            e.dead += dt;
            continue;
          }
          if (e.dead < 0) continue;
          if (e.kind === "walker" || e.kind === "spiky" || e.kind === "wbug") {
            const chase = lev.d >= 3 && e.kind === "walker" && (P.x - e.x) * P.face > 0 && Math.abs(P.x - e.x) < 300;
            if (chase) e.dir = P.face;
            const sp = chase ? 168 : e.kind === "wbug" ? 48 : e.kind === "spiky" ? 40 : 58;
            const nxe = e.x + e.dir * sp * dt;
            const tc = Math.floor((nxe + e.dir * 26) / TS),
              hit = solidTile(T(tc, GR - 1)) || !solidTile(T(tc, GR));
            if (nxe < e.x0 || nxe > e.x1 || (e.kind !== "wbug" && hit)) e.dir *= -1;
            else e.x = nxe;
          } else if (e.kind === "flyer") {
            e.x += e.dir * 70 * dt;
            if (e.x < e.x0 || e.x > e.x1) e.dir *= -1;
            e.ph += dt * 3;
          } else if (e.kind === "piranha") e.ph += dt;
          const out = e.kind === "piranha" ? (Math.abs(P.x - e.x) < 60 ? 0 : Math.max(0, Math.sin(e.ph * 1.6))) : 1;
          const ey = e.kind === "flyer" ? e.y + Math.sin(e.ph) * 34 : e.kind === "piranha" ? e.y - out * 78 : e.y;
          const eh = e.kind === "flyer" ? 44 : e.kind === "piranha" ? 70 * out : 52;
          if (e.kind === "piranha" && out < 0.2) continue;
          const overlapX = Math.abs(P.x - e.x) < HW + 26,
            overlapY = P.y > ey - eh && P.y - PH < ey + (e.kind === "piranha" ? 70 : 0);
          if (overlapX && overlapY && P.win === 0) {
            if (e.kind !== "wbug" && (slide > 0 || (e.kind === "piranha" && gear === "antorcha"))) {
              e.dead = 0.001;
              points += 220;
              cue(e.kind === "piranha" ? "sizzle" : "punch");
              ctx.fx.burst(e.x - cam, ey, "#ff7734", 32);
              continue;
            }
            const stompable = e.kind === "walker" || e.kind === "flyer" || e.kind === "wbug";
            if (stompable && P.vy > 80 && py0 <= ey - eh + 30) {
              chain++;
              points += 100 * chain;
              if (chain === 8) ctx.lives++;
              P.vy = gear === "botas" ? -880 : -720;
              P.on = false;
              if (e.kind === "wbug") {
                const gg = lev.gates[e.gate ?? -1];
                if (gg && gg.active && !gg.solved && gg.type === "bichos") {
                  if (answerGate(gg, e.idx ?? 0, e.x, ey - 30)) e.dead = 0.001;
                  else {
                    e.dir *= -1;
                  }
                }
              } else {
                e.dead = 0.001;
                cue(e.kind === "flyer" ? "flap" : "squish");
                ctx.fx.burst(e.x - cam, ey - 20, "#c9a46a", 10);
                ctx.fx.popup(e.x - cam, ey - 50, "×" + chain, "#fff");
              }
            } else if (e.kind !== "wbug") hurt();
          }
        }
        // ---- pits & flag
        if (P.y > OY + ROWS * TS + 160) {
          gear = "";
          perfect = false;
          ctx.hurt(P.x - cam, 900);
          respawn();
        }
        if (P.x > lev.flagX && P.win === 0 && gi === lev.gates.length && ctx.progress >= ctx.goal) {
          if (!ghost || elapsed < ghost.time) {
            trail.time = elapsed;
            records.set(key, trail);
          }
          points += Math.max(0, 90 - Math.floor(elapsed)) * 10 + (perfect ? 500 : 0);
          ctx.extraCoins += Math.floor(points / 1000);
          call("¡llegaste! +" + points);
          P.win = 0.001;
          cue("confetti", 0.65);
          ctx.fx.confetti(720);
        }
        const target = clamp(P.x - 300 + P.vx * 0.12, 0, Math.max(0, lev.W * TS - 720));
        cam += (target - cam) * Math.min(1, dt * 8);
        void t;
      },
      draw(g) {
        const t = ctx.t;
        g.save();
        if (shake > 0) g.translate(20 * shake * Math.sin(t * 80), shake * 15 * Math.cos(t * 70));
        const [LANDS, SOIL, GROWS] = ({
          meadow: [["meadow", "g1", "ruins", "lagoon"], "meadow", ["bush", "oak", "tulips", "sunflower"]], desert: [["desert", "g16", "mine", "sunset"], "desert", ["cactus", "redrock", "rock", "cactus"]],
          water: [["sea", "deep", "waterworks", "lagoon"], "river", ["reeds", "crystal", "reeds", "crystal"]], sunset: [["sunset", "ruins", "planet", "g8"], "sunset", ["bush", "deadtree", "rock", "oak"]],
          castle: [["castle", "g1", "volcano", "castle"], "castle", ["torch", "banner", "statue", "column"]], cave: [["cave", "mine", "waterworks", "cave"], "cave", ["crystal", "stalagmite", "mushroom", "lamp"]],
          night: [["night", "space", "jungle", "night"], "night", ["mushroom", "lamp", "deadtree", "pine"]], snow: [["snow", "peaks", "snow", "peaks"], "snow", ["snowpine", "snowman", "icerock", "snowpine"]],
        } as Record<string, [string[], string, string[]]>)[theme] ?? [["meadow"], "meadow", ["bush", "oak", "bush", "oak"]];
        const painted = scene(g, LANDS[n % LANDS.length], 0, { scroll: -cam * 0.22, bottom: GROUND_Y + 90 });
        if (!painted) {
        backdrop(g, ctx.W, ctx.H, theme, t);
        hills(g, 720, 560, 46, pal.h1, 4, cam * 0.12);
        hills(g, 720, 650, 56, pal.h2, 9, cam * 0.25);
        }
        for (let i = 0; i < (painted ? 0 : 6); i++)
          cloud(
            g,
            ((((i * 380 - cam * 0.18 + t * 6) % 2400) + 2400) % 2400) - 250,
            270 + (i % 3) * 66,
            0.9 + (i % 2) * 0.35,
            0.85,
          );
        // Different landmarks for the two routes through each biome.
        if (n >= 2 && !painted) {
          const tower = theme === "water" ? "#17467577" : "#53364c66";
          g.fillStyle = tower;
          for (let j = 0; j < 5; j++) {
            const x = j * 218 - ((cam * 0.3) % 218),
              y = 464 + 39 * Math.sin(j * 3);
            g.fillRect(x, y, 58, 710 - y);
            for (let k = 0; k < 3; k++) g.fillRect(x + k * 22, y - 18, 14, 18);
            g.fillStyle = "#ffe8a3";
            g.fillRect(x + 22, y + 29, 13, 30);
            g.fillStyle = tower;
          }
        }
        if (landmark) {
          const x = 520 - (cam * .6 % 1260);
          for (let u = x - 1260; u < stage.r + 180; u += 1260)
            if (u > stage.l - 190) art(g, landmark, u, GROUND_Y, route === 9 ? 215 : 188,
              { at: 1, alpha: .8, rot: route === 9 ? Math.sin(t * 2) * .16 : 0 });
        }
        // bushes
        for (let i = 0; i < 14; i++) {
          const bx = ((((i * 330 - cam * 0.55) % 4600) + 4600) % 4600) - 200;
          if (bx > stage.l - 150 && bx < stage.r + 150) {
            if (art(g, GROWS[(i * 3 + n) % 4], bx, GROUND_Y + 8, [96, 150, 118, 170, 104][i % 5], { at: 1, flip: !!(i & 1) })) continue;
            g.fillStyle = "rgba(60,150,70,.85)";
            g.beginPath();
            g.ellipse(bx, GROUND_Y - 6, 70, 34, 0, Math.PI, 0);
            g.ellipse(bx + 44, GROUND_Y - 6, 52, 26, 0, Math.PI, 0);
            g.fill();
          }
        }
        const c0 = Math.floor((cam + stage.l) / TS) - 1,
          c1 = Math.ceil((cam + stage.r) / TS) + 1; // beyond both ends of the world the ground goes on
        const marker = (i: number, x: number, y: number) => {
          g.fillStyle = colors[i];
          g.beginPath();
          g.arc(x, y, 17, 0, Math.PI * 2);
          g.fill();
          txt(g, ["◆", "●", "▲"][i], x, y, { size: 22, color: "#152048" });
        };
        // holes: before the ground, from the grass down to the end of the glass
        {
          const gap = (c: number) => c >= 0 && c < lev.W && T(c, GR) === AIR && T(c, GR + 1) === AIR, soil = theme === "castle" || theme === "cave" ? "dungeon" : "earth";
          let c = Math.max(0, c0); while (c > 0 && gap(c) && gap(c - 1)) c--;
          for (; c <= c1; c++) if (gap(c)) { const from = c; while (gap(c + 1)) c++; chasm(g, soil, from * TS - cam, (c + 1) * TS - cam, GROUND_Y, { ox: -cam, seed: from, glow: theme === "castle" || theme === "cave" }); }
        }
        // tiles
        for (let c = c0; c <= c1; c++)
          for (let r = 0; r < ROWS; r++) {
            const edge = Math.max(0, Math.min(lev.W - 1, c)), tt = lev.tiles[edge * ROWS + r];
            if (!tt || (edge !== c && tt !== GROUND)) continue;
            const x = c * TS - cam,
              y = OY + r * TS - (bump[c * 100 + r] ? Math.sin(Math.min(1, bump[c * 100 + r]) * Math.PI) * 14 : 0);
            if (tt === GROUND) {
              const topExposed = T(edge, r - 1) !== GROUND;
              if (floor(g, theme === "castle" || theme === "cave" ? "dungeon" : "earth", x, y, TS + 1, TS + 1, { ox: -cam, size: 330 })) {
                if (topExposed) {
                  floor(g, SOIL, x, y, TS + 1, 22, { ox: -cam, size: 330 });
                  g.fillStyle = "#ffffff40"; g.fillRect(x, y, TS + 1, 5); g.fillStyle = "#00000038"; g.fillRect(x, y + 20, TS + 1, 7);
                }
                continue;
              }
              g.fillStyle = lin(g, 0, y, 0, y + TS, [
                [0, "#9a6a3a"],
                [1, "#6b4524"],
              ]);
              g.fillRect(x, y, TS + 1, TS + 1);
              g.fillStyle = "rgba(0,0,0,.14)";
              g.fillRect(x + 10, y + 26, 10, 7);
              g.fillRect(x + 38, y + 44, 12, 7);
              if (topExposed) {
                g.fillStyle = pal.ground;
                g.fillRect(x, y, TS + 1, 16);
                g.fillStyle = "rgba(255,255,255,.28)";
                g.fillRect(x, y, TS + 1, 4);
                for (let k = 0; k < 4; k++) {
                  g.fillStyle = pal.ground;
                  g.beginPath();
                  g.moveTo(x + k * 16, y + 14);
                  g.lineTo(x + k * 16 + 8, y + 24);
                  g.lineTo(x + k * 16 + 16, y + 14);
                  g.fill();
                }
              }
            } else if (tt === BRICK) {
              if (fill(g, "brick", x, y, TS, TS / 2) && fill(g, "brick", x, y + TS / 2, TS / 2, TS / 2) && fill(g, "brick", x + TS / 2, y + TS / 2, TS / 2, TS / 2)) continue;
              g.fillStyle = "#c9702e";
              g.fillRect(x, y, TS, TS);
              g.strokeStyle = "#7a3f12";
              g.lineWidth = 3;
              g.strokeRect(x + 1.5, y + 1.5, TS - 3, TS - 3);
              g.beginPath();
              g.moveTo(x, y + 32);
              g.lineTo(x + TS, y + 32);
              g.moveTo(x + 32, y);
              g.lineTo(x + 32, y + 32);
              g.moveTo(x + 16, y + 32);
              g.lineTo(x + 16, y + TS);
              g.moveTo(x + 48, y + 32);
              g.lineTo(x + 48, y + TS);
              g.stroke();
              g.fillStyle = "rgba(255,255,255,.22)";
              g.fillRect(x + 3, y + 3, TS - 6, 5);
            } else if (tt === QBLOCK || tt === WBLOCK || tt === USED) {
              const used = tt === USED;
              const gold = fill(g, used ? "usedblock" : "starblock", x + 1, y + 1, TS - 2, TS - 2);
              if (!gold) card(g, x + 2, y + 2, TS - 4, TS - 4, {
                fill: used ? "#b9a98a" : "#ffe27a",
                fill2: used ? "#8a7a5c" : "#f0a41c",
                border: used ? "#6b5a3a" : "#fff3b0",
                r: 10,
                shadow: 0,
              });
              if (!used && !gold) txt(g, "?", x + 32, y + 35, { size: 44, color: "#fff7d6", stroke: "#a86d00", sw: 5 });
              if (tt === WBLOCK) {
                const gt = lev.gates[gi];
                const idx = gt ? [0, 1, 2].find((i) => gt.c0 + 4 + i * 4 === c) : undefined;
                if (gt?.active && idx !== undefined) marker(idx, x + 32, y - 24);
              }
            } else if (tt === STONE) {
              if (fill(g, "slab1", x, y, TS, TS)) continue;
              g.fillStyle = lin(g, x, y, x + TS, y + TS, [
                [0, "#b9bdc9"],
                [1, "#7c8296"],
              ]);
              rr(g, x + 1, y + 1, TS - 2, TS - 2, 8);
              g.fill();
              g.strokeStyle = "#5a6072";
              g.lineWidth = 2.5;
              g.stroke();
            } else if (tt === PIPE_TL || tt === PIPE_TR || tt === PIPE_BL || tt === PIPE_BR) {
              if (tt === PIPE_TL) { let rows = 1; while (T(c, r + rows) === PIPE_BL) rows++; if (post(g, "pipeup", x + TS, y, TS * 2 + 10, TS * rows)) continue; }
              else if (painted) continue;
              const left = tt === PIPE_TL || tt === PIPE_BL,
                cap = tt === PIPE_TL || tt === PIPE_TR;
              g.fillStyle = lin(
                g,
                x,
                0,
                x + TS,
                0,
                left
                  ? [
                      [0, "#3a9d3a"],
                      [0.5, "#7be07b"],
                      [1, "#2f8a2f"],
                    ]
                  : [
                      [0, "#2f8a2f"],
                      [0.6, "#4cb84c"],
                      [1, "#237023"],
                    ],
              );
              if (cap) {
                g.fillRect(x - (left ? 4 : 0), y, TS + 4, TS * 0.55);
                g.strokeStyle = "#1f5a1f";
                g.lineWidth = 3;
                g.strokeRect(x - (left ? 4 : 0) + 1.5, y + 1.5, TS + 1, TS * 0.55 - 3);
                g.fillRect(x + (left ? 2 : 0), y + TS * 0.55, TS - 2, TS * 0.45 + 1);
              } else {
                g.fillRect(x + (left ? 2 : 0), y, TS - 2, TS + 1);
              }
            } else if (tt === BARRIER) {
              if (fill(g, "crate", x + 2, y, TS - 4, TS)) { if (r === GR - 3) art(g, "lock", x + 32, y + 32, 46); continue; }
              g.fillStyle = lin(g, x, y, x + TS, y, [
                [0, "#6a3a2a"],
                [1, "#4a2418"],
              ]);
              g.fillRect(x + 6, y, TS - 12, TS + 1);
              g.strokeStyle = "#2a120a";
              g.lineWidth = 3;
              g.strokeRect(x + 7.5, y + 1.5, TS - 15, TS - 3);
              if (r === GR - 3) emoji(g, "🔒", x + 32, y + 32, 34);
            }
          }
        // doors
        const gt = lev.gates[gi];
        for (const [k, gg] of lev.gates.entries()) {
          if (gg.type !== "puertas") continue;
          for (let i = 0; i < 3; i++) {
            const dx = doorX(gg, i) - cam;
            if (dx < stage.l - 80 || dx > stage.r + 80) continue;
            const sh = gg.shake[i] > 0 ? Math.sin(gg.shake[i] * 60) * 4 : 0,
              open = gg.solved && gg.rd?.options[i].id === gg.rd?.target.id;
            g.save();
            g.translate(dx + sh, GROUND_Y);
            g.fillStyle = "rgba(0,0,0,.2)";
            g.beginPath();
            g.ellipse(0, 2, 40, 7, 0, 0, 6.283);
            g.fill();
            if (fill(g, open ? "exitdoor" : "doorgold", -40, -122, 80, 126)) { g.restore(); } else {
            g.fillStyle = open
              ? "#2a1a10"
              : lin(g, -30, -100, 30, 0, [
                  [0, "#b8743a"],
                  [1, "#7a4a22"],
                ]);
            rr(g, -30, -104, 60, 104, 14);
            g.fill();
            g.strokeStyle = "#4a2a12";
            g.lineWidth = 4;
            g.stroke();
            if (!open) {
              g.fillStyle = "#ffd93d";
              g.beginPath();
              g.arc(18, -52, 5, 0, 6.283);
              g.fill();
            }
            g.restore();
            }
            if (k === gi && gg.active && !gg.solved) marker(i, dx, GROUND_Y - 155);
            if (k === gi && gg.active && !gg.solved && Math.abs(P.x - doorX(gg, i)) < 46)
              txt(g, "▲", dx, GROUND_Y - 118, { size: 30, color: "#fff", stroke: "rgba(0,0,0,.6)", sw: 6 });
          }
        }
        // coins
        for (const k of lev.coins) {
          if (k.got) continue;
          const x = k.x - cam;
          if (x < stage.l - 30 || x > stage.r + 30) continue;
          const sq = Math.abs(Math.cos(t * 4 + k.x * 0.01));
          if (fill(g, "coin", x - 19, k.y - 19, 38, 38, { thin: Math.max(0.2, sq) })) continue;
          g.fillStyle = "#ffd93d";
          g.strokeStyle = "#b07d00";
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(x, k.y, 14 * Math.max(0.2, sq), 18, 0, 0, 6.283);
          g.fill();
          g.stroke();
        }
        // enemies
        for (const e of lev.ens) {
          if (e.dead < 0 || e.dead > 0.5) continue;
          const ex = e.x - cam;
          if (ex < stage.l - 90 || ex > stage.r + 90) continue;
          const sq = e.dead > 0 ? 0.25 : 1;
          if (e.kind === "piranha") {
            const out = Math.abs(P.x - e.x) < 60 ? 0 : Math.max(0, Math.sin(e.ph * 1.6)),
              ey = e.y - out * 78;
            g.save();
            g.translate(ex, ey);
            if (art(g, "jungleflower", 0, 34, 104, { at: 1, rot: Math.sin(t * 5) * 0.08 })) { g.restore(); continue; }
            g.fillStyle = "#2f8a2f";
            g.fillRect(-4, 0, 8, 80);
            g.fillStyle = lin(g, 0, -40, 0, 8, [
              [0, "#ff5a6b"],
              [1, "#c8283a"],
            ]);
            g.beginPath();
            g.arc(0, -22, 30, 0, 6.283);
            g.fill();
            g.fillStyle = "#fff";
            for (const [px2, py2] of [
              [-14, -34],
              [10, -40],
              [16, -22],
              [-18, -16],
            ] as const) {
              g.beginPath();
              g.arc(px2, py2, 6, 0, 6.283);
              g.fill();
            }
            g.fillStyle = "#4a0a14";
            g.beginPath();
            g.ellipse(0, -14, 16, 8 + out * 6, 0, 0, Math.PI);
            g.fill();
            g.fillStyle = "#fff";
            for (let k = -2; k <= 2; k++) g.fillRect(k * 6 - 2, -16, 4, 5);
            g.restore();
            continue;
          }
          g.save();
          const ey = e.kind === "flyer" ? e.y + Math.sin(e.ph) * 34 : e.y;
          g.translate(ex, ey);
          g.scale(e.dir < 0 ? 1 : -1, sq);
          g.fillStyle = "rgba(0,0,0,.2)";
          if (e.kind !== "flyer") {
            g.beginPath();
            g.ellipse(0, 2, 30, 7, 0, 0, 6.283);
            g.fill();
          }
          const beast = art(g, { spiky: "hedgehog", flyer: "bat", wbug: "e-ladybug", walker: "crab" }[e.kind as string] ?? "crab", 0, e.kind === "flyer" ? -22 : 4 - Math.abs(Math.sin(t * 9 + e.x * 0.01)) * 3, e.kind === "flyer" ? 66 : 68, { at: e.kind === "flyer" ? 0.5 : 1, rot: Math.sin(t * 9) * 0.06 });
          if (beast) {
            // painted
          } else if (e.kind === "spiky") {
            g.fillStyle = "#7a4ad6";
            g.beginPath();
            g.arc(0, -26, 26, 0, 6.283);
            g.fill();
            g.fillStyle = "#ffd93d";
            for (let k = 0; k < 7; k++) {
              const a = Math.PI + (k / 6) * Math.PI;
              g.beginPath();
              g.moveTo(Math.cos(a) * 22, -26 + Math.sin(a) * 22);
              g.lineTo(Math.cos(a) * 38, -26 + Math.sin(a) * 38);
              g.lineTo(Math.cos(a + 0.25) * 22, -26 + Math.sin(a + 0.25) * 22);
              g.fill();
            }
          } else if (e.kind === "flyer") {
            g.fillStyle = "#ff7a5a";
            g.beginPath();
            g.ellipse(0, -22, 24, 20, 0, 0, 6.283);
            g.fill();
            g.fillStyle = "rgba(255,255,255,.9)";
            const fl = Math.sin(t * 14) * 14;
            g.beginPath();
            g.ellipse(-8, -42 - fl * 0.4, 14, 8, -0.5 + fl * 0.02, 0, 6.283);
            g.ellipse(14, -42 - fl * 0.4, 14, 8, 0.5 - fl * 0.02, 0, 6.283);
            g.fill();
          } else {
            g.fillStyle = lin(g, 0, -56, 0, 0, [
              [0, e.kind === "wbug" ? "#6aa6ff" : "#b6783a"],
              [1, e.kind === "wbug" ? "#2b5fd0" : "#7a4a1e"],
            ]);
            g.beginPath();
            g.ellipse(0, -26, 31, 28, 0, 0, 6.283);
            g.fill();
          }
          if (!beast && (e.kind === "walker" || e.kind === "wbug")) {
            g.fillStyle = "#17223c";
            for (let j = -1; j <= 1; j += 2) {
              g.beginPath();
              g.ellipse(j * 18, -4 + 4 * j * Math.sin(t * 10), 12, 6, j * 0.18, 0, 6.284);
              g.fill();
            }
            g.fillStyle = e.kind === "wbug" ? "#72fff2" : "#ffe6ad";
            g.fillRect(-21, -18, 42, 4);
          }
          if (!beast && e.kind !== "spiky") {
            g.fillStyle = "#fff";
            g.beginPath();
            g.arc(-11, -32, 8, 0, 6.283);
            g.arc(11, -32, 8, 0, 6.283);
            g.fill();
            g.fillStyle = "#222";
            g.beginPath();
            g.arc(-9, -31, 4, 0, 6.283);
            g.arc(13, -31, 4, 0, 6.283);
            g.fill();
            g.strokeStyle = "#3a200c";
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(-20, -46);
            g.lineTo(-4, -40);
            g.moveTo(20, -46);
            g.lineTo(4, -40);
            g.stroke();
          }
          g.restore();
          if (e.kind === "wbug" && !e.dead && gt && e.gate === gi && gt.active && gt.rd) {
            marker(e.idx ?? 0, ex, ey - 90);
          }
        }
        // checkpoint, flag, castle
        for (const cp of lev.checks) {
          const x = cp - cam;
          if (x > stage.l - 40 && x < stage.r + 40) {
            if (art(g, "banner", x, GROUND_Y + 4, 150, { at: 1, alpha: check >= cp ? 1 : 0.75 })) { if (check >= cp) art(g, "star", x + 30, GROUND_Y - 160, 44); continue; }
            g.fillStyle = "#e8e8f0";
            g.fillRect(x, GROUND_Y - 150, 6, 150);
            g.fillStyle = check >= cp ? "#4ade80" : "#fbbf24";
            g.beginPath();
            g.moveTo(x + 6, GROUND_Y - 150);
            g.lineTo(x + 56, GROUND_Y - 130);
            g.lineTo(x + 6, GROUND_Y - 110);
            g.fill();
          }
        }
        const fx = lev.flagX - cam;
        if (fx > stage.l - 200 && fx < stage.r + 180) {
          const goalPic = art(g, "keep", fx + 370, GROUND_Y + 8, 330, { at: 1 }) && art(g, "e-finish", fx + 40, GROUND_Y + 4, 250, { at: 1 });
          if (!goalPic) {
          g.fillStyle = "#e8e8f0";
          g.fillRect(fx, GROUND_Y - 330, 8, 330);
          g.fillStyle = "#ffd93d";
          g.beginPath();
          g.arc(fx + 4, GROUND_Y - 336, 10, 0, 6.283);
          g.fill();
          g.fillStyle = "#ff5a6b";
          g.beginPath();
          g.moveTo(fx + 8, GROUND_Y - 320);
          g.lineTo(fx + 90, GROUND_Y - 290 + Math.sin(t * 4) * 4);
          g.lineTo(fx + 8, GROUND_Y - 260);
          g.fill();
          txt(g, "✝", fx + 44, GROUND_Y - 292, { size: 28, color: "#fff" });
          const cxx = fx + 260;
          g.fillStyle = lin(g, cxx, 0, cxx + 220, 0, [
            [0, "#b9bdc9"],
            [1, "#8a90a4"],
          ]);
          g.fillRect(cxx, GROUND_Y - 200, 220, 200);
          for (let i = 0; i < 4; i++) g.fillRect(cxx + i * 62, GROUND_Y - 238, 40, 40);
          g.fillStyle = "#3a2a1a";
          rr(g, cxx + 78, GROUND_Y - 110, 64, 110, 30);
          g.fill();
          }
        }
        if (ghost) {
          const i = Math.floor(elapsed * 15);
          if (ghost.x[i]) {
            g.globalAlpha = 0.33;
            actor(g, ghost.x[i] - cam, ghost.y[i]); person(g, ghost.x[i] - cam, ghost.y[i], 0.8, skin, t, { walk: 1 }); g.restore();
            g.globalAlpha = 1;

          }
        }
        for (const lift of lifts) {
          const x = lift.x - cam;
          if (x < stage.l - 90 || x > stage.r + 90 || lift.y >= GROUND_Y) continue;
          if (fill(g, lift.kind === 4 ? "platcloud" : lift.kind === 1 ? "platsteel" : "platwood", x - 82, lift.y - (lift.kind === 4 ? 10 : 2), 164, lift.kind === 4 ? 56 : 34)) {
            if (lift.kind === 2) txt(g, "››", x + 15 * Math.sin(t * 6), lift.y - 22, { size: 34, color: "#fff", stroke: "#203151", sw: 4 });
            continue;
          }
          if (lift.kind === 4) cloud(g, x - 55, lift.y - 8, 0.55, 0.9);
          g.fillStyle = lift.kind === 1 ? "#cf6148" : "#245378";
          rr(g, x - 76, lift.y, 152, 22, 10);
          g.fill();
          g.fillStyle = "#83e9ec";
          g.fillRect(x - 67, lift.y, 134, 5);
          if (lift.kind === 2)
            txt(g, "››", x + 15 * Math.sin(t * 6), lift.y - 22, { size: 34, color: "#fff", stroke: "#203151", sw: 4 });
        }
        if (coinsGot >= 5) {
          for (let i = 0; i < 3; i++) {
            const x = 223 + i * 137;
            g.fillStyle = "#182649ed";
            rr(g, x - 63, 811, 126, 70, 18);
            g.fill();
            txt(g, ["♥", "🗺", "🛡"][i] + " · 5", x, 846, { size: 30, color: "#ffd578" });
          }
        }
        if (wind) {
          const tint = colors[(wind - 1) % 3];
          g.strokeStyle = tint;
          g.lineWidth = 6;
          const path = winds[wind - 1];
          g.beginPath();
          g.moveTo(runway - cam, GROUND_Y);
          for (const orb of path) g.lineTo(orb.x - cam, orb.y);
          g.stroke();
          for (const orb of path)
            if (!orb.got) {
              if (prize && art(g, prize, orb.x - cam, orb.y + Math.sin(t * 4 + orb.x) * 4, 41)) continue;
              g.fillStyle = "#fffce7";
              g.beginPath();
              g.arc(orb.x - cam, orb.y, 14 + 3 * Math.sin(t * 9), 0, 6.29);
              g.fill();
              g.stroke();
            }
          for (let x = P.x + 56; x < runway && x < cam + 690; x += 92)
            txt(g, "›", x - cam, GROUND_Y - 30, { size: 54, color: tint, stroke: "#182541", sw: 4 });
        }
        // player
        if (theme === "water") {
          g.fillStyle = "#21baff66";
          g.fillRect(stage.l - 10, GROUND_Y - 100, stage.r - stage.l + 20, 100);
          g.fillStyle = "#21baff3d"; g.fillRect(stage.l - 10, GROUND_Y, stage.r - stage.l + 20, 300);
          const bx = 400 + Math.ceil((cam - 440) / 900) * 900 - cam;
          g.strokeStyle = "#fff";
          g.lineWidth = 4;
          g.beginPath();
          g.arc(bx, 681, 14, 0, 6.29);
          g.stroke();
          g.fillStyle = "#55eaff";
          if (!gt?.active) g.fillRect(180, 257, air * 50, 10);
        }
        if (sun >= 2) {
          if (!gt?.active) txt(g, "☂ →", 94, 370, { size: 40, color: "#efff82", stroke: "#152940", sw: 6 });
          g.fillStyle = "#cbff8a";
          for (let i = 0; i < 42; i++) g.fillRect(i * 18, (elapsed * 550 + i * 151) % 735, 3, 25);
        }
        if (gear === "antorcha") {
          g.save();

          g.fillStyle = "#ffcd43";
          g.beginPath();
          g.arc(P.x - cam + P.face * 38, P.y - 65, 19, 0, 6.29);
          g.fill();
          g.restore();
        }
        const label = (str: string, x: number, y: number) =>
          txt(g, str, x, y, { size: 21, color: "#fff", stroke: "#142247", sw: 5 });
        for (const box of caches)
          if (!box.taken && box.x - cam > stage.l - 60 && box.x - cam < stage.r + 60) {
            if (!art(g, "crate", box.x - cam, 746, 58, { at: 1 })) { g.fillStyle = "#874322"; g.fillRect(box.x - cam - 22, 696, 44, 48); }
            label("↓", box.x - cam, 675);
          }
        for (const box of caches)
          if (!stash.has(box.x) && box.x - cam > stage.l - 68 && box.x - cam < stage.r + 68) {
            const x = box.x - cam;
            g.strokeStyle = "#593325";
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(x - 42, 750);
            g.lineTo(x, 773);
            g.lineTo(x - 10, 787);
            g.lineTo(x + 36, 812);
            g.stroke();
            if (chart || found) label("🗝️ ↓", x, 819);
          }
        if (held || throwV) art(g, guardian ? "key" : "crate", (held ? P.x : throwX) - cam, held ? P.y - 110 : throwY, 58);
        if (guardianArt && ((gt?.active && gi >= duel) || strike || retreat > 0)) {
          const flee = retreat > 0 ? 1 - retreat / 1.55 : 0;
          const x = 568 + flee * 520 + strike * 80, y = 500 + 22 * Math.sin(t * 3) - flee * 280;
          const life = lev.gates.length - gi;
          for (let i = 0; i < life; i++) art(g, "bigshield", x + (i - (life - 1) / 2) * 41, y - 95, 38);
          if (strike) {
            const f = strike > 0 ? 1 - strike / .58 : -strike / .58;
            art(g, strike > 0 ? prize! : route === 9 ? "r-bigwave" : "pbfire",
              (P.x - cam) * (1 - f) + x * f, (P.y - 42) * (1 - f) + y * f, 78, { rot: 4 * f });
          }
          art(g, guardianArt, x, y, 156,
            { flip: retreat > 0, rot: .13 * Math.sin(t * 4) - flee * .7 });
        }
        if (guardian && lair - cam < stage.r + 100) {
          const x = lair + 125 - cam;
          g.save();
          g.translate(x, 650);
          g.rotate(0.08 * Math.sin(t * 5));
          if (who(g, "ogro-" + (dodges === 3 ? 12 : attack ? 7 : 1 + (Math.floor(t * 2) % 2)), 0, 96, 236, t)) { g.restore(); } else {
          g.fillStyle = dodges === 3 ? "#37ffc5" : "#842947";
          rr(g, -80, -95, 160, 190, 36);
          g.fill();
          g.fillStyle = "#18132c";
          rr(g, -68, -65, 136, 55, 20);
          g.fill();
          g.fillStyle = "#ffda58";
          g.fillRect(-49, -49, 33, 12);
          g.fillRect(16, -49, 33, 12);
          g.restore();
          }
          if (dodges === 3) art(g, "key", x, 455 + Math.sin(t * 4) * 8, 62);
          txt(g, dodges === 3 ? "↓" : "↑", x, 503, { size: 42, color: "#fff", stroke: "#172037", sw: 5 });
          if (attack) {
            g.fillStyle = "#ff5d25";
            g.fillRect(rock - cam - 42, 737, 84, 7);
            if (!art(g, "boulder", rock - cam, 295 + 393 * (attack / 1.23) ** 3, 84, { rot: t * 4 })) { g.beginPath(); g.arc(rock - cam, 295 + 393 * (attack / 1.23) ** 3, 34, 0, 6.29); g.fill(); }
          }
        }
        if (!gt?.active) {
          g.fillStyle = "#182943";
          g.fillRect(45, 240, 130, 12);
          g.fillStyle = "#39f4e6";
          g.fillRect(45, 240, 65 * pace, 12);
          if (reserve) label("🛡", 355, 242);
          label("★ " + points, 615, 251);
        }
        if (gear === "chaqueta" || gear === "botas") {
          g.fillStyle = "#ffc145";
          g.fillRect(P.x - cam - 23, P.y - (gear === "botas" ? 15 : 60), 46, 14);
        }
        if (pace === 2) {
          g.fillStyle = "#fff9";
          for (let i = 0; i < 4; i++) g.fillRect(P.x - cam - P.face * (50 + i * 9), P.y - 20 - i * 13, -P.face * 48, 3);
        }

        if (P.inv > 0) {
          g.strokeStyle = "#86fffa";
          g.lineWidth = 4;
          g.beginPath();
          g.arc(P.x - cam, P.y - 43, 54 + 3 * Math.sin(t * 9), 0, 6.284);
          g.stroke();
        }

        actor(g, P.x - cam, P.y + 4); person(g, P.x - cam, P.y + 4, stage.wide ? 1.05 : 0.95, skin, P.run, { walk: P.on && Math.abs(P.vx) > 20 ? 1 : 0, face: P.face, pose: P.on ? undefined : flying(P.vy) }); g.restore();
        for (const p of parts) {
          g.globalAlpha = clamp(p.life, 0, 1);
          g.fillStyle = p.c;
          g.fillRect(p.x - cam - 5, p.y - 5, 10, 10);
        }
        g.globalAlpha = 1;
        if (vault > 0) {
          g.fillStyle = "#151330";
          g.fillRect(0, 245, 720, 596);
          label(String(Math.ceil(vault)), 360, 325);
          for (let i = 0; i < 7; i++)
            if (!(pocket & (1 << i))) {
              g.fillStyle = "#ffc642";
              g.beginPath();
              g.ellipse(360 + 60 * (i - 3), 639, 14, 21, 0, 0, 6.29);
              g.fill();
            }
          actor(g, 360 + P.x - secret, 721); person(g, 360 + P.x - secret, 721, 0.95, skin, t, { walk: 1 }); g.restore();
        }
        // Show the jump direction at the actual obstacle when a runner stops against it.
        if (!gt?.active && P.on && !P.win && Math.abs(P.vx) < 25) {
          const ahead = Math.floor((P.x + 46) / TS);
          const feet = Math.round((P.y - OY) / TS);
          const jump = solidTile(T(ahead, feet - 1)) || !solidTile(T(ahead, feet));
          txt(g, jump ? "↗" : "→", P.x - cam + 52, P.y - 138 + Math.sin(t * 5) * 8,
            { size: 44, color: "#ffeb8a", stroke: "#122247", sw: 5 });
        }
        g.restore();
        // hud bits
        if (!gt?.active)
          txt(g, `◉ ${coinsGot}`, 60, 214, {
            size: 28,
            color: "#fff",
            stroke: "rgba(20,30,70,.8)",
            sw: 6,
            align: "left",
          });
        // Tie each pickup to its actual destination. When the rest of the
        // route is offscreen, compress the spacing at the edge in world order.
        if (gt?.active && gt.rd && !gt.solved && !vault) {
          const symbol = gt.type === "bloques" ? "↑" : gt.type === "puertas" ? "▲" : "↓";
          // The scrolling world extends behind the thumb buttons. Only the
          // central 720 units are reserved for play, including tappable badges.
          // Keep each leader anchored to the actual door, block or enemy.
          let left = 88;
          for (let i = 0; i < 3; i++) {
            const w = gt.rd.options[i];
            const enemy = gt.type === "bichos" ? lev.ens.find(e => e.gate === gi && e.idx === i) : undefined;
            const dest = (enemy?.x ?? doorX(gt, i)) - cam;
            const x = clamp(dest, left, 720 - 88 - (2 - i) * 156);
            left = x + 156;
            const y = gt.type === "bloques" ? 280 : 332;
            const end = gt.type === "bloques" ? 460 : gt.type === "puertas" ? GROUND_Y - 155 : (enemy?.y ?? GROUND_Y) - 90;
            const selected = chosen(ctx) === w;
            g.save();
            g.globalAlpha = selected ? 1 : .64;
            g.strokeStyle = colors[i];
            g.lineWidth = selected ? 7 : 4;
            g.beginPath(); g.moveTo(x, y+45);
            g.lineTo(clamp(dest, stage.l+12, stage.r-12),end); g.stroke();
            g.restore();
            marker(i, x, y+72);
            ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, y, 105, { box: 137, hl: +(ctx.hintOn && w === gt.rd.target) });
            if (selected) txt(g, symbol, x+42, y+72, { size: 28, color: "#fff", stroke: "#172037", sw: 4 });
          }
        }
      },
      down(p) {
        if (p.y >= 811 && p.y <= 881 && coinsGot >= 5) buy(Math.floor((p.x - 155) / 137));
        else if (p.y < GROUND_Y - 90) jumpPress();
        else taps = 0.7;
      },
      act: jumpPress,
      dir(d) {
        if (d === "right") taps = 0.17;
        if (d === "up") jumpPress();
        else if (d === "down") use();
      },
      hint() {
        ctx.sfx("flip");
      },
      dbg: () => ({
        x: Math.round(P.x),
        y: Math.round(P.y),
        vy: Math.round(P.vy),
        on: P.on,
        inv: +P.inv.toFixed(2),
        gi,
        gates: lev.gates.length,
        vx: P.vx,
        attack,
        dodges,
        guardian,
        lair,
        held,
        throwV,
        edge: !solidAt(P.x + HW + 40, P.y + 4, P.x + HW + 48, P.y + 30),
        wall: solidAt(P.x + HW + 12, P.y - 60, P.x + HW + 80, P.y - 8),
        foe: lev.ens.some(
          (e) => !e.dead && e.kind !== "wbug" && e.x > P.x && e.x - P.x < 150 && Math.abs(e.y - P.y) < 100,
        ),
        age: ctx.t - calledAt,
        gate: lev.gates[gi]?.active ? lev.gates[gi].type : null,
        positions: lev.gates[gi]?.active
          ? [0, 1, 2].map((i) =>
              lev.gates[gi].type === "bichos"
                ? lev.ens.find((e) => e.gate === gi && e.idx === i)?.x
                : doorX(lev.gates[gi], i),
            )
          : [],

        coins: coinsGot,
        W: lev.W,
        level: levelName(world, n),
        win: P.win,
      }),
      solve() {
        botOn = true;
      },
    };
  },
});
void ({} as Word);
