// Simón Dice: an echo duel. The ogre blocks the bridge; repeat the called words on the drums and every
// right beat blasts them backwards. While you hesitate they drum you toward your own edge.
import { across, more, stage } from "../stage";
import { drawArt } from "../art";
import { along, art, floor, scene, who } from "./paint";
import { padStart } from "./padStart";
import { onSurge } from "./surge";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { actor, line, oval, ring, runner, slab, type G } from "./field";
import { debris, dread, poly, sky, text } from "./art";
import { clamp, placed, shuffle, rowCard } from "../draw";
import { stageOf } from "../store";

export const simon: GameDef = {
  id: "simon",
  mechanic: "sequence-memory",
  name: { es: "Simón Dice", en: "Simon Says" },
  icon: "🥁",
  theme: "night",
  goal: 8,
  howto: {
    es: "Escucha las palabras y toca las imágenes en el mismo orden.",
    en: "Listen to the words and tap the pictures in order.",
  },
  make: (c) => padStart(c, "simon", chimes(c)),
};

const dirs: Dir[] = ["up", "left", "right", "down"];
const colors = ["#2fd3ac", "#4aa3ff", "#ff9a4a", "#cf7bff"];
const homes: Pt[] = [
  { x: 190, y: 592 },
  { x: 190, y: 818 },
  { x: 530, y: 592 },
  { x: 530, y: 818 },
];
const LOOK = [
  { sky: ["#ffb27a", "#ffe2ac", "#c9745c"], far: "#b8664e", deck: "#8a5a34", ogre: "#7fae5a", cloth: "#8a3a2a" },
  { sky: ["#3f8f8a", "#c4ecc0", "#1f5a54"], far: "#2f6f58", deck: "#6b5a34", ogre: "#c98a4a", cloth: "#3a5a8a" },
  { sky: ["#7fb4e0", "#eaf6ff", "#5b88b8"], far: "#a8c8e4", deck: "#5f7f9a", ogre: "#8fb8d8", cloth: "#4a4f8a" },
  { sky: ["#3a2a5a", "#b85a8a", "#23193c"], far: "#4b2f62", deck: "#5a3f6a", ogre: "#c86a8a", cloth: "#2f2a4a" },
  { sky: ["#070a1c", "#27306a", "#05060f"], far: "#141a3c", deck: "#2f3a66", ogre: "#6fd0b0", cloth: "#5a1f4a" },
];

