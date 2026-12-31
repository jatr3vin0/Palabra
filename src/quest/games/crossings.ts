// Crucigrama: climb out of the volcano on crossing words. Swipe through the letter wheel to spell the
// word you hear; it slams into place as the next beam of the tower and you jump up before the lava comes.
import { art, fill, floor, scene } from "./paint";
import { flying, POSES } from "../hero";
import { shaped, stage as glass } from "../stage";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { line, oval, ring, runner, slab, tau, type G } from "./field";
import { debris, dread, poly, sky, text } from "./art";
import { decent } from "./decent";
import { shuffle } from "./rope";
import { plain } from "./codes";
export const crucigrama: GameDef = {
  id: "crucigrama",
  mechanic: "crossing-letters",
  name: { es: "Letras cruzadas", en: "Crossing Letters" },
  theme: "castle",
  icon: "🌋",
  goal: 8,
  howto: {
    es: "Escucha la palabra. Une sus letras con el dedo y sube antes que la lava.",
    en: "Hear the word. Join its letters with your finger and climb before the lava.",
  },
  make: (c) => guided(c, "crucigrama", () => crossings(c)),
};
const LOOK = [
  { sky: ["#5a2a3a", "#c0563a", "#3a1a2a"], rock: "#3c2230", hot: "#ff7a2a", top: "#ffd23c", beam: "#f0c987" },
  { sky: ["#1f5a78", "#6fc3d0", "#123a52"], rock: "#1c3f55", hot: "#2a9fd8", top: "#d6f6ff", beam: "#f3dba4" },
  { sky: ["#a0683a", "#f0c878", "#6a4226"], rock: "#6a4226", hot: "#e0a040", top: "#fff0b8", beam: "#fff0cf" },
  { sky: ["#2c4a2a", "#8fae4a", "#1a2e1c"], rock: "#24391f", hot: "#8fdc3a", top: "#eaffb0", beam: "#e6d6a0" },
  { sky: ["#0c0a1c", "#3a1a44", "#07060f"], rock: "#1c1428", hot: "#ff4a4a", top: "#ffb03c", beam: "#cdd8ff" },
];
type Beam = { x: number; y: number; flat: boolean; word: string; code: string; at: number };
const unit = 54,
  wheel = { x: 360, y: 800 };
