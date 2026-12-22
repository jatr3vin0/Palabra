import type { IdolKit } from "./idolWell";
import { pressureMusic } from "./radio";
import { type Scene, type GameCtx } from "../engine";
import { T } from "../spoken";
import { stageIndex, onSurge } from "./review";
import { onBoardInterrupt } from "./interrupt";
import { earnedPower } from "./coach";
import { setPiece } from "./scenery";
import { horizon } from "./horizons";
import { chambers } from "./columnasChambers";
import { txt, rr, card } from "../draw";
import {
  W,
  H,
  well,
  lastPrismStack,
  height,
  scan,
  collapse,
  cycle,
  plan,
  points,
  reachable,
  type Jewel,
  type Token,
  type Wave,
  type Trick,
  type Well,
} from "./prismWell";
const colors = [T.gridRed, T.gridGreen, T.gridBlue, T.gridGold, T.bubPurple];
const calls = [T.colNow0, T.colNow1, T.colNow2, T.colNow3, T.colNow4];
const only = [T.colOnly0, T.colOnly1, T.colOnly2, T.colOnly3, T.colOnly4];
const chains = ["", "", T.colDouble, T.colTriple, T.colQuad, T.colFive];
const rocks = [
  T.colRocks0,
  T.colRocks1,
  T.colRocks2,
  T.colRocks3,
  T.colRocks4,
  T.colRocks5,
];
const counts = ["", T.pairCount1, T.pairCount2, T.pairCount3];
const tides = [T.colLow, T.colMid, T.colHigh, T.colDanger];
const palette = [
  "#ff4867",
  "#37e0a3",
  "#41baff",
  "#ffbf36",
  "#cb75ff",
  "#909db7",
];
const modes = ["120 s", "Duelo", "Exacto", "Torre"];

const labels = [
  "Sal",
  "Río",
  "Hielo",
  "Reloj",
  "Lluvia",
  "Olas",
  "Espejo",
  "Grieta",
  "Fuego",
  "Prisma",
];
const X = 204,
  S = 52,
  Y = 232,
  base = Y + S * H - 100;
const px = (x: number) => X + S * (x + 0.5),
  py = (y: number) => base - S * (y + 0.5) * 0.81;
const rand = (n = 5) => Math.floor(Math.random() * n);
const tones = { size: 20, color: "#fff", stroke: "#0b1229", sw: 5 },
  tiny = { ...tones, size: 16 },
  big = { ...tones, size: 26, color: "#ffee96" };
