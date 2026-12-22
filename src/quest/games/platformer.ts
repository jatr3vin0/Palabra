import { T as V } from "../spoken";
import { axes } from "./thumbs";
import { onInterrupt } from "./interrupt";
import {
  bestRun,
  saveRun,
  pilgrimRoad,
  pursuit,
  remixes,
  type Run,
} from "./pilgrimRoad";
import { horizon } from "./horizons";
import { entryLift, pilgrimEntry, type EntryPiece } from "./pilgrimEntries";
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
import {
  type Look,
  PAL,
  backdrop,
  card,
  clamp,
  cloud,
  emoji,
  hills,
  lin,
  person,
  pilgrimLook,
  rng,
  rr,
  txt,
} from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import type { Word } from "../words";

const powers = ["botas", "chaqueta", "antorcha", "capa"];
const wearCalls = [V.avBoot, V.avJack, V.torchG, V.avCape];
const things = ["caja", "nabo", "bala", "bicho", "llave"];
const thingCalls = [V.avCrate, V.avRoot, V.avBall, V.avBug, V.avKey];
const chestNames = ["monedas", "muelle", "pájaro", "peligro"];
const chestCalls = [V.avCoins, V.avSpring, V.avBird, V.colDanger];
const counts = [
  "",
  V.pairCount1,
  V.pairCount2,
  V.pairCount3,
  V.pairCount4,
  V.pairCount5,
  V.pairCount6,
  V.pairCount7,
  V.pairCount8,
  V.pairCount9,
  V.pairCount10,
];
const flags = [
  "caminante",
  "volador",
  "planta",
  "coraza",
  "bicho",
  "perseguidor",
];
const modes = ["pan", "mapa", "llave", "escudo"];
const awardText = { size: 23, color: "#fff6c2", stroke: "#102139", sw: 5 };
const finishTitle = { ...awardText, size: 40 };
const finishLabel = { ...awardText, size: 32, color: "#fff" };
const merchant: Look = {
  style: "bun",
  hair: "#40253b",
  skin: "#bb7550",
  robe: "#188c83",
};
const effects = ["+1 vida", "Secretos", "Abrir paso", "6 s"];
const prices = [3, 5, 7, 5];
const priceCalls = [V.avThree, V.avFive, V.avSeven, V.avFive];
const look = () =>
  pilgrimLook(
    S().gender,
    S().skin,
    S().stage,
    (S().gear ?? {}) as Record<string, number>,
  );

export const TS = 64,
  ROWS = 12,
  GR = 8,
  OY = 232;
const GROUND_Y = OY + GR * TS; // y of the ground's top surface
const crossingLabel = { size: 21, color: "#fff", stroke: "#142247", sw: 5 };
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
export const levelName = (w: number, n: number) =>
  `Mundo ${w + 1}-${n + 1} · ${WORLDS[w].es}`;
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

type Coin = { x: number; y: number; got: boolean; rush?: boolean };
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
type Crossing = { lip: number; bank: number; bridge: boolean };
type Level = {
  W: number;
  tiles: Uint8Array;
  coins: Coin[];
  ens: En[];
  gates: Gate[];
  checks: number[];
  crossings: Crossing[];
  flagX: number;
  spawn: number;
  entry: ReturnType<typeof pilgrimEntry>;
  entryEnd: number;
  d: number;
};

