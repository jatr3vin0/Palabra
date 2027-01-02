// Clave de colores: crack the vaults of Doubting Castle. Spell the word you hear on the letter dials
// and pull the lever before the giant and his lantern arrive. Green dials lock, yellow belong elsewhere.
import { stage } from "../stage";
import { art, floor, scene, who } from "./paint";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { actor, line, oval, ring, runner, slab, tau, type G } from "./field";
import { debris, dread, poly, sky, text } from "./art";
import { decentWheels } from "./decent";
import { shuffle } from "./rope";
export const adivina: GameDef = {
  id: "adivina",
  mechanic: "letter-deduction",
  name: { es: "Clave de colores", en: "Color Code" },
  theme: "night",
  icon: "🔐",
  goal: 8,
  howto: {
    es: "Escucha la palabra. Gira las letras, baja la palanca y abre la puerta.",
    en: "Hear the word. Turn the letters, pull the lever and open the door.",
  },
  make: (c) => guided(c, "adivina", () => codes(c)),
};
const letters = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
export function grade(secret: string, probe: string) {
  const match = new Array<number>(probe.length).fill(0);
  const unused = secret.split("");
  for (let i = 0; i < probe.length; i++)
    if (probe[i] === secret[i]) {
      match[i] = 2;
      unused[i] = "";
    }
  for (let i = 0; i < probe.length; i++)
    if (!match[i]) {
      const j = unused.indexOf(probe[i]);
      if (j >= 0) {
        match[i] = 1;
        unused[j] = "";
      }
    }
  return match;
}
export const plain = (s: string) =>
  s
    .toLocaleUpperCase("es")
    .replace(/[ÁÉÍÓÚÜ]/g, (k) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(k)])
    .replace(/[^A-ZÑ]/g, "");
