// El Ahorcado Amable: a friend hangs from balloons above a crocodile. Pop the letters of the word to
// lift them; a letter that is not in the word costs a balloon and drops them toward the jaws.
import { decent } from "./decent";
import { art, fill, scene, squeeze, who } from "./paint";
import { rows as glass, shaped, stage } from "../stage";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { actor, line, oval, ring, runner, slab, type G } from "./field";
import { debris, dread, poly, sky, text } from "./art";
export const ahorcado: GameDef = {
  id: "ahorcado",
  mechanic: "hangman",
  name: { es: "El Ahorcado Amable", en: "Gentle Hangman" },
  icon: "🎈",
  theme: "water",
  goal: 8,
  howto: {
    es: "Escucha la palabra. Revienta los globos con sus letras y salva a tu amigo.",
    en: "Hear the word. Pop the balloons with its letters and save your friend.",
  },
  make: (c) => guided(c, "ahorcado", () => rescue(c)),
};
const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
const colors = ["#ff6b6b", "#ffa94d", "#ffd43b", "#69db7c", "#4dabf7", "#b197fc", "#f783ac"];
export function fold(k: string) {
  return k
    .toUpperCase()
    .normalize("NFC")
    .replace(/[ÁÉÍÓÚÜ]/g, (ch) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(ch)]);
}
export function shuffle<T>(list: T[]) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const LOOK = [
  { sky: ["#7cc8f2", "#cdeefa", "#5fb6e4"], sea: "#2c8fb5", hill: "#79b86a", croc: "#4f9a4a" },
  { sky: ["#ffb088", "#ffe3b0", "#f08f7c"], sea: "#b8586a", hill: "#a86a4c", croc: "#5b8f3c" },
  { sky: ["#8ea6b8", "#dbe4e4", "#7f97a8"], sea: "#3f6272", hill: "#5f7f68", croc: "#47805a" },
  { sky: ["#6a4a98", "#f0a0b0", "#59408a"], sea: "#43306f", hill: "#4e3a68", croc: "#7a5ab0" },
  { sky: ["#0c1636", "#2b3f74", "#0a122c"], sea: "#0f2148", hill: "#182444", croc: "#3f7a5a" },
];
const valleys = ["lagoon", "r28", "jungle", "r29", "snow", "r38", "cave", "sea", "night", "r39"];
const berths = ["platgrass", "platwood", "platgrass", "platstone", "platsnow", "platwood", "platstone", "platsteel", "platwood", "platbrass"];
const paint = ["ballred", "ballyellow", "ballgreen", "ballblue", "ballviolet"];
const guests = ["mujer", "hombre", "ayuda", "piedad", "fiel", "abuela"];
type Balloon = { k: string; hue: number; pop: number; bad: boolean };
export function rescue(c: GameCtx) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    zone = Math.min(4, Math.floor((level - 1) / 2)),
    look = LOOK[zone],
    bits = debris();
  let call: Round,
    answer = "",
    code = "",
    used = new Set<string>(),
    balloons: Balloon[] = [],
    warned = false,
    done = 0,
    wait = 0,
    complete = false,
    lift = 0.72,
    shownLift = 0.72,
    t = 0,
    pace = 0,
    cursor = 0,
    keyed = false,
    snap = 0,
    red = 0,
    shake = 0,
    calm = 0,
    nextPop = 0,
    streak = 0,
    cuts = 0,
    spare = false,
    flight = 0,
    dropped = false,
    landed = false,
    launchX = 0,
    precise = false,
    freeze = 0,
    gust = 0,
    nextGust = 3,
    letters: string[] = [],
    depth: CanvasGradient | undefined,
    depthHeight = 0,
    settling = 0;
  const flightTime = 4.6;
  const island = level === 5 ? "ice" : level === 10 ? "r-sailviolet" : level >= 6 ? "r-sailwhite" : "raft";
  let crow: { x: number; y: number; vx: number; vy: number; hit: number } | undefined,
    crowIn = 5;
  const flights: { k: string; x: number; y: number; to: number; age: number }[] = [];
  const boss = () => done === c.goal - 1;
  const shown = (i: number) => (!alphabet.includes(code[i]) && code.length > 1) || used.has(code[i]);
  function unfinished() {
    for (let i = 0; i < code.length; i++) if (!shown(i)) return i;
    return -1;
  }
  const columns = () => Math.max(5, Math.ceil(balloons.length / (stage.wide ? 2 : 3)));
  const rows = () => Math.ceil(balloons.length / columns());
  function begin() {
    used = new Set();
    complete = false;
    flights.length = 0;
    call = c.round(1, { speak: false });
    const w = call.target;
    answer = w.es.normalize("NFC").toUpperCase();
    code = fold(answer);
    letters = Array.from(answer);
    cuts = gust = flight = 0;
    nextGust = 2.4;
    dropped = landed = precise = false;
    c.setPrompt({ say: w.es, sub: "♫" });
    c.say(w.es);
    const need = [...new Set(Array.from(code).filter((k) => alphabet.includes(k)))],
      size = Math.max(level > 6 ? 15 : 10, Math.ceil((need.length + 3) / 5) * 5); // full rows
    // Likely letters make better decoys than Q, X or W.
    const extra = shuffle(Array.from("AEIOURSNTLCDMPBGVFH").filter((k) => !need.includes(k))).slice(0, size - need.length);
    balloons = decent(() => shuffle([...need, ...extra]), (l) => l.join("")).map((k, i) => ({ k, hue: (i * 3 + done) % 7, pop: 0, bad: false }));
    glass.now = [130, 985];
    warned = false;
    cursor = 0;
    pace = 0;
    lift = 0.74;
    // Even a punctuation-only card needs an intentional choice.
    if (!/[A-ZÑ]/.test(code)) {
      code = letters[0];
      balloons[0].k = code;
      letters.length = 1;
    }
  }
  begin();
  function spot(i: number): Pt {
    // Keep the same letters and their order when rotating. Drift within
    // the space left around each row instead of wrapping across an edge.
    const cols = columns(), row = Math.floor(i / cols), col = i % cols;
    const n = Math.min(cols, balloons.length - row * cols);
    const gap = Math.min(138, 694 / n);
    const home = 360 + (col - (n - 1) / 2) * gap;
    const sway = zone === 1 || zone === 4 ? Math.sin(t * (0.7 + level * 0.05) + row * Math.PI)
      : zone === 2 ? Math.sin(t * 1.5 + row) : zone === 3 ? Math.sin(t * 1.1 + row) : 0;
    const amp = Math.max(0, Math.min(stage.wide ? 22 : 20, 352 - (n - 1) * gap / 2 - (stage.wide ? 24 : 55)));
    // Keep paint, pointer hit tests and the keyboard cursor on one grid.
    const y = rows() === 2 ? 700 + row * 154 : 690 + row * 108;
    return { x: home + (level >= 6 ? 0.6 * sway + 0.4 * Math.sin(gust * Math.PI) : sway) * amp, y: y + Math.sin(t * 2 + i * 1.7) * (zone === 3 ? 8 : 4) };
  }
  // A lighthouse sweeps the night levels; letters outside the beam are dim.
  const beam = () => 360 + 330 * Math.sin(t * 0.9);
  // A full word frees the basket. Drop it when the two pennants line up.
  // Even a missed drop reaches the deck, but only a timed one saves a spare.
  const deckX = () => 372 + (level < 3 ? 0 : Math.sin(flight * 1.8 + done) * (level >= 8 ? 103 : 72));
  const sailX = () => 365 - 92 * Math.cos(flight * (level === 1 ? 1.45 : 2.1)) + (level >= 6 ? Math.sin(flight * 4) * 13 : 0);
  function basket(): Pt {
    if (!complete) return { x: 300 + Math.sin(t * 1.1) * 14, y: 435 - shownLift * 102 };
    if (!dropped) {
      const drift = Math.min(1, flight * 1.6);
      return { x: 300 + (sailX() - 300) * drift, y: 333 + 12 * Math.sin(4 * flight) };
    }
    const u = clamp((1.38 - wait) / 0.67, 0, 1);
    return { x: launchX + (deckX() - launchX) * u, y: 333 + u * u * 462 - Math.sin(Math.PI * u) * 29 };
  }
  const linedUp = (x: number) => Math.abs(x - deckX()) <= (level < 5 ? 87 : 67);
  function release(auto = false) {
    if (!complete || dropped || !wait || c.over) return;
    launchX = basket().x;
    precise = !auto && linedUp(launchX);
    dropped = true;
    wait = 1.38;
    c.sfx("flap", { vol: 0.55, pan: (launchX - 360) / 410 });
  }
  function resolve(win: boolean) {
    const w = call.target;
    c.answer(win, 360, 330, call.target, undefined, balloons.length);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    complete = win;
    wait = win ? flightTime : 2.2;
    crow = undefined;
    if (win) {
      if (!cuts && lift > 0.75) {
        c.extraCoins += 2;
        c.sfx("coins", { vol: 0.5 });
      }
      c.sfx("jump", { vol: 0.58 });
      done++;
      lift = 1;
      c.fx.burst(300, 300, "#fff7c1", 36);
      if (done >= c.goal) c.fx.confetti(c.W);
    } else {
      c.sfx("splash");
      snap = 1.2;
      red = 0.9;
      shake = 0.6;
      bits.add(300, 470, look.sea, 26, 1.4);
    }
  }
  function choose(i: number) {
    const b = balloons[i];
    if (wait || c.over || !b || b.pop) return;
    const p = spot(i);
    b.pop = 0.001;
    used.add(b.k);
    if (performance.now() >= nextPop) {
      c.sfx("pop", { vol: 0.52, pan: (p.x - 360) / 520 });
      nextPop = performance.now() + 132;
    }
    bits.add(p.x, p.y, colors[b.hue], 9, 0.9, 0.7);
    if (code.includes(b.k)) {
      streak++;
      lift = Math.min(cuts ? 0.58 : 1, lift + 0.17);
      Array.from(code).forEach((k, j) => k === b.k && flights.push({ k: answer[j], x: p.x, y: p.y, to: j, age: 0 }));
      if (streak % 3 === 0) {
        c.extraCoins++;
        c.fx.popup(460, 384, "✦ +1", "#ffe37a");
      }
      if (unfinished() < 0) resolve(true);
    } else {
      b.bad = true;
      streak = 0;
      if (spare) {
        spare = false;
        c.sfx("bubbles", { vol: 0.5 });
        bits.add(406, 278, "#7ddfff", 18);
      } else {
        // Lift buys time, never another guess. Two suspension lines per
        // passenger, with a single extra chance for a precision landing.
        cuts++;
        lift = cuts >= 2 ? 0 : Math.min(0.32, lift - 0.3);
      }
      snap = 0.5;
      red = 0.45;
      shake = 0.35;
      freeze = 0.056 * c.speed;
      if (lift > 0) c.sfx("wood", { vol: 0.64 });
      bits.add(basket().x, basket().y - 90, "#ff6b6b", 9);
      if (lift <= 0) resolve(false);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    dt *= c.speed;
    t += dt;
    pace -= dt;
    settling = Math.max(0, settling - dt);
    snap = Math.max(0, snap - dt);
    red = Math.max(0, red - dt);
    shake = Math.max(0, shake - dt);
    calm = Math.max(0, calm - dt);
    bits.update(dt);
    for (const b of balloons) if (b.pop) b.pop += dt;
    for (const f of flights) f.age += dt;
    shownLift += (Math.max(-0.12, lift) - shownLift) * Math.min(1, dt * 5);
    if (wait) {
      wait = Math.max(0, wait - dt);
      if (complete) {
        if (!dropped) {
          flight += dt;
          if (wait <= 1.38 || (level === 1 && flight > 2.65)) release(true);
        } else if (!landed && wait <= 0.71) {
          landed = true;
          freeze = 0.056 * c.speed;
          shake = 0.19;
          c.sfx(level === 5 ? "sleigh" : level >= 6 ? "stepwater" : "landwood", { vol: 0.65 });
          bits.add(deckX(), 816, "#fff7ce", 22, 1.3);
          if (precise) {
            c.extraCoins += 2;
            spare = true;
            c.sfx("sparkle", { vol: 0.5 });
            c.fx.burst(deckX(), 803, "#ffe078", 30);
          }
        }
      }
      if (!wait) {
        if (done >= c.goal) c.finish(c.progress >= c.goal);
        else {
          settling = 0.19;
          shownLift = -0.05;
          begin();
        }
      }
      return;
    }
    if (!warned && lift < 0.35) {
      warned = true;
      c.sfx("growl", { vol: 0.54 });
    }
    if (level >= 6 && used.size && calm <= 0) {
      gust = Math.max(0, gust - dt * 0.6);
      if ((nextGust -= dt) <= 0) {
        gust = 1;
        nextGust = 4.3;
        c.sfx("wind", { vol: 0.36 });
      }
    }
    if (calm <= 0 && used.size && t > 5) lift -= dt / ((40 - level * 1.7) * (boss() ? 0.7 : 1));
    if (zone >= 3 && calm <= 0 && used.size) {
      if (!crow && (crowIn -= dt) <= 0) {
        crowIn = 8 - level * 0.2;
        const s = Math.random() < 0.5 ? -1 : 1;
        c.sfx("flip", { vol: 0.56, pan: s * 0.65 });
        crow = { x: s < 0 ? -40 : 760, y: 210 + Math.random() * 60, vx: -s * 105, vy: 0, hit: 0 };
      }
      if (crow) {
        crow.x += crow.vx * dt;
        crow.y += crow.vy * dt;
        if (crow.hit) {
          crow.vy += 900 * dt;
          if (crow.y > 560) crow = undefined;
        } else if (Math.abs(crow.x - basket().x) < 26) {
          lift -= 0.2;
          red = 0.4;
          c.sfx("bad");
          bits.add(basket().x, basket().y - 90, "#ff6b6b", 9);
          crow.hit = 1;
          crow.vy = -160;
        }
      }
    }
    if (lift <= 0) {
      // A bat or a slow descent is a hazard, never a vocabulary error.
      c.hurt(300, 458);
      bits.add(300, 475, "#82dbff", 25, 1.3);
      snap = 1.1;
      shake = 0.45;
      red = 0.7;
      calm = 3;
      lift = 0.62;
      warned = false;
      crow = undefined;
      c.sfx("splash", { vol: 0.67 });
    }
  }
  function solve() {
    if (wait || pace > 0 || c.over) return;
    const i = balloons.findIndex((b) => !b.pop && code.includes(b.k));
    if (i >= 0) choose(i);
    pace = 0.8;
  }
  function friend(g: G) {
    const p = basket(),
      scare = lift < 0.35 && !complete,
      n = cuts && !complete ? 1 : clamp(Math.ceil(lift * 5), 2, 5);
    if (wait && !complete) return;
    if (spare && !wait) art(g, "r-buoy", p.x + 94, p.y - 43, 74);
    g.save();
    actor(g, p.x, p.y);
    for (let i = 0; i < n && !dropped; i++) {
      const x = p.x + (i - (n - 1) / 2) * 34,
        rise = stage.wide ? 118 : 151,
        y = Math.max(stage.wide ? 0 : 196, p.y - rise - (i % 2) * 24 + Math.sin(t * 2 + i) * 4);
      line(g, x, y + 24, p.x, p.y - 34, "#fff8", 2);
      if (!art(g, paint[(i * 2 + done) % 5], x, y, 54)) oval(g, x, y, 23, 28, colors[(i * 2 + done) % 7]);
    }
    for (const k of [-1, 1]) line(g, p.x + k * 27, p.y - 6, p.x + k * 5, p.y - 40, "#8a5a34", 3);
    // The other child stands in the basket: arms up for joy, or for help when the crocodile is near.
    runner(g, p.x, p.y + 20, 0, "ahorcado", { friend: true, size: stage.wide ? .82 : 1.24, pose: complete ? { view: "act", f: 10 } : scare ? { view: "act", f: 2 } : { view: "front", f: 1 } });
    if (art(g, "mkbasket", p.x, p.y + 5, stage.wide ? 76 : 94)) {
      g.restore();
      g.restore();
      return;
    }
    slab(g, p.x - 31, p.y - 6, 62, 32, "#a8703c", 8);
    for (let i = 0; i < 4; i++) line(g, p.x - 24 + i * 16, p.y - 2, p.x - 24 + i * 16, p.y + 22, "#7a4a24", 3);
    slab(g, p.x - 34, p.y - 9, 68, 9, "#c98f52", 4);
    g.restore();
    g.restore();
  }
  function crocodile(g: G) {
    const big = boss() ? 1.35 : 1,
      open = Math.max(snap > 0 ? Math.abs(Math.sin(snap * 12)) * 0.9 : 0, clamp(0.75 - shownLift, 0.12, 0.7)),
      x = 300 + Math.sin(t * 0.7) * 24,
      rise = (snap > 0.6 ? 46 : 0) + clamp(0.5 - shownLift, 0, 0.5) * 50;
    if (art(g, open > 0.36 ? "crocopen" : "crocshut", x + 10, 566 - rise * 0.7, (boss() ? 380 : 300) * (0.96 + open * 0.1), { flip: true, wide: true, at: 1 })) return;
    g.save();
    actor(g, x, 505);
    g.translate(x, 505 - rise);
    g.scale(big, big);
    for (const k of [1, -1]) {
      g.save();
      g.translate(-86, 0);
      g.rotate(k > 0 ? open * 0.22 : -open * 0.6);
      if (k > 0) {
        slab(g, 0, 0, 178, 26, look.croc, 12);
        for (let i = 0; i < 8; i++) poly(g, "#fff", 34 + i * 18, 2, 48 + i * 18, 2, 41 + i * 18, -12);
      } else {
        slab(g, 0, -30, 178, 30, look.croc, 13);
        for (let i = 0; i < 8; i++) poly(g, "#fff", 30 + i * 18, -2, 44 + i * 18, -2, 37 + i * 18, 13);
        for (const e of [34, 62]) {
          oval(g, e, -34, 15, 15, look.croc);
          oval(g, e, -36, 9, 9, "#fff7c8");
          oval(g, e + 2, -36, 3, 7, "#1a1420");
        }
        for (const e of [160, 170]) oval(g, e, -28, 4, 3, "#00000066");
      }
      g.restore();
    }
    for (let i = 0; i < 4; i++) poly(g, look.croc, -100 - i * 26, 6, -76 - i * 26, 6, -90 - i * 26, -20 + i * 4);
    g.restore();
    g.restore();
  }
  function draw(g: G) {
    g.save();
    if (shake > 0) g.translate(Math.sin(t * 71) * shake * 15, Math.cos(t * 83) * shake * 11);
    const painted = scene(g, valleys[level - 1]);
    if (!painted) sky(g, ...look.sky);
    if (painted && zone !== 4) for (let i = 0; i < 3; i++) art(g, "cloudy", ((i * 330 + t * (zone === 2 ? 60 : 12)) % 1000) - 140, 190 + i * 62, 84, { alpha: 0.8 });
    else if (zone === 4) for (let i = 0; i < 26; i++) oval(g, (i * 137) % 720, 120 + ((i * 71) % 300), 2, 2, "#ffffff99");
    else
      for (let i = 0; i < 4; i++) {
        const x = ((i * 230 + t * (zone === 2 ? 60 : 12)) % 880) - 80;
        for (const [a, b, r] of [
          [0, 0, 30],
          [32, 8, 24],
          [-32, 8, 22],
        ])
          oval(g, x + a, 170 + i * 46 + b, r * 1.3, r, "#ffffff66");
      }
    if (!painted) {
      poly(g, look.hill, -20, 520, -20, 330, 50, 312, 96, 340, 122, 520);
      poly(g, look.hill, 740, 520, 740, 300, 600, 318, 560, 350, 530, 520);
    }
    fill(g, berths[level - 1], 528, 300, 214, 84);
    if (level === 2 || level === 4) art(g, "r-buoy", 603, 516 + 11 * Math.sin(3 * t), 112);
    if (level === 5) for (let i = 0; i < 5; i++)
      art(g, "ice", ((i * 186 + 35 * t) % 930) - 85, 512 + 28 * Math.sin(t + i), 119);
    if (level >= 6 && gust > 0) art(g, "cloudy", 810 * (1 - gust) - 50, 371, 143, { alpha: 0.75 });
    if (level >= 8 && !complete) art(g, "r-whirlpool", 520 + 95 * Math.sin(t), 483, 190, { rot: 0.3 * Math.sin(t * 4) });
    if (zone === 4) {
      if (!art(g, "bastion", 657, 322, 128, { at: 1 })) slab(g, 640, 212, 34, 110, "#e9e3d2", 4);
      const x = beam();
      poly(g, "#fff3b022", 657, 214, x - 150, 1010, x + 150, 1010);
      oval(g, 657, 212, 15, 15, "#fff3b0");
    }
    // friends already saved wait on the cliff
    for (let i = 0; i < Math.min(done - (complete && !landed ? 1 : 0), 6); i++) {
      const x = 585 + (i % 3) * 38 - (i > 2 ? 14 : 0),
        y = 318 - (i > 2 ? 34 : 0) + (complete ? -Math.abs(Math.sin(t * 9 + i)) * 14 : 0);
      if (!who(g, guests[i], x, y, 78, t + i)) shaped(g, x, y, () => {
        slab(g, x - 9, y - 26, 18, 24, colors[(i + 4) % 7], 6);
        oval(g, x, y - 34, 10, 11, "#e8b48c");
      }, 1.3);
    }
    if (!complete) {
      crocodile(g);
      friend(g);
    }
    if (painted) {
      // The water in front of the crocodile: the letters stand on it.
      if (!depth || depthHeight !== g.canvas.height) {
        depthHeight = g.canvas.height;
        depth = g.createLinearGradient(0, 535, 0, 700);
        depth.addColorStop(0, look.sea + "00");
        depth.addColorStop(1, look.sea + "d0");
      }
      g.fillStyle = depth;
      g.fillRect(stage.l - 20, 535, stage.r - stage.l + 40, 520);
    } else {
    for (let j = 0; j < 12; j++) oval(g, j * 68 + Math.sin(t * 1.3 + j) * 10, 540 + Math.sin(t * 2 + j) * 5, 54, 26, look.sea);
    g.fillStyle = look.sea;
    g.fillRect(-20, 540, 760, 480);
    g.fillStyle = "#00000022";
    g.fillRect(-20, 620, 760, 400);
    }
    if (complete) {
      g.save();
      // Send the boat into the mist before the next field arrives.
      g.globalAlpha *= Math.min(1, wait / 0.35, 0.58 + (flightTime - wait) / 0.16);
      // Use the wave's painted width in glass units. Fixed board
      // spacing leaves floating islands of water when held sideways.
      const spacing = 208 / squeeze(g);
      for (let wx = stage.l - spacing + (t * 48) % spacing; wx <= stage.r + spacing; wx += spacing)
        art(g, "wave-front", wx, 918 + 6 * Math.sin(t * 3), 232, { wide: true });
      const x = deckX();
      if (level === 10 && done >= c.goal) {
        for (let i = 0; i < 4; i++) art(g, "r-sailwhite", (1050 + i * 237 - t * 74 % 1000) % 1000 - 135, 814 + 12 * Math.sin(t + i), 123);
      }
      art(g, island, x, 912, 209, { at: 1 });
      if (!dropped) {
        const p = basket(), aligned = linedUp(p.x);
        line(g, p.x, p.y + 36, p.x, 778, aligned ? "#92fff0" : "#ffffffa0", 4);
        art(g, "star", x, 763, aligned ? 88 : 57);
        if (aligned) {
          ring(g, x, 763, 56, "#fff7ae");
          const tip = 688 + 12 * Math.sin(flight * 6);
          for (const sign of [-1, 1]) line(g, x + sign * 24, tip - 24, x, tip, "#ffe37b", 9);
        }
      } else if (landed && precise) {
        const rise = 1 - wait / 0.71;
        art(g, "r-buoy", x + 92, 792 - 108 * rise, 76, { alpha: Math.min(1, wait * 6) });
      }
      friend(g);
      g.restore();
    }
    if (crow) {
      g.save();
      actor(g, crow.x, crow.y);
      const f = crow.hit ? 0 : Math.sin(t * 16) * 20,
        k = Math.sign(crow.vx);
      if (!art(g, "bat", crow.x, crow.y, 78 + f * 0.6, { rot: crow.hit ? 1.4 : 0 })) {
      for (const s of [-1, 1]) poly(g, "#1c1a2c", crow.x - 4, crow.y, crow.x + s * 46, crow.y - 16 - f, crow.x + s * 30, crow.y + 14);
      oval(g, crow.x, crow.y, 22, 15, "#2b2840");
      oval(g, crow.x + k * 19, crow.y - 9, 12, 11, "#2b2840");
      poly(g, "#ffb13d", crow.x + k * 28, crow.y - 14, crow.x + k * 46, crow.y - 7, crow.x + k * 28, crow.y - 3);
      oval(g, crow.x + k * 21, crow.y - 11, 3.4, 3.4, "#fff");
      }
      g.restore();
      g.restore();
      if (!crow.hit) ring(g, crow.x, crow.y, 46 + Math.sin(t * 10) * 4, "#ff6a4a");
    }
    g.restore();
    // Keep the picture, spelling and answer targets still during impacts.
    g.save();
    // the picture hangs from the cliff
    const w = call.target;
    g.save();
    g.translate(stage.wide ? 128 : 86, 284);
    const big = stage.wide ? 1.7 : 1; // sideways the cliff has room for a picture one can make out (F-77)
    g.scale(big / Math.max(1, squeeze(g)), big);
    g.translate(-128, -284);
    line(g, 128, 226, 128, 180, "#6b452b", 6);
    slab(g, 58, 214, 140, 140, "#6b452b", 18);
    slab(g, 65, 221, 126, 126, "#fff6dc", 14);
    c.item(g, w, w.emoji ? "w2p" : "w2e", 128, 284, 108, { box: 121 });
    g.restore();
    // word
    const wordY = stage.wide ? 558 : 574;
    const word = letters,
      cell = Math.min(72, 690 / word.length),
      left = 360 - (cell * (word.length - 1)) / 2;
    word.forEach((k, i) => {
      if (k === " ") return;
      const flying = flights.find((f) => f.to === i && f.age < 0.4),
        open = (shown(i) && !flying) || (wait > 0 && !complete),
        x = left + i * cell;
      slab(g, x - cell * 0.45, wordY - 34, cell * 0.9, 74, "#00000055", 12);
      slab(g, x - cell * 0.45, wordY - 38, cell * 0.9, 72, open ? (wait && !complete ? "#c0504a" : "#2fae7c") : "#fff6dc", 12);
      if (open) text(g, k, x, wordY - (complete ? Math.abs(Math.sin(t * 8 + i)) * 12 : 0), cell * 0.66, "#fff");
      else if (c.hintOn && unfinished() === i) text(g, k, x, wordY, cell * 0.6, "#e8a63f", "#fff6dc");
      else line(g, x - cell * 0.22, wordY + 18, x + cell * 0.22, wordY + 18, "#c9b88a", 5);
    });
    for (const f of flights)
      if (f.age < 0.4) {
        const q = f.age / 0.4;
        text(g, f.k, f.x + (left + f.to * cell - f.x) * q, f.y + (wordY - f.y) * q - Math.sin(q * Math.PI) * 60, 58, "#ffe37a");
      }
    bits.draw(g);
    // New letters are legible immediately and settle to full brightness.
    g.save();
    g.globalAlpha *= 1 - settling * 1.65;
    balloons.forEach((b, i) => {
      if (b.pop || wait) return;
      const p = spot(i),
        dim = zone === 4 && Math.abs(p.x - beam()) > 170 && !wait;
      line(g, p.x, p.y + 56, p.x + Math.sin(t * 3 + i) * 8, p.y + 84, "#ffffff88", 3);
      shaped(g, p.x, p.y, () => {
      const ball = art(g, paint[b.hue % 5], p.x, p.y, stage.wide ? 144 : Math.min(108, 700 / columns()), { alpha: dim ? 0.58 : 1 });
      if (!ball) oval(g, p.x + 3, p.y + 6, 55, 58, "#00000033");
      if (!ball) oval(g, p.x, p.y, 54, 57, dim ? "#33406a" : colors[b.hue]);
      poly(g, dim ? "#33406a" : ["#c43a30", "#e0a322", "#35a03a", "#58a8e0", "#7d43c0"][b.hue % 5], p.x - 9, p.y + 68, p.x + 9, p.y + 68, p.x, p.y + 54);
      if (!dim && !ball) oval(g, p.x - 18, p.y - 24, 13, 17, "#ffffff77");
      text(g, b.k, p.x, p.y + 3, 54, dim ? "#e4edff" : "#ffffff", dim ? "#1b2447" : "#3a2030");
      }, 1.08);
      if (keyed && i === cursor) ring(g, p.x, p.y, 66, "#ffffff");
    });
    g.restore();
    dread(g, Math.max(red * 0.8, !wait && lift < 0.3 ? 0.3 + 0.12 * Math.sin(t * 9) : 0));
    g.restore();
  }
  function step(d: Dir) {
    keyed = true;
    const n = balloons.length, cols = columns();
    if (d === "left" || d === "right") cursor = (cursor + (d === "right" ? 1 : n - 1)) % n;
    else {
      const j = cursor + (d === "down" ? cols : -cols);
      if (j >= 0 && j < n) cursor = j;
    }
  }
  onSurge(c, () => {
    calm = 12;
    lift = 1;
  });
  return {
    update,
    draw,
    solve,
    dir: step,
    act() {
      keyed = true;
      if (complete) release();
      else choose(cursor);
    },
    down(p: Pt) {
      keyed = false;
      if (complete) {
        if (p.y < 560 || Math.abs(p.x - deckX()) < 110) release();
        return;
      }
      if (crow && !crow.hit && Math.hypot(crow.x - p.x, crow.y - p.y) < 80) {
        crow.hit = 1;
        crow.vy = -240;
        c.extraCoins++;
        c.fx.popup(crow.x, crow.y - 30, "✦ +1", "#ffe37a");
        c.sfx("coin");
        return;
      }
      let best = -1,
        d = 74;
      balloons.forEach((_, i) => {
        const q = spot(i),
          e = Math.hypot(q.x - p.x, (q.y - p.y) * (stage.wide ? 0.48 : 1));
        if (e < d) {
          d = e;
          best = i;
        }
      });
      // A second touch on a burst balloon must not jump to another row.
      if (best >= 0 && !balloons[best].pop) choose(best);
    },
    replay() {
      if (!wait) c.say(call.target.es);
    },
    typed(e: KeyboardEvent) {
      if (c.over || e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.key.length !== 1) return;
      const i = balloons.findIndex((b) => !b.pop && b.k === fold(e.key));
      if (i < 0) return;
      choose(i);
      e.preventDefault();
      e.stopPropagation();
    },
    dbg: () => ({
      keys: balloons.map((b) => b.k),
      popped: balloons.map((b) => !!b.pop),
      spots: balloons.map((_, i) => spot(i)),
      code,
      cols: columns(),
      cursor,
      pace,
      lift,
      cuts, spare, landed, dropped, precise,
      used: [...used],
      done,
      wait,
      complete,
    }),
  };
}
