import { crystalPulse } from "./crystalPulse";
import {
  Well,
  C,
  H,
  tile,
  result,
  best,
  type Pattern,
  type Drop,
  type Impact,
} from "./crystalWell";
import type { Scene, GameCtx, Pt, Round } from "../engine";
import { T } from "../spoken";
import { onSurge, stageIndex } from "./review";
import { onBoardInterrupt } from "./interrupt";
import { earnedPower } from "./coach";
import { pilgrimLook } from "../draw";
import { S } from "../store";
import { voiceRate } from "./radio";
import { duelPainter } from "./crystalPaint";
import { crystalArena, seedArena } from "./crystalArenas";

export const hues = [T.gridRed, T.gridGreen, T.gridBlue, T.gridGold];
const sizes = ["", "", T.duelBig, T.duelHuge, T.duelGiant];
const counts = [
  T.nowBomb,
  T.pairCount1,
  T.pairCount2,
  T.pairCount3,
  T.pairCount4,
  T.pairCount5,
];
const moves = [T.duelFirst, T.duelSecond, T.duelThird, T.duelFourth];
const chains = ["", "", T.duelDouble, T.duelTriple, T.duelAmazing];
export const skills = [
  T.duelStair,
  T.duelMirror,
  T.duelStop,
  T.duelIce,
  T.duelRed,
  T.duelFire,
  T.duelShadow,
  T.duelRing,
  T.duelInvR,
  T.duelFinal,
];
const shapes = {
  stairs: T.duelStair,
  wall: T.duelWall,
  ring: T.duelRing,
  check: T.duelCheck,
  tower: T.duelWall,
  square: T.duelBig,
  fire: T.duelFire,
};
const returnCalls = Object.fromEntries(
  Object.entries(shapes).map(([shape, name]) => [
    shape,
    hues.map((hue) => [
      name + " · Place " + hue + " beneath the outline",
      name + " · " + hue + " ↗ Ready to return",
    ]),
  ]),
);
export function returnCall(a: Shot, ready: boolean) {
  return returnCalls[a.shape][a.k][Number(ready)];
}
const helpers = ["", T.duelSaveL, T.duelSaveU, T.duelSaveR];
export const rivals = [
  "El Portero",
  "El Mercader",
  "El Vigía",
  "Desesperación",
  "El Tahúr",
  "Apolión",
  "La Sombra",
  "El Encantador",
  "El Gigante",
  "El Acusador",
];
const colorCall = (s: string, k: number) =>
  T[("duel" + s + k) as keyof typeof T];
const ri = (n: number) => Math.floor(Math.random() * n);
const tier = (n: number) => (n >= 9 ? 3 : n >= 5 ? 2 : n >= 2 ? 1 : 0);
const cueWait = 1.9;
const cueGrace = 0.32;
export const hits = ["", T.duelHit, T.duelStrong, T.duelFinal];
const css = ["#ff5576", "#5aeab3", "#51bdff", "#ffdb62"];
export const cell = 38,
  base = 746,
  ox = (side: number) => (side ? 485 : 7);