export function chimes(c: GameCtx) {
  c.manualEnd = true;
  let round: Round,
    seq: number[] = [],
    index = 0,
    length = 1,
    clock = 0.25;
  let phase: "listen" | "echo" | "next" | "retry" = "listen";
  let flash = -1,
    glow = 0,
    failed = false,
    list = 0;
  const zone = Math.min(4, Math.floor((c.level - 1) / 2)),
    look = LOOK[zone],
    bits = debris(),
    waves: { x: number; y: number; age: number; color: string }[] = [];
  // Which drum stands on which spot. From level 3 they trade places after the call, so ears beat eyes.
  let targetTurn = 0,
    t = 0,
    turn = 0,
    lag = 0, // ground lost by waiting or missing
    shove = -0.1,
    recoil = 0,
    boom = 0,
    red = 0,
    shake = 0,
    fall = 0,
    beat = 0,
    keyed = false,
    nextImpact = 0;
  const level = Math.min(10, c.level);
  const [land, flooring, bridge, magic] = [
    ["g10", "wood", "platwood", "star"],
    ["jungle", "water", "platgrass", "r-firefly"],
    ["mine", "cave", "platstone", "crystal"],
    ["lagoon", "river", "platwood", "r-seashell"],
    ["volcano", "lava", "platlava", "e-comet"],
    ["peaks", "snow", "platsnow", "snowball"],
    ["station", "metal", "platsteel", "bolt"],
    ["night", "night", "platcloud", "r-manastar"],
    ["ruins", "brick", "platstone", "gemviolet"],
    ["palace", "marble", "platbrass", "gemyellow"],
  ][level - 1];
  const startingHearts = c.lives;
  let encore = 0, restored = false;
  let ward = false, wardFlash = 0, cadence = 0, hitPause = 0;
  const seats = [0, 1, 2, 3];
  const early: number[] = [];
  const drums = homes.map((p) => ({ ...p }));
  const x = (i: number) => drums[i].x,
    y = (i: number) => drums[i].y;
  // Move as a rigid four-point constellation. Independent springs
  // between shuffled seats could put two answers on the same pixel.
  const angles = [-3, 3, -1, 1].map(n => n * Math.PI / 4);
  const heads = ["drum1", "drum2", "drum3", "drum4"] as const;
  const lastBeat = [-1, -1, -1, -1];
  function settle(dt: number) {
    if (level === 1) return;
    // Move as one ellipse, with an initial still beat to locate the faces.
    // Even at the poles the smallest separation is greater than one plate.
    const orbit = level === 5 || level === 6 || level >= 9;
    if (phase === "echo" && orbit && !round.sides && grace < 1.1 && !early.length) {
      const reverse = level >= 9 && (list + (level === 10 ? index : 0)) % 2;
      targetTurn += dt * c.speed * (level === 10 ? 0.34 : 0.26) * (reverse ? -1 : 1);
    }
    const delta = targetTurn - turn;
    turn += clamp(delta * 5, -2.2, 2.2) * Math.min(dt, 0.05);
    const swing = level === 2 || level === 4 || level === 6 || level === 8;
    const spread = level === 7 ? 238 + 24 * Math.sin(t * 2) : 228;
    for (let i = 0; i < 4; i++) {
      const a = angles[i] + turn;
      drums[i].x = 360 + Math.cos(a) * spread + (swing ? Math.sin(t * 1.1) * 31 : 0);
      drums[i].y = 714 + Math.sin(a) * 131;
    }
  }
  function drum(i: number) {
    if (t - lastBeat[i] < 0.14) return;
    lastBeat[i] = t;
    c.sfx(heads[i], { vol: 0.57, pan: (x(i) - 360) / 490 });
  }
  const pictures =
    new Set(
      c
        .pool()
        .filter((w) => w.es.length <= 22 && w.emoji)
        .map((w) => w.emoji),
    ).size >= 4;
  function begin() {
    round = c.round(4, { speak: false, mode: pictures ? "w2p" : undefined });
    if (round.sides) { // "derecha" on a right drum, "arriba" on an upper one: this list is played with every drum at home
      targetTurn = Math.round(targetTurn / (2 * Math.PI)) * 2 * Math.PI;
      const words = round.options.slice(), at = placed(seats, (i) => Math.cos(angles[i]), (i) => Math.sin(angles[i]), words.map((w) => w.es));
      words.forEach((w, i) => { round.options[at[i]] = w; });
    }
    const lead = round.options.indexOf(round.target);
    const other = shuffle([0, 1, 2, 3].filter((i) => i !== lead));
    // Only the round's own word may be new. Every other word in the list has been met before; with too few of them the list stays short.
    const known = other.filter((i) => stageOf(round.options[i].id) > 0);
    if (c.pack) known.sort((a,b)=>Number(c.pack!.asked.has(round.options[a].es))-Number(c.pack!.asked.has(round.options[b].es)));
    const usable = [lead, ...known];
    const want = known.length ? Math.min(length, c.goal - c.progress, c.pack ? usable.length : Infinity) : 1;
    seq = shuffle(usable.slice(0, want));
    while (seq.length < want) {
      const next = shuffle(
        usable.filter((i) => i !== seq[seq.length - 1]),
      );
      seq.push(next[0]);
    }

    replay();
  }
  function replay() {
    if (c.over || phase === "next" || phase === "retry") return;
    // Replay only the pending suffix. Already answered words cannot earn credit twice.
    early.length = 0;
    // The demo fades in 0.24 game seconds. Reveal and call on the
    // same frame, including when the controller starts the session.
    clock = t === 0 ? 0.24 : 0.38;
    phase = "listen";
    spoken = index;
    c.setPrompt({ say: "", sub: "🔊" });
  }
  let spoken = 0,
    grace = 0;
  begin();
  function strike(i: number, queued = false) {
    // A live strike may arrive while the last buffered one still glows.
    // All taps must share one FIFO across the listen-to-echo boundary.
    if (!queued && (phase === "listen" || (phase === "echo" && early.length))) {
      if (c.over || i < 0 || early.length >= seq.length - index) return;
      early.push(i);
      drum(i);
      flash = i;
      failed = false;
      glow = 0.22;
      return;
    }
    if (phase !== "echo" || c.over || i < 0) return;
    if (!queued) drum(i);
    const word = round.options[seq[index]];
    const ok = round.options[i] === word;
    // The clash is at the bridge. Keep the correction there while
    // the struck drum reacts below and the next pictures stay readable.
    // A complete three-beat phrase after a miss brings the drummer back.
    if (ok && index + 1 === seq.length && seq.length >= 3 && !restored && c.lives < startingHearts) {
      restored = true;
      encore = 1;
      c.lives++;
      c.sfx("power", { vol: 0.5 });
    }
    c.answer(ok, 360, 433, word);
    flash = i;
    failed = !ok;
    glow = 0.48;
    for (const side of [-1, 1])
      c.fx.burst(
        x(i) + side * 52,
        y(i),
        ok ? colors[i] : "#ff4066",
        ok ? 25 + 3 * c.combo : 55,
      );
    if (ok) {
      if (++cadence === 3) {
        cadence = 0;
        ward = true;
        wardFlash = 0.56;
        c.sfx("field", { vol: 0.46, pan: -0.4 });
      }
      lag = Math.max(0, lag - 0.14);
      waves.push({ x: x(i), y: y(i), age: 0, color: colors[i] });

    } else {
      cadence = 0;
      // A wrong word has already spent a heart. Do not knock the
      // player over the edge again on the first frame of the next list.
      lag = Math.min(lag + 0.4, 0.70 + 0.95 * c.progress / c.goal);
      hitPause = 0.05;
      boom = 0.7;
      red = 0.9;
      shake = 0.6;
      phase = "retry";
      clock = 1.15;
      return;
    }
    index++;
    if (index === seq.length) {
      phase = "next";
      clock = 1.39;
      for (let k = 0; k < 4; k++) waves.push({ x: x(k), y: y(k), age: -0.08 * k, color: colors[k] });
      if (c.progress >= c.goal) {
        clock = 2.85;
        fall = 0.001;
        c.fx.confetti(c.W);
        c.sfx("giantfall", { vol: 0.8 });
      }
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (hitPause > 0) {
      hitPause -= dt;
      return;
    }
    encore = Math.max(0, encore - dt);
    wardFlash = Math.max(0, wardFlash - dt);
    glow = Math.max(0, glow - dt);
    t += dt;

    recoil = Math.max(0, recoil - dt);
    boom = Math.max(0, boom - dt);
    red = Math.max(0, red - dt);
    shake = Math.max(0, shake - dt);
    if (fall) fall += dt;
    bits.update(dt);
    settle(dt);
    for (let k = waves.length - 1; k >= 0; k--) {
      const w = waves[k];
      if (w.age < 0.34 && w.age + dt >= 0.34) {
        if (t >= nextImpact && !fall) {
          c.sfx("ogre", { vol: 0.47, pan: 0.4 });
          nextImpact = t + 0.35;
        }
        if (!recoil && !fall) hitPause = 0.044;
        recoil = 0.45;
        shake = Math.max(shake, 0.16);
        bits.add(ogreX() - 30, 330, w.color, 8);
      }
      if ((w.age += dt) > 0.5) waves.splice(k, 1);
    }
    const goal = clamp(-0.1 + (0.95 * c.progress) / c.goal - lag, -1, 0.86);
    shove += (goal - shove) * Math.min(1, dt * 5);
    if (phase === "echo") {
      // The ogre keeps drumming while you think.
      if (grace > 0) grace = Math.max(0, grace - dt);
      else if (!early.length) {
        // A raised stick warns before a bass stroke moves the bridge.
        beat += dt * c.speed;
        if (beat >= 1.48) {
          beat = 0;
          boom = 0.4;
          if (ward) {
            ward = false;
            wardFlash = 0.48;
            c.sfx("popbig", { vol: 0.57, pan: -0.35 });
            lag = Math.max(0, lag - 0.07);
          } else {
            lag += 0.061 + level * 0.003;
            c.sfx("bigdrum", { vol: 0.43, pan: 0.38 });
          }
        }
      }
      if (goal <= -1) {
        lag -= 0.75;
        red = 0.9;
        shake = 0.6;
        c.hurt(120, 380);
        if (c.over) return;
      }
      if (!glow && early.length) strike(early.shift()!, true);
      return;
    }
    clock -= dt;
    if (clock > 0) return;
    if (phase === "next" || phase === "retry") {
      if (phase === "next") {
        if (c.progress >= c.goal) {
          c.finish(true);
          return;
        }
        length++;
        list++;
      }
      early.length = 0;
      index = 0;
      phase = "listen";
      begin();
      return;
    }
    if (spoken < seq.length) {
      const word = round.options[seq[spoken++]];
      c.say(word.es);
      c.setPrompt({ say: word.es, es: word.es });
      // Narration keeps its full window even when the giant speeds up.
      clock = Math.max(1.64, 1.01 + word.es.length * 0.083);
    } else {
      phase = "echo";
      beat = 0;
      grace = 1.72;
      if ((zone === 1 || zone >= 3) && !round.sides) {
        const direction = level === 4 || (level >= 7 && list % 2) ? -1 : 1;
        targetTurn += direction * Math.PI / (level === 8 ? 4 : 2);
        c.sfx("swish", { vol: 0.5 });
      }
      c.setPrompt({ say: "", sub: "👆" });
    }
  }
  const heroX = () => 238 + shove * 172,
    ogreX = () => 448 + shove * 172 + (recoil > 0 ? recoil * 46 : 0) + (fall ? Math.min(120, fall * 260) : 0);
  function ogre(g: G) {
    const X = ogreX(),
      hit = recoil > 0 || fall > 0,
      drop = fall > 0.45 ? (fall - 0.45) ** 2 * 900 : 0,
      arms = boom > 0 ? Math.sin(boom * 22) : 0,
      hide = recoil > 0.3 ? "#fff3d0" : look.ogre;
    const beat = Math.floor(t * 2.4) % 2, pose = fall ? (fall < 0.45 ? 10 : 11) : recoil > 0 ? 9 : red > 0 ? 7 : phase === "echo" && beat > 0.52 ? 4 : boom > 0 ? (boom > 0.35 ? 4 : 5) : c.progress > c.goal * 0.7 ? 6 : phase === "listen" ? 2 + beat : 1;
    if (who(g, `ogro-${pose}`, X, 428 + drop, 265, t, { hit: recoil, shadow: !fall, rot: fall ? Math.min(1.2, fall * 0.8) : 0 })) return;
    g.save();
    actor(g, X, 424);
    g.translate(X, 424 + drop - Math.abs(Math.sin(t * 4)) * 4);
    g.rotate(hit ? 0.16 + Math.min(1.4, fall * 0.9) : 0);
    oval(g, 0, 0, 62, 10, "#00000044");
    for (const k of [-1, 1]) {
      slab(g, k * 28 - 15, -34, 30, 36, look.cloth, 8);
      slab(g, k * 28 - 20, -8, 38, 13, "#3a2418", 6);
    }
    oval(g, 0, -86, 66, 64, hide);
    oval(g, 0, -72, 44, 42, "#ffffff26");
    slab(g, -62, -52, 124, 24, look.cloth, 9);
    // drum on the belly
    slab(g, -92, -98, 62, 58, "#b8433a", 12);
    oval(g, -92, -69, 15, 29, "#fff0d0");
    for (let i = 0; i < 3; i++) line(g, -82 + i * 18, -96, -72 + i * 18, -42, "#ffd86a", 4);
    for (const k of [-1, 1]) {
      const a = k * arms * 24;
      line(g, k * 44, -112, -56 + k * 22, -128 + a, hide, 24);
      line(g, -56 + k * 22, -128 + a, -92, -112 + a * 1.2, "#6b452b", 8);
      oval(g, -94, -110 + a * 1.2, 11, 11, "#fff0d0");
    }
    // head
    for (const k of [-1, 1]) {
      poly(g, hide, k * 34, -160, k * 66, -176, k * 40, -142);
      poly(g, "#f4e6c2", k * 18, -188, k * 34, -214, k * 34, -178);
    }
    oval(g, 0, -156, 42, 38, hide);
    oval(g, -8, -138, 26, hit ? 13 : 6 + boom * 12, "#4a1420");
    for (const k of [-1, 1]) poly(g, "#fff", -8 + k * 14 - 5, -134, -8 + k * 14 + 5, -134, -8 + k * 14, -148);
    for (const k of [-1, 1]) {
      const e = -8 + k * 15;
      if (hit) {
        line(g, e - 6, -172, e + 6, -160, "#2a1420", 5);
        line(g, e + 6, -172, e - 6, -160, "#2a1420", 5);
      } else {
        oval(g, e, -166, 9, 9, "#fff7c8");
        oval(g, e - 3, -166, 4, 5, "#2a1420");
        line(g, e + k * 11, -182, e - k * 7, -174, "#2a1420", 6);
      }
    }
    g.restore();
    g.restore();
  }
  function draw(g: G) {
    g.save();
    if (shake > 0) g.translate(Math.sin(t * 71) * shake * 15, Math.cos(t * 83) * shake * 11);
    const painted = scene(g, land, 0, { bottom: 560 });
    if (!painted) {
    sky(g, ...look.sky);
    if (zone === 4) for (let i = 0; i < more(30); i++) oval(g, across(i * 137), 120 + ((i * 71) % 300), 2, 2, "#ffffff99");
    else oval(g, 560, 220, 48, 48, "#fff7d8aa");
    poly(g, look.far, -20, 470, 80, 300, 170, 400, 300, 270, 430, 410, 560, 290, 740, 440, 740, 560, -20, 560);
    }
    // the bridge deck between two cliffs, with a drop at both ends
    poly(g, "#00000040", 40, 430, 680, 430, 640, 500, 80, 500);
    // The defeated side breaks away in sections in the final volley.
    const dropped = fall ? clamp((fall - 0.16) * 2.4, 0, 1) : 0;
    along(g, bridge, 282, 437, 510, 47);
    for (let j = 0; j < 3; j++) {
      const sink = Math.max(0, dropped - j * 0.16);
      if (sink < 0.62) art(g, bridge, 564 + j * 48, 437 + sink * sink * 200, 57,
        { wide: true, rot: sink * 2, alpha: 1 - sink });
    }
    if (phase === "echo" && beat > 0.52) {
      ring(g, ogreX() - 36, 336, 88 - (beat - 0.52) * 51, "#ff905b");
    }
    if (encore > 0) art(g, "pwheart", heroX(), 242 + 25 * encore, 50 + Math.sin(encore * Math.PI) * 18);
    if (ward || wardFlash) art(g, "shieldball", heroX(), 347, 182, { alpha: 0.46 + wardFlash * 0.56 });
    if (fall > 0.45) {
      art(g, "e-boom", 609, 360, 255, { alpha: Math.max(0, 1.3 - fall) });
      art(g, "chestopen", 430, 354, 138, { alpha: Math.min(1, fall - 0.45) });
    }
    // ogre's boom ring
    if (boom > 0 && !fall) for (let i = 0; i < 3; i++) ring(g, ogreX() - 95 - (0.7 - boom) * 150 - i * 20, 354, 24 + i * 15, "#ff6a4a88");
    ogre(g);
    g.save();
    const lean = red > 0 ? -0.25 : 0;
    g.translate(heroX(), 420);
    g.rotate(lean);
    g.scale(1.25, 1.25);
    runner(g, 0, 0, 0, "#18bbb6", { at: heroX(), face: 1 });
    g.restore();
    g.restore();
    g.save();
    // Keep drums, face pictures and touch coordinates out of the shake.
    if (!floor(g, flooring, stage.l, 470, stage.r - stage.l, stage.b - 470, { size: 420, dim: 0.43 })) slab(g, -20, 470, 760, 560, "#160f22cc", 0);
    line(g, -20, 472, 740, 472, "#ffd86a", 5);

    seats
      .sort((a, b) => y(a) - y(b))
      .forEach((i) => {
        const active = flash === i && glow > 0,
          rim = active && failed ? "#ff4066" : colors[i],
          press = active ? Math.sin((glow / 0.48) * Math.PI) * 14 : 0,
          X = x(i),
          Y = y(i) + press;
        g.save();
        actor(g, X, Y);
        oval(g, X, Y + 40, 124, 104, "#00000066");
        if (drawArt(g, "drumtop", X, Y + 6, level === 1 ? 246 : 218)) {
          g.lineWidth = active ? 16 : 9; g.strokeStyle = rim; g.beginPath(); g.ellipse(X, Y + 5, 91, 91, 0, 0, 6.29); g.stroke();
          if (active) { g.globalAlpha = 0.6; oval(g, X, Y + 5, 100, 100, "#ffffff"); g.globalAlpha = 1; }
        } else {
          oval(g, X, Y + 26, 120, 100, "#7a2f2a");
          for (let k = 0; k < 7; k++) line(g, X - 100 + k * 33, Y + 56 - Math.abs(k - 3) * 9, X - 90 + k * 30, Y + 108 - Math.abs(k - 3) * 12, "#ffd86a", 4);
          oval(g, X, Y, 122, 102, rim);
          oval(g, X, Y, 108, 89, active ? "#ffffff" : "#fff1d2");
        }
        g.restore();
        g.restore();
        if (active) ring(g, X, Y, 118 + 60 * (0.48 - glow), rim);
      });
    for (const w of waves) {
      if (w.age < 0) continue;
      const f = Math.min(1, w.age / 0.34),
        X = w.x + (ogreX() - 30 - w.x) * f,
        Y = w.y + (330 - w.y) * f - Math.sin(f * Math.PI) * 60;
      for (let i = 0; i < 3; i++) ring(g, X, Y, 16 + i * 15 + f * 18, w.color);
      art(g, magic, X, Y, 67 + 28 * f, { rot: f * 0.7 });
    }
    bits.draw(g);
    // The same beat strip goes from listening (gold waves) to
    // playing (mint downbeats). This never encodes which drum to hit.
    if (phase === "listen" || phase === "echo") {
      const hearing = phase === "listen", half = seq.length * 23 + 12;
      const tint = hearing ? "#ffc865" : "#65f9ce";
      slab(g, 360 - half, 472, half * 2, 43, "#151634", 18);
      for (const d of [-1, 1]) {
        const x = 360 + d * (half + 23);
        if (hearing) {
          for (let k = -1; k <= 1; k++) {
            const h = 7 + 8 * (1 + Math.sin(t * 8 + k * 2));
            line(g, x + 11 * k, 493 - h / 2, x + 11 * k, 493 + h / 2, tint, 6);
          }
        } else {
          const y = 497 + 4 * Math.sin(t * 6);
          for (const side of [-1, 1]) line(g, x, y, x + side * 13, y - 12, tint, 7);
        }
      }
    }
    for (let j = 0; j < seq.length; j++) {
      const u = 360 + (j - (seq.length - 1) / 2) * 46,
        on = j < index,
        heard = j < spoken;
      oval(g, u, 493, 16, 14, "#00000077");
      oval(g, u, 493, on || heard ? 14 : 9, on || heard ? 12 : 8, on ? "#48ebba" : heard ? "#ffce74" : "#8a86a8");
      if (!on && j < index + early.length) ring(g, u, 493, 18, "#83d9ff");
      if (phase === "echo" && j === index) ring(g, u, 493, 19, "#fff9d2");
    }
    dread(g, Math.max(red * 0.75, phase === "echo" && shove < -0.62 ? 0.28 + 0.12 * Math.sin(t * 9) : 0));
    // padStart owns the first 0.3s fade (0.24 on this clock). Show one
    // set of pictures at a time. All four stay readable through each call.
    for (let i = 0; i < 4; i++) {
      const w = round.options[i];
      const press = flash === i ? Math.sin(glow / 0.48 * Math.PI) * 14 : 0;
      // Non-colour position cues stay put while the separate demo fades.
      const mark = flash === i && glow > 0 ? 24 : 19;
      oval(g, x(i) - 74, y(i) - 62, mark, mark, "#102341");
      text(g, ["●", "■", "▲", "◆"][i], x(i) - 74, y(i) - 62, mark * 1.55, "#ffffff");
      if (t < .24) continue;
      c.item(g, w, w.emoji ? "w2p" : "w2e", x(i), y(i) + press, 112, {
        box: stage.wide ? 118 : 152, hl: +(phase === "echo" && c.hintOn && i === seq[index]),
      });
      if (keyed) text(g, "↑←→↓"[i], x(i) + 84, y(i) - 76, 34, colors[i]);
    }
    g.restore();
  }
  onSurge(c, () => {
    lag = 0;
    ward = true;
    wardFlash = 0.56;
    replay();
  });
  return {
    draw,
    update,
    replay,
    down(p: Pt) {
      const far = (i: number) => Math.hypot(p.x - x(i), (p.y - y(i)) * 1.15);
      const i = [0, 1, 2, 3].sort((a, b) => far(a) - far(b))[0];
      if (far(i) <= 132) strike(i);
    },
    dir(d: Dir) {
      keyed = true;
      strike(dirs.indexOf(d));
    },
    solve() {
      if (phase === "echo" && !glow) strike(seq[index]);
    },
    preview(g: G, i: number, x: number, y: number, row: readonly number[]) {
      const word = round.options[i];
      c.item(g, word, word.emoji ? "w2p" : "w2e", x, y, word.emoji ? 88 : 51, rowCard(row, false, 115));
    },
    dbg: () => ({ seq, phase, index, spoken, layout: drums.flatMap((p) => [p.x, p.y]), lag, shove }),
  };
}