const LOOK = [
  { wall: ["#4a3b5a", "#6a5476", "#2f2540"], door: "#a9824a", trim: "#e8c46a", dial: "#fff3d4" },
  { wall: ["#26485a", "#3f7280", "#182f3e"], door: "#5f7f8f", trim: "#a9e0e8", dial: "#eefcff" },
  { wall: ["#1c1a2c", "#33304c", "#0f0e1a"], door: "#5a5470", trim: "#c9b8ff", dial: "#fff3d4" },
  { wall: ["#5a2a2a", "#8a4636", "#34161a"], door: "#8a4a3a", trim: "#ffc06a", dial: "#fff0dc" },
  { wall: ["#0d1424", "#1c2b46", "#070b16"], door: "#39465f", trim: "#ffd86a", dial: "#e9f0ff" },
];
type Dial = { opts: string[]; at: number; view: number; fixed: boolean; mark: number; spin: boolean; tick: number };
const dy = 600;
export function codes(c: GameCtx) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    zone = Math.min(4, Math.floor((level - 1) / 2)),
    look = LOOK[zone],
    bits = debris();
  const [hall, trophy] = [
    ["castle", "key"], ["g8", "lamp"], ["r06", "bookpile"], ["r07", "candles"],
    ["r26", "crystal"], ["r22", "e-scroll"], ["armory", "bigshield"],
    ["r08", "torch"], ["r30", "celldoor"], ["palace", "chestopen"],
  ][level - 1];
  let engaged = false, glow = 0, charged = -1, jam = 0, pending = false;
  let taken = 0;
  const visible = (d: Dial) => (Math.round(d.view) % d.opts.length + d.opts.length) % d.opts.length;
  const reverse = (i: number) => level >= 4 && (i + Number(level >= 8)) % 2 === 1;
  let call: Round,
    secret = "",
    dials: Dial[] = [],
    cursor = 0,
    slot = false,
    round = 0,
    guard = 0,
    shownGuard = 0,
    wait = 0,
    next = 0,
    success = false,
    lever = 0,
    t = 0,
    red = 0,
    shake = 0,
    hold = 0,
    tries = 0,
    dealt = 0,
    keyed = false,
    lastTick = -1,
    lastStep = 0,
    opening = 0;
  const centers: number[] = [], widths: number[] = [], rows: number[] = [];
  let split = 0;
  function click(i: number) {
    if (c.t - lastTick < (slot ? 0.42 : 0.14)) return;
    lastTick = c.t;
    c.sfx("tick", { vol: 0.42, pitch: i % 4, pan: centers[i] / 360 - 1 });
  }
  const boss = () => round === c.goal - 1,
    dark = () => level === 2 || level >= 5;
  function setup() {
    taken = 0;
    pending = engaged = false;
    jam = glow = 0;
    grab = undefined;
    call = c.round(1, { speak: false });
    const w = call.target;
    secret = plain(w.es);
    c.setPrompt({ say: w.es, sub: "♫" });
    c.say(w.es);
    // Long words arrive partly solved, so there is never a wall of dials.
    const n = secret.length,
      live = Math.min(n, level < 5 ? 3 : 4),
      open = new Set(shuffle([...Array(n).keys()]).slice(0, live)),
      size = 4 + Math.floor(level / 5);
    slot = zone === 1 || zone === 4 || (level === 6 && boss()) ||
      (zone === 3 && (round % 2 === (level === 7 ? 1 : 0) || boss()));
    const near = (k: string) => shuffle(Array.from("AEIOU".includes(k) ? "AEIOU" : "RSNTLCDMPBGVFJ").filter((x) => x !== k));
    const wheels = decentWheels(Array.from(secret, (k, i) => (open.has(i) ? [k, ...near(k).slice(0, size - 1)] : [k])), secret, (k) => near(k).join("")); // (31 Dec 2026: they stood on a vulgar word by chance)
    dials = wheels.map((opts, i) => {
      const k = secret[i];
      if (!open.has(i)) return { opts, at: 0, view: 0, fixed: true, mark: 2, spin: false, tick: 0 };
      shuffle(opts);
      const right = opts.indexOf(k),
        at = (right + 1 + Math.floor(Math.random() * (opts.length - 1))) % opts.length;
      return { opts, at, view: at, fixed: false, mark: 0, spin: slot, tick: Math.random() * 0.4 };
    });
    cursor = Math.max(
      0,
      dials.findIndex((d) => !d.fixed),
    );
    // The first wheel belongs to the player. A lucky brake on a one-letter
    // lock cannot open it by repeatedly pulling the lever alone.
    if (slot && dials[cursor]) dials[cursor].spin = false;
    // Keep these widths until the next vault, so locking one wheel never shifts another.
    // A second line is only legal BETWEEN words. The dial indices omit spaces.
    const spaces = new Set<number>();
    split = 0;
    for (const part of w.es.matchAll(/\s+/g)) {
      const cut = plain(w.es.slice(0, part.index)).length;
      if (!cut || cut === n) continue;
      spaces.add(cut);
      if (n > 8 && Math.abs(cut - n / 2) < Math.abs(split - n / 2)) split = cut;
    }
    function place(start: number, end: number, y: number) {
      let moving = 0;
      for (let i = start; i < end; i++) if (!dials[i].fixed) moving++;
      const count = end - start, locked = count - moving;
      const gap = 15;
      const spacing = gap * [...spaces].filter(k => k > start && k < end).length;
      const room = 676 - spacing;
      // Reserve legible letters first, then give the movable wheels the extra
      // room. Even the 16-letter electrodoméstico fits with four active wheels.
      const wheel = Math.min(116, Math.max(96, room / count), (room - locked * Math.min(35, room / count)) / Math.max(1, moving));
      const fixed = Math.min(116, (room - wheel * moving) / Math.max(1, locked));
      let edge = 360 - (wheel * moving + fixed * locked + spacing) / 2;
      for (let i = start; i < end; i++) {
        if (i > start && spaces.has(i)) edge += gap;
        rows[i] = y;
        widths[i] = dials[i].fixed ? fixed : wheel;
        centers[i] = edge + widths[i] / 2;
        edge += widths[i];
      }
    }
    if (split) {
      place(0, split, 520);
      place(split, n, 680);
    } else place(0, n, dy);
    opening = 0;
    guard = 0;
    tries = 0;
    success = false;
    next = 0;
    dealt = c.t;
    lever = 0;
  }
  let grab: { i: number; y: number; moved: boolean } | undefined;
  setup();
  const dx = (i: number) => centers[i];
  const beam = () => 360 + 286 * Math.sin(t * (level > 7 ? 1.33 : 0.95)) * (level % 2 ? 1 : -1);
  const lit = (x: number) => !dark() || wait > 0 || Math.abs(x - beam()) < 150;
  function turn(i: number, d: number) {
    const q = dials[i];
    if (wait || !q || q.fixed || c.over) return;
    // A lit handle buys a short reprieve once per wheel, independent of the letter.
    if (dark() && lit(dx(i)) && !(taken & (1 << i))) {
      taken |= 1 << i;
      charged = i;
      glow = 0.65;
      guard = Math.max(0, guard - 0.12);
      hold = Math.max(hold, 1.5);
      c.sfx("sparkle", { vol: 0.36, pan: dx(i) / 360 - 1 });
    }
    engaged = true;
    cursor = i;
    q.mark = 0;
    if (slot) {
      if (q.spin) {
        // Stop on the glyph that is actually crossing the index line.
        q.at = visible(q);
        q.tick = 0;
      }
      q.spin = !q.spin;
      c.sfx(q.spin ? "flip" : "pop");
      return;
    }
    q.at = (q.at + d + q.opts.length) % q.opts.length;
    click(i);
  }
  function finish(win: boolean) {
    const w = call.target;
    c.answer(win, 360, 420, w, undefined, dials.reduce((n,d) => d.opts.length > 1 ? Math.min(n, d.opts.length) : n, 6));
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    success = win;
    wait = win ? (boss() ? 2.8 : 2) : 2;
    if (win) {
      opening = 0.35;
      if (tries === 1) c.extraCoins += 2;
      round++;
      shake = 0.4;
      c.fx.burst(360, dy, "#ffe37a", 50);
      bits.add(360, dy, "#ffd23c", 30, 1.4);
      if (round >= c.goal) c.fx.confetti(c.W);
    } else {
      red = 1;
      shake = 0.6;
      for (const q of dials) q.spin = false;
    }
  }
  function pull() {
    // A pull meant for the last door must not test the new one.
    if (wait || next > 0 || c.over) return;
    if (c.t - dealt < 0.35) {
      pending = true;
      lever = 0.88;
      return;
    }
    engaged = true;
    pending = false;
    c.sfx("lever", { vol: 0.5 });
    lever = 1;
    next = 0.55;
    // The brake catches the visible glyphs. Only a separate pull tests the lock.
    if (dials.some(d => d.spin)) {
      for (const d of dials) if (d.spin) {
        d.at = visible(d);
        d.view = d.at;
        d.tick = 0;
        d.spin = false;
      }
      jam = 0.54;
      c.sfx("lock", { vol: 0.48 });
      return;
    }
    tries++;
    const result = grade(secret, dials.map((d) => d.opts[d.at]).join(""));
    result.forEach((r, i) => {
      const d = dials[i];
      if (d.fixed) return;
      d.mark = r;
      if (r === 2) {
        d.fixed = true;
        d.spin = false;
        c.fx.burst(dx(i), rows[i], "#6ff0b0", 14);
      }
    });
    if (dials.every((d) => d.fixed)) return finish(true);
    guard += 0.36;
    red = 0.5;
    shake = 0.35;
    if (guard < 1) c.sfx("metal", { vol: 0.6 });
    const j = dials.findIndex((d) => !d.fixed);
    if (dials[cursor].fixed) cursor = j;
    if (guard >= 1) finish(false);
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    if (opening > 0 && (opening -= dt) <= 0) {
      c.sfx("door", { vol: 0.58 });
      if (tries === 1) c.sfx("coins", { delay: 0.25, vol: 0.48 });
    }
    if (pending && c.t - dealt >= 0.35) pull();
    glow = Math.max(0, glow - dt);
    jam = Math.max(0, jam - dt);
    if (engaged && !wait && !hold && t - lastStep > 1.35 - shownGuard * 0.7) {
      lastStep = t;
      c.sfx(level === 2 || level === 6 ? "stepwood" : "stepstone", { vol: 0.3 + shownGuard * 0.3, pan: 0.8 * (1 - shownGuard) });
    }
    next = Math.max(0, next - dt);
    red = Math.max(0, red - dt);
    shake = Math.max(0, shake - dt);
    lever = Math.max(0, lever - dt * 2.4);
    hold = Math.max(0, hold - dt);
    bits.update(dt);
    shownGuard += (Math.min(1, guard) - shownGuard) * Math.min(1, dt * 4);
    for (let i = 0; i < dials.length; i++) {
      const d = dials[i];
      if (d.spin && !wait && (d.tick += dt) > (hold > 0 ? 1.4 : Math.max(0.5, 1.02 - level * 0.05))) {
        click(i);
        d.tick = 0;
        d.at = (d.at + (reverse(i) ? d.opts.length - 1 : 1)) % d.opts.length;
      }
      // roll the shortest way round
      const n = d.opts.length;
      let gap = (((d.at - d.view) % n) + n) % n;
      if (gap > n / 2) gap -= n;
      d.view += gap * Math.min(1, dt * 14);
      if (Math.abs(gap) < 0.001) d.view = d.at;
    }
    if (wait) {
      if (success && round < c.goal && wait > 0.55 && wait - dt <= 0.55) c.sfx("close", { vol: 0.45 });
      if (success) shownGuard = Math.max(0, shownGuard - dt * 0.3);
      if ((wait = Math.max(0, wait - dt)) > 0) return;
      if (round >= c.goal) c.finish(c.progress >= c.goal);
      else setup();
      return;
    }
    if (engaged && hold <= 0 && c.t - dealt >= 4) guard += dt * c.calm / ((46 - level * 1.8) * (boss() ? 0.75 : 1));
    if (guard >= 1) finish(false);
  }
  const wanted = (i: number) => dials[i].opts.indexOf(secret[i]);
  function solve() {
    if (wait || next > 0) return;
    const i = dials.findIndex((d, j) => !d.fixed && (d.at !== wanted(j) || d.spin));
    if (i < 0) return pull();
    const d = dials[i];
    if (slot) {
      if (d.spin ? visible(d) === wanted(i) : true) turn(i, 1);
      return;
    }
    turn(i, 1);
    next = 0.3;
  }
  function giant(g: G) {
    const s = 0.55 + shownGuard * 0.75,
      x = 637 - shownGuard * 277,
      y = 398,
      step = Math.sin(t * (4 + shownGuard * 4));
    const walking = engaged && !wait && !hold;
    const retreat = success ? Math.min(1, (round >= c.goal ? 2.8 : 2) - wait) : 0;
    if (who(g, "carcelero", x + 205 * retreat, y + 2, 250 * s, t,
      { face: success ? 1 : -1, walk: walking || success ? 0.4 + shownGuard * 0.6 : 0 })) return;
    g.save();
    actor(g, x, y);
    g.translate(x, y - Math.abs(step) * 5);
    g.scale(s, s);
    oval(g, -66, -70, 86, 86, "#ffd86a22");
    oval(g, -66, -70, 50, 50, "#ffd86a33");
    for (const k of [-1, 1]) slab(g, k * 20 - 12, -34 - Math.max(0, k * step) * 10, 24, 38, "#3a2f3f", 7);
    poly(g, "#5a4a63", -44, -150, 44, -150, 58, -24, -58, -24);
    slab(g, -50, -78, 100, 12, "#2b2030", 4);
    line(g, -38, -136, -66, -104, "#8fa08a", 18);
    line(g, 40, -136, 58, -88, "#8fa08a", 18);
    oval(g, 0, -172, 34, 34, "#8fa08a");
    poly(g, "#41364f", -42, -160, -34, -206, 0, -220, 34, -206, 42, -160, 24, -190, -24, -190);
    for (const k of [-1, 1]) {
      oval(g, k * 12 - 6, -174, 6, 6, "#fff7c8");
      oval(g, k * 12 - 8, -174, 3, 4, "#2b2030");
      line(g, k * 22 - 4, -186 - k * 2, k * 5 - 4, -182 + k * 2, "#2b2030", 5);
    }
    oval(g, -4, -154, 12, 3 + shownGuard * 6, "#3a1620");
    line(g, -66, -104, -66, -88, "#2b2030", 4);
    slab(g, -80, -90, 28, 36, "#ffe9a0", 7);
    g.restore();
    g.restore();
  }
  function dialFace(g: G, d: Dial, i: number) {
    const dy = rows[i], half = split ? 67 : 134;
    const w = widths[i] * 0.9,
      x = dx(i),
      h = split ? 71 : 96,
      on = lit(x),
      n = d.opts.length;
    slab(g, x - w / 2 - 5, dy - half - 5, w + 10, half * 2 + 10, "#00000066", 16);
    g.save();
    g.beginPath();
    g.rect(x - w / 2, dy - half, w, 2 * half);
    g.clip();
    const base = d.fixed ? "#2fae7c" : d.mark === 1 ? "#e8b32a" : on ? look.dial : "#adb8d2";
    slab(g, x - w / 2, dy - half, w, 2 * half, base, 12);
    // drawingSurface keeps glyphs square even on a very wide board.
    // Use the extra horizontal room on a sideways phone for larger letters.
    const m = g.getTransform();
    const letterSize = Math.min(split ? 54 : 70, w * 0.87 * Math.max(1, Math.abs(m.a / m.d) / 1.25));
    if (d.fixed) text(g, secret[i], x, dy + 3, letterSize, "#ffffff", "#0f5a40");
    else
      for (let k = -2; k <= 2; k++) {
        const j = Math.round(d.view) + k,
          off = (j - d.view) * h;
        if (Math.abs(off) > half + 24) continue;
        g.globalAlpha = 1 - Math.min(0.88, Math.abs(off) / (split ? 84 : 112));
        text(g, d.opts[((j % n) + n) % n], x, dy + off + 3, letterSize * (1 - Math.abs(off) / 420), "#4a2f5a", "#ffffff");
        g.globalAlpha = 1;
      }
    const s = g.createLinearGradient(0, dy - half, 0, dy + half);
    s.addColorStop(0, "#000000aa");
    s.addColorStop(0.3, "#00000000");
    s.addColorStop(0.7, "#00000000");
    s.addColorStop(1, "#000000aa");
    g.fillStyle = s;
    g.fillRect(x - w / 2, dy - half, w, 2 * half);
    g.restore();
    if (!d.fixed && !wait) {
      const edge = jam ? "#80dbff" : look.trim;
      for (const side of [-1, 1]) {
        const a = x + side * (w / 2 + 3);
        poly(g, edge, a, dy - 12, a - side * Math.min(11, w * 0.1), dy, a, dy + 12);
      }
      if (jam) ring(g, x, dy, w * 0.5 + jam * 18, "#80dbff");
      if (glow && charged === i) ring(g, x, dy - half + 12, 14 + 18 * glow, "#fff4a0");
    }
    if (split && !d.fixed && !wait) {
      if (slot) oval(g, x + w * 0.32, dy + 52, 9, 9, d.spin ? "#ff6034" : "#5ffab0");
      else for (const side of [-1, 1])
        poly(g, look.trim, x - 11, dy + side * 44, x + 11, dy + side * 44, x, dy + side * 58);
    }
    if (!split && !d.fixed && !slot && !wait)
      for (const k of [-1, 1]) poly(g, look.trim, x - 15, dy + k * 150, x + 15, dy + k * 150, x, dy + k * 168);
    if (!split && !d.fixed && slot && !wait) {
      oval(g, x, dy + 162, 15, 15, d.spin ? "#ff6a4a" : "#6ff0b0");
      if (d.spin) {
        for (const side of [-1, 1]) slab(g, x + side * 5 - 2, dy + 155, 4, 14, "#fff", 2);
      }
    }
    if (keyed && i === cursor && !wait) ring(g, x, dy, w * 0.62, "#ffffff");
    if (c.hintOn && !d.fixed) text(g, secret[i], split ? x - 0.3 * w : x, dy - (split ? 45 : 172), 32, "#ffe37a");
  }
  function draw(g: G) {
    g.save();
    const painted = scene(g, hall, zone, { scroll: -shownGuard * 20 }) || floor(g, "dungeon", stage.l, stage.t, stage.r - stage.l, stage.b - stage.t, { size: 330, mood: [0, 0, 3, 1, 4][zone], dim: 0.12 });
    if (!painted) sky(g, ...look.wall);
    if (!painted) for (let r = 0; r < 16; r++)
      for (let k = 0; k < 6; k++) slab(g, -40 + k * 138 + (r % 2) * 69, 118 + r * 56, 130, 49, r % 3 === k % 3 ? "#ffffff0d" : "#0000001f", 8);
    if (shake > 0) g.translate(Math.sin(t * 71) * shake * 14, Math.cos(t * 83) * shake * 10);
    slab(g, stage.l, stage.t, stage.r - stage.l, stage.b - stage.t, "#08082152", 0);
    // corridor
    slab(g, -20, 396, 760, 26, "#00000055", 0);
    if (dark() && !wait) {
      const x = clamp(beam(), 218, 650);
      art(g, "lamp", x, 243 + Math.sin(t * 3) * 7, 100, { alpha: 0.94 });
    } else for (const x of [285, 495]) {
      if (!art(g, "torch", x, 268, 118, { at: 1 })) {
      line(g, x, 250, x, 214, "#6b452b", 9);
      oval(g, x, 205 + Math.sin(t * 13 + x) * 3, 13, 20, "#ff9a3c");
      oval(g, x, 209, 7, 12, "#ffe37a");
      }
      oval(g, x, 206, 60, 60, "#ffb04a18");
    }
    const bars = Math.max(0, 3 - Math.floor(guard / 0.36));
    if (!wait) for (let j = 0; j < 3; j++)
      art(g, j < bars ? "key" : "lockdoor", 312 + 50 * j, 368, 41);
    giant(g);
    const heroX = 226 + (success ? ((round >= c.goal ? 2.8 : 2) - wait) * 20 : 0);
    runner(g, heroX, 398, t, "#18bbb6", {at: heroX, face: 1, size: stage.wide ? 1 : 1.31});
    const w = call.target;
    // Sideways the glass is low: the card takes the whole height above the vault, or the only clue is a stamp (F-77).
    const [cy, ch, big] = stage.wide ? [264, 250, 176] : [284, 152, 92];
    slab(g, 14, cy - ch / 2, 168, ch, "#6b452b", 18);
    slab(g, 21, cy - ch / 2 + 7, 154, ch - 14, "#fff6dc", 14);
    c.item(g, w, w.emoji ? "w2p" : "w2e", 98, cy, big, { box: 151 });
    // vault
    const final = round >= c.goal;
    const travel = success ? Math.min(1, ((final ? 2.8 : 2) - wait - 0.35) / 0.75, final ? 1 : wait / 0.55) : 0;
    const open = travel > 0 ? travel * travel * (3 - 2 * travel) : 0;
    slab(g, 12, 436, 696, 330, "#00000066", 34);
    slab(g, 18, 440, 684, 320, look.door, 30);
    if (open > 0) {
      slab(g, 34, 456, 652, 288, "#fff1b0", 22);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * tau + t * 0.3;
        poly(g, "#ffd23c88", 360, 600, 360 + Math.cos(a) * 330, 600 + Math.sin(a) * 140, 360 + Math.cos(a + 0.16) * 330, 600 + Math.sin(a + 0.16) * 140);
      }
      for (let i = 0; i < 26; i++) oval(g, 80 + ((i * 97) % 560), 732 - (i % 5) * 13, 16, 11, i % 2 ? "#ffc93c" : "#e8a020");
      art(g, round >= c.goal ? trophy : "key", 360, 596 - 12 * Math.sin(t * 4), round >= c.goal ? 226 : 126);
      if (final && level === 10) {
        for (const side of [-1, 1]) art(g, "key", 360 + side * 184, 590, 112);
      }
    }
    g.save();
    if (open > 0) {
      g.beginPath();
      g.rect(12, 430, 696, 340);
      g.clip();
    }
    for (const k of [-1, 1]) {
      g.save();
      g.translate(k * open * 350, 0);
      g.beginPath();
      g.rect(k < 0 ? -40 : 360, 430, 400, 340);
      g.clip();
      slab(g, 18, 440, 684, 320, look.door, 30);
      slab(g, 32, 454, 656, 292, "#00000033", 22);
      for (let i = 0; i < 9; i++) for (const y of [450, 750]) oval(g, 60 + i * 75, y, 7, 7, look.trim);
      // Lower a brass shutter as the two halves return, then uncover the next word.
      dials.forEach((d, i) => dialFace(g, d, i));
      const cover = wait && round < c.goal ? clamp(1 - wait / 0.47, 0, 1) : clamp(1 - (c.t - dealt) / 0.32, 0, 1);
      if (cover > 0) {
        g.globalAlpha = cover;
        slab(g, 20, 431, 680, 338, look.door, 24);
      }
      g.restore();
    }
    g.restore();
    if (dark() && !wait) {
      const x = beam();
      const v = g.createRadialGradient(x, dy, 60, x, dy, 230);
      v.addColorStop(0, "#ffe9a030");
      v.addColorStop(1, "#ffe9a000");
      g.fillStyle = v;
      g.fillRect(0, 430, 720, 340);
    }
    // lever
    // The brake and the ratchet have different states. After a pull, keep
    // the handle dark until the mechanism can really take another input.
    const resetting = !wait && (next > 0 || pending),
      ready = !wait && !resetting && dials.every((d) => !d.spin),
      pullY = Math.sin(Math.min(1, lever) * Math.PI) * 66;
    slab(g, 190, 838, 340, 112, "#00000066", 34);
    slab(g, 194, 832, 332, 108, ready ? "#148260" : wait || resetting ? "#6b4a4a" : "#265494", 32);
    slab(g, 330, 846, 60, 80, "#2b1a20", 20);
    line(g, 360, 886, 360, 838 + pullY - 20, "#c9d4e8", 14);
    oval(g, 360, 822 + pullY, 35, 35, "#341e34");
    oval(g, 360, 822 + pullY, 30, 30, ready ? "#ffd23c" : "#a08a5a");
    oval(g, 352, 813 + pullY, 8, 8, "#ffffffaa");
    if (!wait) for (const k of [-1, 1]) {
      const x = 360 + k * 96;
      if (resetting) {
        const f = pending ? (c.t - dealt) / 0.35 : 1 - next / 0.55;
        ring(g, x, 884, 27, "#ffce84", clamp(f, 0, 1));
      } else if (ready) art(g, "key", x, 884 + 6 * Math.sin(t * 5), 74);
      else for (const side of [-1, 1]) slab(g, x + side * 12 - 7, 860, 14, 48, "#efffff", 4);
    }
    bits.draw(g);
    dread(g, Math.max(red * 0.7, !wait && shownGuard > 0.68 ? 0.28 + 0.12 * Math.sin(t * 9) : 0));
    g.restore();
  }
  const at = (p: Pt) => {
    if (Math.abs(p.y - dy) >= 185) return -1;
    return dials.findIndex((_, i) => (!split || Math.abs(p.y - rows[i]) < 80) && Math.abs(p.x - centers[i]) <= widths[i] / 2);
  };
  onSurge(c, () => {
    hold = 14;
    guard = 0;
  });
  return {
    update,
    draw,
    solve,
    down(p: Pt) {
      keyed = false;
      if (p.y > 790 && p.x >= 178 && p.x <= 542) return pull();
      const i = at(p);
      grab = i >= 0 ? { i, y: p.y, moved: false } : undefined;
      if (i >= 0 && slot) {
        turn(i, 1);
        grab = undefined;
      }
    },
    move(p: Pt) {
      if (!grab || Math.abs(p.y - grab.y) < 58) return;
      turn(grab.i, p.y < grab.y ? 1 : -1);
      grab.y = p.y;
      grab.moved = true;
    },
    cancel() { grab = undefined; },
    up(p: Pt) {
      if (grab && !grab.moved) turn(grab.i, p.y < rows[grab.i] - 20 ? -1 : 1);
      grab = undefined;
    },
    dir(d: Dir) {
      keyed = true;
      if (d === "up" || d === "down") return turn(cursor, d === "down" ? 1 : -1);
      const n = dials.length;
      for (let k = 1; k <= n; k++) {
        const j = (((cursor + (d === "right" ? k : -k)) % n) + n) % n;
        if (!dials[j].fixed) {
          cursor = j;
          return;
        }
      }
    },
    act() {
      keyed = true;
      pull();
    },
    replay() {
      if (!wait) c.say(call.target.es);
    },
    typed(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1 || slot || wait) return;
      const k = plain(e.key),
        d = dials[cursor];
      if (!k || !d || d.fixed || !letters.includes(k)) return;
      engaged = true;
      const j = d.opts.indexOf(k);
      if (j >= 0) d.at = j;
      if (j >= 0) click(cursor);
      e.preventDefault();
      e.stopPropagation();
    },
    dbg: () => ({
      secret,
      wheels: dials.map((d) => d.opts.join("")),
      dials: dials.map((d, i) => ({ at: d.spin ? visible(d) : d.at, letter: d.opts[visible(d)], want: wanted(i), fixed: d.fixed, spin: d.spin, x: dx(i), y: rows[i] })),
      cursor,
      slot,
      guard,
      tries,
      wait,
      next,
      success,
      round,
    }),
  };
}
