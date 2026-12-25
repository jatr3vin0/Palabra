// Simón Dice: an echo duel. The ogre blocks the bridge; repeat the called words on the drums and every
// right beat blasts them backwards. While you hesitate they drum you toward your own edge.
import { across, more, stage } from "../stage";
import { drawArt } from "../art";
import { fill, floor, hasArt, scene, who } from "./paint";
import { padStart } from "./padStart";
import { onSurge } from "./surge";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { actor, line, oval, ring, runner, slab, type G } from "./field";
import { debris, dread, poly, sky, text } from "./art";
import { clamp, shuffle } from "../draw";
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
  let places = [0, 1, 2, 3],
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
    heard = 0; // seconds since this list began
  const drums = homes.map((p) => ({ ...p, vx: 0, vy: 0 }));
  const x = (i: number) => drums[i].x,
    y = (i: number) => drums[i].y;
  const covered = () => zone >= 3 && phase === "listen" && list > 0 && heard > 1.3; // a look first, then the covers go on
  function settle(dt: number) {
    const orbit = zone === 2 || zone === 4;
    if (orbit && phase === "echo") turn += dt * (0.22 + c.level * 0.02);
    for (let i = 0; i < 4; i++) {
      const p = homes[places[i]];
      let X = p.x,
        Y = p.y;
      if (orbit) {
        const a = Math.atan2((p.y - 705) / 113, (p.x - 360) / 170) + turn;
        X = 360 + Math.cos(a) * 232;
        Y = 712 + Math.sin(a) * 128;
      }
      // A soft spring: they start slowly, slide and stop, so the eye can follow who goes where.
      const d = drums[i], h = Math.min(dt, 0.034);
      d.vx += (90 * (X - d.x) - 19 * d.vx) * h;
      d.vy += (90 * (Y - d.y) - 19 * d.vy) * h;
      d.x += d.vx * h;
      d.y += d.vy * h;
    }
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
    const lead = round.options.indexOf(round.target);
    const other = shuffle([0, 1, 2, 3].filter((i) => i !== lead));
    // Only the round's own word may be new. Every other word in the list has been met before; with too few of them the list stays short.
    const known = other.filter((i) => stageOf(round.options[i].id) > 0);
    const usable = [lead, ...known];
    const want = known.length ? length : 1;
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
    clock = 0.2;
    phase = "listen";
    spoken = index;
    c.setPrompt({ say: "", sub: "🔊" });
  }
  let spoken = 0,
    grace = 0;
  begin();
  const early: number[] = [];
  function strike(i: number) {
    if (phase === "listen" && i >= 0 && early.length < seq.length - index) {
      early.push(i);
      c.sfx("tick");
      c.fx.burst(x(i), y(i), "#8bfff6", 12);
      return;
    }
    if (phase !== "echo" || c.over || i < 0) return;
    const word = round.options[seq[index]];
    const ok = round.options[i] === word;
    c.answer(ok, x(i), y(i), word);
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
      lag = Math.max(0, lag - 0.14);
      waves.push({ x: x(i), y: y(i), age: 0, color: colors[i] });
      c.sfx("jump");
    } else {
      lag += 0.4;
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
      clock = 0.85;
      for (let k = 0; k < 4; k++) waves.push({ x: x(k), y: y(k), age: -0.08 * k, color: colors[k] });
      if (c.progress >= c.goal) {
        clock = 2.6;
        fall = 0.001;
        c.fx.confetti(c.W);
        c.sfx("win");
      }
    }
  }
  function update(dt: number) {
    if (c.over) return;
    glow = Math.max(0, glow - dt);
    t += dt;
    heard = phase === "listen" ? heard + dt : 0;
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
        recoil = 0.45;
        shake = Math.max(shake, 0.16);
        bits.add(ogreX() - 30, 330, w.color, 8);
      }
      if ((w.age += dt) > 0.5) waves.splice(k, 1);
    }
    const goal = clamp(-0.1 + (0.95 * c.progress) / c.goal - lag, -1.2, 0.86);
    shove += (goal - shove) * Math.min(1, dt * 5);
    if (phase === "echo") {
      // The ogre keeps drumming while you think.
      if (!grace) lag += (dt * c.calm) / Math.max(13, 25 - c.level);
      else grace = Math.max(0, grace - dt);
      if ((beat += dt) > 0.7) {
        beat = 0;
        boom = Math.max(boom, 0.28);
      }
      if (goal <= -1) {
        lag -= 0.75;
        red = 0.9;
        shake = 0.6;
        c.hurt(120, 380);
        if (c.over) return;
      }
      if (!glow && early.length) strike(early.shift()!);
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
      clock = Math.max(1.18, 0.84 + word.es.length * 0.068);
    } else {
      phase = "echo";
      grace = 1.2;
      if (zone === 1 || zone >= 3) {
        const from = places.slice();
        do places = shuffle([0, 1, 2, 3]);
        while (places.every((p, i) => p === from[i]));
        c.sfx("flip");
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
    const beat = Math.floor(t * 5) % 2, pose = fall ? (fall < 0.45 ? 10 : 11) : recoil > 0 ? 9 : red > 0 ? 7 : boom > 0 ? (boom > 0.35 ? 4 : 5) : c.progress > c.goal * 0.7 ? 6 : phase === "listen" ? 2 + beat : 1;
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
    const painted = scene(g, "g10", zone, { bottom: 560 });
    if (!painted) {
    sky(g, ...look.sky);
    if (zone === 4) for (let i = 0; i < more(30); i++) oval(g, across(i * 137), 120 + ((i * 71) % 300), 2, 2, "#ffffff99");
    else oval(g, 560, 220, 48, 48, "#fff7d8aa");
    poly(g, look.far, -20, 470, 80, 300, 170, 400, 300, 270, 430, 410, 560, 290, 740, 440, 740, 560, -20, 560);
    }
    // the bridge deck between two cliffs, with a drop at both ends
    poly(g, "#00000040", 40, 430, 680, 430, 640, 500, 80, 500);
    if (hasArt("ram")) for (let i = 0; i < 12; i++) fill(g, "log", 36 + i * 54, 414, 56, 34);
    else {
      slab(g, 36, 418, 648, 26, look.deck, 6);
      for (let i = 0; i < 13; i++) line(g, 60 + i * 50, 420, 60 + i * 50, 442, "#00000044", 4);
    }
    for (const k of [58, 662]) {
      line(g, k, 418, k, 120, "#00000055", 6);
      for (let i = 0; i < 4; i++) poly(g, "#ff4a3a", k - 14 + i * 9, 446, k - 6 + i * 9, 446, k - 10 + i * 9, 462);
    }
    // ogre's boom ring
    if (boom > 0 && !fall) for (let i = 0; i < 3; i++) ring(g, ogreX() - 95 - (0.7 - boom) * 150 - i * 20, 354, 24 + i * 15, "#ff6a4a88");
    ogre(g);
    g.save();
    const lean = red > 0 ? -0.25 : 0;
    g.translate(heroX(), 420);
    g.rotate(lean);
    g.scale(1.25, 1.25);
    runner(g, 0, 0, fall ? t : phase === "echo" ? t * 0.35 : t * 0.15, "#18bbb6");
    g.restore();
    // drums
    if (!floor(g, "wood", stage.l, 470, stage.r - stage.l, stage.b - 470, { size: 420, mood: zone, dim: 0.35 })) slab(g, -20, 470, 760, 560, "#160f22cc", 0);
    line(g, -20, 472, 740, 472, "#ffd86a", 5);
    const said = phase === "listen" && spoken > 0 && clock > 0.2 ? seq[spoken - 1] : -1;
    [0, 1, 2, 3]
      .sort((a, b) => y(a) - y(b))
      .forEach((i) => {
        const w = round.options[i],
          active = flash === i && glow > 0,
          rim = active && failed ? "#ff4066" : colors[i],
          press = active ? Math.sin((glow / 0.48) * Math.PI) * 14 : 0,
          X = x(i),
          Y = y(i) + press;
        g.save();
        actor(g, X, Y);
        oval(g, X, Y + 40, 124, 104, "#00000066");
        if (drawArt(g, "drumtop", X, Y + 6, 262)) {
          g.lineWidth = active ? 16 : 9; g.strokeStyle = rim; g.beginPath(); g.ellipse(X, Y + 5, 103, 103, 0, 0, 6.29); g.stroke();
          if (active) { g.globalAlpha = 0.6; oval(g, X, Y + 5, 100, 100, "#ffffff"); g.globalAlpha = 1; }
        } else {
          oval(g, X, Y + 26, 120, 100, "#7a2f2a");
          for (let k = 0; k < 7; k++) line(g, X - 100 + k * 33, Y + 56 - Math.abs(k - 3) * 9, X - 90 + k * 30, Y + 108 - Math.abs(k - 3) * 12, "#ffd86a", 4);
          oval(g, X, Y, 122, 102, rim);
          oval(g, X, Y, 108, 89, active ? "#ffffff" : "#fff1d2");
        }
        g.restore();
        g.restore();
        if (covered()) text(g, "?", X, Y + 2, 96, rim);
        else c.item(g, w, w.emoji ? "w2p" : "w2e", X, Y, w.emoji ? 116 : 74, { hl: +(phase === "echo" && c.hintOn && i === seq[index]) });
        if (keyed) text(g, "↑←→↓"[i], X + 84, Y - 76, 34, rim);
        // The first list of the first level shows which drum was named. After that only the voice does.
        if (said === i && c.level === 1 && list === 0) ring(g, X, Y, 132 + Math.sin(t * 12) * 5, "#ffffff");
        if (active) ring(g, X, Y, 118 + 60 * (0.48 - glow), rim);
      });
    for (const w of waves) {
      if (w.age < 0) continue;
      const f = Math.min(1, w.age / 0.34),
        X = w.x + (ogreX() - 30 - w.x) * f,
        Y = w.y + (330 - w.y) * f - Math.sin(f * Math.PI) * 60;
      for (let i = 0; i < 3; i++) ring(g, X, Y, 16 + i * 15 + f * 18, w.color);
      text(g, "♪", X, Y, 46, "#ffffff");
    }
    bits.draw(g);
    // beats of this list
    for (let j = 0; j < seq.length; j++) {
      const u = 360 + (j - (seq.length - 1) / 2) * 46,
        on = j < index,
        heard = phase === "listen" && j < spoken;
      oval(g, u, 500, 16, 14, "#00000077");
      oval(g, u, 500, on || heard ? 14 : 9, on || heard ? 12 : 8, on ? "#48ebba" : heard ? "#ffce74" : "#8a86a8");
    }
    if (phase === "echo" && list === 0 && !index && !keyed) {
      const i = c.level === 1 ? seq[0] : -1;
      if (i >= 0) text(g, "👆", x(i) + 50, y(i) + 78 + Math.sin(c.t * 6) * 9, 60);
    }
    dread(g, Math.max(red * 0.75, phase === "echo" && shove < -0.62 ? 0.28 + 0.12 * Math.sin(t * 9) : 0));
    g.restore();
  }
  onSurge(c, () => {
    lag = 0;
    grace = 12;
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
    preview(g: G, i: number, x: number, y: number) {
      const word = round.options[i];
      c.item(g, word, word.emoji ? "w2p" : "w2e", x, y, word.emoji ? 88 : 51);
    },
    dbg: () => ({ seq, phase, index, spoken, layout: drums.flatMap((p) => [p.x, p.y]), lag, shove }),
  };
}