export function crossings(c: GameCtx) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    map = Math.min(9, level - 1),
    zone = [0,1,2,3,4,1,3,2,4,0][map],
    ridge = ["volcano","lagoon","desert","jungle","cave","snow","ruins","peaks","space","castle"][map],
    deck = ["wood","river","sunset","meadow","dungeon","snow","brick","marble","metal","lava"][map],
    guard = ["torch","raft","r-windmill","owlred1","giant3","penguin","e-beetle","dragonblue","e-comet","dragonviolet"][map],
    look = LOOK[zone],
    bits = debris();
  let hover = -1, dwell = 0, chain = 0, recoil = 0, ward = false, warning = -1, fuse = 0;
  let call: Round,
    need = "", // letters still to trace
    given = 0, // letters already filled in at the start of a long word
    tiles: { k: string; pop: number; hot: number }[] = [],
    trace: number[] = [],
    cursor = 0,
    round = 0,
    wait = 0,
    next = 0,
    success = false,
    lava = 0.1,
    shownLava = 0.1,
    t = 0,
    red = 0,
    shake = 0,
    hold = 0,
    keyed = false,
    dragging = false,
    finger: Pt | undefined,
    started = false,
    ember = 4,
    turn = 0,
    jump = 1;
  const cam = { x: 0, y: 0 },
    hero = { x: 0, y: 0, fx: 0, fy: 0 };
  const beams: Beam[] = [],
    taken = new Map<string, string>();
  const last = () => beams[beams.length - 1];
  const cell = (b: Beam, i: number) => ({ x: b.x + (b.flat ? i : 0), y: b.y + (b.flat ? 0 : i) });
  function fits(b: Beam) {
    return Array.from(b.code).every((k, i) => {
      const p = cell(b, i),
        q = taken.get(p.x + "," + p.y);
      return q === undefined || q === k;
    });
  }
  // Every new word crosses the last one on a letter they share, always building upward.
  function place(word: string, code: string) {
    const prev = last(),
      flat = !prev || !prev.flat;
    const n = code.length;
    if (!prev) return beams.push({ x: 0, y: 0, flat: true, word, code, at: t });
    const options: { b: Beam; cost: number }[] = [];
    for (let i = 0; i < prev.code.length; i++)
      for (let j = 0; j < n; j++)
        if (prev.code[i] === code[j]) {
          const p = cell(prev, i),
            b: Beam = { x: flat ? p.x - j : p.x, y: flat ? p.y : p.y - j, flat, word, code, at: t };
          options.push({ b, cost: flat ? i * 3 + Math.abs(p.x - j + n / 2) * 0.2 : (n - 1 - j) * 3 + Math.abs(i - prev.code.length / 2) * 0.3 });
        }
    options.sort((a, b) => a.cost - b.cost);
    const good = options.find((o) => fits(o.b) && o.cost < 12)?.b;
    if (good) return beams.push(good);
    const mid = cell(prev, prev.flat ? Math.floor(prev.code.length / 2) : 0);
    beams.push({ x: flat ? mid.x - Math.floor(n / 2) : mid.x, y: flat ? mid.y - 1 : mid.y - n, flat, word, code, at: t });
  }
  function deal() {
    tiles = decent(() => shuffle([
      ...Array.from(need, (k) => ({ k, pop: 0, hot: 0 })),
      ...shuffle(Array.from("AEOSRNLTIMDCPB").filter((k) => !need.includes(k)))
        .slice(0, Math.min(8 - need.length, Math.max(3 - need.length, new Set(need).size === 1 ? 1 : 0, Math.floor((level + 1) / 3))))
        .map((k) => ({ k, pop: 0, hot: 0 })),
    ]), (l) => l.map((q) => q.k).join(""), true);
    trace = [];
  }
  function setup() {
    call = c.round(1, { speak: false });
    const w = call.target,
      code = plain(w.es);
    c.setPrompt({ say: w.es, sub: "♫" });
    c.say(w.es);
    given = Math.max(0, code.length - 7);
    need = code.slice(given);
    started = false;
    hover = warning = -1;
    dwell = fuse = 0;
    ember = level >= 9 ? 1.45 : 2.5;
    dragging = false;
    place(code, code);
    // Keep the live beam readable immediately, even after a long crossing.
    // Let the camera ease only through the spare room around its ends.
    const b = last(), mid = cell(b, (code.length - 1) / 2);
    const dx = Math.max(0, 5.55 - (b.flat ? code.length : 1) / 2);
    const dy = Math.max(0, 2.9 - (b.flat ? 1 : code.length) / 2);
    cam.x = round ? Math.max(mid.x - dx, Math.min(mid.x + dx, cam.x)) : mid.x;
    cam.y = Math.max(mid.y - dy, Math.min(mid.y + dy, cam.y));
    deal();
    lava = Math.min(lava, 0.12);
    success = false;
    cursor = 0;
    next = 0;
    finger = undefined;
  }
  setup();
  const spin = () => level === 1 || level === 5 ? 0 :
    level === 2 ? Math.sin(turn) * 0.36 : level === 6 ? -turn :
    level === 7 ? Math.sin(turn * 2) * 0.64 : turn;
  const reachR = () => (tiles.length > 6 ? 139 : 131);
  function spot(i: number): Pt {
    // Two opposed racks leave a full thumb of height per key on a short phone.
    if (glass.wide) {
      const half = Math.ceil(tiles.length / 2), lower = i >= half,
        n = lower ? tiles.length - half : half, col = lower ? tiles.length - i - 1 : i;
      return {
        x: 360 + (col - (n - 1) / 2) * 110 + (lower ? -1 : 1) * Math.sin(spin()) * 23,
        y: tiles.length === 1 ? 800 : lower ? 893 : 702,
      };
    }
    const a = (i / tiles.length) * tau - tau / 4 + spin();
    return { x: wheel.x + Math.cos(a) * reachR() * 1.22, y: wheel.y + Math.sin(a) * reachR() };
  }
  const size = () => glass.wide ? 76 : tiles.length > 6 ? 45 : 52;
  function finish(win: boolean) {
    const w = call.target;
    c.answer(win, 360, 380, call.target, undefined, new Set(tiles.map(t => t.k)).size);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    success = win;
    wait = win ? (round + 1 >= c.goal ? 3 : 1.95) : 1.9;
    warning = hover = -1;
    trace = [];
    dragging = false;
    if (win) {
      const b = last();
      Array.from(b.code).forEach((k, i) => {
        const p = cell(b, i);
        taken.set(p.x + "," + p.y, k);
      });
      b.at = t;
      if (lava < 0.4) c.extraCoins += 2;
      c.sfx("jump", { vol: 0.46 });
      round++;
      recoil = 1;
      if (++chain % 3 === 0) {
        ward = true;
        c.sfx("guard", { vol: 0.5 });
      }
      if (level === 10 && round === c.goal) {
        c.fx.burst(629, 236, "#ffe76b", 48);
        c.sfx("boombig");
      }
      shake = 0.3;
      jump = 0;
      hero.fx = hero.x;
      hero.fy = hero.y;
      lava = 0.06;
      if (round >= c.goal) c.fx.confetti(c.W);
    } else {
      chain = 0;
      red = 1;
      shake = 0.6;
      beams.pop();
    }
  }
  const due = { wood: 0, paper: 0, sizzle: 0, lever: 0 };
  function sound(name: keyof typeof due, i: number) {
    const now = performance.now();
    if (now < due[name]) return;
    due[name] = now + 145;
    c.sfx(name, { pan: (spot(i).x - 360) / 320, vol: 0.48, pitch: Math.min(8, trace.length) });
  }
  function undo() {
    const i = trace.pop();
    if (i !== undefined) sound("paper", i);
  }
  function add(i: number) {
    if (wait || next > 0 || c.over || !tiles[i]) return;
    if (tiles[i].hot > 0) {
      sound("sizzle", i);
      return;
    }
    started = true;
    if (trace.length > 1 && trace[trace.length - 2] === i) {
      undo();
      return;
    }
    if (trace.includes(i)) return;
    trace.push(i);
    tiles[i].pop = 0.2;
    sound("wood", i);
    if (trace.length < need.length) return;
    if (trace.map((j) => tiles[j].k).join("") === need) return finish(true);
    // Full length and not the word: the lava jumps.
    chain = 0;
    if (ward) {
      ward = false;
      lava += 0.14;
      c.sfx("glass", { vol: 0.52 });
    } else lava += 0.34;
    red = 0.6;
    shake = 0.4;
    next = 0.55;
    c.sfx("bad");
    bits.add(360, 560, look.hot, 20, 1.2);
    trace = [];
    dragging = false;
    if (lava >= 1) finish(false);
  }
  function update(dt: number) {
    if (c.over) return;
    // The two rows are collinear. Crossing a key is not a selection until
    // the finger settles there or lifts. Diagonal passes can cross either row.
    if (dragging && hover >= 0 && (dwell += dt) >= 0.065) {
      const i = hover;
      hover = -1;
      add(i);
    }
    dt *= c.speed;
    recoil = Math.max(0, recoil - dt * 1.25);
    t += dt;
    next = Math.max(0, next - dt);
    red = Math.max(0, red - dt);
    shake = Math.max(0, shake - dt);
    hold = Math.max(0, hold - dt);
    if (started && !dragging && !wait && hold <= 0)
      turn += dt * c.calm * (0.14 + level * 0.02) * (level >= 9 ? Math.sin(t * 0.75) * 1.6 : 1);
    if (jump < 1 && jump + dt * 1.8 >= 1) c.sfx("landstone", { vol: 0.54 });
    jump = Math.min(1, jump + dt * 1.8);
    bits.update(dt);
    for (const q of tiles) {
      q.pop = Math.max(0, q.pop - dt);
      q.hot = Math.max(0, q.hot - dt);
    }
    shownLava += (Math.min(1, lava) - shownLava) * Math.min(1, dt * 3.5);
    const b = beams[beams.length - 1],
      goal = wait ? b : beams[beams.length - 2],
      mid = b ? cell(b, (b.code.length - 1) / 2) : { x: 0, y: 0 };
    // Where the hero stands: on top of the last finished word.
    const stand = goal ? (goal.flat ? cell(goal, goal.code.length - 1) : cell(goal, 0)) : { x: b ? b.x - 1 : -1, y: b ? b.y + 1 : 0 };
    hero.x = stand.x;
    hero.y = stand.y;
    cam.x += (mid.x - cam.x) * Math.min(1, dt * 3);
    cam.y += (mid.y - (wait && success && round >= c.goal ? tallTop(b) : 0.3) - cam.y) * Math.min(1, dt * 3);
    if (wait) {
      if ((wait = Math.max(0, wait - dt)) > 0) return;
      if (round >= c.goal) c.finish(c.progress >= c.goal);
      else {
        if (!success) lava = 0.12;
        setup();
      }
      return;
    }
    if (!started) return;
    if (hold <= 0) {
      const surge = level === 4 || level >= 8 ? 1 + Math.sin(t * 2) * 0.8 : 1;
      lava += dt * c.calm * surge / (44 - level * 1.8);
    }
    // Sparks cover one letter of the wheel for a moment. They never touch a letter in use.
    if (level >= 5 && hold <= 0 && !dragging) {
      if (warning >= 0) {
        if ((fuse -= dt * c.calm) <= 0) {
          if (!trace.includes(warning)) {
            tiles[warning].hot = level === 6 ? 1.65 : 1.25;
            sound("sizzle", warning);
          }
          warning = -1;
        }
      } else if ((ember -= dt * c.calm) <= 0) {
        ember = 5.5 - level * 0.2;
        const free = tiles.map((_, i) => i).filter(i => !trace.includes(i));
        if (free.length > 1) {
          warning = free[Math.floor(Math.random() * free.length)];
          fuse = Math.max(1, 0.75 * c.speed);
          c.sfx("wind", { vol: 0.33 });
        }
      }
    }
    if (lava >= 1) finish(false);
  }
  // The last climb ends with the flag in full view.
  const tallTop = (b?: Beam) => (b && !b.flat ? b.code.length / 2 : 1.4);
  const wanted = () => tiles.findIndex((q, i) => !trace.includes(i) && q.k === need[trace.length]);
  function solve() {
    if (wait || next > 0) return;
    if (trace.some((j, i) => tiles[j].k !== need[i])) trace = [];
    const i = wanted();
    if (i >= 0) add(i);
    if (!wait) next = 0.22;
  }
  const view = (x: number, y: number): Pt => ({ x: 360 + (x - cam.x) * unit, y: 372 + (y - cam.y) * unit });
  function draw(g: G) {
    const tall = last() && !last().flat ? last().code.length : 1,
      scale = Math.min(1, 5.4 / tall, 11.5 / Math.max(1, last()?.flat ? last().code.length : 1));
    g.save();
    g.save();
    if (shake > 0) g.translate(Math.sin(t * 71) * shake * 15, Math.cos(t * 83) * shake * 11);
    sky(g, ...look.sky);
    const painted = scene(g, ridge, 0, { bottom: 640 });
    const deep = cam.y * unit * 0.4;
    // crater walls slide past as you climb
    for (let i = -1; !painted && i < 6; i++) {
      const y = i * 130 - (((deep % 130) + 130) % 130);
      for (const k of [-1, 1]) {
        const X = (n: number) => 360 + k * n;
        poly(g, look.rock, X(380), y, X(290 + (i % 2) * 22), y + 26, X(262 + ((i + 5) % 3) * 16), y + 74, X(300), y + 134, X(380), y + 140);
      }
    }
    for (let i = 0; i < 16; i++) {
      const y = 600 - ((t * (30 + (i % 5) * 14) + i * 71) % 480);
      oval(g, 60 + ((i * 157) % 600) + Math.sin(t + i) * 14, y, 3 + (i % 3), 3 + (i % 3), look.top + "99");
    }
    g.restore();
    g.save();
    g.beginPath();
    g.rect(-20, 118, 760, 482);
    g.clip();
    // lava
    const y = 600 - shownLava * 250;
    for (let i = 0; i < 13; i++) oval(g, i * 62 - 10, y + Math.sin(t * 2.4 + i) * 9, 50, 26, look.hot);
    g.fillStyle = look.hot;
    g.fillRect(-20, y + 4, 760, 620);
    for (let i = 0; i < 9; i++) oval(g, (i * 91 + t * 24) % 760, y + 24 + (i % 3) * 26, 26, 6, look.top + "aa");
    // The sentinel gains ground with the tide and retreats with each completed beam.
    const lastBlow = wait && success && round === c.goal;
    const gx = 629 + 17 * Math.sin(t * 1.8) + recoil * 52;
    const gy = 232 + 13 * Math.sin(t * 2.8) + shownLava * 107;
    if (!lastBlow) {
      art(g, guard, gx, gy, (level === 5 || level === 10 ? 139 : 88) * (1 - 0.35 * recoil));
      if (level >= 5) ring(g, gx, gy, 64, look.top, Math.max(0, 1 - round / c.goal));
    } else art(g, "r-hillflag", 626, 229, 124);
    if (ward) art(g, "bigshield", 180, 211, 62);
    g.save();
    g.translate(360, 372);
    g.scale(scale, scale);
    g.translate(-360, -372);
    beams.forEach((b, n) => {
      const live = n === beams.length - 1 && !wait;
      Array.from(b.code).forEach((k, i) => {
        const p = cell(b, i),
          q = view(p.x, p.y);
        if (q.y < -100 || q.y > 1000) return;
        const typed = live && i >= given && trace.length > i - given ? tiles[trace[i - given]]?.k : "",
          show = !live || i < given;
        const land = !live && n === beams.length - 1 ? Math.max(0, 0.3 - (t - b.at) + i * 0.03) * 160 : 0;
        slab(g, q.x - 25, q.y - 22 - land, 50, 50, "#00000055", 9);
        if (!show || !fill(g, "tile", q.x - 26, q.y - 26 - land, 52, 53)) slab(g, q.x - 25, q.y - 25 - land, 50, 49, show ? look.beam : typed ? "#ffe37a" : "#ffffff2e", 9);
        if (live && !show) {
          g.strokeStyle = "#ffffffaa";
          g.lineWidth = 3;
          g.strokeRect(q.x - 22, q.y - 22, 44, 43);
        }
        const s = show ? k : typed || (c.hintOn && i === given + trace.length ? k : "");
        if (s) text(g, s, q.x, q.y + 1 - land, 34, "#5a2f2a", "#fff6dc");
      });
    });
    // hero
    const f = jump,
      a = view(hero.fx, hero.fy),
      z = view(hero.x, hero.y),
      win = wait > 0 && success && round >= c.goal;
    const hx = a.x + (z.x - a.x) * f,
      hy = a.y + (z.y - a.y) * f - Math.sin(f * Math.PI) * 90 - 26;
    const top = 372 + (Math.max(glass.free, 166) - 372) / scale + 125;
    const feet = Math.max(top, (jump < 1 ? hy : z.y - 26) - (win ? Math.abs(Math.sin(t * 7)) * 30 : 0));
    const x = Math.min(659, Math.max(61, jump < 1 ? hx : z.x));
    // Preserve the left picture and the visible edge of a long vertical word.
    const room = (feet - (top - 125)) / 111;
    const heroSize = glass.wide ? 1 : Math.max(1, Math.min(1.31, room, (360+(x-360)*scale-151)/32));
    if (jump >= 1 || success) runner(g, x, feet, 0, "#18bbb6", { size: heroSize, pose: win ? POSES.cheer : jump < 1 ? flying(f < 0.4 ? -300 : f < 0.65 ? 0 : 300) : undefined, face: z.x < a.x - 4 ? -1 : 1 });

    g.restore();
    g.restore();
    // picture
    const w = call.target;
    const big = glass.wide ? 1.7 : 1, cy = glass.wide ? 292 : 219; // sideways there is room beside the bridge for a picture one can make out (F-77)
    shaped(g, 84, cy, () => {
    if (!fill(g, "tile", 16, cy - 65, 136, 138)) { slab(g, 20, cy - 63, 128, 128, "#6b452b", 18); slab(g, 27, cy - 56, 114, 114, "#fff6dc", 14); }
    }, 1.22 * big);
    c.item(g, w, w.emoji ? "w2p" : "w2e", 84, cy, 98 * big);
    // wheel
    slab(g, -20, 598, 760, 430, "#1a1020", 0);
    line(g, -20, 600, 740, 600, look.top, 5);
    floor(g, ["lava", "river", "sunset", "meadow", "dungeon"][zone], glass.l - 40, 602, glass.r - glass.l + 80, glass.b - 560, { size: 300, dim: zone ? 0.5 : 0.15 });
    if (glass.wide) {
      slab(g, 106, 605, 508, 386, look.rock, 72);
      floor(g, deck, 123, 619, 474, 356, { size: 300, dim: 0.33 });
    } else {
    oval(g, wheel.x, wheel.y + 6, 268, 190, "#00000066");
    oval(g, wheel.x, wheel.y, 262, 186, look.rock);
    g.save(); g.beginPath(); g.ellipse(wheel.x, wheel.y, 252, 178, 0, 0, 6.29); g.clip();
    if (!floor(g, deck, wheel.x - 256, wheel.y - 182, 512, 364, { size: 300, dim: 0.28 })) oval(g, wheel.x, wheel.y, 250, 176, "#ffffff14");
    g.restore();
    }
    const pts = trace.map(spot);
    if (dragging && finger) pts.push(finger);
    for (let i = 1; i < pts.length; i++) {
      line(g, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, "#00000055", 26);
      line(g, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, look.top, 17);
    }
    tiles.forEach((q, i) => {
      const p = spot(i),
        on = trace.includes(i),
        s = size() * (1 + q.pop * 0.48);
      shaped(g, p.x, p.y, () => {
      oval(g, p.x, p.y + 5, s, s * 0.96, "#00000077");
      oval(g, p.x, p.y, s, s * 0.96, on ? look.top : "#fff3d4");
      text(g, q.k, p.x, p.y + 2, s * 1.05, on ? "#7a2a1a" : "#4a2f5a", "#ffffff");
      if (i === warning) ring(g, p.x, p.y, s + 4, "#ffb221", Math.min(1, fuse));
      if (q.hot > 0) ring(g, p.x, p.y, s - 4, "#ff551c", q.hot / 1.5);
      }, glass.wide ? 1.03 : 1.15);
      if (c.hintOn && !on && q.k === need[trace.length]) ring(g, p.x, p.y, s + 6, "#59ffd4");
      if (keyed && i === cursor) ring(g, p.x, p.y, s + 9, "#ffffff");
    });

    bits.draw(g);
    // Pulse every letter equally until the first selection.
    if (!started && !keyed && !wait) {
      const phase = (t * 0.6) % 1;
      for (let i = 0; i < tiles.length; i++) {
        const p = spot(i);
        g.globalAlpha = (1 - phase) * 0.75;
        ring(g, p.x, p.y, size() + 4 + phase * 5, "#ffe1a4");
      }
      g.globalAlpha = 1;
    }
    dread(g, Math.max(red * 0.7, !wait && shownLava > 0.66 ? 0.28 + 0.12 * Math.sin(t * 9) : 0));
    g.restore();
  }
  const near = (p: Pt, r: number) => {
    let best = -1,
      d = r;
    tiles.forEach((_, i) => {
      const q = spot(i),
        e = Math.hypot((q.x - p.x) * (glass.wide ? 2.65 : 1), q.y - p.y);
      if (e < d) {
        d = e;
        best = i;
      }
    });
    return best;
  };
  let fresh = false;
  onSurge(c, () => {
    hold = 12;
    lava = 0.06;
  });
  return {
    update,
    draw,
    solve,
    down(p: Pt) {
      keyed = false;
      hover = -1;
      const i = near(p, glass.wide ? 97 : 78);
      if (i < 0) {
        if (p.y > 600) trace = [];
        return;
      }
      dragging = true;
      finger = p;
      fresh = !trace.includes(i);
      if (fresh) add(i);
    },
    move(p: Pt) {
      if (!dragging) return;
      finger = p;
      // Small enough that sliding from one letter to the next but one never catches the letter between.
      const i = near(p, glass.wide ? 86 : 40);
      if (glass.wide) {
        if (hover !== i) {
          hover = i;
          dwell = 0;
        }
      } else if (i >= 0 && i !== trace[trace.length - 1]) add(i);
    },
    cancel() { dragging = false; hover = -1; },
    up(p: Pt) {
      // Tapping letters one by one works too. A tap on the last letter takes it back; a short swipe is dropped for free.
      if (dragging) {
        const i = near(p, glass.wide ? 97 : 78);
        if (!fresh && i === trace[trace.length - 1] && i >= 0) undo();
        else if (glass.wide && i >= 0 && i === hover) add(i);
        hover = -1;
      }
      dragging = false;
      finger = undefined;
    },
    dir(d: Dir) {
      keyed = true;
      const n = tiles.length;
      if (d === "left" || d === "right") {
        cursor = (cursor + (d === "right" ? 1 : n - 1)) % n;
        sound("lever", cursor);
      }
      else if (d === "down") undo();
      else add(cursor);
    },
    act() {
      keyed = true;
      add(cursor);
    },
    replay() {
      if (!wait) c.say(call.target.es);
    },
    typed(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || wait) return;
      if (e.key === "Backspace") undo();
      else if (e.key.length === 1) {
        const k = plain(e.key),
          i = tiles.findIndex((q, j) => q.k === k && !trace.includes(j));
        if (!k || i < 0) return;
        add(i);
      } else return;
      e.preventDefault();
      e.stopPropagation();
    },
    dbg: () => ({
      need,
      tiles: tiles.map((q, i) => ({ k: q.k, hot: q.hot, on: trace.includes(i), ...spot(i) })),
      trace: [...trace],
      cursor,
      lava,
      wait,
      next,
      success,
      round,
      beams: beams.length,
    }),
  };
}