const cx = (side: number, x: number) => ox(side) + (x + 0.5) * cell;
const cy = (y: number) => base - (y + 0.5) * cell;
const cube = (k: number): Drop => ({ cells: [tile(k, true)], diamond: false });
type Phase = "play" | "rescue" | "sprint" | "won" | "lost" | "between";
type Shot = {
  side: number;
  shape: Pattern;
  n: number;
  k: number;
  x: number;
  lock: number;
  wait: number;
  delay: number;
  returned?: boolean;
};
export const canReturn = (a: Shot) => !a.side && !a.lock && a.shape !== "fire";
export function crystalDuel(c: GameCtx) {
  c.manualEnd = true;
  const stage = stageIndex(c),
    look = pilgrimLook(S().gender, S().skin, S().stage, {});
  const paint = duelPainter(look);
  let level = stage,
    arena = crystalArena(stage),
    openingClaimed = false,
    openingFlash = 0,
    self = new Well(),
    cpu = new Well(),
    phase: Phase = "play",
    rd: Round;
  let tournament = false,
    match = 1,
    clock = 0,
    age = 0,
    elapsed = 0,
    turn = 0,
    placed = 0,
    foeTurn = 0,
    score = 0,
    multi = 1,
    bonus = 0;
  let piece: Drop,
    next: Drop,
    hold: Drop | undefined,
    tail: Drop | undefined,
    enemy: Drop;
  let x = 2,
    y = 10,
    r = 0,
    foeX = 0,
    foeR = 0;
  let flight = 0,
    dropLead = 0,
    dropQueued = false,
    signalStarted = false,
    signalUnavailable = false,
    release = 0,
    landing = 0,
    duration = 0,
    fall = 0,
    foeTime = 0,
    foeRate = 0,
    pause = 0;
  let spent = false,
    armed = false,
    declared = -1,
    called = -1,
    signalId = 0,
    signalPlayed = false,
    command = "",
    direction = 0,
    preferred = 1,
    perfect = 0,
    selected = -1,
    recallSlot = -1,
    split = false,
    waiting = false,
    stop = 0,
    slow = 0;
  let tell = "",
    note = 0,
    second = 0,
    wind = true,
    beats = 0,
    beatAt = 0,
    heartbeat = 0,
    drain = 0,
    melody = 0,
    save = true,
    deadline = 0;
  let closing = false,
    seam = -1,
    rivalSave = true,
    danger = false,
    shout = 0,
    swirl = 0,
    glow = 0,
    jolt = 0,
    ouch = 0,
    foePain = 0,
    torch = 0,
    smoke = 0,
    mutation = 0,
    mutationTime = 0;
  let march = 0,
    enemyMarch = 0,
    side = 0,
    enemySide = 0,
    heroHit = 0,
    foeHit = 0,
    attackLevel = 0,
    stun = 0,
    ward = 0;
  let reading = 0,
    held = 0,
    drag = false,
    ended = false,
    combo = 0,
    warning = "",
    warnTime = 0;
  let recalled = false,
    unlocked = 0,
    counter = 0,
    lastPower = 0,
    lastSteal = 0;
  const calls: string[] = [],
    shots: Shot[] = [];
  const drops = Array.from({ length: 48 }, () => ({
    dir: 0,
    x: 0,
    y: 0,
    t: 0,
    k: 0,
  }));
  let cursor = 0;
  try {
    unlocked = Number(localStorage.getItem("pal.crystal.calls")) || 0;
  } catch {}
  unlocked &= 1023;
  selected = 31 - Math.clz32(unlocked);
  // The same pace drives the voice and rival turns. Slow narration also
  // slows late rivals, leaving room to act on the longer commands.
  const commandPace = () => (level < 7 ? 1 : 0.93 + (level - 6) * 0.03);
  function order(text: string) {
    const id = ++signalId;
    signalPlayed = signalStarted = signalUnavailable = false;
    command = text;
    const valid = () => id === signalId && !ended && !c.over;
    (
      c.say as (
        s: string,
        end: () => void,
        valid: () => boolean,
        started: () => void,
        pace: number,
        unavailable: () => void,
      ) => void
    )(
      text,
      () => {
        if (valid()) signalPlayed = true;
      },
      valid,
      () => {
        if (valid()) signalStarted = true;
      },
      commandPace(),
      () => {
        if (valid()) signalUnavailable = true;
      },
    );
    banner(text);
  }
  function speak(s: string, urgent = false) {
    if (!s) return;
    if (urgent) {
      c.say(s);
      reading = 1.02;
      return;
    }
    if (!calls.includes(s) && calls.length < 5) calls.push(s);
  }
  function banner(s: string, t = 1.3) {
    tell = s;
    note = t;
  }
  function alert(s: string, t = 1.5) {
    warning = s;
    warnTime = t;
    speak(s, true);
  }
  function ask() {
    rd = c.round(2);
    armed = false;
    reading = 1.7;
  }
  function gen(w: Well, n: number, op = false): Drop {
    const k = ri(4);
    if (!op && n % 9 === 6) {
      const a = cpu.powers[0]?.k ?? w.surface(ri(C))?.k ?? k;
      return { diamond: true, cells: [tile(a)] };
    }
    if (!op && n % 8 === 4) {
      const cells = [tile(k), tile(k), tile(ri(4))];
      if (n % 16 === 12) cells.push(tile(k));
      return { diamond: false, cells };
    }
    const crush = n % 2 === 0 || w.height() >= 9;
    let color = k;
    if (crush) {
      const start = ri(C);
      for (let j = 0; j < C; j++) {
        const u = w.surface((j + start) % C);
        if (u && !u.ttl) {
          color = u.k;
          break;
        }
      }
      // Future breakers can use the recovered ore. Do not recolor a
      // piece that the player has already seen in the well or reserve.
      if (!op && seam >= 0)
        for (let j = 0; j < C; j++) {
          const u = w.surface(j);
          if (u?.k === seam && !u.ttl) {
            color = seam;
            break;
          }
        }
    }
    if (op && level === 1 && piece) color = piece.cells[0].k;
    return { diamond: false, cells: [tile(color, crush), tile(ri(4))] };
  }
  function enemyNext() {
    enemy = gen(cpu, foeTurn, true);
    const plan = best(cpu, enemy, true, level === 3);
    foeX = plan.x;
    foeR = plan.r;
    foeRate = 3.4 - level * 0.117 - (match - 1) * 0.1;
    foeTime = 0;
  }
  function resetPiece() {
    x = 2;
    y = 10;
    r = 0;
    declared = -1;
    flight = dropLead = release = fall = age = 0;
    drag = waiting = signalPlayed = signalStarted = signalUnavailable = false;
    dropQueued = false;
    signalId++;
    command = "";
    direction = 0;
    held = -1;
    called = piece.diamond || piece.cells[0].crash ? piece.cells[0].k : -1;
    if (called >= 0) {
      // Even-numbered turns supply most breakers. Pick the side from
      // exposed matches, alternating when both halves are possible.
      if (phase === "play" && !piece.diamond && level >= 3 && level < 7) {
        let left = false,
          right = false;
        for (let j = 0; j < C; j++) {
          const top = self.surface(j);
          if (!top || top.k !== called || top.ttl > 1 || self.top(j) >= H - 1)
            continue;
          if (j < C / 2) left = true;
          else right = true;
        }
        direction = left && right ? preferred : left ? -1 : right ? 1 : 0;
        if (direction) preferred = -direction;
      }
      waiting = phase === "play" && level >= 7 && !piece.diamond;
      order(
        waiting
          ? colorCall("Time", called)
          : direction
            ? colorCall(direction < 0 ? "Left" : "Right", called)
            : hues[called],
      );
    }
    if (piece.cells.length > 2) banner(T.duelJoin);
  }
  function spawn() {
    if (phase !== "play") return;
    if (armed && c.progress < c.goal) ask();
    piece = next;
    next = gen(self, turn + 1);
    tail = undefined;
    split = spent = false;
    resetPiece();
  }
  function round() {
    level = tournament
      ? Math.min(
          9,
          Math.floor(stage * 0.3) + (match - 1) * 3 + (match === 3 ? 1 : 0),
        )
      : stage;
    self = new Well();
    cpu = new Well(level === 3 ? 2 : 4);
    arena = crystalArena(level);
    openingClaimed = false;
    openingFlash = 0;
    seedArena(self, arena);
    seedArena(cpu, arena, true);
    cpu.shield = level + 3;
    phase = "play";
    shots.length = calls.length = 0;
    ward =
      foeTurn =
      turn =
      clock =
      stop =
      stun =
      second =
      beats =
      slow =
      march =
      enemyMarch =
      torch =
      smoke =
      mutation =
      mutationTime =
      combo =
        0;
    melody = 0;
    held = -1;
    hold = undefined;
    closing = false;
    seam = -1;
    rivalSave = wind = save = true;
    recalled = false;
    recallSlot = -1;
    preferred = 1;
    danger = false;
    if (bonus) {
      self.shield = bonus;
      bonus = 0;
    }
    if (!rd || (armed && c.progress < c.goal)) ask();
    next = gen(self, 0);
    const keystone = self.surface(arena.lane);
    if (keystone) next.cells[0].k = keystone.k;
    spawn();
    enemyNext();
  }
  function unlock() {
    unlocked |= 1 << level;
    selected = level;
    try {
      localStorage.setItem("pal.crystal.calls", String(unlocked));
    } catch {}
  }
  function victory() {
    if (phase !== "play" && phase !== "rescue") return;
    signalId++;
    unlock();
    phase = tournament && match < 3 ? "between" : "won";
    deadline = 1.9;
    c.fx.confetti(720);
    c.sfx("win");
    foePain = 1.6;
    jolt = 0.6;
    shots.length = 0;
    c.extraCoins += 3 + multi;
    score += 1200;
    banner(T.duelFinal);
    speak(T.duelFinal, true);
  }
  function defeated() {
    signalId++;
    phase = "lost";
    deadline = 1.45;
    jolt = 0.62;
    ouch = 1.45;
    c.sfx("bad");
    c.fx.burst(112, 484, css[0], 56);
  }
  function emergency() {
    if (!save && ward && phase === "play") {
      // Spend an earned rescue when an incoming tower tops out between inputs.
      let col = 0;
      for (let i = 1; i < C; i++) if (self.top(i) > self.top(col)) col = i;
      rescueFriend(col);
      self.overflow = false;
      c.fx.burst(cx(0, col), 410, "#89ffea", 42);
      banner(T.duelBreathe);
      stun = 1.2;
      if (self.height() < H) return;
    }
    if (!save) {
      defeated();
      return;
    }
    save = false;
    phase = "rescue";
    shots.length = 0;
    enemyMarch = 0;
    deadline = 5.5;
    release = flight = dropLead = pause = 0;
    const start = ri(C);
    for (let j = 0; j < C; j++) {
      const h = (start + j) % C,
        t = self.surface(h);
      if (t) {
        called = t.k;
        break;
      }
    }
    x = 2;
    y = H - 1;
    r = 0;
    piece = cube(called);
    tail = undefined;
    order(colorCall("Quick", called));
    warning = command;
    warnTime = 5.5;
  }
  function revive() {
    warnTime = 0;
    if (self.surface(x)?.k === called) {
      for (let j = x; j < C * H; j += C) self.a[j] = null;
      self.trim(H / 2);
      self.shield += 4;
      stun = 2;
      self.settle();
      glow = 1;
      score += 500;
      c.fx.burst(cx(0, x), 390, css[called], 40);
      speak(T.duelBreathe, true);
    } else {
      c.hurt(cx(0, x), 340);
      ouch = 0.7;
      if (c.over) return;
      self.trim(8);
    }
    phase = "play";
    turn++;
    shots.length = 0;
    pause = 0.48;
    spawn();
  }
  function attack(dst: number, w: Impact) {
    const n = w.hits.length;
    if (!n) return;
    const chain = w.chains.length;
    const shape: Pattern =
      chain >= 4
        ? "ring"
        : chain === 3
          ? "check"
          : chain === 2
            ? "wall"
            : w.size
              ? "square"
              : dst === 0 && level === 3
                ? "tower"
                : "stairs";
    const extra = w.size ? 2 ** (w.size - 1) : 0;
    const amount = Math.max(
      chain >= 4 ? 8 : chain >= 2 ? 6 : w.size * w.size,
      Math.ceil(n * 0.6) + extra + chain - 1,
    );
    const meter = dst ? self : cpu;
    meter.meter = Math.min(12, meter.meter + 1 + chain + extra);
    if (dst) {
      self.shield = Math.min(
        10,
        self.shield + Math.floor(n / 3) + Math.max(0, chain - 1),
      );
      enemyMarch = 0;
      multi = Math.min(8, multi + chain);
      score += n * multi * 90;
      combo = chain;
      heroHit = 0.45;
      foePain = 0.48;
    } else {
      march = 0;
      foeHit = 0.45;
      ouch = 0.5;
    }
    if (dst && chain > 1) {
      // Put the earned call ahead of the shape commentary. Opposing
      // cascades still attack but cannot claim the player's praise.
      const praise = chains[Math.min(chain, 4)];
      if (!calls.includes(praise)) {
        if (calls.length >= 5) calls.pop();
        calls.unshift(praise);
      }
      speak(moves[Math.min(chain, 4) - 1]);
      banner(chains[Math.min(chain, 4)]);
      c.sfx(chain > 2 ? "win" : "good");
    }
    send(
      dst,
      shape,
      amount,
      w.color,
      dst ? 0 : level >= 3 && foeTurn % 2 === 0 ? 1 + ri(3) : 0,
    );
    if (amount >= 7) invade(dst);
  }
  function stomp(well: Well, dst: number, column: number, color: number) {
    const height = well.top(column);
    well.stomp(column, color);
    jolt = 0.6;
    c.sfx("bad");
    c.fx.burst(cx(dst, column), cy(height - 1), css[color], 64);
    c.fx.popup(cx(dst, column), cy(height - 1), T.duelHit, "#ffdc87");
  }
  function invade(dst: number, s = ri(2)) {
    if (dst) {
      march = 2.4;
      side = s;
    } else {
      enemyMarch = 2.4;
      enemySide = s;
    }
    alert(s ? T.duelInvR : T.duelInvL);
  }
  function send(dst: number, shape: Pattern, n: number, k: number, lock = 0) {
    const delay = dst ? 0.55 : lock || shape === "fire" ? 1.28 : 2.15;
    shots.push({ side: dst, shape, n, k, x: ri(C), lock, delay, wait: delay });
    if (!dst) alert(shapes[shape]);
  }
  function landShot(a: Shot) {
    const b = a.side ? cpu : self;
    if (canReturn(a)) {
      // Recompute after the player's drop. The stack may have changed since
      // the warning, and shields should survive a successful interception.
      const hit = self.rebound(self.project(a.shape, a.n, a.x), a.k);
      if (hit >= 0) {
        self.a[hit]!.reflected = true;
        a.side = 1;
        a.returned = true;
        a.wait = a.delay = 0.72;
        shots.push(a);
        if (level === 9 && !closing && seam < 0) seam = a.k;
        const px = cx(0, hit % C),
          py = cy(Math.floor(hit / C));
        const points = 100 * a.n;
        score += points;
        glow = 0.86;
        heroHit = 0.52;
        c.fx.burst(px, py, css[a.k], 48);
        c.fx.burst(px, py, "#ecfffa", 18);
        c.fx.popup(px, py - 45, "↗ +" + points, "#83fff3");
        c.sfx("win");
        warnTime = 0;
        banner(hues[a.k] + " · Return +" + points);
        return;
      }
    }
    const pos = b.send(
      a.shape,
      a.n,
      a.k,
      a.x,
      !a.side && level === 3 ? 2 : 0,
      a.lock,
    );
    for (const i of pos) {
      const d = drops[cursor++ % drops.length];
      d.dir = a.side;
      d.x = cx(a.side, i % C);
      d.y = cy(Math.floor(i / C));
      d.t = 0.4;
      d.k = a.k;
    }
    if (!a.side) {
      if (a.lock && pos.length) alert(helpers[a.lock], 2);
      else if (pos.length) speak(counts[5]);
      if (a.shape === "fire") torch = 1;
      jolt = 0.28;
    } else foePain = 0.33;
  }
  function breach(column: number) {
    const color = seam;
    seam = -1;
    const target = C - 1 - column;
    cpu.shield = Math.max(0, cpu.shield - 3);
    shots.push({
      side: 1, shape: "tower", n: 7, k: color,
      x: target, lock: 0, wait: 0.51, delay: 0.51,
    });
    self.shield += 2;
    score += 800;
    c.extraCoins++;
    glow = 0.95;
    jolt = 0.54;
    c.fx.burst(cx(0, column), cy(self.top(column)), css[color], 54);
    c.fx.burst(cx(1, target), 464, "#fff2ac", 52);
    c.fx.popup(599, 418, "Veta abierta  +800", "#ffdf7e");
    banner("Veta abierta", 2);
    c.sfx("win");
  }
  function spend() {
    const t = tier(self.meter);
    if (!t) return;
    self.meter = 0;
    attackLevel = t;
    // Firing against an incoming pattern catches part of its mass.
    if (shots.some((a) => !a.side)) {
      self.shield += t * 2;
      glow = 0.7;
      c.fx.popup(127, 376, "◇ +" + t * 2, "#66ffdb");
    }
    if (enemyMarch > 0) {
      enemyMarch = 0;
      self.shield += t;
    }
    send(
      1,
      t === 3 ? "ring" : t === 2 ? "wall" : "stairs",
      [0, 2, 6, 10][t],
      ri(4),
    );
    if (t === 3) invade(1);
    banner(hits[t]);
    speak(hits[t], true);
    heroHit = 0.47;
    c.sfx("win");
  }
  function superMove() {
    cpu.meter = 0;
    if (level === 0) send(0, "stairs", 3, ri(4));
    if (level === 1) send(0, "tower", 4, piece.cells[0].k);
    if (level === 2) stop = 3;
    if (level === 3) send(0, "tower", 4, ri(4), 2);
    if (level === 4) {
      mutation = 3;
      cpu.redSpell(true);
    }
    if (level === 5) send(0, "fire", C, 0);
    if (level === 6) smoke = 3;
    if (level === 7) send(0, "ring", 8, ri(4), 2);
    if (level === 8) invade(0);
    if (level === 9) {
      send(0, "check", 6, ri(4), 1 + ri(3));
      invade(0);
      stop = 1.3;
    }
    if (level !== 8 && level !== 9) alert(skills[level]);
  }
  function affect(w: Impact, dst: number) {
    for (let j = 0; j < w.hits.length; j++) {
      const id = w.hits[j];
      c.fx.burst(
        cx(dst, id % C),
        cy(Math.floor(id / C)),
        css[w.color] || "#ffbc58",
        14,
      );
    }
    if (w.hits.length) {
      c.sfx("pop");
      jolt = Math.min(0.6, 0.07 * w.hits.length);
    }
    if (!dst) {
      if (w.thaw >= 0) {
        counter = w.thaw;
        speak(counts[counter]);
        if (!counter) banner(T.nowBomb);
      }
      if (w.formed) {
        lastPower = w.formed;
        banner(sizes[w.formed]);
        speak(sizes[w.formed], true);
        glow = 0.8;
      }
      if (w.rescue >= 0) {
        ward++;
        speak(T.duelStrong);
        glow = 0.7;
      }
      if (w.missed) {
        ouch = 0.52;
        c.sfx("bad");
      }
      if (!w.hits.length && piece.cells.length === 2) combo = 0;
    } else if (w.thaw >= 0 && w.thaw === 0) foePain = 0.2;
    if (phase === "sprint") {
      if (w.hits.length) {
        score += 100 * w.hits.length;
        bonus = Math.min(12, bonus + 2);
      }
      return;
    }
    attack(1 - dst, w);
  }
  function cpuDrop() {
    const w = cpu.land(
      enemy,
      foeX,
      foeR,
      enemy.diamond ? enemy.cells[0].k : -1,
    );
    affect(w, 1);
    foeTurn++;
    if (cpu.meter >= 8 || (foeTurn % 6 === 0 && level >= 1)) superMove();
    enemyNext();
  }
  const canAim = () => !flight || piece.diamond || piece.cells[0].crash;
  const fallingRow = () =>
    flight > 0 ? landing + (y - landing) * (flight / duration) ** 2 : y;
  function aim(column: number, rotation: number) {
    if (!canAim()) return false;
    const row = fallingRow();
    if (!self.fits(column, Math.floor(row), piece.cells.length, rotation))
      return false;
    if (flight) {
      // Continue from the visible row and keep the original impact time.
      // Taller neighboring stacks can stop a late adjustment.
      y = row;
      duration = flight;
      landing = self.floor(column, piece.cells.length, rotation);
    }
    x = column;
    r = rotation;
    return true;
  }
  function move(v: number) {
    if (phase === "rescue") {
      x = Math.max(0, Math.min(C - 1, x + v));
      return;
    }
    aim(x + v, r);
  }
  function rotate() {
    if (piece.cells.length !== 2 || stop > 0) return;
    const nr = (r + 1) % 4;
    for (const v of [0, -1, 1])
      if (aim(x + v, nr)) {
        c.sfx("tick");
        return;
      }
  }
  function splitPiece() {
    if (piece.cells.length < 3 || tail) return;
    tail = { cells: piece.cells.slice(1), diamond: false };
    piece = { cells: piece.cells.slice(0, 1), diamond: false };
    split = true;
    r = 0;
    if (age > 1.65) {
      multi = 1;
      combo = 0;
      banner(T.duelJoin);
    } else {
      score += 150;
      banner(T.duelSplit);
    }
    c.sfx("flip");
  }
  function store() {
    if (spent || tail || split || phase !== "play" || flight > 0) return;
    const old = piece;
    piece = hold ?? next;
    if (!hold) next = gen(self, turn + 2);
    hold = old;
    spent = true;
    const barrier = self.shield;
    self.shield = 0;
    self.send("wall", 1, ri(4), ri(C));
    self.shield = barrier;
    resetPiece();
    speak(T.duelHold);
    c.sfx("flip");
  }
  function fire() {
    if (c.over) return;
    if (phase === "rescue") {
      revive();
      return;
    }
    if (flight || dropLead || (phase !== "play" && phase !== "sprint")) return;
    if (pause > 0) {
      dropQueued = true;
      return;
    }
    if (piece.cells.length > 2 && !split && !release) {
      release = 0.31;
      banner(T.duelSplit);
      return;
    }
    if (release > 0) {
      release = 0;
      splitPiece();
      return;
    }
    // Commit the drop at the start of the current cue. The visible call
    // stays available and steering and rival pressure continue while it loads.
    if (
      (piece.diamond || piece.cells[0].crash) &&
      !signalStarted &&
      !signalUnavailable
    ) {
      dropLead = cueWait;
      return;
    }
    beginDescent();
  }
  function beginDescent() {
    landing = self.floor(x, piece.cells.length, r);
    if (!self.fits(x, landing, piece.cells.length, r)) {
      emergency();
      return;
    }
    duration = piece.diamond || piece.cells[0].crash ? 0.56 : 0.24;
    flight = duration;
  }
  function openingFavor(k: number) {
    openingClaimed = true;
    openingFlash = 0.95;
    let reward = arena.reward;
    switch (arena.favor) {
      case "shield":
        self.shield += 3;
        break;
      case "charge":
        self.meter = Math.min(12, self.meter + 4);
        break;
      case "pause":
        stun = Math.max(stun, 2.4);
        break;
      case "thaw": {
        const ice = result();
        self.thaw(ice);
        ice.thaw = -1;
        self.thaw(ice);
        self.fuse();
        // Keep the starting frost from taking away the entire benefit
        // when the player clears the marked lane on the last thaw turn.
        self.shield += 1;
        break;
      }
      case "steal": {
        const saved = Math.min(cpu.meter, 4);
        cpu.meter -= saved;
        self.meter = Math.min(12, self.meter + saved + 2);
        break;
      }
      case "fire":
        send(1, "fire", C, 0);
        break;
      case "clear": {
        const first = shots.findIndex((shot) => shot.side === 0);
        if (first >= 0) shots.splice(first, 1);
        else {
          stun = Math.max(stun, 1.4);
          reward = "Rival staggered";
        }
        break;
      }
      case "rescue":
        ward++;
        break;
      case "delay":
        for (const shot of shots)
          if (shot.side === 0) {
            shot.delay += 2;
            shot.wait += 2;
          }
        stun = Math.max(stun, 2);
        break;
      case "final":
        self.shield += 3;
        self.meter = Math.min(12, self.meter + 3);
        break;
    }
    earnedPower(c, reward, 700);
    heroHit = glow = 0.85;
    c.fx.burst(cx(0, arena.lane), 479, css[k], 68);
    c.fx.burst(cx(0, arena.lane), 479, arena.light, 20);
    c.fx.popup(
      Math.max(60, Math.min(181, cx(0, arena.lane))),
      428,
      arena.badge,
      arena.light,
    );
    c.sfx("win");
  }
  function land() {
    const k = called,
      slot = self.surface(x);
    if (piece.diamond) {
      const p = cpu.powers[0];
      if (declared === k && slot?.k === k && !slot.ttl) {
        lastSteal = cpu.meter;
        cpu.meter = 0;
        if (p?.k === k) {
          lastSteal += 2 ** (p.n - 1);
          for (let i = 0; i < Math.ceil((p.n * p.n) / 2); i++)
            cpu.a[(p.y + Math.floor(i / p.n)) * C + p.x + (i % p.n)] = null;
          cpu.fuse();
          cpu.settle();
        }
        self.meter = Math.min(12, self.meter + lastSteal);
        glow = 0.9;
        banner("+" + lastSteal + "  " + T.duelStrong);
      }
    }
    const w = self.land(piece, x, r, declared, second > 0);
    if (
      phase === "play" &&
      w.breaker >= 0 &&
      (direction ? w.breaker < C / 2 === direction < 0 : level >= 7 && !waiting)
    ) {
      perfect++;
      self.shield += 2;
      score += 150;
      c.fx.burst(cx(0, w.breaker), 490, "#69fff2", 27);
      c.fx.popup(cx(0, w.breaker), 440, "◇ +2   +150", "#8bffdf");
    }
    affect(w, 0);
    if (
      phase === "play" &&
      armed &&
      !openingClaimed &&
      w.breaker === arena.lane
    )
      openingFavor(k);
    if (
      phase === "play" && !closing && armed && seam >= 0 &&
      w.breaker >= 0 && piece.cells[0].k === seam
    ) breach(w.breaker);
    if (tail) {
      piece = tail;
      tail = undefined;
      resetPiece();
      pause = 0.23;
      return;
    }
    turn++;
    placed++;
    if (closing && phase === "play" && armed) {
      // Each charged landing breaks one seal. No automatic word credit.
      heroHit = foePain = 0.65;
      c.fx.burst(592, 469, css[called >= 0 ? called : 1], 38);
      c.sfx("good");
      if (c.progress >= c.goal) {
        victory();
        return;
      }
    }
    if (phase === "sprint") {
      sprintPiece();
      return;
    }
    pause = 0.34 + Math.min(1, w.chains.length * 0.28);
    spawn();
  }
  function sprintPiece() {
    const a = self.surface(ri(C)) ?? self.a.find((t) => t);
    piece = cube(a?.k ?? ri(4));
    split = false;
    resetPiece();
    pause = 0.12;
  }
  function sprint() {
    phase = "sprint";
    deadline = 30;
    swirl = 0;
    self = new Well();
    self.seed(3, level);
    shots.length = 0;
    stop = second = smoke = 0;
    tail = undefined;
    release = 0;
    flight = dropLead = 0;
    sprintPiece();
  }
  function beat() {
    if (second <= 0) return;
    const expect = beatAt + 0.8;
    if (Math.abs(expect - clock) < 0.26 && beats < 4) {
      beatAt = expect;
      beats++;
      second += 1.25;
      speak(counts[1 + ((beats - 1) % 2)], true);
      c.sfx("good");
    }
  }
  function rescueFriend(col: number) {
    if (!ward) return;
    ward--;
    for (let i = col; i < C * H; i += C) if (!self.a[i]?.ttl) self.a[i] = null;
    self.fuse();
    self.settle();
    glow = 0.6;
    c.sfx("win");
  }
  const pulse = crystalPulse();
  function down(p: Pt) {
    if (ended || c.over) return;
    pulse.arm();
    if (
      second > 0 &&
      phase === "play" &&
      p.x > 239 &&
      p.x < 482 &&
      p.y >= 389 &&
      p.y <= 512
    ) {
      beat();
      return;
    }
    if (pause > 0) {
      if (phase === "play" && p.y > 665 && p.y < 750 && p.x > 244 && p.x < 476)
        spend();
      if (p.y >= 814 && p.x >= 540) fire();
      return;
    }
    const a = p.x,
      h = p.y;
    if (phase === "rescue") {
      if (h >= 808) {
        if (a < 180) move(-1);
        else if (a < 540) move(1);
        else fire();
      } else if (a < 240)
        x = Math.min(5, Math.max(0, Math.floor((a - 7) / cell)));
      return;
    }
    if (phase !== "play" && phase !== "sprint") return;
    if (h < 257 && phase === "play" && !turn && !matchStarted()) {
      if (a >= 138 && a < 268) {
        tournament = true;
        round();
        banner("1 / 3");
        return;
      }
      if (a >= 268 && a < 391) {
        sprint();
        match = 0;
        return;
      }
    }
    if (
      h < 257 &&
      a >= 391 &&
      a < 535 &&
      unlocked &&
      !recalled &&
      phase === "play"
    ) {
      if (a >= 482 && unlocked & (unlocked - 1)) {
        for (let j = 1; j <= 10; j++) {
          const nextCall = (selected + j) % 10;
          if (unlocked & (1 << nextCall)) {
            selected = nextCall;
            break;
          }
        }
        banner(skills[selected]);
        c.sfx("flip");
        return;
      }
      const bit = selected;
      recallSlot = bit;
      recalled = true;
      self.shield += 3;
      if (bit === 0 || bit === 3 || bit === 7)
        send(
          1,
          bit === 7 ? "ring" : bit === 3 ? "tower" : "stairs",
          bit === 7 ? 8 : 4,
          ri(4),
        );
      if (bit === 1)
        next = { diamond: false, cells: enemy.cells.map((a) => ({ ...a })) };
      if (bit === 2 || bit === 6) stun = 3;
      if (bit === 4) {
        for (const t of self.a) if (t && !t.ttl) t.k = 0;
        self.fuse();
        next = { cells: [tile(0, true), tile(0)], diamond: false };
      }
      if (bit === 5) send(1, "fire", C, 0);
      if (bit === 8) invade(1, 1);
      if (bit === 9) self.meter = 12;
      if (bit !== 8) speak(skills[bit], true);
      glow = 0.6;
      return;
    }
    if (h > 665 && h < 750 && a > 244 && a < 476 && phase === "play") {
      spend();
      return;
    }
    if (piece.diamond && h >= 750 && h < 814) {
      declared = Math.max(0, Math.min(3, Math.floor(a / 180)));
      speak(hues[declared], true);
      return;
    }
    if (
      h > 519 &&
      h < 660 &&
      a > 237 &&
      a < 483 &&
      !armed &&
      c.progress < c.goal &&
      phase === "play"
    ) {
      const j = a < 360 ? 0 : 1;
      if (!rd.options[j]) return;
      const ok = rd.options[j] === rd.target;
      c.answer(ok, a, h, rd.target);
      if (ok) {
        armed = true;
        slow = 3;
        self.shield += 1;
        score += 100;
      }
      return;
    }
    if (!canAim()) return;
    if (h >= 814) {
      if (a < 180) move(-1);
      else if (a < 360) rotate();
      else if (a < 540) move(1);
      else fire();
      return;
    }
    if (a > 239 && a < 482 && h >= 365 && h <= 519) {
      if (second <= 0) store();
      return;
    }
    if (a <= 240 && h >= 280) {
      if (ward && !flight) {
        rescueFriend(Math.max(0, Math.min(C - 1, Math.floor((a - 7) / cell))));
        return;
      }
      held = a;
      drag = false;
    }
  }
  function matchStarted() {
    return !!(
      closing ||
      armed ||
      tournament ||
      flight ||
      dropLead ||
      spent ||
      turn
    );
  }
  function up() {
    if (held >= 0 && !drag) rotate();
    held = -1;
    drag = false;
  }
  const off = onBoardInterrupt(c, () => {
    held = -1;
    drag = false;
  });
  function advance(dt: number) {
    if (phase === "sprint") {
      deadline -= dt;
      swirl += dt;
      if (!flight && !dropLead && swirl > 1.4 + deadline * 0.065) {
        swirl = 0;
        for (let j = 0; j < C; j++) {
          for (let i = H - 1; i > 0; i--)
            self.a[i * C + j] = self.a[(i - 1) * C + j];
          self.a[j] = tile((j + turn) % 4);
        }
        self.fuse();
      }
      if (deadline <= 0 || self.height() === H) {
        if (deadline > 0) bonus = Math.floor(bonus / 2);
        match++;
        round();
        return;
      }
    } else {
      if (mutation > 0 && (mutation -= dt) <= 0) {
        mutation = 0;
        cpu.redSpell(false);
      }
      // Keep recovery on the play clock even during the final delivery.
      if (self.height() >= 10 && self.height() < H && !self.overflow && wind) {
        wind = false;
        second = 10;
        drain = 1;
        heartbeat = 0;
        beatAt = clock;
        beats = 0;
        alert(T.duelBreathe);
      }
      if (second > 0) {
        second = Math.max(0, second - dt);
        drain -= dt;
        if (drain < 1e-8) {
          drain += 1;
          multi = Math.max(1, multi - 1);
        }
        heartbeat -= dt;
        if (heartbeat <= 0) {
          heartbeat += 0.8;
          pulse.play(true);
        }
        if (clock - beatAt > 1.06) beatAt += 0.8;
        melody = 0.4;
      } else if ((melody -= dt) <= 0) {
        melody += 0.8;
        pulse.play(false);
      }
      // A knockout can precede the final Spanish delivery. Bank the duel,
      // keep the player's well live and finish on a charged landing.
      if (closing) {
        shots.length = 0;
        if (self.overflow || self.height() >= H) emergency();
        return;
      }
      // A slow recording gives the rival its normal response window, then
      // stops adding fresh pressure until the player can complete this drop.
      const rivalDt = dropLead > 0 && dropLead < cueWait - cueGrace ? 0 : dt;
      foeTime += rivalDt;
      const cadence = level >= 7 ? voiceRate(commandPace()) : 1;
      if (foeTime >= foeRate / cadence && stun <= 0) cpuDrop();
      for (let i = shots.length - 1; i >= 0; i--) {
        const q = shots[i];
        q.wait -= dt;
        // A committed drop keeps the same impact window during the spoken
        // cue as it does in flight. Incoming rows still travel to the well.
        if (q.wait <= 0 && ((!flight && !dropLead) || q.side)) {
          shots.splice(i, 1);
          landShot(q);
        }
      }
      if (cpu.overflow || cpu.height() >= H) {
        if (rivalSave) {
          rivalSave = false;
          cpu.trim(5);
          cpu.shield = level + 3;
          foePain = 0.78;
          alert(T.duelBreathe);
          c.fx.burst(606, 435, css[1], 43);
          enemyNext();
        } else if ((!tournament || match === 3) && c.progress < c.goal) {
          closing = true;
          seam = -1;
          cpu.trim(H - 2);
          shots.length = 0;
          enemyMarch = march = 0;
          foePain = 1.5;
          c.fx.burst(592, 469, css[1], 52);
          c.sfx("pop");
          c.say(rd.target.es);
        } else {
          victory();
          return;
        }
      }
      if (self.overflow || self.height() >= H) {
        emergency();
        return;
      }
      if (!danger && cpu.height() >= H - 2) {
        danger = true;
        shout = 2;
        alert(T.duelNear);
      }
      if (cpu.height() < H - 3) danger = false;
      if (march > 0 && (march -= dt) <= 0) {
        const column = side ? C - 1 : 0;
        if (cpu.top(column) >= 3) stomp(cpu, 1, column, enemy.cells[0].k);
        else {
          if (!hold) hold = enemy;
          else if (next.cells.length === 2 && !next.diamond) next = enemy;
          else self.shield += 2;
          cpu.send("tower", 2, enemy.cells[0].k, column);
        }
        enemyNext();
        stun = 1.25;
        heroHit = 0.6;
        self.meter = Math.min(12, self.meter + 3);
      }
      if (enemyMarch > 0 && (enemyMarch -= rivalDt) <= 0) {
        const column = enemySide ? C - 1 : 0;
        if (self.top(column) >= 3) stomp(self, 0, column, enemy.cells[0].k);
        else {
          enemy = next;
          foeX = 2;
          foeR = 0;
          foeTime = 0;
          next = gen(self, turn + 2);
          self.send("tower", 3, ri(4), column);
        }
        ouch = 0.5;
      }
      if (torch > 0 && (torch -= rivalDt) <= 0) {
        const i = self.a.findIndex((t) => t?.fire);
        if (i >= 0) {
          self.send("tower", 1, 0, ((i % C) + turn) % C);
          torch = 1;
        }
      }
      mutationTime += rivalDt;
      if (mutationTime > 3) {
        mutationTime = 0;
        for (const b of [self, cpu]) {
          const p = b.powers[0];
          if ((b === cpu && mutation > 0) || !p || p.n < 4) continue;
          const col = p.x + ri(p.n),
            k = (p.k + 1 + ri(3)) % 4;
          for (let j = col; j < C * H; j += C) {
            const a = b.a[j];
            if (a && !a.ttl) a.k = k;
          }
          b.fuse();
          jolt = 0.42;
        }
      }
    }
  }
  function update(dt: number) {
    if (ended || c.over) return;
    elapsed += dt;
    note -= dt;
    warnTime -= dt;
    glow -= dt;
    foePain -= dt;
    shout -= dt;
    ouch -= dt;
    jolt -= dt;
    reading -= dt;
    heroHit -= dt;
    foeHit -= dt;
    for (const q of drops) q.t -= dt;
    if (reading <= 0 && calls.length) {
      speak(calls.shift()!, true);
    }
    if (phase === "won" || phase === "lost" || phase === "between") {
      if ((deadline -= dt) <= 0) {
        if (phase === "between") sprint();
        else {
          ended = true;
          c.finish(phase === "won");
        }
      }
      return;
    }
    if (phase === "rescue") {
      deadline -= dt;
      if (deadline <= 0) {
        x = -1;
        revive();
      }
      return;
    }
    openingFlash = Math.max(0, openingFlash - dt);
    clock += dt;
    slow -= dt;
    stop -= dt;
    smoke -= dt;
    stun -= dt;
    advance(dt);
    if (phase !== "play" && phase !== "sprint") return;
    if (pause > 0) {
      pause = Math.max(0, pause - dt);
      if (!pause && dropQueued) {
        dropQueued = false;
        fire();
      }
      return;
    }
    if (dropLead > 0) {
      dropLead = Math.max(0, dropLead - dt);
      if (signalStarted || signalUnavailable || !dropLead) {
        if (!signalStarted) {
          signalUnavailable = true;
          signalId++;
        }
        dropLead = 0;
        beginDescent();
      }
      return;
    }
    if (flight > 0) {
      flight = Math.max(0, flight - dt);
      if (!flight) land();
      return;
    }
    age += dt;
    if (
      waiting &&
      age >= 1.1 &&
      (signalPlayed || signalUnavailable || age >= 2.4)
    ) {
      waiting = false;
      order(T.nowBomb);
    }
    if (release > 0) {
      release = Math.max(0, release - dt);
      if (!release) {
        split = true;
        fire();
      }
      return;
    }
    const period =
      phase === "sprint"
        ? 0.135 + deadline * 0.012
        : (0.78 - level * 0.041) *
          (slow > 0 ? 1.45 : 1) *
          (second > 0 ? 1.25 : 1);
    fall += dt;
    if (fall >= period) {
      fall = 0;
      if (y > self.floor(x, piece.cells.length, r)) y--;
      else {
        if (piece.cells.length > 2) split = true;
        fire();
      }
    }
  }
  function solve(): Pt | undefined {
    if (ended || c.over || pause > 0 || flight > 0 || dropLead > 0) return;
    if (phase === "rescue") {
      for (let i = 0; i < C; i++)
        if (self.surface(i)?.k === called)
          return x === i ? { x: 630, y: 875 } : { x: cx(0, i), y: 360 };
      return;
    }
    if (phase !== "play" && phase !== "sprint") return;
    if (phase === "play") {
      if (
        self.meter >= 2 &&
        self.height() > 6 &&
        (enemyMarch > 0 || shots.some((a) => !a.side))
      )
        return { x: 360, y: 707 };
      if (!armed && c.progress < c.goal)
        return { x: rd.options[0] === rd.target ? 300 : 419, y: 605 };
      if (ward && self.height() >= 8) {
        let tallest = 0;
        for (let i = 1; i < C; i++)
          if (self.top(i) > self.top(tallest)) tallest = i;
        return { x: cx(0, tallest), y: 510 };
      }
      if (unlocked && !recalled && self.height() >= 8 && c.progress >= c.goal)
        return { x: 439, y: 214 };
      if ((c.progress >= c.goal || self.height() > 8) && self.meter >= 5)
        return { x: 360, y: 710 };
      if (piece.diamond && declared < 0)
        return { x: 90 + 180 * called, y: 782 };
    }
    const plan = best(
      self,
      piece,
      stop <= 0,
      c.progress < c.goal,
      phase === "play" &&
        !rivalSave &&
        c.progress < c.goal &&
        self.height() <= 7,
    );
    if (plan.r !== r && plan.x === C - 1 && r % 2 === 0 && stop <= 0)
      return { x: 270, y: 875 };
    if (
      plan.x !== x &&
      self.fits(x + Math.sign(plan.x - x), y, piece.cells.length, r)
    )
      return { x: plan.x < x ? 90 : 450, y: 875 };
    if (plan.r !== r && stop <= 0) return { x: 270, y: 875 };
    return { x: 630, y: 875 };
  }
  round();
  onSurge(c, () => {
    if (phase !== "play") return;
    const amounts = [0, 0, 0, 0];
    for (const t of self.a) if (t && !t.ttl) amounts[t.k]++;
    const k = amounts.indexOf(Math.max(...amounts)),
      w = result(),
      ids = new Set<number>();
    self.a.forEach((t, i) => {
      if (t?.k === k) ids.add(i);
    });
    self.breakSet(ids, w);
    self.pop(w);
    affect(w, 0);
  });
  const state = {
    get stage() {
      return stage;
    },
    get level() {
      return level;
    },
    get arena() {
      return arena;
    },
    get openingClaimed() {
      return openingClaimed;
    },
    get openingFlash() {
      return openingFlash;
    },
    get phase() {
      return phase;
    },
    get tournament() {
      return tournament;
    },
    get match() {
      return match;
    },
    get clock() {
      return clock;
    },
    get age() {
      return age;
    },
    get elapsed() {
      return elapsed;
    },
    get turn() {
      return turn;
    },
    get closing() {
      return closing;
    },
    get seam() {
      return seam;
    },
    get rivalSave() {
      return rivalSave;
    },
    get placed() {
      return placed;
    },
    get score() {
      return score;
    },
    get multi() {
      return multi;
    },
    get bonus() {
      return bonus;
    },
    get piece() {
      return piece;
    },
    get next() {
      return next;
    },
    get hold() {
      return hold;
    },
    get tail() {
      return tail;
    },
    get enemy() {
      return enemy;
    },
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get fallingRow() {
      return fallingRow();
    },
    get r() {
      return r;
    },
    get foeX() {
      return foeX;
    },
    get foeR() {
      return foeR;
    },
    get flight() {
      return flight;
    },
    get dropLead() {
      return dropLead;
    },
    get release() {
      return release;
    },
    get landing() {
      return landing;
    },
    get duration() {
      return duration;
    },
    get foeTime() {
      return foeTime;
    },
    get foeRate() {
      return foeRate;
    },
    get pause() {
      return pause;
    },
    get spent() {
      return spent;
    },
    get armed() {
      return armed;
    },
    get declared() {
      return declared;
    },
    get called() {
      return called;
    },
    get split() {
      return split;
    },
    get waiting() {
      return waiting;
    },
    get stop() {
      return stop;
    },
    get slow() {
      return slow;
    },
    get tell() {
      return tell;
    },
    get note() {
      return note;
    },
    get second() {
      return second;
    },
    get beats() {
      return beats;
    },
    get beatAt() {
      return beatAt;
    },
    get heartbeat() {
      return heartbeat;
    },
    get save() {
      return save;
    },
    get deadline() {
      return deadline;
    },
    get danger() {
      return danger;
    },
    get shout() {
      return shout;
    },
    get glow() {
      return glow;
    },
    get jolt() {
      return jolt;
    },
    get ouch() {
      return ouch;
    },
    get foePain() {
      return foePain;
    },
    get torch() {
      return torch;
    },
    get smoke() {
      return smoke;
    },
    get mutation() {
      return mutation;
    },
    get march() {
      return march;
    },
    get enemyMarch() {
      return enemyMarch;
    },
    get side() {
      return side;
    },
    get enemySide() {
      return enemySide;
    },
    get heroHit() {
      return heroHit;
    },
    get foeHit() {
      return foeHit;
    },
    get attackLevel() {
      return attackLevel;
    },
    get stun() {
      return stun;
    },
    get ward() {
      return ward;
    },
    get combo() {
      return combo;
    },
    get warning() {
      return warning;
    },
    get warnTime() {
      return warnTime;
    },
    get direction() {
      return direction;
    },
    get command() {
      return command;
    },
    get signalPlayed() {
      return signalPlayed;
    },
    get perfect() {
      return perfect;
    },
    get selected() {
      return selected;
    },
    get recallSlot() {
      return recallSlot;
    },
    get recalled() {
      return recalled;
    },
    get unlocked() {
      return unlocked;
    },
    get counter() {
      return counter;
    },
    get lastPower() {
      return lastPower;
    },
    get lastSteal() {
      return lastSteal;
    },
    get shots() {
      return shots;
    },
    get drops() {
      return drops;
    },
    get self() {
      return self;
    },
    get cpu() {
      return cpu;
    },
    get rd() {
      return rd;
    },
  };
  return {
    update,
    down,
    up,
    move(p) {
      if (held >= 0 && canAim() && Math.abs(p.x - held) > 17) {
        move(Math.sign(p.x - held));
        held = p.x;
        drag = true;
      }
    },
    dir(d) {
      pulse.arm();
      if (
        ended ||
        (pause > 0 && d !== "down") ||
        !canAim() ||
        !["play", "sprint", "rescue"].includes(phase)
      )
        return;
      if (d === "left" || d === "right") move(d === "left" ? -1 : 1);
      else if (d === "up" && phase !== "rescue") rotate();
      else fire();
    },
    act() {
      pulse.arm();
      if (!ended) fire();
    },
    destroy() {
      signalId++;
      off();
      pulse.close();
    },
    solve,
    hint() {
      slow = 4;
      c.say(rd.target.es);
    },
    draw(g): void {
      paint(g, c, state);
    },
    dbg: () => ({
      ...state,
      sideWord: rd.options[0] === rd.target ? 0 : 1,
      gapText: closing
        ? c.goal - c.progress + " seals"
        : H - cpu.height() + " rival rows left",
    }),
  } satisfies Scene;
}