type Mode = "route" | "clock" | "rival" | "exact" | "tower";
export function prism(c: GameCtx): Scene & { idolKit: () => IdolKit } {
  const stage = stageIndex(c),
    chamber = chambers[stage],
    scene = setPiece("columnas");
  const wardArmedInk = chamber.ink + "36",
    wardIdleInk = chamber.ink + "15",
    wardArmedText = "Combina en la luz · " + chamber.favor,
    wardIdleText = "Carga y combina · " + chamber.favor;
  c.manualEnd = true;
  const b = well(),
    cpu = well();
  const boards = [b, cpu];
  const pictures = c.round(5, { speak: false, mode: "w2p" }).options;
  const history = new Map<Token, number>(),
    weak = [0, 0, 0, 0, 0],
    practice = new Map<number, Token>();
  // Local practice weights only. No word IDs or changes to the lesson scheduler.
  const hueKey = "pal.columnas.hues";
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(hueKey) ?? "null");
    if (
      Array.isArray(saved) &&
      saved.length === weak.length &&
      saved.every((n) => Number.isInteger(n) && n >= -6 && n <= 9)
    ) {
      for (let i = 0; i < weak.length; i++) weak[i] = saved[i];
    }
  } catch {
    /* Storage is optional. */
  }
  function practiceHue(k: number, change: number) {
    if (k < 0 || k >= weak.length || c.hintOn) return;
    const weight = Math.min(9, Math.max(-6, weak[k] + change));
    if (weak[k] === weight) return;
    weak[k] = weight;
    try {
      localStorage.setItem(hueKey, JSON.stringify(weak));
    } catch {
      /* Continue with session practice if storage is disabled. */
    }
  }
  let rd = c.round(2),
    charged = false,
    slow = 0;
  const goals = c.goal * 2;
  let mode: Mode = "route",
    phase: "place" | "flight" | "burst" | "settle" | "done" = "place";
  let time = 0,
    age = 0,
    fall = 0,
    wait = 0,
    turn = 0,
    clears = 0,
    chain = 0,
    score = 0,
    cycles = 0,
    x = 2,
    y = H - 3,
    origin = 0,
    land = 0;
  let piece: Jewel[] = [],
    next: Jewel[] = [],
    held: Jewel[] = [],
    swapped = false,
    preview: Wave,
    wave: Wave | undefined;
  let floodWord: Token | undefined,
    floodHue = 0;
  let combo = 0,
    magic = false,
    teleport = false,
    armed = false,
    superCharge = 0,
    superReady = false,
    superUsed = 0;
  let fake = false,
    fooled = false,
    flash = "",
    flashTime = 0,
    quake = 0,
    tilt = 0,
    tint = -1;
  let boost = stage % 5,
    target = -1,
    bonusAt = 30,
    flashAt = stage === 1 ? 2 : 18,
    flashLeft = 0;
  let flood = 0,
    tideAt = chamber.tide,
    highTime = 0,
    throb = 0,
    forced = 0,
    rain = 0,
    rainAt = stage === 4 ? 4 : 32,
    shower = 0;
  let rescuing = false,
    rescued = false,
    surge = false,
    expired = false,
    remaining = 5,
    nextFloor = 14,
    steps = 0,
    found = 0,
    favor = false,
    prismShield = false;
  const scorePulse = pressureMusic();
  let beat = 0,
    rivalAt = 2.7,
    opponent: Jewel[] = [],
    sent = 0,
    received = 0,
    opponentX = 2,
    counter = 0;
  let drag = -1,
    moved = false,
    wordTime = 0,
    fallSpan = 0,
    ghost: Jewel[] = [];
  const bursts: { x: number; y: number; t: number; k: number }[] = [],
    trails: { x: number; y: number; t: number; dx: number; dy: number }[] = [];
  const queue: string[] = [];
  let shownColors = 0,
    shownColorCount = 0,
    colorTime = 0;
  const colorPlayed = () => {};
  function say(s: string, urgent = false) {
    if (!s) return;
    if (urgent) {
      c.say(s);
      wordTime = 0.62;
      return;
    }
    if (queue.at(-1) !== s) queue.push(s);
    if (queue.length > 7) queue.shift();
  }
  function note(s: string, t = 1.35) {
    flash = s;
    flashTime = t;
  }
  function celebrate(s: string) {
    note(s);
    quake = 0.3;
    c.fx.confetti(720);
    c.sfx("win");
    c.extraCoins++;
  }
  function end(win: boolean) {
    if (phase === "done" || c.over) return;
    scorePulse.stop();
    phase = "done";
    c.finish(win);
  }
  const tower = () => mode === "tower" || (mode === "route" && stage === 9);
  function picture(i: number) {
    return pictures[i % pictures.length] ?? rd.target;
  }
  function weakest() {
    let k = 0;
    for (let n = 1; n < 5; n++) if (weak[n] > weak[k]) k = n;
    return k;
  }
  function excavationStack() {
    if (!tower() || remaining !== 1) return;
    for (const col of b) {
      const combo = lastPrismStack(col);
      if (combo) return combo;
    }
  }
  function stack(n: number): Jewel[] {
    if (mode === "exact") {
      const k = n % 3;
      return [{ k: k + 1 }, { k: k + 1 }, { k }];
    }
    const targetLane = b.find(
      (col) => col.some((j) => j.buried !== undefined) && col.length >= 3,
    );
    const len = n > 0 && n % 9 === 4 ? 4 : n > 0 && n % 9 === 8 ? 5 : 3;
    const a: Jewel[] = Array.from({ length: len }, () => ({
      k: rand(),
      long: len > 3,
    }));
    if (n % 4 === 1 || len > 3) {
      const w =
        len > 3
          ? [...pictures, rd.target].sort(
              (u, v) => v.es.length - u.es.length,
            )[0]
          : rd.target;
      a[1].word = w;
    }
    if (n % 7 === 3) a[0].fuse = 3;
    if (n % 8 === 6 && stage >= 2) a[1].ice = true;
    if (n % 10 === 7) a[0].magic = true;
    if (targetLane) {
      const k = targetLane.find((j) => j.buried !== undefined)!.k;
      a[0] = { k: (k + 1) % 5 };
      a[1] = { k };
      a[2] = { k: (k + 2) % 5 };
    }
    return a;
  }
  function seed() {
    for (const col of b) col.length = 0;
    if (mode === "exact") {
      for (let n = 0; n < 3; n++)
        b[n * 2].push({ k: n }, { k: n }, { k: n + 1 });
    } else if (tower()) {
      for (let n = 0; n < 5; n++)
        b[n].push(
          { k: n, buried: n, word: picture(n) },
          { k: n },
          { k: (n + 1) % 5 },
          { k: (n + 1) % 5 },
        );
    } else if (mode === "route") {
      for (let i = 0; i < W; i++)
        for (const mark of chamber.lanes[i]) {
          const code = mark.charCodeAt(0);
          const gem: Jewel =
            mark >= "p" ? { k: code - 112, word: picture(0) } :
            mark >= "f" ? { k: code - 102, fuse: 3 } :
            mark >= "a" ? { k: code - 97, ice: true } :
            mark >= "A" ? { k: code - 65, rock: true } :
            { k: Number(mark) };
          b[i].push(gem);
        }
      if (stage === 3 || stage === 8) say(counts[3]);
    } else {
      const levels = [
        "001100",
        "210012",
        "322223",
        "132231",
        "020202",
        "321012",
        "213312",
        "403304",
        "144141",
      ];
      const scheme = mode === "clock" ? "333333" : (levels[stage] ?? "221122");
      for (let i = 0; i < W; i++)
        for (let row = 0; row < Number(scheme[i]); row++) {
          const j: Jewel = { k: (3 * i + row + stage) % 5 };
          if (
            (mode === "clock" || stage === 2 || stage === 7) &&
            row === 1 &&
            i % 2 === 0
          )
            j.ice = true;
          if (
            (stage === 3 || stage === 8 || mode === "clock") &&
            row === 1 &&
            i === 3
          )
            j.fuse = 3;
          if (j.fuse === 3) say(counts[3]);
          if (stage === 6 && row === 0 && i > 0 && i < 4) j.word = picture(0);
          b[i].push(j);
        }
    }
  }
  function refresh() {
    land = b[x].length;
    const a = b.slice();
    a[x] = [...b[x], ...piece];
    preview = scan(a, impact());
    ghost = a[x];
  }
  function impact(): Trick {
    const blast = cycles >= 3 || superReady,
      star = piece.some((j) => j.magic);
    return {
      burst: blast
        ? piece[0].k
        : star
          ? (b[x].at(-1)?.k ?? piece[0].k)
          : charged && !(tower() && remaining) && (turn + 1) % 5 === 0
            ? piece.at(-1)!.k
            : undefined,
      lane: blast ? x : undefined,
      shaft: surge,
    };
  }
  function start() {
    if (c.over || phase === "done") return;
    if (turn && turn % 2 === 0 && charged) {
      if (c.progress < c.goal) {
        charged = false;
        rd = c.round(2);
        wordTime = 1.45;
      } else charged = false;
    }
    phase = "place";
    wait = 0;
    swapped = false;
    cycles = 0;
    fall = 0;
    chain = 0;
    age = 0;
    armed = false;
    piece = next.length ? next : stack(turn);
    next = stack(turn + 1);
    const excavation = excavationStack();
    if (tower() && remaining) piece = excavation ?? stack(turn);
    if (magic && !excavation) {
      piece[0].magic = true;
      magic = false;
    }
    if (tint >= 0 && !excavation) {
      piece[0].k = tint;
      tint = -1;
    }
    const wild = piece.find((j) => j.magic);
    if (wild) {
      wild.k = weakest();
      say(T.colWild, true);
      say(colors[wild.k]);
      say(T.colMagic);
      note(T.colMagic);
    }
    fake = turn === 3 && !fooled && mode !== "exact";
    if (fake) {
      fooled = true;
      say(T.colTrick, true);
      note("el engañoso · " + T.colTrick, 2.4);
    }
    x = 2;
    y = H - piece.length;
    if (b[x].length > y) {
      const open = b.findIndex((col) => col.length <= y);
      if (open < 0) {
        rescue();
        return;
      }
      x = open;
    }
    refresh();
  }
  function rescue() {
    if (rescued || mode === "exact") {
      end(false);
      return;
    }
    rescuing = rescued = true;
    phase = "place";
    cycles = 0;
    age = 0;
    fall = 0;
    superReady = false;
    rain = 0;
    const missed = [...history].sort((a, z) => z[1] - a[1]).map(([w]) => w);
    // A temporary launch bay above the well keeps the whole stack in play.
    piece = Array.from({ length: 3 }, (_, n) => ({
      k: n,
      word: missed[n] ?? picture(n),
      magic: !n,
    }));
    x = 2;
    y = H;
    note(T.bubHelp + " · ×2", 4);
    say(T.bubHelp, true);
    c.sfx("bad");
    refresh();
  }
  function modeStart(m: Mode) {
    mode = m;
    time = 0;
    tideAt = 8;
    highTime = 0;
    flood = 0;
    target = -1;
    flashAt = m === "clock" ? 1 : 18;
    rainAt = m === "clock" ? 8 : 32;
    boost = stage % 5;
    flashLeft = 0;
    swapped = false;
    held = [];
    next = [];
    nextFloor = 14;
    steps = 0;
    remaining = 5;
    for (const a of cpu) a.length = 0;
    opponent = [{ k: 0 }, { k: 0 }, { k: 1 }];
    if (m === "rival") {
      cpu[2].push({ k: 1 }, { k: 1 }, { k: 0 });
      rivalAt = 1.45;
    }
    seed();
    start();
    c.sfx("flip");
    note(modes[["clock", "rival", "exact", "tower"].indexOf(m)]);
  }
  function top() {
    return height(b) >= H - 3;
  }
  function shoot() {
    if (phase !== "place" || c.over) return;
    phase = "flight";
    land = b[x].length;
    origin = y;
    fallSpan = 0.21 + Math.max(0, y - land) * 0.018;
    wait = fallSpan;
    drag = -1;
    c.sfx("jump");
  }
  function move(to: number) {
    if (phase !== "place" || to < 0 || to >= W) return;
    if (armed && b[to].length <= H - piece.length) {
      x = to;
      y = H - piece.length;
      teleport = armed = false;
      celebrate("salto");
      refresh();
      return;
    }
    const { lo, hi } = reachable(b, x, y);
    x = Math.max(lo, Math.min(hi, to));
    refresh();
  }
  function rotate(dir: number) {
    if (phase !== "place") return;
    cycle(piece, dir);
    cycles++;
    c.sfx("flip");
    if (cycles < 3) say(counts[cycles], true);
    if (cycles === 3) {
      say(T.colThree, true);
      slow = Math.max(slow, 2);
      note("¡explota!");
      c.fx.burst(px(x), py(y), palette[piece[0].k], 22);
    }
    refresh();
  }
  function swap() {
    if (swapped || rescuing || phase !== "place" || mode === "exact") return;
    const take = held.length ? held : next;
    if (b[x].length + take.length > H) return;
    if (!held.length) next = stack(turn + 2);
    held = piece;
    piece = take;
    swapped = true;
    cycles = 0;
    fall = 0;
    y = H - piece.length;
    refresh();
    c.sfx("flip");
  }
  function superMove() {
    if (superCharge < 3 || phase !== "place" || rescuing) return;
    superReady = true;
    superCharge = 0;
    superUsed++;
    note("Super");
    c.sfx("win");
    refresh();
  }
  function stones(board: Well, n: number, gold: boolean) {
    for (let i = 0; i < n; i++) {
      const column = board[(i + turn + sent) % W];
      column.push({
        k: (turn + i + stage) % 5,
        rock: true,
        gold: gold && i === 0 ? 5 : 0,
        arrival: time,
      });
    }
    if (board === b) {
      received += n;
      say(rocks[n - 1], true);
      note(rocks[n - 1]);
      if (gold) say(T.colGold);
    } else {
      sent += n;
      c.fx.popup(615, 388, "+" + n, "#ffe783");
    }
  }
  function rival() {
    rivalAt = 3.7 - stage * 0.13;
    const a = plan(cpu, opponent, 2, H - 3);
    opponentX = a.at;
    for (let n = 0; n < a.turn; n++) cycle(opponent, 1);
    cpu[a.at].push(...opponent);
    let depth = 0;
    while (depth < 10) {
      const w = scan(cpu);
      if (!w.removed.size) break;
      collapse(cpu, w, ++depth);
      if (w.gold) stones(b, 6, false);
    }
    if (depth) stones(b, Math.min(6, depth * 2), depth >= 3);
    opponent = Array.from({ length: 3 }, () => ({ k: rand(4) }));
    if (height(cpu) >= H) end(true);
  }
  function earnFavor() {
    favor = true;
    switch (stage) {
      case 0: c.extraCoins += 3; break;
      case 1: flood = 0; tideAt += 9; break;
      case 2:
        for (const col of b) for (const gem of col) gem.ice = false;
        break;
      case 3:
        for (const col of b) for (const gem of col)
          if (gem.fuse !== undefined && gem.fuse > 0) gem.fuse += 8;
        break;
      case 4: magic = true; break;
      case 5: superCharge = 3; break;
      case 6: teleport = true; break;
      case 7: slow = Math.max(slow, 11); break;
      case 8: superReady = true; break;
      case 9: prismShield = true; break;
    }
    celebrate(chamber.favor);
    earnedPower(c, chamber.favor, 751);
    quake = Math.max(quake, 0.42);
    c.fx.burst(px(chamber.ward), py(1), chamber.ink, 52);
  }
  function startRain() {
    if (mode === "exact" || rescuing) return;
    rain = 10;
    shower = 0.8;
    say(T.colRain, true);
    note(T.colRain);
  }
  function burstWave(power: Trick = {}) {
    const a = scan(b, power);
    if (!a.removed.size) {
      finishDrop();
      return;
    }
    wave = a;
    chain++;
    const award = points(a, chain, boost, target);
    score += award.score;
    if (award.bonus) superCharge = Math.min(3, superCharge + 1);
    if (a.matched.length) {
      clears++;
      combo++;
      score += award.score * Math.min(3, combo - 1);
    }
    if (chain === 3) {
      teleport = true;
      tilt = (turn + stage) % 2 ? 1 : -1;
      say(tilt > 0 ? T.colTiltR : T.colTiltL, true);
    }
    if (chain >= 4 && !rain) startRain();
    if (chain >= 2) {
      note(chains[Math.min(chain, 5)]);
      say(chains[Math.min(chain, 5)]);
      quake = 0.25;
    }
    if (a.colors.size) {
      shownColors = 0;
      shownColorCount = a.colors.size;
      colorTime = 1.3;
      for (const k of a.colors) {
        // Use the radio's ordered reward queue, behind active lesson prompts.
        (c.say as (text: string, played: () => void) => void)(
          colors[k],
          colorPlayed,
        );
        shownColors |= 1 << k;
        practiceHue(k, k === target ? -3 : -1);
      }
    }
    for (const w of a.words) say(w.es);
    const dirs = new Set(
      a.matched.map((m) =>
        m.d > 1 ? T.colDiag : m.d === 0 ? T.colHoriz : T.colVert,
      ),
    );
    for (const dir of dirs) say(dir);
    if (a.diagonal) {
      slow = 4;
      note("diagonal ×3");
    }
    if (a.thaw.size) {
      say(T.colThaw);
      note("hielo → agua ×" + a.thaw.size);
    }
    if (a.gold) {
      counter += a.gold;
      stones(cpu, 6, false);
      celebrate("oro ×6");
    }
    for (let i = 0; i < W; i++)
      for (let j = 0; j < b[i].length; j++) {
        const gem = b[i][j];
        if (!a.removed.has(gem)) continue;
        bursts.push({ x: px(i), y: py(j), k: gem.k, t: 0.46 });
        if (j < flood && a.matched.length) flood = Math.max(0, flood - 1);
      }
    for (const r of a.rays)
      trails.push({ x: px(r.x), y: py(r.y), dx: r.dx, dy: r.dy, t: 0.62 });
    if (a.removed.size >= 6 || chain >= 2) {
      c.fx.burst(px(x), py(land), "#ffb26e", 36);
      c.extraCoins++;
    }
    c.sfx("pop");
    phase = "burst";
    wait = chain === 3 ? 0.72 : 0.29;
  }
  function breakWave() {
    if (!wave) return;
    if (
      mode === "route" && charged && !favor && wave.matched.length &&
      b[chamber.ward].some((j) => wave!.removed.has(j))
    ) earnFavor();
    let protectedLanes = 0;
    for (let i = 0; i < W; i++)
      for (let j = 0; j < b[i].length; j++) {
        if (wave.removed.has(b[i][j])) protectedLanes |= 1 << i;
        b[i][j].fromRow = j;
        b[i][j].fromLane = i;
      }
    const { found: words, painted } = collapse(b, wave, chain);
    if (wave.diagonal && !painted.length) tint = wave.rays[0].k;
    for (const w of words) {
      remaining--;
      found++;
      celebrate(w.es + "  " + found + "/5");
      say(w.es, true);
    }
    if (chain === 2 && mode !== "exact" && !rescuing) {
      // A shake must not swallow the next planned layer by adding a
      // horizontal match or a second vertical match to the same wave.
      for (let n = 0; n < 2; n++) {
        const lane = rand(W),
          color = rand();
        for (let offset = 0; offset < W; offset++) {
          const i = (lane + offset) % W,
            col = b[i];
          if (
            protectedLanes & (1 << i) ||
            col.length >= H - 2 ||
            col.some((j) => j.buried !== undefined)
          )
            continue;
          let adjacent = 0;
          for (let at = i - 1; at <= i + 1; at++) {
            if (at < 0 || at >= W) continue;
            for (let y = col.length - 1; y <= col.length + 1; y++) {
              const gem = b[at][y];
              if (gem) adjacent |= 1 << gem.k;
            }
          }
          let k = color;
          while ((adjacent & 31) !== 31 && adjacent & (1 << k)) k = (k + 1) % 5;
          if ((adjacent & 31) === 31) continue;
          col.push({ k, arrival: time });
          protectedLanes |= 1 << i;
          break;
        }
      }
    }
    if (chain === 3 && tilt) {
      if (tilt > 0) b.unshift(b.pop()!);
      else b.push(b.shift()!);
      tilt = 0;
      c.sfx("flip");
    }
    wave = undefined;
    phase = "settle";
    wait = 0.22;
  }
  function finishDrop() {
    if (floodWord) {
      for (let i = 0; i < W; i += 2)
        if (b[i].length < H - 2) b[i].push({ k: floodHue, word: floodWord });
      floodWord = undefined;
    }
    if (!chain) combo = 0;
    if (rescuing) {
      if (chain < 2) {
        c.hurt(360, 345);
        end(false);
        return;
      }
      rescuing = false;
      highTime = 0;
      flood = 0;
      for (const col of b) {
        const keep = col.filter((j) => j.buried !== undefined);
        for (const j of col)
          if (
            j.buried === undefined &&
            keep.length < Math.ceil(col.length / 2) &&
            keep.length < 6
          )
            keep.push(j);
        col.splice(0, col.length, ...keep);
      }
      celebrate("¡rescate! ×2");
    }
    if (mode === "rival") {
      // Resolve a due rival drop before the next input can start another flight.
      if (rivalAt <= 0) {
        rival();
        if (phase === "done") return;
      }
      if (chain) stones(cpu, Math.min(6, chain + 1), chain >= 3);
      if (height(cpu) >= H) {
        end(true);
        return;
      }
    }
    if (mode === "exact") {
      if (turn >= 3 || !height(b)) {
        end(turn === 3 && !height(b));
        return;
      }
    }
    if (mode === "tower" && remaining <= 0) {
      end(true);
      return;
    }
    if (
      mode === "route" &&
      turn >= goals &&
      c.progress >= c.goal &&
      clears &&
      (!tower() || !remaining)
    ) {
      end(true);
      return;
    }
    if (mode === "clock" && time >= 120) {
      end(score >= 2000);
      return;
    }
    if (height(b) >= H || flood >= H) {
      rescue();
      return;
    }
    start();
  }
  function lock() {
    const power = impact(),
      star = piece.some((j) => j.magic),
      failing = rescuing;
    turn++;
    if (piece.some((j) => j.fuse === 3)) say(counts[3], true);
    b[x].push(...piece);
    if (star && !failing) {
      const k = weakest(),
        w = practice.get(k) ?? picture(k);
      floodWord = w;
      floodHue = k;
      next[0].word = w;
      next[0].k = k;
      say(colors[k]);
      say(w.es);
      celebrate(T.colWild + " · " + colors[k] + " · " + w.es);
    }
    if (superReady || cycles >= 3) {
      celebrate("¡explota!");
      superReady = false;
    }
    if (fake) {
      fake = false;
      note(T.colTrick);
      c.sfx("tick");
    }
    if (charged && turn % 2 === 0) slow = 3;
    if (surge) surge = false;
    c.fx.burst(px(x), py(land), palette[piece[0].k], 16);
    burstWave({ ...power, fuses: true });
  }
  function penalty() {
    if (tower() && remaining && prismShield) {
      prismShield = false;
      note("Escudo del prisma");
      quake = 0.26;
      c.fx.burst(px(chamber.ward), py(0), chamber.ink, 38);
      c.sfx("pop");
      return;
    }
    forced++;
    say(T.bubUp, true);
    quake = 0.28;
    for (let i = 0; i < W; i++)
      b[i].unshift({ k: (i * 2 + turn + forced) % 5 });
    if (tower() && remaining) steps++;
    if (steps >= 6 && remaining) {
      end(false);
      return;
    }
    y = Math.max(y, b[x].length);
    if (y + piece.length > H || height(b) >= H) {
      rescue();
      return;
    }
    refresh();
  }
  function waveTimer(dt: number) {
    if (mode === "exact" || rescuing) return;
    if (time >= bonusAt) {
      bonusAt += 30;
      boost = (boost + 1) % 5;
      say(calls[boost], true);
      note(calls[boost]);
    }
    if (time >= flashAt && flashLeft <= 0 && mode !== "rival") {
      target = (boost + stage + 1) % 5;
      flashLeft = 20;
      flashAt = time + 48;
      say(only[target], true);
      note(only[target]);
    }
    if (flashLeft > 0 && (flashLeft -= dt) <= 0) {
      target = -1;
      say(calls[boost], true);
    }
    if (time >= rainAt && mode !== "rival" && !tower()) {
      rainAt = time + 39;
      startRain();
    }
    if (rain > 0) {
      rain -= dt;
      shower -= dt;
      if (rain <= 0) {
        magic = true;
        celebrate(T.colMagic);
      } else if (shower <= 0 && phase === "place") {
        shower = 1.4;
        const i = (x + 1 + rand(W - 1)) % W;
        b[i].push({ k: rand(), arrival: time });
        c.sfx("tick");
        c.fx.burst(px(i), py(b[i].length - 1), "#7de4ff", 9);
        if (b[i].length >= H) {
          rescue();
          return;
        }
        refresh();
      }
    }
    if (time >= tideAt) {
      flood++;
      tideAt = time + Math.max(5, 10 - stage * 0.43);
      if (flood === 1 || flood === 2 || flood === 4 || flood === 6)
        say(tides[Math.min(3, Math.floor(flood / 2))]);
    }
    // Opponent and pressure clocks run through a player's drop and cascade.
    if (mode === "rival") rivalAt -= dt;
    if (top()) {
      highTime += dt;
      if ((throb -= dt) <= 0) {
        throb = Math.max(0.28, 0.59 - highTime * 0.031);
        scorePulse.pulse(beat, throb);
        if (beat++ % 4 === 0) c.sfx("flip");
      }
    } else if (beat) {
      highTime = beat = throb = 0;
      scorePulse.quiet();
    }
    if (phase !== "place") return;
    if (mode === "rival" && rivalAt <= 0) {
      rival();
      if (phase !== "place") return;
      y = Math.max(y, b[x].length);
      if (y + piece.length > H || height(b) >= H) {
        rescue();
        return;
      }
      refresh();
    }
    if (tower() && remaining && time >= nextFloor) {
      nextFloor = time + 14;
      penalty();
      return;
    }
    if (top()) {
      if (highTime >= 10) {
        highTime = 0;
        penalty();
      }
    } else highTime = 0;
    if (flood >= H) rescue();
  }
  function update(dt: number) {
    if (c.over || phase === "done") return;
    if (!rescuing) time += dt;
    if (wordTime > 0) wordTime -= dt;
    else if (queue.length) {
      c.say(queue.shift()!);
      wordTime = 0.86;
    }
    if (colorTime > 0) colorTime -= dt;
    if (flashTime > 0) flashTime -= dt;
    if (quake > 0) quake -= dt;
    if (slow > 0) slow -= dt;
    for (let i = bursts.length - 1; i >= 0; i--)
      if ((bursts[i].t -= dt) <= 0) bursts.splice(i, 1);
    for (let i = trails.length - 1; i >= 0; i--)
      if ((trails[i].t -= dt) <= 0) trails.splice(i, 1);
    if (mode === "clock" && time >= 120 && phase === "place" && !rescuing) {
      end(score >= 2000);
      return;
    }
    if (!rescuing && mode !== "exact") {
      for (const board of boards)
        for (const col of board)
          for (const j of col) {
            if (j.gold && j.gold > 0) j.gold = Math.max(0, j.gold - dt);
            if (j.fuse && j.fuse > 0) {
              const old = Math.ceil(j.fuse);
              j.fuse -= dt;
              if (Math.ceil(j.fuse) !== old) {
                if (j.fuse > 0) say(counts[Math.ceil(j.fuse)], true);
                else expired = true;
              }
            }
          }
    }
    waveTimer(dt);
    if (phase === "flight") {
      wait -= dt;
      if (wait <= 0) lock();
      return;
    }
    if (phase === "burst") {
      wait -= dt;
      if (wait <= 0) breakWave();
      return;
    }
    if (phase === "settle") {
      wait -= dt;
      if (wait <= 0) burstWave();
      return;
    }
    if (phase !== "place") return;
    if (expired) {
      expired = false;
      const boom = scan(b, { fuses: true });
      if (boom.removed.size) {
        for (let i = 0; i < W; i++)
          for (let n = 0; n < b[i].length; n++)
            if (boom.removed.has(b[i][n]))
              c.fx.burst(px(i), py(n), "#ff954e", 12);
        collapse(b, boom, 1);
        quake = 0.35;
        c.sfx("pop");
        refresh();
      }
    }
    age += dt;
    fall += dt;
    const rate = rescuing
      ? 1.6
      : Math.max(
          0.22,
          0.75 -
            0.035 * stage -
            0.017 * flood -
            0.085 * Math.sin(time * 0.6) -
            (mode === "clock" ? time * 0.0021 : 0),
        ) * (slow > 0 ? 1.75 : 1);
    if (rescuing && age > 8) {
      shoot();
      return;
    }
    if (fall >= rate) {
      fall = 0;
      if (y > b[x].length) y--;
      else shoot();
    }
  }
  // Cut facets are baked once. The five silhouettes stay distinguishable without hue.
  const sprites = palette.map((color, i) => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 108;
    const g = tile.getContext("2d")!;
    const sides = [6, 5, 8, 4, 7, 6][i],
      p = (n: number, r: number) => {
        const a = (Math.PI * 2 * n) / sides - Math.PI / 2;
        return [54 + Math.cos(a) * r, 52 + Math.sin(a) * r];
      };
    g.fillStyle = "#081730";
    g.beginPath();
    g.arc(54, 57, 50, 0, 6.29);
    g.fill();
    for (let n = 0; n < sides; n++) {
      const a = p(n, 49),
        b = p(n + 1, 49),
        u = p(n, 27),
        v = p(n + 1, 27);
      const grad = g.createLinearGradient(20, 12, 78, 88);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.4, color);
      grad.addColorStop(1, "#15143a");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.lineTo(v[0], v[1]);
      g.lineTo(u[0], u[1]);
      g.fill();
      g.strokeStyle = "#ffffff80";
      g.lineWidth = 1.6;
      g.stroke();
    }
    g.beginPath();
    for (let n = 0; n < sides; n++) {
      const a = p(n, 28);
      g.lineTo(a[0], a[1]);
    }
    g.fillStyle = color;
    g.fill();
    g.fillStyle = "#ffffffad";
    g.beginPath();
    g.ellipse(42, 30, 13, 5, -0.7, 0, 6.29);
    g.fill();
    return tile;
  });
  function jewel(
    g: CanvasRenderingContext2D,
    j: Jewel,
    u: number,
    v: number,
    size = 43,
  ) {
    g.drawImage(
      sprites[j.rock ? 5 : j.k],
      u - size / 2,
      v - size / 2,
      size,
      size,
    );
    if (size < 24) return;
    if (j.gold && j.gold > 0) {
      g.strokeStyle = "#ffda51";
      g.lineWidth = 4;
      g.strokeRect(u - size * 0.47, v - size * 0.47, size * 0.94, size * 0.94);
    }
    if (j.rock && j.gold && j.gold > 0)
      txt(g, String(Math.ceil(j.gold)), u, v - 17, tiny);
    if (j.rock) txt(g, colors[j.k], u, v, tiny);
    else if (j.word && j.word.emoji)
      c.item(g, j.word, "w2p", u, v, size * 0.56);
    else if (j.word) c.item(g, j.word, "p2w", u, v, size * 0.45);
    if (j.buried !== undefined) {
      g.strokeStyle = "#fbd776";
      g.lineWidth = 2;
      g.strokeRect(u - 20, v - 19, 40, 38);
    }
    if (j.long && !j.word) txt(g, "×2", u, v, tiny);
    if (j.ice) {
      g.fillStyle = "#d5feff82";
      g.fillRect(u - 19, v - 19, 38, 38);
      txt(g, "❄", u, v, tones);
    }
    if (j.fuse !== undefined)
      txt(g, String(Math.max(0, Math.ceil(j.fuse))), u, v, tones);
    if (j.magic) {
      g.strokeStyle = "#fff";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(u, v, 20 + 3 * Math.sin(time * 9), 0, 6.29);
      g.stroke();
      txt(g, "✦", u, v, big);
    }
  }
  const button = (
    g: CanvasRenderingContext2D,
    text: string,
    u: number,
    v: number,
    w: number,
    h: number,
    on = false,
  ) => {
    card(g, u - w / 2, v - h / 2, w, h, {
      fill: on ? "#bd7130" : "#285177",
      fill2: "#0d1a39",
      r: 16,
      border: on ? "#ffd569" : "#74bbdb",
    });
    txt(g, text, u, v, on ? big : tones);
  };
  function draw(g: CanvasRenderingContext2D) {
    scene(g, c.t);
    horizon(g, c);
    g.save();
    if (tilt) {
      g.translate(360, 465);
      g.rotate(tilt * 0.063 * Math.sin((Math.PI * wait) / 0.72));
      g.translate(-360, -465);
    }
    if (quake > 0)
      g.translate(Math.sin(120 * time) * 6, Math.cos(78 * time) * 4);
    g.fillStyle = "#061128e8";
    rr(g, X - 8, Y - 6, S * W + 16, base - Y + 14, 14);
    g.fill();
    if (top()) {
      g.shadowColor = "#ff403d";
      g.shadowBlur = 9 + 8 * Math.cos(10 * time);
    }
    g.strokeStyle = top() ? "#ff8460" : mode === "route" ? chamber.ink : "#4fbad3";
    g.lineWidth = 3;
    g.stroke();
    g.shadowBlur = 0;
    for (let i = 0; i < W; i++) {
      if (i % 2 === 0) {
        g.fillStyle = "#447faf18";
        g.fillRect(X + i * S, Y, S, base - Y);
      }
      if (mode === "route" && i === chamber.ward && !favor) {
        g.fillStyle = charged ? wardArmedInk : wardIdleInk;
        g.fillRect(X + i * S, Y, S, base - Y);
        g.fillStyle = chamber.ink;
        g.fillRect(X + i * S + 5, base - 5, S - 10, 5);
      }
      for (let n = 0; n < b[i].length; n++) {
        const j = b[i][n];
        const t = phase === "settle" ? Math.max(0, wait / 0.22) : 0;
        const off = j.fromLane === undefined ? 0 : j.fromLane - i;
        const u = px(i) + (Math.abs(off) > 1 ? -Math.sign(off) : off) * S * t;
        const fallIn =
          j.arrival === undefined
            ? 0
            : Math.max(0, 1 - (time - j.arrival) / 0.32);
        const v = py(
          n + ((j.fromRow ?? n) - n) * t * t + (H - n) * fallIn * fallIn,
        );
        if (wave?.removed.has(j)) {
          g.globalAlpha = 0.48 + 0.4 * Math.cos(wait * 24);
        }
        jewel(g, j, u, v);
        g.globalAlpha = 1;
        if (phase === "place" && preview?.removed.has(j)) {
          g.strokeStyle = "#fdffad";
          g.lineWidth = 2;
          g.strokeRect(px(i) - 23, v - 19, 46, 38);
        }
      }
    }
    if (flood) {
      g.fillStyle = "#32adff55";
      g.fillRect(X, base - flood * S * 0.81, S * W, flood * S * 0.81);
      g.fillStyle = "#80efff";
      g.beginPath();
      for (let i = 0; i <= S * W; i += 4)
        g.lineTo(
          X + i,
          base - flood * S * 0.81 + 3 * Math.sin(i * 0.044 + time * 4),
        );
      g.lineWidth = 3;
      g.strokeStyle = "#74f4ff";
      g.stroke();
    }
    if (phase === "place" || phase === "flight") {
      const row =
        phase === "flight"
          ? land + (origin - land) * (wait / fallSpan) ** 2
          : y;
      for (let n = 0; n < piece.length; n++) {
        const v = py(land + n);
        if (phase === "place") {
          g.globalAlpha = 0.37;
          jewel(g, piece[n], px(x), v);
          g.globalAlpha = 1;
          if (preview?.removed.has(ghost[land + n]) || fake) {
            g.strokeStyle = "#fff7a1";
            g.lineWidth = 3;
            g.strokeRect(px(x) - 22, v - 19, 44, 38);
          }
        }
        const h = Math.max(252, py(row + n));
        jewel(g, piece[n], px(x), h);
        if (n === 0 && (cycles >= 3 || superReady))
          txt(g, "explota", px(x), h, tiny);
      }
      if (fake) txt(g, "el engañoso", 360, 299, big);
    }
    for (const a of bursts) {
      g.lineWidth = 4;
      g.strokeStyle = palette[a.k];
      g.globalAlpha = a.t / 0.46;
      g.beginPath();
      g.arc(a.x, a.y, 18 + (0.46 - a.t) * 105, 0, 6.29);
      g.stroke();
    }
    for (const a of trails) {
      g.globalAlpha = a.t / 0.62;
      for (let i = 0; i < 5; i++) {
        g.strokeStyle = palette[i];
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(px(a.x - 2), py(a.y - 2 * a.dy) + i * 4);
        g.lineTo(px(a.x + 4), py(a.y + 4 * a.dy) + i * 4);
        g.stroke();
      }
    }
    g.restore();
    txt(
      g,
      mode === "clock"
        ? Math.ceil(120 - time) + " s · " + score + " / 2000"
        : (mode === "route" ? chamber.name : labels[stage]) + "  ·  " + score,
      360,
      207,
      tones,
    );
    txt(g, "Reserva", 94, 266, tones);
    button(g, swapped ? "✓" : "cambia", 94, 327, 145, 78);
    if (held.length)
      for (let i = 0; i < held.length; i++)
        jewel(g, held[i], 144 - 25 * i, 383, 26);
    if (mode !== "rival") {
      txt(g, "Sigue", 625, 266, tones);
      for (let n = 0; n < next.length; n++)
        jewel(g, next[n], 625, 431 - n * 31, 32);
    } else {
      txt(g, "VS · " + sent, 622, 269, tones);
      g.fillStyle = "#0c163cda";
      g.fillRect(563, 285, 121, 155);
      for (let i = 0; i < W; i++)
        for (let n = 0; n < cpu[i].length; n++)
          jewel(g, cpu[i][n], 573 + i * 20, 430 - n * 13, 16);
      if (opponent.length)
        for (let i = 0; i < 3; i++)
          jewel(g, opponent[i], 573 + opponentX * 20, 310 - i * 13, 14);
    }
    txt(g, tides[Math.min(3, Math.floor(flood / 2))], 94, 426, tones);
    button(g, armed ? "→" : "Salto", 94, 487, 144, 67, teleport);
    button(g, "Super " + superCharge, 625, 487, 158, 67, superCharge >= 3);
    if (!charged && c.progress < c.goal && !rescuing)
      for (let i = 0; i < 2; i++) {
        const u = i ? 626 : 94,
          w = rd.options[i];
        card(g, u - 80, 539, 160, 142, {
          r: 32,
          fill: "#fff",
          fill2: "#a9e5ff",
          glow: c.hintOn && w === rd.target ? "#ffcd64" : undefined,
        });
        c.item(g, w, rd.mode, u, 610, 76);
      }
    if (rescuing) {
      txt(g, T.bubHelp + " ×2", 360, 354, big);
      for (let i = 0; i < 3; i++)
        if (piece[i].word)
          c.item(g, piece[i].word!, "p2w", 94, 552 + i * 55, 54);
    } else if (flashTime > 0) txt(g, flash, 360, 340, big);
    else if (!turn) txt(g, "Junta 3 · ↻ ×3 = bomba", 360, 453, tones);
    if (rain > 0) txt(g, "↓ " + Math.ceil(rain), 360, 393, big);
    if (mode === "route" && !favor)
      txt(g, charged ? wardArmedText : wardIdleText, 360, 709, tiny);
    else if (mode === "route" && prismShield)
      txt(g, chamber.favor, 360, 709, tiny);
    const objective =
      mode === "exact"
        ? turn + " / 3"
        : tower() && remaining
          ? "✦ " + found + "/5  ↑ " + (6 - steps)
          : mode === "rival"
            ? sent + " ↑  " + received + " ↓"
            : turn >= goals && c.progress < c.goal
              ? c.progress + " / " + c.goal + " ★"
              : turn + " / " + goals + " · " + clears + " ✦";
    txt(g, objective, 360, 734, tones);
    if (colorTime > 0) {
      let cx = 360 - (shownColorCount - 1) * 48;
      for (let k = 0; k < colors.length; k++) {
        if (!(shownColors & (1 << k))) continue;
        rr(g, cx - 45, 749, 90, 26, 11);
        g.fillStyle = "#101a36";
        g.fill();
        g.strokeStyle = palette[k];
        g.lineWidth = 2;
        g.stroke();
        txt(g, colors[k], cx, 762, tiny);
        cx += 96;
      }
    }
    txt(
      g,
      target >= 0
        ? "Solo " + colors[target] + " · " + Math.ceil(flashLeft)
        : colors[boost] + " ×2",
      99,
      734,
      tones,
    );
    txt(
      g,
      top()
        ? "↑ " + Math.ceil(10 - highTime)
        : slow > 0
          ? "❄ " + Math.ceil(slow)
          : "×" + Math.max(chain, 1),
      623,
      734,
      tones,
    );
    for (let i = 0; i < 5; i++) {
      const u = 72 + 144 * i;
      g.save();
      g.translate(u, 837);
      g.fillStyle = i === 4 ? "#b95818d9" : "#112c52d9";
      rr(g, -63, -54, 126, 108, 24);
      g.fill();
      g.strokeStyle = i === 4 ? "#ffce80" : "#6cb4e2";
      g.lineWidth = 3;
      g.stroke();
      g.strokeStyle = "#f6ffff";
      g.lineCap = "round";
      g.lineJoin = "round";
      g.lineWidth = 8;
      g.beginPath();
      if (i === 1 || i === 2) {
        if (i === 1) g.scale(-1, 1);
        g.arc(0, 0, 25, Math.PI * 0.28, Math.PI * 1.94);
        g.lineTo(6, -12);
        g.moveTo(25, -5);
        g.lineTo(27, -24);
      } else {
        if (i === 0) g.scale(-1, 1);
        if (i === 4) g.rotate(Math.PI / 2);
        g.moveTo(-25, 0);
        g.lineTo(25, 0);
        g.lineTo(5, -20);
        g.moveTo(25, 0);
        g.lineTo(5, 20);
      }
      g.stroke();
      g.restore();
    }
    if (!turn)
      for (let i = 0; i < 4; i++)
        button(g, modes[i], 90 + 180 * i, 949, 156, 65);
    else
      txt(
        g,
        teleport
          ? "Salto · toca la columna"
          : charged
            ? "energía"
            : fake
              ? "el engañoso"
              : "↻ ×3 · explota",
        360,
        951,
        tones,
      );
  }
  const reset = () => {
    drag = -1;
    moved = false;
    scorePulse.quiet();
  };
  const destroy = onBoardInterrupt(c, reset);
  onSurge(c, () => {
    surge = true;
    if (phase === "place") refresh();
  });
  seed();
  start();
  say(calls[boost]);
  return {
    draw,
    idolKit: () => ({ shield: prismShield, super: superReady || superCharge >= 3, jump: teleport }),
    update,
    destroy() {
      scorePulse.stop();
      destroy();
    },
    down(p) {
      if (phase !== "place" || c.over) return;
      if (p.y > 910) {
        if (!turn)
          modeStart(
            (["clock", "rival", "exact", "tower"] as const)[
              Math.min(3, Math.floor(p.x / 180))
            ],
          );
        return;
      }
      if (p.y >= 768) {
        switch (Math.min(4, Math.floor(p.x / 144))) {
          case 0:
            move(x - 1);
            break;
          case 1:
            rotate(-1);
            break;
          case 2:
            rotate(1);
            break;
          case 3:
            move(x + 1);
            break;
          case 4:
            shoot();
        }
        return;
      }
      if (p.x < 182 && p.y >= 275 && p.y < 392) {
        swap();
        return;
      }
      if (p.y >= 441 && p.y <= 532) {
        if (p.x < 180) {
          if (teleport) armed = !armed;
          return;
        }
        if (p.x > 540) {
          superMove();
          return;
        }
      }
      if ((p.x < 181 || p.x > 539) && p.y >= 536 && p.y < 696) {
        if (!charged && c.progress < c.goal && !rescuing) {
          const i = p.x < 360 ? 0 : 1,
            ok = rd.options[i] === rd.target;
          c.answer(ok, i ? 626 : 94, 610, rd.target);
          if (ok) {
            charged = true;
            slow = 3;
            score += 100;
            practice.set(piece[0].k, rd.target);
            practiceHue(piece[0].k, -1);
          } else {
            history.set(rd.target, (history.get(rd.target) ?? 0) + 1);
            practiceHue(piece[0].k, 3);
            practice.set(piece[0].k, rd.target);
          }
        }
        return;
      }
      if (p.x >= X && p.x <= X + W * S) {
        if (armed) {
          move(Math.min(W - 1, Math.floor((p.x - X) / S)));
          return;
        }
        drag = p.x;
        moved = false;
      }
    },
    move(p) {
      if (drag >= 0 && phase === "place" && Math.abs(p.x - drag) > 12) {
        moved = true;
        move(Math.max(0, Math.min(W - 1, Math.floor((p.x - X) / S))));
      }
    },
    up() {
      if (drag >= 0 && phase === "place") {
        if (moved) shoot();
        else rotate(1);
      }
      reset();
    },
    dir(d) {
      if (d === "up") rotate(-1);
      else if (d === "down") shoot();
      else move(x + (d === "left" ? -1 : 1));
    },
    act() {
      rotate(1);
    },
    hint() {
      c.hintOn = true;
      note("×3 · explota");
    },
    dbg: () => ({
      gapText:
        remaining && tower()
          ? remaining + " prismas"
          : Math.max(0, goals - turn) + " drops · " + clears + " clears",
      phase,
      mode,
      turn,
      x,
      y,
      land,
      piece,
      next,
      held,
      board: b,
      cpu,
      answer: rd.options.indexOf(rd.target),
      targetWord: rd.target.es,
      charged,
      cycles,
      time,
      slow,
      boost,
      target,
      score,
      superCharge,
      superUsed,
      teleport,
      armed,
      flood,
      forced,
      beat,
      highTime,
      rain,
      magic,
      rescuing,
      rescued,
      steps,
      found,
      remaining,
      chamber: chamber.name,
      ward: chamber.ward,
      favor,
      prismShield,
      preview: preview?.removed.size,
      chain,
      clears,
      sent,
      received,
      counter,
      fake,
      fooled,
      queued: queue.length,
    }),
    solve() {
      if (phase !== "place") return;
      if (!charged && c.progress < c.goal && !rescuing)
        return { x: rd.options[0] === rd.target ? 94 : 626, y: 610 };
      const p = plan(b, piece, x, y, cycles >= 3, mode === "exact");
      if (p.at !== x) return { x: p.at < x ? 72 : 504, y: 837 };
      if (p.turn && cycles < 2)
        return { x: p.turn === piece.length - 1 ? 216 : 360, y: 837 };
      if (
        !p.turn &&
        mode !== "exact" &&
        !rescuing &&
        !(tower() && remaining) &&
        cycles < 3 &&
        height(b) > 5
      )
        return { x: 360, y: 837 };
      return { x: 648, y: 837 };
    },
  };
}