export function build(world: number, n: number, rank = 0): Level {
  const d = Math.max(world * LEVELS_PER_WORLD + n, rank * 3);
  const entry = pilgrimEntry(world, n);
  let rnd = rng(3351 + (world * LEVELS_PER_WORLD + n) * 97);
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
    for (let i = 0; i < len; i++)
      for (let r = GR; r < ROWS; r++) set(c + i, r, GROUND);
    c += len;
  };
  const crossings: Crossing[] = [];
  const hole = (len: number, bridge = false) => {
    crossings.push({ lip: c * TS, bank: (c + len) * TS, bridge });
    for (let i = 0; i < len; i++) col(c + i);
    c += len;
  };
  const coin = (cc: number, r: number) =>
    coins.push({ x: px(cc), y: OY + r * TS + TS / 2, got: false });
  const walker = (cc: number, kind: En["kind"] = "walker") =>
    ens.push({
      kind,
      x: px(cc),
      y: GROUND_Y,
      dir: rnd() < 0.5 ? -1 : 1,
      dead: 0,
      x0: 0,
      x1: 0,
      ph: rnd() * 6,
    });
  const pipe = (cc: number, h: number) => {
    for (let j = 0; j < h; j++) {
      const r = GR - 1 - j;
      set(cc, r, j === h - 1 ? PIPE_TL : PIPE_BL);
      set(cc + 1, r, j === h - 1 ? PIPE_TR : PIPE_BR);
    }
  };

  // The workshop, slide and spring yard remain within easy reach of spawn.
  floor(24);
  for (let i = 0; i < 4; i++) {
    const col = 13 + i * 2;
    const row = GR - 4 - Number(world > 0 && (world + n + i) % 3 === 0);
    set(col, row, QBLOCK);
    coin(col + 1, row - 1);
  }
  for (let i = 0; i < 9; i++) {
    const x = px(4 + i);
    coins.push({
      x,
      y: GROUND_Y - 32 - entryLift(entry.terrain, x),
      got: false,
    });
  }

  const K = Math.min(6, 3 + Math.floor(d / 8));
  const maxGap = d >= 16 ? 4 : 3;
  const chunk = (k: EntryPiece) => {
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
      for (let i = 0; i < 3; i++)
        coin(c0 + 4 + i * 1, row - 1 - (i === 1 ? 1 : 0));
      if (d >= 1) walker(c0 + 9);
    } else if (k === "gap") {
      floor(3);
      const w = Math.min(
          maxGap,
          2 + (rnd() < 0.5 ? 1 : 0) + (d >= 12 && rnd() < 0.4 ? 1 : 0),
        ),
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
      for (let i = 0; i < h; i++)
        for (let j = 0; j <= i; j++) set(c + i, GR - 1 - j, STONE);
      floor(h);
      for (let i = 0; i < h; i++) coin(c0 + 3 + i, GR - 2 - i - 1);
      for (let i = 0; i < h; i++)
        for (let j = 0; j < h - i; j++) set(c + i, GR - 1 - j, STONE);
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
      walker(c0 + 4, "spiky");
      ens[ens.length - 1].y = GROUND_Y - 3 * TS;
      set(c0 + 3, GR - 3, BRICK);
      set(c0 + 4, GR - 3, QBLOCK);
    } else if (k === "platforms") {
      floor(3);
      const w = 5,
        g0 = c;
      // A late jump used to put the runner underneath the bridge, where
      // repeated swim strokes hit its underside. Give it a solid stepped lip.
      set(g0 - 2, GR - 1, STONE);
      set(g0 - 1, GR - 1, STONE);
      set(g0 - 1, GR - 2, STONE);
      hole(w, true);
      for (let i = 0; i < w; i++) {
        set(g0 + i, GR - 3, BRICK);
        if (i % 2) coin(g0 + i, GR - 5);
      } // a brick bridge: hop up, walk across
      floor(4);
    }
  };
  // The opening uses its own seed so terrain beyond the first junction
  // retains its established obstacle mix and Spanish supply order.
  for (const piece of entry.panels) chunk(piece);
  const entryEnd = c * TS;
  rnd = rng(900 + d * 131);
  const pool = (): EntryPiece[] => {
    const p: EntryPiece[] = [
      "flat",
      "blocks",
      "gap",
      "pipe",
      "stairs",
      "walkers",
    ];
    if (d >= 2) p.push("flyers", "platforms");
    if (d >= 3) p.push("piranha");
    if (d >= 6) p.push("spiky");
    return p;
  };
  const gateTypes = ["bloques", "puertas", "bichos"] as const;
  for (let s = 0; s < K; s++) {
    const nObs = 2 + (d >= 8 ? 1 : 0) + (d >= 20 ? 1 : 0);
    for (let o = 0; o < nObs; o++) {
      const p = pool();
      chunk(p[Math.floor(rnd() * p.length)]);
    }
    // the Spanish gate: a flat arena closed by a barrier that opens when the word is right
    floor(3);
    const type = gateTypes[(s + n + world) % 3],
      gs = c;
    floor(17);
    const bc = gs + 15;
    // Supply stations are optional. The road remains open.
    if (type === "bloques")
      for (const [i, off] of [4, 8, 12].entries()) {
        set(gs + off, GR - 4, WBLOCK);
        ens.push({
          kind: "wbug",
          x: -1,
          y: 0,
          dir: 0,
          dead: -2,
          x0: 0,
          x1: 0,
          ph: 0,
          gate: s,
          idx: i,
        });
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
    gates.push({
      type,
      c0: gs,
      barrierCol: bc,
      solved: false,
      active: false,
      rd: null,
      miss: 0,
      shake: [0, 0, 0],
    });
    floor(4);
    if (s === Math.floor(K / 2) - 1) checks.push(px(c - 3));
  }
  // A roaming patrol cannot force a jump into an unrelated word.
  for (const e of ens)
    if (e.kind === "walker") {
      e.x1 = c * TS;
      for (const station of gates) {
        const before = (station.c0 - 3) * TS,
          after = (station.c0 + 20) * TS;
        if (e.x < before) e.x1 = Math.min(e.x1, before);
        if (e.x > after) e.x0 = Math.max(e.x0, after);
      }
      // Keep room to walk beneath the birds. A ground patrol should not
      // force takeoff into a separate aerial patrol's flight corridor.
      for (const bird of ens) {
        if (bird.kind !== "flyer") continue;
        const entry = bird.x0 - 84, exit = bird.x1 + 84;
        if (e.x < entry) e.x1 = Math.min(e.x1, entry);
        if (e.x > exit) e.x0 = Math.max(e.x0, exit);
      }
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
  return {
    W,
    tiles,
    coins,
    ens,
    gates,
    checks,
    crossings,
    flagX: flagC * TS + 20,
    spawn: 3 * TS,
    entry,
    entryEnd,
    d,
  };
}

export const aventura: GameDef = mission(
  {
    id: "aventura",
    mechanic: "platformer",
    name: { es: "Aventura del Peregrino", en: "Pilgrim's Adventure" },
    icon: "🍄",
    howto: {
      es: "Corre hasta la bandera. Consigue equipo con la palabra que oyes.",
      en: "Reach the flag. Jump and collect gear using the word you hear.",
    },
    goal: 4,
    theme: "meadow",
    dpad: true,
    repeat: false,
    make(ctx) {
      const world = sel.world,
        n = sel.level;
      const lev = build(world, n, tier(ctx));
      const entryTiles = lev.tiles.subarray(0, (lev.entryEnd / TS) * ROWS);
      const theme = WORLDS[world % WORLDS.length].id;
      const pal = PAL[theme];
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
        parts: Array<{
          x: number;
          y: number;
          vx: number;
          vy: number;
          life: number;
          c: string;
        }> = [];
      onSurge(ctx, () => {
        P.inv = Math.max(P.inv, 6);
      });
      let botOn = false,
        botHold = 0,
        banner = 3.2;
      const T = (c: number, r: number) =>
        c < 0 || c >= lev.W
          ? STONE
          : r < 0
            ? AIR
            : r >= ROWS
              ? AIR
              : lev.tiles[c * ROWS + r];
      const setT = (c: number, r: number, t: number) => {
        if (c >= 0 && c < lev.W && r >= 0 && r < ROWS)
          lev.tiles[c * ROWS + r] = t;
      };
      const gateWords = (g: Gate) => g.rd?.options ?? [];
      const activate = (g: Gate) => {
        g.active = true;
        g.rd = ctx.round(3);
        // bugs of this gate get their words
        lev.ens
          .filter((e) => e.kind === "wbug" && e.gate === lev.gates.indexOf(g))
          .forEach((e) => (e.ph = e.idx ?? 0));
      };
      const doorX = (g: Gate, i: number) => (g.c0 + 4 + i * 4) * TS + TS / 2;
      const blockX = (g: Gate, i: number) => (g.c0 + 4 + i * 4) * TS + TS / 2;
      const solve = (g: Gate, x: number, y: number) => {
        g.solved = true;
        for (let r = 0; r < ROWS; r++)
          setT(
            g.barrierCol,
            r,
            T(g.barrierCol, r) === BARRIER ? AIR : T(g.barrierCol, r),
          );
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
      let key = levelKey(world, n),
        ghost: Run | undefined;
      let placement = 0,
        timeBonus = 0,
        damageSource = "",
        entryGift = "",
        pendingMilestones = 0,
        gripTime = 0,
        rushTaken = 0;
      const trail: Run = {
        time: 0,
        x: new Float32Array(9000),
        y: new Float32Array(9000),
      };
      let hammer = false;
      try {
        hammer = localStorage.getItem("pal.road.hammer") === "1";
      } catch {}
      const road = pilgrimRoad(
        ctx,
        world,
        n,
        skin,
        !!S().lv?.[levelKey(world, 3)],
        hammer,
      );
      let navigating = true,
        chasing = false,
        remix = 0,
        shift = false;
      const sprint = (e: KeyboardEvent) => {
        if (
          chasing &&
          e.type === "keydown" &&
          !e.repeat &&
          e.key.toLowerCase() === "b"
        )
          chase.buy();
        if (e.key === "Shift") shift = e.type === "keydown";
      };
      window.addEventListener("keydown", sprint);
      window.addEventListener("keyup", sprint);
      const cancel = onInterrupt(() => {
        shift = charging = wheel = false;
      });
      const chase = pursuit(
        ctx,
        world,
        skin,
        () => pay(3),
        () => addCoin(),
        () => coinsGot,
        () => gear,
      );
      let budget = Math.ceil(lev.flagX / 260) + 38;
      let lastSecond = budget,
        midway = false,
        timePoints = 0,
        finishLeft = 0,
        finishBulk = 0,
        finishEarned = 0,
        finishArrival = false,
        finishCount = -1,
        finishWait = 0,
        finishStarted = false,
        finishSpoken = false,
        finishHold = 0,
        streakCoins = 0,
        coinGoal = Math.min(35, 12 + world * 2 + n),
        total = 0,
        airCoins = 0,
        misses = 0;
      let gearBits = 0,
        wheel = false,
        shop = false,
        bag = false,
        carry = -1,
        charge = 0,
        charging = false,
        heavy = false,
        flyTime = 0,
        thrown = -1;
      let bird = 0,
        swarm = 0,
        capeTime = 0,
        boostJump = 0,
        loop = 0,
        sky = 0,
        stunX = -1,
        stunTime = 0,
        skyChests = 0;
      let stompTime = 0,
        stompX = 0,
        stompY = 0,
        stompRange = 0;
      let intro = 0,
        calledRain = -1,
        unlock = 0,
        exitKey = false,
        duck = 0,
        weakY = 0,
        phaseTime = 0,
        loot = 0,
        arrow = 0,
        ride = -1,
        switched = 0,
        rideTime = 0;
      let chest = 0,
        bellCount = 0,
        cracked = 0;
      const ridge = (x: number) => GROUND_Y - entryLift(lev.entry.terrain, x);
      const bridge = lev.gates.map((g, i) => ({
        x: (g.c0 + 15) * TS,
        open: false,
        side: (world + n + i) % 2 ? 1 : -1,
      }));
      const signs: {
        x: number;
        name: string;
        spoken: string;
        seen: boolean;
      }[] = [];
      for (let i = 1; i < lev.W; i++)
        if (T(i, GR) === AIR && T(i - 1, GR) === GROUND)
          signs.push({
            x: i * TS - 146,
            name: "¡corre!",
            spoken: V.templeHurry,
            seen: false,
          });
      for (const e of lev.ens) {
        const i =
          e.kind === "walker"
            ? lev.d >= 3
              ? 5
              : 0
            : e.kind === "flyer"
              ? 1
              : e.kind === "piranha"
                ? 2
                : e.kind === "spiky"
                  ? 3
                  : 4;
        if (i !== 4 && !signs.some((s) => s.name === flags[i]))
          signs.push({
            x: e.x - 168,
            name: flags[i],
            spoken: e.kind === "flyer" ? V.avBird : "",
            seen: false,
          });
      }
      for (let i = 0; i < lev.gates.length; i++)
        if ((world + n + i) % 5 === 1)
          signs.push({
            x: bridge[i].x - 72,
            name: "¡para!",
            spoken: V.avStop,
            seen: false,
          });
      const supplies = lev.gates.map((g, i) => ({
        x: g.c0 * TS - 80,
        kind: i % 3,
        taken: false,
        requested: (world + n + i) % 3,
        rung: false,
        wall: true,
      }));
      const wardrobe = ["escudo", "poción", "llave"];
      const stock = [V.avShield, V.avPotion, V.avKey];
      const heard = (v: string) => ctx.say(v);
      function milestone(century: boolean) {
        if (practice || highCue) pendingMilestones |= century ? 2 : 1;
        else heard(century ? V.avHundred : V.avFifty);
      }
      function addCoin(amount = 1) {
        ctx.extraCoins += amount;
        coinsGot += amount;
        const before = total;
        total += amount;
        if (Math.floor(before / 50) !== Math.floor(total / 50)) {
          if (Math.floor(before / 100) !== Math.floor(total / 100)) {
            chest = 5;
            milestone(true);
            ctx.lives++;
            ctx.fx.confetti(720);
            ctx.sfx("win");
          } else milestone(false);
        }
      }
      function pay(cost: number) {
        if (coinsGot < cost) return false;
        coinsGot -= cost;
        ctx.extraCoins -= cost;
        return true;
      }
      function equip(i: number, grant = false) {
        if (grant) gearBits |= 1 << i;
        if (gearBits & (1 << i)) {
          gear = powers[i];
          heard(wearCalls[i]);
          call(gear);
          ctx.sfx("flip");
        }
        wheel = false;
      }
      function lose(reason = "word") {
        damageSource = reason;
        perfect = false;
        misses++;
        gearBits &= ~(1 << powers.indexOf(gear));
        gear = "";
      }
      function stockUse() {
        if (!reserve) return;
        if (reserve === "poción") {
          ctx.lives++;
          ctx.sfx("good");
        } else if (reserve === "llave") {
          const gate = bridge.find((b) => !b.open && b.x >= P.x - 70);
          if (!gate) return;
          gate.open = true;
          unlock = 4;
          ctx.extraCoins += 2;
          ctx.fx.confetti(720);
        } else P.inv = 6;
        call(reserve);
        reserve = "";
      }
      function take(i: number) {
        held = true;
        carry = i;
        heavy = i === 0 || i === 2;
        charge = 0;
        call(things[i] + " · " + (heavy ? "pesado" : "ligero"));
        heard(thingCalls[i]);
        ctx.sfx("flip");
      }
      function release() {
        if (!charging || !held) return;
        charging = held = false;
        thrown = carry;
        carry = -1;
        throwX = P.x;
        throwY = P.y - 54;
        flyTime = 0;
        throwV = P.face * ((heavy ? 680 : 940) + charge * 520);
        ctx.sfx("pop");
      }
      function discover(x: number) {
        if (stash.has(x)) return;
        stash.add(x);
        found++;
        secret = x;
        vault = 4;
        pocket = 0;
        hammer = true;
        try {
          localStorage.setItem("pal.road.hammer", "1");
        } catch {}
        heard(V.avSecret);
        call("secreto · martillo");
      }

      const lifts = lev.gates.map((g, i) => ({
        x: (g.c0 + 16) * TS,
        y: 605,
        base: (g.c0 + 16) * TS,
        kind: (world + n + i) % 5,
        tilt: 0,
        t: 0,
      }));
      let pocket = 0,
        vault = 0,
        slide = 0,
        secret = -1,
        found = 0,
        chart = false;
      const stash = new Set<number>();
      let quote = -1;
      function unavailable(i: number) {
        if (i === 0 && ctx.lives >= 3) return "Salud completa";
        if (i === 1 && chart) return "Ya tienes mapa";
        if (i >= 2 && reserve) return "Bolsa llena";
        return coinsGot < prices[i] ? "Faltan monedas" : "";
      }
      function offer(i: number) {
        quote = i;
        heard(priceCalls[i]);
        ctx.sfx("flip");
      }
      function buy(i: number) {
        if (i < 0 || i >= 4) return;
        const reason = unavailable(i);
        if (reason) {
          ctx.fx.popup(360, 390, reason, "#ffa878");
          ctx.sfx("pop");
          return;
        }
        if (!pay(prices[i])) return;
        if (!shop) heard(priceCalls[i]);
        ctx.fx.burst(P.x - cam, P.y - 46, "#ffcb50", 36);
        call(modes[i] + " · " + effects[i]);
        if (i === 0) ctx.lives++;
        else if (i === 1) chart = true;
        else reserve = modes[i];
        shop = false;
        quote = -1;
        ctx.sfx("good");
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
      let coinTime = 0,
        coinRun = 0,
        gust = 0,
        windReady = true;

      let guardian = n === 3,
        attack = 0,
        dodges = 0,
        rock = 0,
        perfect = true;
      const lair = lev.flagX - 380;
      const attacks = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
        [1, 0, 2],
        [1, 2, 0, 1],
        [2, 0, 1, 0, 2, 1],
      ][world];
      const phase = () => attacks[dodges] ?? 3;
      const armor = [
        "#b26727",
        "#c2482d",
        "#0871a4",
        "#942557",
        "#55489e",
        "#5b3a8d",
        "#3a99bf",
        "#802746",
      ][world];
      const caches = supplies;
      const call = (msg: string) =>
        ctx.fx.popup(P.x - cam, P.y - 130, msg, "#fff295");
      // Intacto rewards a timed guard. The warning ring is a range
      // indicator, not an automatic shield. A miss leaves a recovery gap.
      let guardWindow = 0,
        guardRest = 0,
        blocks = 0,
        warning: En | undefined;
      function threat(range: number) {
        let nearest: En | undefined;
        for (const e of lev.ens) {
          if (e.dead || e.kind === "wbug" || e.kind === "piranha") continue;
          const dx = e.x - P.x;
          const dy = e.y + (e.kind === "flyer" ? 34 * Math.sin(e.ph) : 0) - P.y;
          const dist = Math.hypot(dx, dy);
          if (dist < range) {
            nearest = e;
            range = dist;
          }
        }
        return nearest;
      }
      function parry() {
        if (remix !== 2 || guardRest > 0 || !threat(248)) return false;
        guardWindow = 0.46;
        guardRest = 1.8;
        ctx.sfx("flip");
        return true;
      }
      const use = () => {
        if (P.win || ctx.over) return;
        if (navigating) {
          road.use();
          return;
        }
        if (chasing) {
          chase.low();
          return;
        }
        if (ride < 0 && !held && parry()) return;
        if (guardian && P.x > lair - 340 && phase() === 0) {
          duck = 0.76;
          return;
        }
        if (ride >= 0) {
          const gate = bridge[ride],
            dir = ctx.held("left") ? -1 : ctx.held("right") ? 1 : P.face;
          switched = dir === gate.side ? 1 : -1;
          call(switched > 0 ? "✓" : "¡peligro!");
          return;
        }
        if (
          P.on &&
          ((P.x >= 358 && P.x < 774) ||
            T(Math.floor(P.x / TS), Math.round((P.y - OY) / TS)) === STONE)
        ) {
          slide = 1;
          pace = 2;
          heard(V.avHill);
          return;
        }
        if (held) {
          charging = true;
          charge = 0;
          return;
        }
        if (guardian && Math.abs(P.x - lair) <= 310) {
          if (stunTime > 0 && Math.abs(P.x - stunX) < 84) {
            take(3);
            stunTime = 0;
          } else if (phase() === 3) take(4);
          else if (phase() === 2) take(2);
          return;
        }
        if (stunTime > 0 && Math.abs(P.x - stunX) < 84) {
          take(3);
          stunTime = 0;
          return;
        }
        for (const box of caches)
          if (!box.taken && Math.abs(P.x - box.x) < 90) {
            box.taken = true;
            take(box.kind);
            return;
          }
        if (P.on && Math.abs(P.x - 1380) < 70 && !practiceLock) {
          practice = 8;
          practiceX = 1380;
          chain = 0;
          P.vy = -955;
          P.on = false;
          call("×8");
          return;
        }
        if (P.x > 804 && P.x < 1200) {
          take(Math.min(2, Math.floor((P.x - 804) / 132)));
          return;
        }
        if (!P.on) {
          slam = true;
          P.vy = 1350;
          return;
        }
        if (reserve) stockUse();
        else if (coinsGot >= 3) buy(0);
      };
      function grantEntryGift(x: number, y: number, hadReserve: boolean) {
        switch (lev.entry.favor) {
          case "coins":
            addCoin(3 + n);
            entryGift = "+" + (3 + n) + "  ★";
            break;
          case "ward":
            P.inv = Math.max(P.inv, 4 + n);
            entryGift = "◈  " + (4 + n) + " s";
            break;
          case "current":
            gust = Math.max(gust, 3 + n * 0.5);
            entryGift = "Corriente  " + (3 + n * 0.5) + " s";
            break;
          case "spring":
            springTime = Math.max(springTime, 3 + n);
            entryGift = "Muelle  " + (3 + n) + " s";
            break;
          case "provisions":
            if (!hadReserve) {
              reserve = wardrobe[(n + 1) % wardrobe.length];
              entryGift = reserve + "  ◈";
            } else {
              addCoin(2 + n);
              entryGift = "+" + (2 + n) + "  ★";
            }
            break;
          case "torch":
            gearBits |= 1 << 2;
            if (n) addCoin(n);
            entryGift = "Antorcha" + (n ? "  +" + n + " ★" : "");
            break;
          case "grip":
            gripTime = 5 + n;
            entryGift = "❄  " + (5 + n) + " s";
            break;
          case "shelter":
            chart = true;
            P.inv = Math.max(P.inv, 3 + n);
            entryGift = "Mapa  ·  ◈ " + (3 + n) + " s";
            break;
        }
        ctx.fx.burst(x, y, lev.entry.edge, 58);
        ctx.fx.popup(x, y - 32, entryGift, lev.entry.edge);
      }
      const answerGate = (
        g: Gate,
        i: number,
        sx: number,
        sy: number,
      ): boolean => {
        const ok = gateWords(g)[i]?.id === g.rd?.target.id;
        if (ok) {
          const hadReserve = !!reserve;
          equip((gi + world + n) % 4, true);
          if (!reserve) reserve = wardrobe[gi % 3];
          points += 250;
          P.inv = Math.max(P.inv, 2.4);
          ctx.answer(true, sx - cam, sy);
          if (gi === 0) grantEntryGift(sx - cam, sy, hadReserve);
          solve(g, sx, sy);
          if (remix === 1 && !g.miss) {
            timeBonus += 2;
            budget += 2;
            lastSecond = Math.ceil(budget - elapsed);
            ctx.fx.popup(sx - cam, sy - 54, "+2 s", "#84faff");
          } else if (remix === 3) {
            // A correct delivery opens a fork: low singles or airborne doubles.
            for (let j = 0; j < 4; j++) {
              const px = (g.barrierCol - 1 + j * 0.72) * TS;
              lev.coins.push(
                { x: px, y: GROUND_Y - 40, got: false, rush: true },
                {
                  x: px,
                  y: GROUND_Y - 144 - 45 * Math.sin((j * Math.PI) / 3),
                  got: false,
                  rush: true,
                },
              );
            }
            ctx.fx.burst(
              g.barrierCol * TS - cam,
              GROUND_Y - 103,
              "#ffe87d",
              28,
            );
          }
          wait = 0.3;
          gi = Math.min(gi + 1, lev.gates.length);
        } else {
          lose();
          ctx.answer(false, sx - cam, sy, undefined);
          g.miss++;
          P.inv = 1.2;
          g.shake[i] = 0.5;
        }
        return ok;
      };
      const hurt = (source = "enemy") => {
        if (P.inv > 0 || P.win > 0) return;
        lose(source);
        ctx.hurt(P.x - cam, P.y - 60);
        P.inv = 1.7;
        P.vy = -620;
        P.on = false;
        P.vx = -P.face * 240;
      };
      const respawn = () => {
        stompTime = 0;
        P.x = check;
        P.y = GROUND_Y;
        P.vx = P.vy = 0;
        P.on = true;
        P.inv = 1.8;
      };
      const jumpPress = () => {
        if (ctx.over || P.win > 0) return;
        if (navigating) {
          road.leap();
          return;
        }
        if (chasing) {
          chase.leap();
          return;
        }
        // A fresh jump during the fourth descent primes the next impact.
        if (highCue && !P.on && chain === 4 && !highReady) {
          highReady = true;
          ctx.sfx("flip");
          ctx.fx.burst(P.x - cam, P.y - 36, "#6ffff4", 22);
          return;
        }
        if (!P.on && gear === "botas" && boostJump > 0) {
          boostJump = 0;
          P.vy = -880;
          ctx.sfx("jump");
          return;
        }
        if (wet && !P.on) {
          P.vy = -700;
          ctx.sfx("jump");
          return;
        }
        // Shortcuts start after a station and land before the next word comes into view.
        for (let i = 0; i < bridge.length; i++) {
          const door = bridge[i];
          if (door.open && P.on && Math.abs(P.x - door.x) < 58) {
            P.x = supplies[i + 1] ? supplies[i + 1].x - 72 : lair - 320;
            P.y = GROUND_Y;
            P.vx = P.vy = 0;
            P.inv = 2;
            cam = P.x - 270;
            check = P.x;
            ctx.fx.confetti(720);
            heard(V.avTrail);
            return;
          }
        }
        // ↑ at a door enters it
        const g = lev.gates[gi];
        if (g && g.active && !g.solved && g.type === "puertas" && P.on) {
          for (let i = 0; i < 3; i++)
            if (Math.abs(P.x - doorX(g, i)) < 46) {
              answerGate(g, i, doorX(g, i), GROUND_Y - 80);
              if (!g.solved) P.vx = -P.face * 200;
              return;
            }
        }
        P.buf = 0.13;
      };
      const solidAt = (
        x0: number,
        y0: number,
        x1: number,
        y1: number,
      ): boolean => {
        for (
          let c = Math.floor(x0 / TS);
          c <= Math.floor((x1 - 0.01) / TS);
          c++
        )
          for (
            let r = Math.floor((y0 - OY) / TS);
            r <= Math.floor((y1 - OY - 0.01) / TS);
            r++
          )
            if (solidTile(T(c, r))) return true;
        return false;
      };
      const prizeAt = (c: number) =>
        c >= 13 && c <= 19 ? (c - 13) / 2 : c % 4;
      let springTime = 0;
      const bumpTile = (c: number, r: number) => {
        const t = T(c, r);
        bump[c * 100 + r] = 0.001;
        for (const foe of lev.ens) {
          if (
            !foe.dead &&
            foe.kind === "spiky" &&
            Math.abs(foe.x - (c + 0.5) * TS) < 46 &&
            foe.y === OY + r * TS
          ) {
            foe.dead = 0.001;
            points += 450;
            addCoin(4);
            ctx.fx.burst(foe.x - cam, foe.y, "#fbb650", 32);
          }
        }
        if (t === QBLOCK) {
          setT(c, r, USED);
          const prize = prizeAt(c);
          heard(chestCalls[prize]);
          if (prize === 1) {
            springTime = 6;
            P.vy = -1360;
          }
          if (prize === 2) {
            bird = 3;
            gust = 3;
            P.inv = Math.max(P.inv, 3);
          }
          if (prize === 3) {
            swarm = 4;
            for (let i = 0; i < 5; i++)
              lev.ens.push({
                kind: "flyer",
                x: P.x + 104 + i * 76,
                y: GROUND_Y - 92 - (i % 2) * 78,
                dir: -1,
                dead: 0,
                x0: P.x - 160,
                x1: P.x + 520,
                ph: i,
              });
          }
          addCoin(prize === 0 ? 5 : 1);
          for (let i = 0; i < (prize === 0 ? 19 : 6); i++)
            parts.push({
              x: c * TS + 32,
              y: OY + r * TS,
              vx: ((i % 7) - 3) * 45,
              vy: -260 - 24 * i,
              life: 0.85,
              c: "#ffdc55",
            });
          ctx.sfx("good");
          ctx.fx.burst(c * TS + 32 - cam, OY + r * TS, "#ffd93d", 23);
          ctx.fx.popup(
            c * TS + 32 - cam,
            OY + r * TS - 20,
            chestNames[prize],
            "#ffe27a",
          );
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
      let skyStart = 0,
        summoned = false,
        practice = 0,
        practiceX = 1380,
        practiceLock = false,
        highCue = false,
        highReady = false,
        skyTaken = 0;
      const gearDrops = lev.gates.map((g, i) => ({
        x: (g.c0 + 1) * TS,
        kind: (world + n + i + 2) % 4,
        taken: false,
        vine: true,
        warned: false,
      }));
      function bootImpact(x: number, y: number, range: number) {
        stompX = x;
        stompY = y;
        stompRange = range;
        stompTime = 0.6;
        ctx.fx.burst(x - cam, y, "#ffbd55", 36);
        ctx.sfx("pop");
      }
      function updateBootImpact(dt: number) {
        if (!stompTime) return;
        const before = stompTime;
        stompTime = Math.max(0, stompTime - dt);
        if (before <= 0.42 || stompTime > 0.42) return;
        ctx.fx.burst(stompX - cam, stompY, "#7ef8ff", 54);
        ctx.fx.popup(stompX - cam, stompY - 105, V.duelDouble, "#a1ffff");
        ctx.sfx("good");
        for (const e of lev.ens) {
          if (
            !e.dead &&
            e.kind !== "wbug" &&
            e.kind !== "spiky" &&
            Math.abs(e.x - stompX) < stompRange &&
            Math.abs(e.y - stompY) < 78 &&
            !solidAt(
              Math.min(stompX, e.x),
              stompY - 46,
              Math.max(stompX, e.x) + 1,
              stompY - 44,
            )
          ) {
            e.dead = 0.001;
            points += 150;
            ctx.fx.burst(e.x - cam, e.y - 22, "#84efff", 16);
          }
        }
      }
      const shadePresets = [
        { inner: 55, outer: 192, clear: "#10051c00", edge: "#10051c88", top: 255, height: 575 },
        { inner: 55, outer: 540, clear: "#10051c00", edge: "#10051c88", top: 255, height: 575 },
        { inner: 80, outer: 370, clear: "#04123700", edge: "#0006229d", top: 298, height: 549 },
      ];
      const darkness: CanvasGradient[] = [];
      function paintDarkness(g: CanvasRenderingContext2D, x: number, y: number, preset: number) {
        const { inner, outer, clear, edge, top, height } = shadePresets[preset];
        let shade = darkness[preset];
        if (!shade) {
          shade = g.createRadialGradient(0, 0, inner, 0, 0, outer);
          shade.addColorStop(0, clear);
          shade.addColorStop(1, edge);
          darkness[preset] = shade;
        }
        g.save();
        g.translate(x, y);
        g.fillStyle = shade;
        g.fillRect(-x, top - y, 720, height);
        g.restore();
      }
      function drawBootImpact(g: CanvasRenderingContext2D) {
        if (!stompTime) return;
        const age = 0.6 - stompTime;
        g.save();
        for (let ring = 0; ring < 2; ring++) {
          const t = (age - ring * 0.18) / 0.42;
          if (t < 0 || t >= 1) continue;
          g.globalAlpha = (1 - t) * 0.88;
          g.strokeStyle = ring ? "#86ffff" : "#ffd15b";
          g.lineWidth = 9 - t * 7;
          g.beginPath();
          const radius = 18 + t * (stompRange * (ring ? 1 : 0.65) - 18);
          g.ellipse(
            stompX - cam,
            stompY - 2,
            radius,
            9 + t * 20,
            0,
            0,
            Math.PI * 2,
          );
          g.stroke();
        }
        g.restore();
      }
      // The spring yard is optional. Each successful rebound moves the next target.
      function rebound() {
        chain++;
        points += 100 * chain;
        if (chain === 8) {
          ctx.lives++;
          chest = 4;
          ctx.fx.confetti(720);
          ctx.sfx("win");
        }
        if (chain <= 8) {
          heard(counts[chain]);
          call(counts[chain]);
        }
        const launch = chain === 5 && highReady;
        if (chain === 5) {
          highCue = highReady = false;
          addCoin(5);
          if (launch) {
            skyStart = P.x + 76;
            sky = 3;
            skyTaken = skyChests = 0;
            ctx.fx.burst(P.x - cam, P.y, "#ffd454", 72);
            ctx.fx.confetti(720);
            ctx.sfx("win");
          }
        }
        P.vy = launch
          ? -Math.sqrt(2 * GRAV * Math.max(156, P.y - 344))
          : chain >= 5
            ? -1240
            : chain >= 3
              ? -1020
              : gear === "botas" || ctx.held("up")
                ? -880
                : -720;
        P.on = false;
        ctx.sfx("pop");
      }
      function sample(x: number, y: number) {
        const frame = Math.floor(elapsed * 15);
        if (frame < trail.x.length) {
          trail.x[frame] = x;
          trail.y[frame] = y;
        }
      }
      function drawReward(g: CanvasRenderingContext2D) {
        if (chest > 0) {
          // The lid lifts and the new heart rises out of the coin chest.
          const open = Math.min(1, (5 - chest) * 2.8);
          g.save();
          g.translate(77, 355);
          g.fillStyle = "#6e331d";
          rr(g, -36, -13, 72, 44, 9);
          g.fill();
          g.strokeStyle = "#ffce53";
          g.lineWidth = 5;
          g.stroke();
          g.save();
          g.translate(-36, -13);
          g.rotate(-0.84 * open);
          rr(g, 0, -16, 72, 17, 6);
          g.fill();
          g.stroke();
          g.restore();
          g.fillStyle = "#ffe889";
          g.fillRect(-7, -16, 14, 25);
          g.translate(0, -15 - open * 42 + Math.sin(ctx.t * 6) * 4);
          g.fillStyle = "#f63961";
          g.strokeStyle = "#fff5cf";
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(0, 17);
          g.bezierCurveTo(-45, -9, -12, -31, 0, -13);
          g.bezierCurveTo(12, -31, 45, -9, 0, 17);
          g.fill();
          g.stroke();
          g.restore();
          txt(g, "vida extra", 83, 411, awardText);
        } else if (airCoins > 1) {
          const run = Math.min(10, airCoins);
          g.fillStyle = "#142340ed";
          rr(g, 42, 269, 138, 67, 15);
          g.fill();
          txt(g, "×" + run, 111, 293, awardText);
          for (let i = 0; i < 10; i++) {
            g.fillStyle =
              i < run ? (run === 10 ? "#6affde" : "#ffca42") : "#475f7e";
            g.fillRect(53 + i * 12, 313, 9, 12);
          }
        }
      }
      function complete() {
        if (P.win || ctx.over) return;
        if (
          (remix === 2 && !perfect) ||
          (remix === 3 && total < coinGoal) ||
          (remix === 1 && elapsed > budget)
        ) {
          ctx.finish(false);
          return;
        }
        trail.time = elapsed;
        trail.coins = total;
        timePoints = Math.max(0, budget - Math.floor(elapsed)) * 10;
        finishLeft = timePoints / 10;
        finishBulk = Math.max(0, finishLeft - 10);
        points += perfect ? 500 : 0;
        trail.points = points + timePoints;
        placement = saveRun(key, trail);

        ctx.extraCoins += Math.floor(trail.points / 1000);
        call(V.avFlag);
        stompTime = 0;
        shop = wheel = bag = false;
        P.win = 0.001;
        if (timePoints) {
          const waiting = () => P.win > 0 && !finishArrival && !ctx.over;
          const end = () => {
            finishArrival = true;
          };
          (
            ctx.say as (
              text: string,
              played: () => void,
              valid: () => boolean,
              started: undefined,
              pace: number,
              unavailable: () => void,
            ) => void
          )(V.avFlag, end, waiting, undefined, 1, end);
        } else heard(V.avFlag);
        ctx.sfx("win");
        ctx.fx.confetti(720);
      }
      function bankTime(seconds: number) {
        finishLeft -= seconds;
        const credit = seconds * 10;
        finishEarned += credit;
        points += credit;
      }
      function tally(dt: number) {
        const before = P.win;
        P.win += dt;
        P.x += 120 * (Math.min(0.7, P.win) - Math.min(0.7, before));
        P.vx = P.win < 0.7 ? 120 : 0;
        if (!timePoints) {
          if (placement === 1 && before < 1.05 && P.win >= 1.05)
            heard(V.avRecord);
          if (P.win > 1.8) ctx.finish(true);
          return;
        }
        if (finishHold > 0) {
          if ((finishHold -= dt) <= 0) ctx.finish(true);
          return;
        }
        if (finishLeft > 10) {
          // The arcade tally rapidly transfers the surplus before the ten
          // individually spoken seconds, without changing their total value.
          const remaining =
            10 + Math.ceil(finishBulk * Math.max(0, 1 - P.win / 0.72));
          bankTime(finishLeft - remaining);
          return;
        }
        // Let the arrival line finish before the first spoken number.
        // A missing or stalled recording must not hold the finish forever.
        if (P.win < 0.72 || (!finishArrival && P.win < 7.5)) return;
        finishArrival = true;
        if (finishCount < 0) {
          const second = finishLeft;
          finishCount = second;
          finishWait = 0;
          finishSpoken = finishStarted = false;
          const valid = () => finishCount === second && !ctx.over;
          const start = () => {
            if (!valid()) return;
            finishStarted = true;
            finishWait = 0;
          };
          const end = () => {
            if (valid()) finishSpoken = true;
          };
          (
            ctx.say as (
              text: string,
              played: () => void,
              valid: () => boolean,
              started: () => void,
              pace: number,
              unavailable: () => void,
            ) => void
          )(counts[second] || V.avZero, end, valid, start, 1, end);
        }
        if ((finishWait += dt) < (finishStarted ? 2.4 : 1.35) && !finishSpoken)
          return;
        finishCount = -1;
        if (finishLeft > 0) {
          bankTime(1);
          ctx.sfx("tick");
        } else {
          if (placement === 1) heard(V.avRecord);
          finishHold = 0.72;
        }
      }
      return {
        destroy() {
          window.removeEventListener("keydown", sprint);
          window.removeEventListener("keyup", sprint);
          cancel();
        },
        update(dt) {
          if (ctx.over) return;
          const t = ctx.t;
          const steer = Number(ctx.held("right")) - Number(ctx.held("left"));
          if (navigating) {
            const entered = road.update(dt, steer, botOn);
            if (road.mode() === 2 && road.damaged()) {
              if (!ctx.over) ctx.finish(false);
              return;
            }
            if (entered) {
              navigating = false;
              remix = road.mode();
              key += "-" + remix;
              ghost = bestRun(key);
              if (ghost) heard(V.avRecord);
            }
            return;
          }
          if (P.win > 0) {
            tally(dt);
            return;
          }
          // The platforming and pursuit views share a clock.
          if ((remix === 1 && elapsed >= budget) || (remix === 2 && !perfect)) {
            ctx.finish(false);
            return;
          }
          const seconds = Math.ceil(budget - elapsed);
          if (seconds < lastSecond) {
            lastSecond = seconds;
            // The next obstacle needs the speech slot at the start of a beat.
            if (seconds > 0 && seconds <= 10 && (!chasing || chase.canCount()))
              heard(counts[seconds]);
          }
          chest = Math.max(0, chest - dt);
          if (chasing) {
            const oldLives = ctx.lives,
              oldMisses = chase.mistakes();
            const finished = chase.update(dt, steer, botOn);
            if (ctx.lives < oldLives || chase.mistakes() > oldMisses)
              lose("pursuit");
            elapsed += dt;
            // Negative x marks a front-facing pursuit frame in the same recording.
            sample(-chase.runnerX(), chase.runnerY());
            if (finished && !ctx.over) {
              chasing = false;
              complete();
            }
            return;
          }
          updateBootImpact(dt);
          if (pendingMilestones && !practice && !highCue) {
            // The spring count and its jump cue are time-critical. Post the
            // earned milestone as soon as the spring sequence releases the radio.
            const century = !(pendingMilestones & 1);
            pendingMilestones &= century ? ~2 : ~1;
            milestone(century);
          }
          if (charging) {
            charge = Math.min(1, charge + dt * 1.8);
            if (!ctx.held("down") || botOn) release();
          }
          if (P.on) airCoins = 0;
          duck -= dt;
          gripTime = Math.max(0, gripTime - dt);
          bird -= dt;
          swarm -= dt;
          stunTime -= dt;
          unlock -= dt;
          loot -= dt;
          for (const s of signs)
            if (!s.seen && P.x >= s.x - 255) {
              s.seen = true;
              if (s.spoken) heard(s.spoken);
            }
          if (!intro && P.x >= 310) {
            intro = 1;
            heard(V.avHill);
          }
          if (
            theme === "desert" &&
            !practice &&
            elapsed % 9 >= 6 &&
            calledRain !== Math.floor(elapsed / 9)
          ) {
            calledRain = Math.floor(elapsed / 9);
            heard(V.bubRain);
          }
          if (theme === "water" && intro === 1 && P.x > 960) {
            intro = 2;
            heard(V.avCurrent);
          }
          if (remix === 2) {
            guardRest = Math.max(0, guardRest - dt);
            guardWindow = Math.max(0, guardWindow - dt);
            const near = threat(248);
            if (near && near !== warning && !guardRest && P.inv <= 0)
              heard(V.avShield);
            warning = near;
            if (botOn && near && P.inv <= dt && guardRest <= 0) {
              // Project a short approach so a fly-by above the runner doesn't
              // spend the guard needed for a second attacker.
              for (const e of lev.ens) {
                if (e.dead || e.kind === "wbug" || e.kind === "piranha")
                  continue;
                const lead = 0.055;
                const dy =
                  P.y +
                  P.vy * lead -
                  e.y -
                  (e.kind === "flyer" ? 34 * Math.sin(e.ph + 3 * lead) : 0);
                if (
                  Math.abs(
                    (guardian
                      ? Math.min(lair, P.x + P.vx * lead)
                      : P.x + P.vx * lead) - e.x,
                  ) < 51 &&
                  dy > -(e.kind === "flyer" ? 44 : 52) &&
                  dy < PH
                ) {
                  use();
                  break;
                }
              }
            }
          }
          if (botOn && ctx.lives === 1 && reserve === "poción") stockUse();
          if (
            botOn &&
            P.inv <= 0 &&
            reserve === "escudo" &&
            lev.ens.some(
              (e) => !e.dead && e.kind !== "wbug" && Math.abs(e.x - P.x) < 160,
            )
          )
            stockUse();
          banner = Math.max(0, banner - dt);
          // ---- gates wake up when they come into view
          const g = lev.gates[gi];
          if (g && !g.active && cam + 720 > g.c0 * TS) activate(g);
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
            for (let i = 0; i < gg.shake.length; i++)
              gg.shake[i] = Math.max(0, gg.shake[i] - dt);
          if (wait > 0) wait -= dt;
          // ---- input
          let ax = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0),
            jumpHeld = ctx.held("up");
          if (botOn) {
            const gg = lev.gates[gi];
            ax = 1;
            jumpHeld = botHold > 0;
            // Use the same second jump or swim stroke a player can take
            // when the projected landing is beyond the edge.
            if (
              !P.on &&
              P.vy > 0 &&
              P.y > GROUND_Y - 112 &&
              (wet || (gear === "botas" && boostJump > 0)) &&
              !solidAt(P.x - HW, GROUND_Y + 4, P.x + HW, GROUND_Y + 16)
            ) {
              jumpPress();
              botHold = 0.35;
            }
            botHold = Math.max(0, botHold - dt);
            const wall =
              solidAt(P.x + HW + 70, P.y - 60, P.x + HW + 80, P.y - 8) ||
              solidAt(P.x + HW + 12, P.y - 60, P.x + HW + 20, P.y - 8);
            let crossing: Crossing | undefined;
            for (const gap of lev.crossings) {
              if (gap.lip < P.x - HW) continue;
              if (gap.lip - P.x < 190) crossing = gap;
              break;
            }
            const stepsDown = solidAt(
              P.x + HW + 28, P.y + 4, P.x + HW + 37,
              Math.min(GROUND_Y + 16, P.y + TS * 2 + 8),
            );
            const edge = P.on && (
              crossing && !crossing.bridge && Math.abs(P.y - GROUND_Y) < 4
                ? crossing.lip - P.x <= 35
                : !stepsDown && !solidAt(P.x + HW + 40, P.y + 4, P.x + HW + 48, P.y + 30)
            );
            if (crossing && !crossing.bridge && !P.on && P.vx > 0 &&
                P.x < crossing.lip && P.y < GROUND_Y) {
              const pull = wet ? GRAV * 0.52 : GRAV;
              const descent = Math.sqrt(P.vy ** 2 + 2 * pull * (GROUND_Y - P.y));
              const landing = P.x + Math.max(P.vx, RUN * 0.84) * (descent - P.vy) / pull;
              if (landing > crossing.lip - 9 && landing < crossing.bank - HW + 5) {
                const brake = P.vx ** 2 / 4100;
                if (crossing.lip - P.x < brake + 53) ax = -1;
              }
            }
            let foe = false;
            let unsafeJump = false;
            for (const e of lev.ens) {
              if (e.dead || e.kind === "wbug" || Math.abs(e.x - P.x) > 330)
                continue;
              if (e.kind !== "flyer") {
                if (e.x > P.x && e.x - P.x < 150 && Math.abs(e.y - P.y) < 100)
                  foe = true;
                continue;
              }
              if (!P.on || e.x < P.x - 120) continue;
              // Ground clearance and the rising arc are different tests.
              // Hold at a gap while a flight crosses the takeoff corridor.
              const altitude = e.y + Math.sin(e.ph) * 34;
              if (e.x > P.x && e.x - P.x < 105 && P.y - PH < altitude - 5)
                foe = true;
              for (let lead = 0.06; lead <= 0.39; lead += 0.055) {
                const flightX = clamp(e.x + e.dir * 70 * lead, e.x0, e.x1);
                const flightY = e.y + Math.sin(e.ph + 3 * lead) * 34;
                const run = clamp(P.vx || RUN * 0.84, 160, RUN * 1.32);
                const impulse =
                  JV *
                  (gear === "botas" ? 1.09 : 1) *
                  (springTime > 0 ? 1.19 : slide > 0 ? 1.15 : 1);
                const y = P.y - impulse * lead + 0.5 * GRAV * lead ** 2;
                if (
                  Math.abs(flightX - P.x - run * lead) < HW + 32 &&
                  y > flightY - 47 &&
                  y - PH < flightY + 6
                ) {
                  unsafeJump = true;
                  break;
                }
              }
            }
            if ((wall || edge || foe) && P.on && P.buf <= 0) {
              if (!unsafeJump) {
                P.buf = 0.13;
                botHold = 0.55;
                jumpHeld = true;
              } else if (wall || edge) {
                // Snow inertia can carry a stopped input over a waiting lip.
                if (edge && P.vx > 52) ax = -1;
                else ax = 0;
              }
            }
            if (
              gg &&
              gg.active &&
              !gg.solved &&
              wait <= 0 &&
              P.x >= gg.c0 * TS - 144
            ) {
              const k = gateWords(gg).findIndex(
                (w) => w.id === gg.rd?.target.id,
              );
              if (gg.type === "bloques") {
                const tx = blockX(gg, k);
                ax = Math.abs(P.x - tx) < 14 ? 0 : Math.sign(tx - P.x);
                if (P.y <= GROUND_Y - 4 * TS + 1 && Math.abs(P.x - tx) < 95) {
                  ax = -1;
                  P.buf = 0;
                  botHold = 0;
                } else if (Math.abs(P.x - tx) < 22 && P.on && P.buf <= 0) {
                  P.buf = 0.13;
                  botHold = 0.5;
                }
              } else if (gg.type === "puertas") {
                const tx = doorX(gg, k);
                ax = Math.abs(P.x - tx) < 10 ? 0 : Math.sign(tx - P.x);
                if (Math.abs(P.x - tx) < 14 && P.on) {
                  jumpPress();
                }
              } else {
                const bug = lev.ens.find(
                  (e) =>
                    e.kind === "wbug" &&
                    e.gate === gi &&
                    e.idx === k &&
                    !e.dead,
                );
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
          sample(P.x, P.y);
          if (vault > 0) {
            vault -= dt;
            P.x = clamp(P.x + ax * RUN * dt, secret - 240, secret + 240);
            for (let j = 0; j < 7; j++)
              if (
                !(pocket & (1 << j)) &&
                Math.abs(P.x - (secret + 60 * (j - 3))) < 23
              ) {
                pocket |= 1 << j;
                addCoin();
                ctx.sfx("good");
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
          if (loop > 0) {
            loop = Math.max(0, loop - dt);
            const theta = (1 - loop / 0.94) * Math.PI * 2;
            P.x = 754 + 124 * Math.sin(theta);
            P.y = GROUND_Y - 124 + 124 * Math.cos(theta);
            if (loop <= 0) {
              P.on = false;
              P.vy = -1190;
              P.vx = 570;
              slide = 0.54;
              ctx.fx.burst(P.x - cam, P.y, "#7effea", 38);
            }
            return;
          }
          if (ride >= 0) {
            rideTime += dt;
            const platform = lifts[ride];
            if (ax) P.face = ax;
            if (rideTime <= 1.15) {
              P.x = platform.x = platform.base + Math.sin(rideTime * 4) * 64;
              P.y = platform.y = 605 - rideTime * 95;
              return;
            }
            if (rideTime <= 2.05) {
              const part = (rideTime - 1.15) / 0.9;
              const side = switched > 0 ? arrow : -arrow;
              P.x = platform.x =
                platform.base -
                64 +
                side * 160 * (switched > 0 ? part : Math.sin(6.28 * part));
              P.y = platform.y =
                496 -
                (switched > 0 ? 90 * part : 90 * (1 - Math.cos(6.28 * part)));
              return;
            }
            {
              if (switched > 0) {
                P.vx = bridge[ride].side * 365;
                P.vy = -1040;
                P.on = false;
                points += 250;
                addCoin(3);
                platform.t = 1;
                ctx.fx.burst(P.x - cam, P.y, "#89ffe2", 38);
              } else {
                platform.t = 0.05;
                P.vx = -235;
                P.vy = -410;
                P.on = false;
                hurt();
              }
              ride = -1;
            }
          }

          for (const lift of lifts) {
            const old = lift.x;
            const offset = P.x - old;
            const riding =
              P.on &&
              Math.abs(offset) < 76 &&
              Math.abs(P.y - lift.y - lift.tilt * offset) < 8;
            if (lift.kind === 0) {
              // Weight sets the torque. Unloaded boards return to horizontal.
              const torque = riding ? clamp(offset / 168, -0.36, 0.36) : 0;
              lift.tilt += (torque - lift.tilt) * Math.min(1, dt * 7);
            }
            lift.x = lift.base + Math.sin(elapsed * 2) * 95;
            lift.y =
              605 +
              (lift.kind === 1
                ? lift.t * 170
                : lift.kind === 3
                  ? Math.cos(elapsed * 2) * 90
                  : 0);
            if (lift.t > 0) {
              lift.t += dt;
              if (lift.t > 2) lift.t = 0;
            }
            if (riding) {
              P.x += lift.x - old + (lift.kind === 2 ? dt * 150 : 0);
              if (lift.kind === 0) P.y = lift.y + offset * lift.tilt;
            }
          }
          if (g && P.x > (g.barrierCol + 1) * TS && !g.solved) {
            solve(g, P.x, P.y);
            gi++;
          }
          if (P.on) {
            chain = 0;
            highCue = highReady = false;
          }
          for (const drop of gearDrops) {
            if (
              !drop.taken &&
              Math.abs(P.x - drop.x) < 38 &&
              Math.abs(P.y - 582) < 54
            ) {
              drop.taken = true;
              equip(drop.kind, true);
              ctx.fx.burst(drop.x - cam, 534, "#ffdc60", 32);
            }
            if (!drop.vine) continue;
            const dx = drop.x + 68 - P.x;
            if (!drop.warned && dx < 240) {
              drop.warned = true;
              heard(V.avVine);
            }
            if (Math.abs(dx) < 72 && P.y > 654) {
              if (gear === "antorcha") {
                drop.vine = false;
                loot = 1.2;
                addCoin(4);
                ctx.fx.burst(drop.x + 68 - cam, 688, "#ff7e17", 36);
              } else P.vx *= Math.pow(0.82, dt * 60);
            }
          }
          const sprinting = shift || axes(ctx).run;
          pace = clamp(
            pace +
              (ax && ax === P.face ? (sprinting ? dt * 1.82 : dt) : -3 * dt),
            0,
            2,
          );
          if (P.on && P.x > 384 && P.x < 755 && slide > 0 && ax > 0) {
            slide = Math.max(slide, 0.35);
            if (P.x > 724) {
              loop = 0.94;
              P.on = false;
              ctx.sfx("jump");
              return;
            }
          }
          springTime -= dt;
          coinTime -= dt;
          gust -= dt;
          if (pace < 0.5) windReady = true;
          if (pace === 2 && windReady) {
            gust = 3;
            windReady = false;
            call("¡rápido!");
            heard(V.avFast);
            ctx.fx.burst(P.x - cam, P.y - 28, "#6befff", 28);
          }
          if (gust > 0) {
            for (const e of lev.ens)
              if (
                !e.dead &&
                e.kind === "walker" &&
                Math.abs(e.x - P.x) < 95 &&
                Math.abs(e.y - P.y) < 72
              ) {
                e.dead = 0.001;
                points += 120;
                ctx.fx.burst(e.x - cam, e.y, "#ffb045", 24);
              }
          }
          wet = theme === "water" && P.y > GROUND_Y - 82 && gust <= 0;
          if (wet) {
            air -= dt;
            if (air <= 0) {
              hurt("air");
              air = 7;
            }
            if (Math.abs((P.x % 900) - 400) < 32) {
              air = 7;
              ctx.fx.burst(P.x - cam, P.y - 50, "#68f3ff", 2);
            }
          } else air = 7;
          if (throwV) {
            flyTime += dt;
            throwX += throwV * dt;
            if (thrown === 4 && guardian)
              throwY += (weakY - throwY) * Math.min(1, dt * 15);
            else
              throwY +=
                dt * ((heavy ? 460 : 265) * flyTime - 120 - charge * 95);
            for (const box of caches) {
              const wall = box.x + 176,
                bell = box.x + 380;
              if (box.wall && charge >= 0.62 && Math.abs(throwX - wall) < 30) {
                box.wall = false;
                cracked++;
                ctx.fx.burst(wall - cam, 672, "#ffab42", 38);
                discover(box.x);
              }
              if (
                !box.rung &&
                Math.abs(bell - throwX) < 26 &&
                Math.abs(throwY - 646) < 120
              ) {
                if (thrown === box.requested) {
                  box.rung = true;
                  bellCount++;
                  addCoin(7);
                  points += 500;
                  heard(V.avBell);
                  ctx.sfx("win");
                  ctx.fx.burst(bell - cam, 646, "#ffcf43", 38);
                  const gate = bridge[caches.indexOf(box)];
                  gate.open = true;
                  unlock = 4;
                } else {
                  call(things[box.requested]);
                  ctx.sfx("tick");
                }
                throwV = 0;
              }
            }

            for (const e of lev.ens)
              if (
                !e.dead &&
                e.kind !== "wbug" &&
                e.kind !== "spiky" &&
                Math.abs(e.x - throwX) < 42 &&
                Math.abs(e.y - throwY) < 100
              ) {
                e.dead = 0.001;
                points += 200;
                ctx.fx.burst(e.x - cam, e.y - 40, "#ffb735", 36);
              }
            if (flyTime > 1.15 || Math.abs(throwX - P.x) > 980 || throwY > 850)
              throwV = 0;
          }
          if (guardian && P.x > lair - 318) {
            P.x = Math.min(P.x, lair);
            phaseTime += dt;
            weakY = 625 + Math.sin(phaseTime * (2 + world * 0.21)) * 66;
            if (
              phase() !== 3 &&
              throwV > 0 &&
              thrown === 3 &&
              throwX >= lair + 75
            ) {
              throwV = 0;
              attack = 0;
              P.inv = Math.max(P.inv, 1.6);
              points += 350;
              ctx.fx.burst(lair + 75 - cam, weakY, "#82eaff", 36);
              ctx.sfx("pop");
            }
            if (phase() !== 3) {
              if (!attack) {
                rock = P.x;
                heard([V.duelFire, V.wardJump, V.wardWarn][phase()]);
                if (phase() === 2 && !summoned) {
                  summoned = true;
                  lev.ens.push({
                    kind: "walker",
                    x: lair - 225,
                    y: GROUND_Y,
                    dir: 1,
                    dead: 0,
                    x0: 0,
                    x1: 0,
                    ph: 0,
                  });
                }
              }
              attack += dt;
              if (botOn) {
                ax = 1;
                if (phase() === 0 && attack > 0.63) duck = 0.7;
                if (phase() !== 0 && attack > 1.12 - world * 0.025) {
                  jumpHeld = true;
                  if (P.on) P.buf = 0.13;
                }
              }
              if (ctx.held("down")) duck = 0.2;
              if (attack >= 1.45 - world * 0.025) {
                const safe =
                  phase() === 0
                    ? duck > 0
                    : phase() === 1
                      ? P.y < GROUND_Y - 62
                      : Math.abs(P.x - rock) > 60 || P.y < GROUND_Y - 75;
                if (safe) {
                  dodges++;
                  points += 150;
                  ctx.fx.burst(P.x - cam, P.y - 55, "#7ffedf", 24);
                  ctx.sfx("good");
                } else hurt("boss");
                attack = 0;
              }
            } else {
              if (botOn && P.on && !throwV && !charging && P.x >= lair - 60)
                use();
              if (throwV > 0 && throwX >= lair + 105) {
                if (thrown === 4 && Math.abs(throwY - weakY) < 65) {
                  guardian = false;
                  exitKey = true;
                  points += 1500;
                  ctx.fx.burst(lair + 105 - cam, weakY, "#ffad38", 85);
                  heard(V.avKey);
                  ctx.sfx("win");
                } else call("llave");
                throwV = 0;
              }
            }
          }
          const slippery =
              theme === "snow" && gear !== "botas" && gripTime <= 0,
            mud =
              theme === "meadow" &&
              n === 2 &&
              gear !== "botas" &&
              P.x % 1700 > 1470;
          const tvx =
            ax *
              RUN *
              (slide > 0 ? 1.52 : 1) *
              (held && heavy
                ? 0.82
                : pace === 2
                  ? sprinting
                    ? 1.32
                    : 1.14
                  : 1) *
              (mud ? 0.94 : 1) +
            (wet ? 38 : 0);
          const traction = slippery ? (ax ? 1960 : 960) : ax ? 2600 : 3200;
          P.vx += clamp(tvx - P.vx, -traction * dt, traction * dt);
          if (ax) P.face = ax;
          P.run += (dt * Math.abs(P.vx)) / 200;
          P.buf = Math.max(0, P.buf - dt);
          P.coyote = P.on ? 0.1 : Math.max(0, P.coyote - dt);
          if (P.buf > 0 && (P.on || P.coyote > 0)) {
            P.vy =
              -JV *
              (springTime > 0 ? 1.19 : slide > 0 ? 1.15 : 1) *
              (gear === "botas" ? 1.09 : 1);
            P.on = false;
            P.coyote = 0;
            P.buf = 0;
            ctx.sfx("jump");
          }
          P.vy +=
            (wet ? GRAV * 0.52 : GRAV) *
            (P.vy < 0 && !jumpHeld && chain < 3 && !practice ? 2.3 : 1) *
            dt;
          if (P.on) {
            capeTime = 3;
            boostJump = gear === "botas" ? 1 : 0;
          }
          if (gear === "capa" && jumpHeld && P.vy > 0 && capeTime > 0) {
            capeTime -= dt;
            P.vy = Math.min(P.vy, 156);
          }
          if (bird > 0 && !P.on && P.y > 435) P.vy = Math.min(P.vy, -130);
          // Give the call room before contact, even at higher world speeds.
          if (highCue && !slam && P.vy > 0)
            P.vy = Math.min(P.vy, 275 / Math.max(1, ctx.speed));
          // Steer into the current or drop back to the springs for the eighth hit.
          if (
            sky > 0 &&
            !slam &&
            P.x > skyStart + 28 &&
            P.x < skyStart + 790 &&
            P.y >= 320 &&
            P.y < 405 &&
            ax > 0
          )
            P.vy = Math.min(P.vy, 20);
          P.vy = Math.min(P.vy, 1500);

          // ---- move X
          let nx = P.x + P.vx * dt;
          nx = Math.max(HW + 4, nx);
          if (solidAt(nx - HW, P.y - PH + 4, nx + HW, P.y - 2)) {
            if (gust > 0 && ax && P.y > 350) P.vy = Math.min(P.vy, -510);
            nx = P.x;
            P.vx = 0;
          }
          P.x = nx;
          // ---- move Y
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
              if (
                P.x > check + 700 &&
                ny === GROUND_Y &&
                T(Math.floor(P.x / TS) + 1, GR) === GROUND &&
                T(Math.floor(P.x / TS) + 2, GR) === GROUND &&
                T(Math.floor(P.x / TS), GR) === GROUND &&
                T(Math.floor(P.x / TS), GR - 1) === AIR
              )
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
                [cc, P.x % TS < 20 ? cc - 1 : P.x % TS > 44 ? cc + 1 : cc].find(
                  (c2) => solidTile(T(c2, r)),
                ) ?? cc;
              bumpTile(cand, r);
              ny = OY + (r + 1) * TS + PH + 1;
              P.vy = 160;
            }
          }
          for (const lift of lifts)
            if (
              P.vy >= 0 &&
              py0 <= lift.y + (P.x - lift.x) * lift.tilt + 6 &&
              ny >=
                lift.y +
                  (P.x - lift.x) * lift.tilt -
                  (lift.kind === 0 &&
                  Math.abs(py0 - lift.y - (P.x - lift.x) * lift.tilt) < 5
                    ? 5
                    : 0) &&
              Math.abs(P.x - lift.x) < 77 &&
              lift.y < GROUND_Y
            ) {
              P.on = true;
              P.vy = 0;
              ny = lift.y + (P.x - lift.x) * lift.tilt;
              if (lift.kind === 1 && !lift.t) lift.t = 0.01;
            }
          if (
            // The spring pad and wind surface share y=644. Let the pad
            // consume a descending impact before treating water as ground.
            !practice &&
            gust > 0 &&
            theme === "water" &&
            P.vy >= 0 &&
            ny >= GROUND_Y - 100 &&
            ny <= GROUND_Y &&
            !solidAt(P.x - HW, GROUND_Y - 100 - PH, P.x + HW, GROUND_Y - 101)
          ) {
            P.on = true;
            P.vy = 0;
            ny = GROUND_Y - 100;
          }
          if (
            P.x >= 256 &&
            P.x <= 768 &&
            P.vy >= 0 &&
            ny >= ridge(P.x) - 6 &&
            py0 <= ridge(P.x) + 12
          ) {
            ny = ridge(P.x);
            P.vy = 0;
            P.on = true;
          }
          P.y = ny;
          if (chain === 4 && !P.on && P.vy >= 0 && !highCue) {
            highCue = true;
            heard(V.avHigh);
          }
          if (practice) {
            if (
              P.vy > 0 &&
              py0 <= 644 &&
              P.y >= 644 &&
              Math.abs(P.x - practiceX) < 48
            ) {
              P.y = 644;
              rebound();
              addCoin(10);
              ctx.fx.burst(practiceX - cam, 666, "#f4bd30", 28);
              practice--;
              practiceX = practice % 2 ? 1452 : 1380;
              if (!practice) practiceLock = true;
            } else if (P.on || Math.abs(P.x - 1380) > 215) {
              practiceLock = true;
              practice = 0;
            }
          }
          if (P.on && sky > 0) sky = 0;
          if (sky > 0) {
            sky -= dt;
            if (P.y > 278 && P.y < 422 && Math.abs(P.x - skyStart) < 960) {
              const token = Math.round((P.x - skyStart) / 67);
              if (token >= 0 && token < 12 && !(skyChests & (1 << token))) {
                skyChests |= 1 << token;
                skyTaken++;
                ctx.fx.burst(skyStart + token * 67 - cam, 332, "#ffdc58", 10);
                addCoin(2);
                airCoins++;
                points += 200 + 25 * Math.min(10, airCoins);
                if (skyTaken === 12) {
                  points += 1000;
                  ctx.fx.burst(P.x - cam, P.y - 44, "#6bfff7", 68);
                  ctx.fx.confetti(720);
                  ctx.sfx("win");
                } else ctx.sfx("good");
              }
            }
          }
          if (P.on && ride < 0)
            for (let i = 0; i < lifts.length; i++) {
              const a = lifts[i];
              if (
                a.kind !== 1 &&
                Math.abs(P.y - a.y - (P.x - a.x) * a.tilt) < 5 &&
                Math.abs(P.x - a.x) < 69 &&
                a.t <= 0 &&
                ctx.held("down")
              ) {
                ride = i;
                switched = 0;
                rideTime = 0;
                arrow = bridge[i].side;
                heard(arrow < 0 ? V.avLeft : V.avRight);
                break;
              }
            }

          if (P.on && slam)
            for (const box of caches)
              if (Math.abs(box.x - P.x) < 88 && !stash.has(box.x)) {
                discover(box.x);
              }
          if (P.on && slam) {
            slam = false;
            ctx.fx.burst(P.x - cam, P.y, "#ffc53c", 27);
            if (gear === "botas") bootImpact(P.x, P.y, 340);
            for (const e of lev.ens)
              if (
                !e.dead &&
                e.kind !== "wbug" &&
                e.kind !== "spiky" &&
                Math.abs(e.x - P.x) < (gear === "botas" ? 240 : 125)
              ) {
                e.dead = 0.001;
                points += 150;
              }
          }
          if (
            theme === "desert" &&
            gear !== "chaqueta" &&
            elapsed % 9 > 8.9 &&
            P.on &&
            pace < 1
          )
            hurt("rain");
          if (guardian && P.x > lair) P.x = lair;
          for (const cp of lev.checks)
            if (P.x >= cp && !midway) {
              midway = true;
              check = Math.max(check, cp);
              points += 500;
              call("¡llegaste! +500");
              ctx.fx.burst(cp - cam, GROUND_Y - 135, "#54ffcc", 48);
              ctx.sfx("good");
              if (!reserve) reserve = "escudo";
              heard(V.avFlag);
            }
          // ---- coins
          for (const k of lev.coins)
            if (
              !k.got &&
              Math.abs(k.x - P.x) < 34 &&
              Math.abs(k.y - (P.y - 40)) < 54
            ) {
              k.got = true;
              coinRun = coinTime > 0 ? coinRun + 1 : 1;
              coinTime = 1.25;
              if (coinRun % 5 === 0) {
                streakCoins += 3;
                addCoin(3);
                P.inv = Math.max(P.inv, 2);
                call("¡cinco! +3");
                ctx.fx.burst(P.x - cam, P.y - 50, "#ffdb54", 40);
              }
              const worth = k.rush && k.y < GROUND_Y - 90 ? 2 : 1;
              addCoin(worth);
              if (k.rush) rushTaken += worth;
              if (!P.on) {
                airCoins++;
                points += 25 * Math.min(10, airCoins);
                if (airCoins === 10)
                  ctx.fx.burst(P.x - cam, P.y - 40, "#ffd259", 38);
              } else points += 25;
              ctx.sfx("good");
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
            if (
              e.kind === "walker" ||
              e.kind === "spiky" ||
              e.kind === "wbug"
            ) {
              const chase =
                lev.d >= 3 &&
                e.kind === "walker" &&
                (P.x - e.x) * P.face > 0 &&
                Math.abs(P.x - e.x) < 300;
              if (chase) e.dir = P.face;
              const sp = chase
                ? 168
                : e.kind === "wbug"
                  ? 48
                  : e.kind === "spiky"
                    ? 40
                    : 58;
              const nxe = e.x + e.dir * sp * dt;
              const tc = Math.floor((nxe + e.dir * 26) / TS),
                hit = solidTile(T(tc, GR - 1)) || !solidTile(T(tc, GR));
              // Keep a full running jump of clear ground before pits, including after a checkpoint reset.
              if (
                e.kind === "walker" &&
                e.dir > 0 &&
                (!solidTile(T(tc + 1, GR)) ||
                  !solidTile(T(tc + 2, GR)) ||
                  !solidTile(T(tc + 3, GR)) ||
                  !solidTile(T(tc + 4, GR)) ||
                  !solidTile(T(tc + 5, GR)))
              )
                e.dir = -1;
              else if (e.kind === "spiky" && !solidTile(T(tc, GR - 3)))
                e.dir *= -1;
              else if (
                ((e.kind === "wbug" || (e.kind === "walker" && e.x1 > 0)) &&
                  (nxe < e.x0 || nxe > e.x1)) ||
                (e.kind !== "wbug" && hit)
              )
                e.dir *= -1;
              else e.x = nxe;
            } else if (e.kind === "flyer") {
              e.x += e.dir * 70 * dt;
              if (e.x < e.x0 || e.x > e.x1) e.dir *= -1;
              e.ph += dt * 3;
            } else if (e.kind === "piranha") e.ph += dt;
            const out =
              e.kind === "piranha"
                ? Math.abs(P.x - e.x) < 60
                  ? 0
                  : Math.max(0, Math.sin(e.ph * 1.6))
                : 1;
            const ey =
              e.kind === "flyer"
                ? e.y + Math.sin(e.ph) * 34
                : e.kind === "piranha"
                  ? e.y - out * 78
                  : e.y;
            const eh =
              e.kind === "flyer" ? 44 : e.kind === "piranha" ? 70 * out : 52;
            if (e.kind === "piranha" && out < 0.2) continue;
            const overlapX = Math.abs(P.x - e.x) < HW + 26,
              overlapY =
                P.y > ey - eh &&
                P.y - PH < ey + (e.kind === "piranha" ? 70 : 0);
            if (overlapX && overlapY && P.win === 0) {
              if (
                guardWindow > 0 &&
                e.kind !== "wbug" &&
                e.kind !== "piranha"
              ) {
                // Keep the same shield through a tightly packed wave. A
                // successful block cancels fatigue when the shield expires.
                guardRest = guardWindow;
                e.dead = 0.001;
                blocks++;
                points += 300;
                ctx.sfx("win");
                ctx.fx.burst(e.x - cam, ey - 24, "#50fbe9", 46);
                ctx.fx.popup(P.x - cam, P.y - 115, "Escudo +300", "#94fffa");
                continue;
              }
              if (
                e.kind !== "wbug" &&
                e.kind !== "spiky" &&
                (slide > 0 || (e.kind === "piranha" && gear === "antorcha"))
              ) {
                e.dead = 0.001;
                points += 220;
                ctx.fx.burst(e.x - cam, ey, "#ff7734", 32);
                continue;
              }
              const stompable =
                e.kind === "walker" || e.kind === "flyer" || e.kind === "wbug";
              if (stompable && P.vy > 80 && py0 <= ey - eh + 30) {
                const wearingBoots = gear === "botas";
                if (e.kind !== "wbug") rebound();
                else {
                  P.vy = -720;
                  P.on = false;
                }
                if (e.kind === "wbug") {
                  const gg = lev.gates[e.gate ?? -1];
                  if (gg && gg.active && !gg.solved && gg.type === "bichos") {
                    if (answerGate(gg, e.idx ?? 0, e.x, ey - 30)) {
                      rebound();
                      e.dead = 0.001;
                      if (wearingBoots) bootImpact(e.x, P.y, 208);
                    } else {
                      e.dir *= -1;
                    }
                  }
                } else {
                  e.dead = 0.001;
                  stunTime = 3;
                  stunX = e.x;
                  if (wearingBoots) bootImpact(e.x, P.y, 208);
                  ctx.fx.burst(e.x - cam, ey - 20, "#c9a46a", 10);
                  ctx.fx.popup(e.x - cam, ey - 50, "×" + chain, "#fff");
                }
              } else if (e.kind !== "wbug") hurt(e.kind);
            }
          }
          // ---- pits & flag
          if (P.y > OY + ROWS * TS + 160) {
            lose("pit");
            ctx.hurt(P.x - cam, 900);
            respawn();
          }
          if (P.x > lev.flagX && P.win === 0) {
            if (n === 3 && !exitKey) {
              P.x = lair;
            } else if (n === 3) {
              stompTime = 0;
              chasing = true;
              return;
            } else complete();
          }
          const target = clamp(
            P.x - 300 + P.vx * 0.12,
            0,
            Math.max(0, lev.W * TS - 720),
          );
          cam += (target - cam) * Math.min(1, dt * 8);
          void t;
        },
        draw(g) {
          const t = ctx.t;
          backdrop(g, ctx.W, ctx.H, theme, t);
          hills(g, 720, 560, 46, pal.h1, 4, cam * 0.12);
          hills(g, 720, 650, 56, pal.h2, 9, cam * 0.25);
          horizon(g, ctx, 0.67);
          if (navigating) {
            road.draw(g);
            return;
          }
          if (chasing) {
            chase.draw(g);
            const left = Math.max(0, Math.ceil(budget - elapsed));
            g.fillStyle = left <= 10 ? "#872844ed" : "#0e2542ec";
            rr(g, 246, 187, 228, 53, 18);
            g.fill();
            txt(
              g,
              (left > 0 && left <= 10
                ? counts[left] + " · "
                : remix === 1
                  ? "Tiempo · "
                  : "") +
                left +
                " s",
              360,
              214,
              awardText,
            );
            drawReward(g);
            const frame = Math.floor(elapsed * 15);
            if (ghost && ghost.x[frame] < 0) {
              g.save();
              g.globalAlpha = 0.4;
              person(g, -ghost.x[frame], ghost.y[frame], 1.14, skin, t, {
                walk: 1,
              });
              g.restore();
              txt(g, "récord", -ghost.x[frame], ghost.y[frame] - 135, {
                size: 21,
                color: "#b9fffc",
                stroke: "#13253c",
                sw: 4,
              });
            }
            return;
          }
          for (let i = 0; i < 6; i++)
            cloud(
              g,
              ((((i * 380 - cam * 0.18 + t * 6) % 2400) + 2400) % 2400) - 250,
              270 + (i % 3) * 66,
              0.9 + (i % 2) * 0.35,
              0.85,
            );
          // bushes
          for (let i = 0; i < 14; i++) {
            const bx = ((((i * 330 - cam * 0.55) % 4600) + 4600) % 4600) - 200;
            if (bx > -150 && bx < 870) {
              g.fillStyle = "rgba(60,150,70,.85)";
              g.beginPath();
              g.ellipse(bx, GROUND_Y - 6, 70, 34, 0, Math.PI, 0);
              g.ellipse(bx + 44, GROUND_Y - 6, 52, 26, 0, Math.PI, 0);
              g.fill();
            }
          }
          const c0 = Math.max(0, Math.floor(cam / TS) - 1),
            c1 = Math.min(lev.W - 1, Math.ceil((cam + 720) / TS) + 1);
          const word = (i: number, gt: Gate) => gt.rd?.options[i];
          // tiles
          for (let c = c0; c <= c1; c++)
            for (let r = 0; r < ROWS; r++) {
              const tt = lev.tiles[c * ROWS + r];
              if (!tt) continue;
              const x = c * TS - cam,
                y =
                  OY +
                  r * TS -
                  (bump[c * 100 + r]
                    ? Math.sin(Math.min(1, bump[c * 100 + r]) * Math.PI) * 14
                    : 0);
              if (tt === GROUND) {
                const topExposed = T(c, r - 1) === AIR;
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
                card(g, x + 2, y + 2, TS - 4, TS - 4, {
                  fill: used ? "#b9a98a" : "#ffe27a",
                  fill2: used ? "#8a7a5c" : "#f0a41c",
                  border: used ? "#6b5a3a" : "#fff3b0",
                  r: 10,
                  shadow: 0,
                });
                if (!used)
                  txt(g, "?", x + 32, y + 35, {
                    size: 44,
                    color: "#fff7d6",
                    stroke: "#a86d00",
                    sw: 5,
                  });
                if (tt === QBLOCK)
                  txt(g, chestNames[prizeAt(c)], x + 32, y - 13, {
                    size: 19,
                    color: "#fff",
                    stroke: "#342734",
                    sw: 5,
                  });
                if (tt === WBLOCK) {
                  const gt = lev.gates[gi];
                  const idx = gt
                    ? [0, 1, 2].find((i) => gt.c0 + 4 + i * 4 === c)
                    : undefined;
                  const w =
                    gt && gt.active && idx !== undefined
                      ? word(idx, gt)
                      : undefined;
                  if (w && gt && gt.rd)
                    ctx.item(g, w, gt.rd.mode, x + 32, y - 58, 66, {
                      hl: ctx.hintOn && w.id === gt.rd.target.id ? 1 : 0,
                    });
                }
              } else if (tt === STONE) {
                g.fillStyle = lin(g, x, y, x + TS, y + TS, [
                  [0, "#b9bdc9"],
                  [1, "#7c8296"],
                ]);
                rr(g, x + 1, y + 1, TS - 2, TS - 2, 8);
                g.fill();
                g.strokeStyle = "#5a6072";
                g.lineWidth = 2.5;
                g.stroke();
              } else if (
                tt === PIPE_TL ||
                tt === PIPE_TR ||
                tt === PIPE_BL ||
                tt === PIPE_BR
              ) {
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
                  g.strokeRect(
                    x - (left ? 4 : 0) + 1.5,
                    y + 1.5,
                    TS + 1,
                    TS * 0.55 - 3,
                  );
                  g.fillRect(
                    x + (left ? 2 : 0),
                    y + TS * 0.55,
                    TS - 2,
                    TS * 0.45 + 1,
                  );
                } else {
                  g.fillRect(x + (left ? 2 : 0), y, TS - 2, TS + 1);
                }
              } else if (tt === BARRIER) {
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
              if (dx < -80 || dx > 800) continue;
              const sh = gg.shake[i] > 0 ? Math.sin(gg.shake[i] * 60) * 4 : 0,
                open = gg.solved && gg.rd?.options[i].id === gg.rd?.target.id;
              g.save();
              g.translate(dx + sh, GROUND_Y);
              g.fillStyle = "rgba(0,0,0,.2)";
              g.beginPath();
              g.ellipse(0, 2, 40, 7, 0, 0, 6.283);
              g.fill();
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
              const w = k === gi ? word(i, gg) : undefined;
              if (w && gg.rd && gg.active && !gg.solved)
                ctx.item(g, w, gg.rd.mode, dx, GROUND_Y - 150, 66, {
                  hl: ctx.hintOn && w.id === gg.rd.target.id ? 1 : 0,
                });
              if (
                k === gi &&
                gg.active &&
                !gg.solved &&
                Math.abs(P.x - doorX(gg, i)) < 46
              )
                txt(g, "▲", dx, GROUND_Y - 118, {
                  size: 30,
                  color: "#fff",
                  stroke: "rgba(0,0,0,.6)",
                  sw: 6,
                });
            }
          }
          // coins
          for (const k of lev.coins) {
            if (k.got) continue;
            const x = k.x - cam;
            if (x < -30 || x > 750) continue;
            if (k.rush) {
              g.strokeStyle = k.y < GROUND_Y - 90 ? "#7cffff" : "#fff6c8";
              g.lineWidth = 3;
              g.beginPath();
              g.arc(x, k.y, 21 + Math.sin(t * 9) * 2, 0, Math.PI * 2);
              g.stroke();
              if (k.y < GROUND_Y - 90)
                txt(g, "×2", x, k.y - 34, {
                  size: 16,
                  color: "#92fff7",
                  stroke: "#08273c",
                  sw: 4,
                });
            }
            const sq = Math.abs(Math.cos(t * 4 + k.x * 0.01));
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
            if (ex < -90 || ex > 810) continue;
            const sq = e.dead > 0 ? 0.25 : 1;
            if (e.kind === "piranha") {
              const out =
                  Math.abs(P.x - e.x) < 60
                    ? 0
                    : Math.max(0, Math.sin(e.ph * 1.6)),
                ey = e.y - out * 78;
              g.save();
              g.translate(ex, ey);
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
            if (e.kind === "flyer" && !e.dead) {
              g.fillStyle = "#1a304e50";
              g.beginPath();
              g.ellipse(ex, GROUND_Y - 3, 28, 6, 0, 0, Math.PI * 2);
              g.fill();
              if (Math.abs(e.x - P.x) < 220) {
                g.strokeStyle = "#ffe092a0";
                g.lineWidth = 3;
                g.beginPath();
                g.moveTo(ex - 27, ey + 8);
                g.lineTo(ex + 27, ey + 8);
                g.stroke();
              }
            }
            g.translate(ex, ey);
            g.scale(e.dir < 0 ? 1 : -1, sq);
            g.fillStyle = "rgba(0,0,0,.2)";
            if (e.kind !== "flyer") {
              g.beginPath();
              g.ellipse(0, 2, 30, 7, 0, 0, 6.283);
              g.fill();
            }
            if (e.kind === "spiky") {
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
                g.lineTo(
                  Math.cos(a + 0.25) * 22,
                  -26 + Math.sin(a + 0.25) * 22,
                );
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
            if (e.kind === "walker" || e.kind === "wbug") {
              g.fillStyle = "#17223c";
              for (let j = -1; j <= 1; j += 2) {
                g.beginPath();
                g.ellipse(
                  j * 18,
                  -4 + 4 * j * Math.sin(t * 10),
                  12,
                  6,
                  j * 0.18,
                  0,
                  6.284,
                );
                g.fill();
              }
              g.fillStyle = e.kind === "wbug" ? "#72fff2" : "#ffe6ad";
              g.fillRect(-21, -18, 42, 4);
            }
            if (e.kind !== "spiky") {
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
            if (
              e.kind === "wbug" &&
              !e.dead &&
              gt &&
              e.gate === gi &&
              gt.active &&
              gt.rd
            ) {
              const w = gt.rd.options[e.idx ?? 0];
              if (w)
                ctx.item(g, w, gt.rd.mode, ex, ey - 96, 60, {
                  hl: ctx.hintOn && w.id === gt.rd.target.id ? 1 : 0,
                });
            }
          }
          // checkpoint, flag, castle
          for (const cp of lev.checks) {
            const x = cp - cam;
            if (x > -40 && x < 760) {
              g.fillStyle = "#e8e8f0";
              g.fillRect(x, GROUND_Y - 150, 6, 150);
              g.fillStyle = midway ? "#4ade80" : "#fbbf24";
              g.beginPath();
              g.moveTo(x + 6, GROUND_Y - 150);
              g.lineTo(x + 56, GROUND_Y - 130);
              g.lineTo(x + 6, GROUND_Y - 110);
              g.fill();
            }
          }
          const fx = lev.flagX - cam;
          if (fx > -200 && fx < 900) {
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
            for (let i = 0; i < 4; i++)
              g.fillRect(cxx + i * 62, GROUND_Y - 238, 40, 40);
            g.fillStyle = "#3a2a1a";
            rr(g, cxx + 78, GROUND_Y - 110, 64, 110, 30);
            g.fill();
          }
          if (ghost) {
            const i = Math.floor(elapsed * 15);
            if (ghost.x[i] > 0) {
              g.globalAlpha = 0.33;
              person(g, ghost.x[i] - cam, ghost.y[i], 0.8, skin, t, {
                walk: 1,
              });
              g.globalAlpha = 1;
              txt(g, "récord", ghost.x[i] - cam, ghost.y[i] - 100, {
                size: 17,
                color: "#fff",
              });
            }
          }
          for (const lift of lifts) {
            const x = lift.x - cam;
            if (x < -90 || x > 810 || lift.y >= GROUND_Y) continue;
            g.save();
            if (lift.kind === 0) {
              g.fillStyle = "#ad6335";
              g.beginPath();
              g.moveTo(x - 26, lift.y + 54);
              g.lineTo(x, lift.y + 4);
              g.lineTo(x + 26, lift.y + 54);
              g.fill();
              g.translate(x, lift.y);
              g.rotate(Math.atan(lift.tilt));
              g.translate(-x, -lift.y);
            }
            if (lift.kind === 4) cloud(g, x - 55, lift.y - 8, 0.55, 0.9);
            g.fillStyle = lift.kind === 1 ? "#cf6148" : "#245378";
            rr(g, x - 76, lift.y, 152, 22, 10);
            g.fill();
            g.fillStyle = "#83e9ec";
            g.fillRect(x - 67, lift.y, 134, 5);
            g.restore();
            if (lift.kind === 2)
              txt(g, "empuja →", x, lift.y - 22, {
                size: 20,
                color: "#fff",
                stroke: "#203151",
                sw: 4,
              });
          }
          if (cam < 950) {
            const terrain = lev.entry.terrain;
            g.beginPath();
            g.moveTo(terrain[0][0] - cam, GROUND_Y);
            for (let i = 1; i < terrain.length; i++)
              g.lineTo(terrain[i][0] - cam, GROUND_Y - terrain[i][1]);
            g.strokeStyle = lev.entry.edge;
            g.lineWidth = 10;
            g.stroke();
            g.fillStyle = lev.entry.stone;
            g.fill();
            txt(
              g,
              "↓ resbala",
              384 - cam,
              GROUND_Y - entryLift(terrain, 384) - 43,
              {
                size: 22,
                color: "#fff",
                stroke: "#16243d",
                sw: 5,
              },
            );
            g.strokeStyle = "#ac7845af";
            g.lineWidth = 14;
            g.beginPath();
            g.arc(754 - cam, GROUND_Y - 124, 124, 0, 6.284);
            g.stroke();
          }
          // player
          if (theme === "water") {
            g.fillStyle = "#21baff66";
            g.fillRect(0, GROUND_Y - 100, 720, 400);
            const bx = 400 + Math.ceil((cam - 440) / 900) * 900 - cam;
            txt(g, "aire", bx, 675, {
              size: 22,
              color: "#fff",
              stroke: "#185a94",
              sw: 5,
            });
            g.fillStyle = "#55eaff";
            g.fillRect(180, 257, air * 50, 10);
          }
          if (theme === "desert" && elapsed % 9 > 6) {
            txt(g, "¡lluvia! → rápido", 360, 360, {
              size: 26,
              color: "#efff82",
              stroke: "#152940",
              sw: 6,
            });
            g.fillStyle = "#cbff8a";
            for (let i = 0; i < 42; i++)
              g.fillRect(i * 18, (elapsed * 550 + i * 151) % 735, 3, 25);
          }
          if (theme === "night" || theme === "cave") {
            paintDarkness(g, P.x - cam, P.y - 80, gear === "antorcha" ? 1 : 0);
          }
          if (gear === "antorcha") {
            g.save();
            g.shadowBlur = 40;
            g.shadowColor = "#ff9f17";
            g.fillStyle = "#ffcd43";
            g.beginPath();
            g.arc(P.x - cam + P.face * 38, P.y - 65, 19, 0, 6.29);
            g.fill();
            g.restore();
          }
          drawBootImpact(g);
          const label = (str: string, x: number, y: number) =>
            txt(g, str, x, y, {
              size: 21,
              color: "#fff",
              stroke: "#142247",
              sw: 5,
            });
          for (const gap of lev.crossings) {
            const lip = gap.lip - cam, bank = gap.bank - cam;
            if (bank < -40 || lip > 780) continue;
            g.fillStyle = gap.bridge ? "#72cdd9" : "#ffd76d";
            g.fillRect(lip - 52, GROUND_Y - 5, 50, 7);
            g.fillStyle = "#87ead0";
            g.fillRect(bank, GROUND_Y - 5, 44, 7);
            g.lineWidth = 4;
            g.strokeStyle = gap.bridge ? "#9de4ee" : "#ffd76d";
            for (let rung = 0; rung < 2; rung++) {
              const x = lip - 43 + rung * 19;
              g.beginPath();
              g.moveTo(x - 6, GROUND_Y - 14);
              g.lineTo(x + 2, GROUND_Y - 24);
              g.lineTo(x + 10, GROUND_Y - 14);
              g.stroke();
            }
            if (!gap.bridge && lip >= 65 && lip < 665)
              txt(g, "Salta", lip - 28, GROUND_Y - 43, crossingLabel);
          }
          for (const s of signs)
            if (Math.abs(s.x - cam - 360) < 415) {
              const x = s.x - cam;
              g.fillStyle = "#643821";
              g.fillRect(x - 4, 663, 8, 81);
              rr(g, x - 70, 632, 140, 42, 10);
              g.fill();
              label(s.name, x, 653);
            }
          if (cam < 1550 && !practiceLock) {
            const x = (practice ? practiceX : 1380) - cam;
            g.fillStyle = "#682647";
            rr(g, x - 36, practice ? 644 : 708, 72, 36, 15);
            g.fill();
            g.fillStyle = "#ffcb53";
            g.fillRect(x - 30, practice ? 644 : 708, 60, 9);
            label(practice ? "×" + practice : "↓ ×8", x, practice ? 609 : 675);
          }
          if (cam < 1270)
            for (let i = 0; i < 3; i++)
              label(things[i], 870 + i * 132 - cam, 712);
          for (const box of caches) {
            const x = box.x - cam;
            if (x < -445 || x > 800) continue;
            if (box.wall) {
              g.fillStyle = "#673d34";
              rr(g, x + 154, 678, 44, 66, 6);
              g.fill();
              g.strokeStyle = "#fdea9d";
              g.lineWidth = 3;
              g.beginPath();
              g.moveTo(x + 162, 679);
              g.lineTo(x + 186, 710);
              g.lineTo(x + 168, 711);
              g.lineTo(x + 182, 740);
              g.stroke();
            }
            if (!box.rung) {
              g.fillStyle = "#ffc654";
              rr(g, x + 358, 622, 44, 42, 15);
              g.fill();
              g.fillRect(x + 352, 655, 56, 10);
              label(things[box.requested], x + 380, 602);
            }
          }
          for (const drop of gearDrops) {
            const x = drop.x - cam;
            if (x < -140 || x > 800) continue;
            if (!drop.taken) {
              g.fillStyle = "#19656f";
              rr(g, x - 59, 509, 118, 43, 18);
              g.fill();
              label(powers[drop.kind], x, 530);
            }
            if (drop.vine) {
              for (let i = 0; i < 3; i++) {
                g.strokeStyle = "#225539";
                g.lineWidth = 7;
                g.beginPath();
                g.moveTo(x + 52 + 16 * i, 744);
                g.quadraticCurveTo(x + 98, 706, x + 52 + 16 * i, 660);
                g.stroke();
                g.fillStyle = "#93d637";
                g.beginPath();
                g.ellipse(
                  x + 52 + 16 * i,
                  660 + 13 * i,
                  10,
                  19,
                  i - 1,
                  0,
                  6.29,
                );
                g.fill();
              }
            }
          }
          for (const door of bridge) {
            const x = door.x - cam;
            if (x < -80 || x > 780) continue;
            if (!door.open) {
              g.fillStyle = "#38293f";
              rr(g, x - 32, 664, 64, 80, 28);
              g.fill();
              label("llave", x, 698);
            } else label("atajo ↑", x, 690);
          }
          for (const box of caches)
            if (!box.taken && Math.abs(box.x - cam - 360) < 420) {
              g.fillStyle = "#874322";
              g.fillRect(box.x - cam - 22, 696, 44, 48);
              label(things[box.kind], box.x - cam, 720);
              label("↓", box.x - cam, 675);
            }
          for (const box of caches)
            if (!stash.has(box.x) && Math.abs(box.x - cam - 360) < 428) {
              const x = box.x - cam;
              g.strokeStyle = "#593325";
              g.lineWidth = 4;
              g.beginPath();
              g.moveTo(x - 42, 750);
              g.lineTo(x, 773);
              g.lineTo(x - 10, 787);
              g.lineTo(x + 36, 812);
              g.stroke();
              if (chart || found) label("secreto ↓", x, 819);
            }
          if (held || throwV) {
            const x = (held ? P.x : throwX) - cam,
              y = held ? P.y - 111 : throwY;
            g.fillStyle = heavy ? "#573c29" : "#077765";
            rr(g, x - 33, y - 20, 66, 40, 14);
            g.fill();
            label(things[held ? carry : thrown], x, y);
            if (charging) {
              g.fillStyle = "#fff057";
              g.fillRect(x - 38, y - 30, 76 * charge, 7);
            }
          }
          if (stunTime > 0) label("↓ bicho", stunX - cam, 710);
          if (ride >= 0) {
            for (const side of [-1, 1]) {
              const x = lifts[ride].base - 64 - cam;
              g.beginPath();
              g.moveTo(x, 496);
              g.quadraticCurveTo(x + side * 80, 480, x + side * 160, 406);
              g.strokeStyle = side === arrow ? "#51fee0" : "#ff5336";
              g.lineWidth = 7;
              g.stroke();
              if (side !== arrow) label("⚠", x + side * 160, 385);
            }
          }
          if (ride >= 0 && rideTime <= 1.15)
            label(arrow < 0 ? "← izquierda · ↓" : "derecha → · ↓", 360, 417);
          if (gear === "capa") {
            g.fillStyle = "#ca194d";
            g.beginPath();
            g.moveTo(P.x - cam, P.y - 68);
            g.lineTo(
              P.x - cam - P.face * 78,
              P.y - 70 + 13 * Math.sin(elapsed * 9),
            );
            g.lineTo(P.x - cam - 23 * P.face, P.y - 19);
            g.fill();
          }
          if (highCue && !shop && !wheel && !bag) {
            const x = clamp(P.x - cam, 128, 592);
            g.fillStyle = highReady ? "#00685d" : "#13233a";
            rr(g, x - 113, 294, 226, 57, 18);
            g.fill();
            g.lineWidth = 3;
            g.strokeStyle = highReady ? "#88fff1" : "#ffc958";
            g.stroke();
            label(highReady ? "✓ ¡Alto!" : "¡Alto!  ↑ Saltar", x, 322);
          }
          if (sky > 0) {
            const left = skyStart - cam;
            g.fillStyle = "#74f9ff40";
            rr(g, left - 34, 345, 812, 22, 11);
            g.fill();
            for (let i = 0; i < 12; i++) {
              const x = left + i * 67;
              if (x < -32 || x > 752 || skyChests & (1 << i)) continue;
              const w = 6 + 12 * Math.abs(Math.cos(t * 6 + i * 0.42)),
                y = 328 + 6 * Math.sin(t * 5 + i);
              g.fillStyle = "#ad5615";
              g.beginPath();
              g.ellipse(x, y + 4, w, 21, 0, 0, Math.PI * 2);
              g.fill();
              g.fillStyle = "#ffca35";
              g.beginPath();
              g.ellipse(x, y, w, 20, 0, 0, Math.PI * 2);
              g.fill();
              g.strokeStyle = "#fff1a0";
              g.lineWidth = 3;
              g.stroke();
              g.fillStyle = "#fffadc";
              g.fillRect(x - w * 0.46, y - 11, 4, 12);
            }
            g.fillStyle = skyTaken === 12 ? "#00554b" : "#132845";
            rr(g, 235, 443, 250, 55, 22);
            g.fill();
            g.strokeStyle = "#ffd767";
            g.lineWidth = 3;
            g.stroke();
            label(
              skyTaken === 12
                ? "12 / 12   +1000 pts"
                : "→   " + skyTaken + " / 12",
              360,
              470,
            );
            for (let i = 0; i < 12; i++) {
              g.fillStyle = i < skyTaken ? "#ffdf61" : "#587486";
              g.fillRect(254 + i * 18, 504, 14, 6);
            }
          }
          if (bird > 0) {
            g.strokeStyle = "#fff";
            g.lineWidth = 10;
            g.beginPath();
            g.moveTo(P.x - cam - 60, P.y - 130 + 22 * Math.sin(t * 18));
            g.lineTo(P.x - cam, P.y - 111);
            g.lineTo(P.x - cam + 60, P.y - 130 + 22 * Math.sin(t * 18));
            g.stroke();
          }
          if (swarm > 0) label("¡peligro!", 360, 404);

          if (unlock > 0) label("¡atajo!", 360, 378);
          if (loot > 0) label("¡fuego!", 360, 412);
          if (guardian && lair - cam < 820) {
            const x = lair + 125 - cam;
            g.save();
            g.translate(x, 650);
            g.rotate(0.08 * Math.sin(t * 5));
            // Articulated wings, armor and a segmented crown track the remaining attacks.
            for (let side = -1; side <= 1; side += 2) {
              g.save();
              g.scale(side, 1);
              g.rotate((world % 2 ? 0.34 : 0.14) * Math.sin(t * 5));
              for (let i = 0; i < 3 + (world % 3); i++) {
                g.fillStyle = i % 2 ? armor : "#35213f";
                g.beginPath();
                g.moveTo(48, -62);
                g.quadraticCurveTo(
                  107,
                  -139 + i * 24,
                  148 + world * 4,
                  -142 + i * 34,
                );
                g.quadraticCurveTo(104, 15 + i * 17, 52, 31);
                g.fill();
              }
              g.restore();
            }
            const shell = lin(g, -80, 0, 80, 0, [
              [0, "#100c27"],
              [0.22, armor],
              [0.42, phase() === 3 ? "#37ffc5" : "#f8ba74"],
              [0.61, armor],
              [1, "#180c25"],
            ]);
            g.fillStyle = shell;
            rr(g, -80, -95, 160, 190, 36);
            g.fill();
            g.fillStyle = "#18132c";
            rr(g, -68, -65, 136, 55, 20);
            g.fill();
            g.fillStyle = "#ffda58";
            g.fillRect(-49, -49, 33, 12);
            g.fillRect(16, -49, 33, 12);
            for (let i = 0; i < attacks.length; i++) {
              const px = 128 * ((i + 0.5) / attacks.length - 0.5);
              g.fillStyle = i < dodges ? "#382e45" : "#ffbf40";
              g.beginPath();
              g.moveTo(px - 12, -85);
              g.lineTo(px, -118 - (i % 2) * 9);
              g.lineTo(px + 12, -85);
              g.fill();
            }
            g.fillStyle = "#35213f";
            for (let j = 0; j < 3; j++)
              g.fillRect(-43 + j * 6, 24 + j * 19, 86 - 12 * j, 7);
            g.restore();
            label(
              phase() === 3
                ? "↓ llave · ↓ lanzar"
                : phase() === 1
                  ? "¡salta! ↑"
                  : phase() === 2
                    ? "¡cuidado!"
                    : "¡fuego! ↓",
              x,
              505,
            );
            if (phase() === 3) {
              g.fillStyle = "#fff4ae";
              g.beginPath();
              g.arc(x, weakY, 28, 0, 6.29);
              g.fill();
              g.strokeStyle = "#f08812";
              g.lineWidth = 7;
              g.stroke();
              label("✦", x, weakY);
            }
            if (attack && phase() === 0) {
              g.fillStyle = "#ff7c29";
              g.fillRect(
                x - 480 * Math.min(1, attack),
                661,
                480 * Math.min(1, attack),
                20,
              );
              for (let i = 0; i < 16; i++) {
                g.beginPath();
                g.arc(
                  x - ((i * 33 + elapsed * 310) % 485),
                  670,
                  5 + (i % 4),
                  0,
                  6.29,
                );
                g.fill();
              }
            } else if (attack && phase() === 1) {
              const y = GROUND_Y + 62 - 116 * Math.min(1, attack / 1.2);
              g.fillStyle = "#1e95ddd0";
              g.fillRect(0, y, 720, 1000 - y);
              for (let i = 0; i < 18; i++) {
                g.beginPath();
                g.arc(i * 44, y + 5 * Math.sin(i + t * 8), 24, 0, 6.29);
                g.fill();
              }
            } else if (attack) {
              g.fillStyle = "#ff5d25";
              g.fillRect(rock - cam - 42, 737, 84, 7);
              g.beginPath();
              g.arc(rock - cam, 295 + 393 * (attack / 1.23) ** 3, 34, 0, 6.29);
              g.fill();
            }
          }
          g.fillStyle = "#182943";
          g.fillRect(45, 240, 130, 12);
          g.fillStyle = "#39f4e6";
          g.fillRect(45, 240, 65 * pace, 12);
          label(
            gear +
              "  " +
              (reserve
                ? "↓ " + reserve
                : coinsGot >= prices[0] && ctx.lives < 3
                  ? "↓ pan"
                  : ""),
            355,
            218,
          );
          label(points + " pts", 615, 251);
          if (gear === "chaqueta" || gear === "botas") {
            g.fillStyle = "#ffc145";
            g.fillRect(
              P.x - cam - 23,
              P.y - (gear === "botas" ? 15 : 60),
              46,
              14,
            );
          }
          if (pace === 2) {
            g.fillStyle = "#fff9";
            for (let i = 0; i < 4; i++)
              g.fillRect(
                P.x - cam - P.face * (50 + i * 9),
                P.y - 20 - i * 13,
                -P.face * 48,
                3,
              );
          }

          if (P.inv > 0) {
            g.strokeStyle = "#86fffa";
            g.lineWidth = 4;
            g.beginPath();
            g.arc(P.x - cam, P.y - 43, 54 + 3 * Math.sin(t * 9), 0, 6.284);
            g.stroke();
          }
          const blink =
            P.inv > 0 && P.inv < 0.65 && Math.floor(t * 16) % 2 === 0;
          if (!blink) {
            g.save();
            g.translate(P.x - cam, P.y + 4);
            if (duck > 0) g.scale(1, 0.56);
            if (loop > 0) g.rotate((6.283 * loop) / 0.94);
            person(g, 0, 0, 0.8, skin, P.run, {
              walk: P.on && Math.abs(P.vx) > 20 ? 1 : 0,
              face: P.face,
            });
            g.restore();
          }
          for (const p of parts) {
            g.globalAlpha = clamp(p.life, 0, 1);
            g.fillStyle = p.c;
            g.fillRect(p.x - cam - 5, p.y - 5, 10, 10);
          }
          g.globalAlpha = 1;
          if (vault > 0) {
            g.fillStyle = "#151330";
            g.fillRect(0, 245, 720, 596);
            label("secreto    " + Math.ceil(vault), 360, 325);
            for (let i = 0; i < 7; i++)
              if (!(pocket & (1 << i))) {
                g.fillStyle = "#ffc642";
                g.beginPath();
                g.ellipse(360 + 60 * (i - 3), 639, 14, 21, 0, 0, 6.29);
                g.fill();
              }
            person(g, 360 + P.x - secret, 721, 0.88, skin, t, { walk: 1 });
          }
          if (theme === "water") label("corriente →", 533, 437);
          if ((theme === "night" || theme === "cave") && gear !== "antorcha") {
            paintDarkness(g, P.x - cam, P.y - 42, 2);
          }
          const button = (
            name: string,
            x: number,
            y: number,
            width = 140,
            active = false,
          ) => {
            g.fillStyle = active ? "#047b79ed" : "#081e3adb";
            rr(g, x - width / 2, y - 34, width, 68, 18);
            g.fill();
            g.strokeStyle = active ? "#fff094" : "#7edae680";
            g.lineWidth = 2;
            g.stroke();
            label(name, x, y);
          };
          if (!P.win)
            label(
              (remix ? remixes[remix] + " · " : "") +
                Math.max(0, Math.ceil(budget - elapsed)) +
                " s" +
                (remix === 3
                  ? " · " + total + "/" + coinGoal
                  : remix === 1 && timeBonus
                    ? "  (+" + timeBonus + ")"
                    : ""),
              360,
              remix || highCue || sky > 0 ? 244 : 291,
            );
          if (!shop && !wheel && !bag) drawReward(g);
          if (P.win > 0) {
            g.fillStyle = "#0c233aed";
            rr(g, 126, 309, 468, 211, 24);
            g.fill();
            g.strokeStyle = "#ffdb63";
            g.lineWidth = 4;
            g.stroke();
            txt(g, "¡Llegaste!", 360, 347, finishTitle);
            txt(
              g,
              (finishLeft < counts.length
                ? counts[finishLeft] || V.avZero
                : "Tiempo") +
                " · " +
                finishLeft +
                " s",
              360,
              398,
              finishLabel,
            );
            txt(g, "Tiempo  +" + finishEarned + " pts", 360, 447, finishLabel);
            txt(
              g,
              (!timePoints || finishHold) && placement
                ? "Récord " + placement + " / 3  ·  " + points + " pts"
                : points + " pts",
              360,
              491,
              finishLabel,
            );
          }
          if (remix === 2 && !P.win && !shop && !bag && !wheel) {
            if (guardWindow > 0) {
              g.beginPath();
              g.arc(
                P.x - cam,
                P.y - 42,
                67 + 5 * Math.sin(28 * t),
                0,
                Math.PI * 2,
              );
              g.fillStyle = "#00ffe340";
              g.fill();
              g.strokeStyle = "#acfffd";
              g.lineWidth = 6;
              g.stroke();
            }
            if (warning && !warning.dead) {
              const tx = warning.x - cam;
              const ty =
                warning.y -
                26 +
                (warning.kind === "flyer" ? 34 * Math.sin(warning.ph) : 0);
              g.beginPath();
              g.arc(tx, ty, 40 + Math.sin(12 * t) * 5, 0, Math.PI * 2);
              g.lineWidth = 4;
              g.strokeStyle = guardRest && !guardWindow ? "#ff6b60" : "#96fff1";
              g.stroke();
              label(
                guardWindow ? "Escudo" : guardRest ? "…" : "↓ Escudo",
                clamp(tx, 84, 636),
                Math.abs(ty - 65 - 653) < 32 ? 598 : ty - 65,
              );
            }
          }
          if (!P.win) {
            button("casa", 236, 868, 117, shop);
            button("equipo", 360, 868, 118, wheel);
            button(reserve || "bolsa", 487, 868, 125, bag);
          }
          if (wheel)
            for (let i = 0; i < 4; i++) {
              const a = ((i - 1) * Math.PI) / 2;
              button(
                powers[i],
                360 + Math.cos(a) * 146,
                605 + Math.sin(a) * 112,
                145,
                !!(gearBits & (1 << i)),
              );
            }
          if (shop) {
            g.fillStyle = "#311e2cf5";
            rr(g, 114, 341, 492, 337, 28);
            g.fill();
            g.strokeStyle = "#fbb762";
            g.lineWidth = 4;
            g.stroke();
            g.fillStyle = "#84412e";
            rr(g, 120, 346, 480, 46, 18);
            g.fill();
            for (let j = 0; j < 10; j++) {
              g.fillStyle = j % 2 ? "#ffe6aa" : "#d75543";
              rr(g, 120 + j * 48, 340, 48, 39, 10);
              g.fill();
            }
            person(g, 177, 478, 0.73, merchant, t);
            label(
              quote < 0
                ? "Casa · " + coinsGot + " ◉"
                : modes[quote] + " · " + priceCalls[quote],
              392,
              411,
            );
            label(
              quote < 0
                ? "Toca para oír el precio"
                : unavailable(quote) || "Toca otra vez para comprar",
              392,
              449,
            );
            for (let i = 0; i < 4; i++) {
              const x = i % 2 ? 470 : 250,
                y = i < 2 ? 520 : 618;
              const selected = quote === i;
              g.fillStyle = selected
                ? unavailable(i)
                  ? "#843632"
                  : "#036b68"
                : "#112944";
              rr(g, x - 103, y - 43, 206, 86, 16);
              g.fill();
              g.lineWidth = selected ? 4 : 2;
              g.strokeStyle = selected ? "#ffe277" : "#6eadb7";
              g.stroke();
              label(
                selected ? modes[i] + " · " + prices[i] + " ◉" : modes[i],
                x,
                y - 15,
              );
              label(effects[i], x, y + 16);
            }
          }
          if (bag) button("usar · " + (reserve || "—"), 360, 624, 219);
          txt(g, `◉ ${coinsGot}`, 60, 214, {
            size: 28,
            color: "#fff",
            stroke: "rgba(20,30,70,.8)",
            sw: 6,
            align: "left",
          });
          if (gt && !gt.solved)
            txt(
              g,
              `Equipo ${Math.min(gi + 1, lev.gates.length)} de ${lev.gates.length}`,
              690,
              214,
              {
                size: 22,
                color: "#fff",
                stroke: "rgba(20,30,70,.8)",
                sw: 5,
                align: "right",
              },
            );
          if (banner > 0 && !shop)
            txt(g, levelName(world, n), 360, 330, {
              size: 36,
              color: "#fff",
              stroke: "rgba(20,30,70,.85)",
              sw: 8,
              alpha: clamp(banner, 0, 1),
            });
        },
        down(p) {
          if (P.win || ctx.over) return;
          if (navigating) {
            road.tap(p);
            return;
          }
          if (chasing) {
            chase.tap(p);
            return;
          }
          if (p.y > 820 && p.y <= 913) {
            const i = p.x < 300 ? 0 : p.x < 422 ? 1 : 2;
            shop = i === 0 && !shop;
            wheel = i === 1 && !wheel;
            bag = i === 2 && !bag;
            quote = -1;
            if (bag && reserve) heard(stock[wardrobe.indexOf(reserve)]);
            return;
          }
          if (shop) {
            const col = p.x < 360 ? 0 : 1,
              row = p.y < 569 ? 0 : 1;
            if (
              Math.abs(p.x - (250 + 220 * col)) <= 108 &&
              Math.abs(p.y - (520 + 98 * row)) <= 47
            ) {
              const i = col + 2 * row;
              if (quote === i) buy(i);
              else offer(i);
            } else if (p.y >= 340 && p.y < 472 && quote >= 0) offer(quote);
            else if (p.x < 114 || p.x > 606 || p.y < 340 || p.y > 678) {
              shop = false;
              quote = -1;
            }
            return;
          }
          if (wheel) {
            const a = Math.atan2((p.y - 605) / 112, (p.x - 360) / 146);
            equip((Math.round(a / (Math.PI / 2)) + 5) % 4);
            return;
          }
          if (bag) {
            if (Math.abs(p.y - 624) < 58) stockUse();
            bag = false;
            return;
          }
          if (p.y < 800) jumpPress();
        },
        act: jumpPress,
        dir(d) {
          if (d === "up") jumpPress();
          else if (d === "down") use();
        },
        hint() {
          if (navigating)
            call(road.stats().short === 1 ? "derecha" : "izquierda");
          else if (chasing) chase.hint();
          else if (guardian && P.x > lair - 320)
            heard([V.duelFire, V.wardJump, V.wardWarn, V.avKey][phase()]);
          else {
            const target = lev.gates[gi]?.rd?.target.es;
            if (target) {
              heard(target);
              call(target);
            }
          }
          ctx.sfx("flip");
        },
        dbg: () => ({
          practice,
          practiceX,
          practiceLock,
          gearDrops,
          checkX: check,
          lair,
          bridge,
          supplies,
          gapText:
            Math.max(0, Math.ceil((lev.flagX - P.x) / TS)) + " tiles to flag",
          x: Math.round(P.x),
          y: Math.round(P.y),
          vy: Math.round(P.vy),
          on: P.on,
          inv: +P.inv.toFixed(2),
          gi,
          gates: lev.gates.length,
          coins: coinsGot,
          W: lev.W,
          level: levelName(world, n),
          entryEnd: lev.entryEnd,
          entryTiles,
          entryRoute: lev.entry.panels,
          entryGift,
          gripTime,
          win: P.win,
          navigating,
          road: road.stats(),
          chasing,
          chase: chase.stats(),
          gear,
          gearBits,
          reserve,
          pace,
          gust,
          slide,
          loop,
          chain,
          points,
          elapsed,
          total,
          airCoins,
          streakCoins,
          midway,
          timePoints,
          finishLeft,
          finishEarned,
          finishCount,
          stompTime,
          chest,
          air,
          wet,
          held,
          carry,
          throwV,
          charge,
          swarm,
          bird,
          sky,
          highCue,
          highReady,
          skyTaken,
          vault,
          found,
          shop,
          quote,
          chart,
          bag,
          wheel,
          guardian,
          dodges,
          phase: phase(),
          attack,
          exitKey,
          weakY,
          remix,
          budget,
          check,
          ride,
          arrow,
          switched,
          misses,
          bellCount,
          cracked,
          unlocked: bridge.filter((d) => d.open).length,
          record: ghost?.time,
          placement,
          timeBonus,
          damageSource,
          crossings: lev.crossings,
          blocks,
          guardWindow,
          guardRest,
          rushTaken,
          coinGoal,
          target: lev.gates[gi]?.rd?.target.es,
          cam,
        }),
        solve() {
          botOn = true;
        },
      };
    },
  },
  () => sel.world * LEVELS_PER_WORLD + sel.level + 1,
);
void ({} as Word);
