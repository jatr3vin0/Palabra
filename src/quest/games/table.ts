// Mesa de estrellas: pinball against the dragon. The ball rolls down a flipper and the aim ring walks
// from tunnel to tunnel; flip while it is on the named one and the shot goes up the tube into the dragon.
import { art, fill, scene } from "./paint";
import { navigate, reading, chosen } from "./listening";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { actor, line, oval, ring, slab, type G } from "./field";
import { debris, dread, poly, sky, text } from "./art";
export const flipper: GameDef = {
  id: "flipper",
  mechanic: "bumper-table",
  name: { es: "Mesa de estrellas", en: "Star Table" },
  icon: "🎱",
  theme: "night",
  goal: 8,
  howto: {
    es: "Toca a la izquierda o a la derecha. Lanza la bola al túnel correcto.",
    en: "Tap left or right to flip. Shoot the ball into the right tunnel.",
  },
  make: (c) => guided(c, "flipper", () => table(c)),
};
type Mode = "ready" | "fly" | "roll" | "shot" | "tube" | "lost" | "won";
const LOOK = [
  { sky: ["#1b2a5c", "#2d3f86", "#16204a"], rail: "#f2c14e", glow: "#7fd0ff", hide: "#c8463c", belly: "#f3b25a" },
  { sky: ["#3a1c5c", "#6b2f7a", "#2a1446"], rail: "#ff9ec4", glow: "#ffb0f0", hide: "#3f8f5a", belly: "#cfe07a" },
  { sky: ["#0f3d44", "#1f6e6a", "#0a2a33"], rail: "#8ff0d0", glow: "#9dfff0", hide: "#3f6fc0", belly: "#a9dcff" },
  { sky: ["#4a1a1a", "#8a3a22", "#2c0f14"], rail: "#ffd06a", glow: "#ffb060", hide: "#5a3a9a", belly: "#d9b0ff" },
  { sky: ["#080a18", "#1d1c3c", "#05060f"], rail: "#c9d4ff", glow: "#a9b8ff", hide: "#2e2b45", belly: "#ff5a3a" },
];
const gy = 452, // tunnel mouths
  px = [172, 548],
  py = 806,
  arm = 152,
  R = 17,
  // How far down the flipper the ball is when each tunnel lines up. Early shots cross the table.
  spots = [0.3, 0.57, 0.84];
// The same positions drive rebounds and their painted caps.
const tables = [
  ["castle", "bumper", "cowbell", [190,612, 530,612]],
  ["meadow", "sunflower", "block", [135,652, 360,590, 585,652]],
  ["snow", "icerock", "glass", [185,588, 275,664, 445,664, 535,588]],
  ["mine", "crystal", "glock", [125,632, 272,586, 448,586, 595,632]],
  ["deep", "r-seashell", "bubbles", [120,660, 360,614, 600,660]],
  ["ruins", "pbbell", "cowbell", [145,610, 250,660, 470,660, 575,610]],
  ["volcano", "redrock", "metal", [140,672, 264,614, 456,614, 580,672]],
  ["palace", "gemorange", "harp", [120,610, 360,662, 600,610]],
  ["planet", "spaceshield", "zap", [124,650, 274,609, 446,609, 596,650]],
  ["space", "r-manastar", "sleigh", [120,614, 228,678, 360,610, 492,678, 600,614]],
] as const;
export function table(c: GameCtx) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    zone = Math.min(4, Math.floor((level - 1) / 2)),
    [land, cap, chime, pins] = tables[Math.min(9, level - 1)],
    look = LOOK[zone],
    bits = debris();
  const fullLives = c.lives;
  let repairs = 0, heart = 0;
  let mode: Mode = "ready",
    modeT = 0,
    t = 0,
    side = 0,
    u = 0,
    shot = -1,
    from: Pt = { x: 360, y: 700 },
    to: Pt = { x: 360, y: gy },
    siege = false, shift = 0, lastHit = -1, repeats = 0,
    hold = 0, freeze = 0, rescue = 0, armed = false, banked = false,
    hp = 3,
    red = 0,
    shake = 0,
    hurtT = 0, // dragon flinch
    fireT = 0, // dragon breath
    slow = 0,
    net = level < 4 ? 1 : 0, // beginners get one ball back
    flips = 0,
    chain = 0,
    ember = 5,
    burn = [0, 0];
  const b = { x: 360, y: 720, vx: 0, vy: 0, spin: 0 },
    bats = [
      { a: 0.42, up: 0 },
      { a: 0.42, up: 0 },
    ],
    pops = Array.from({length:pins.length/2}, (_,i) => ({
      x:pins[2*i], y:pins[2*i+1], hit:0, lit:false,
    })),
    trail: Pt[] = [],
    coins: (Pt & { got: number })[] = [],
    embers: (Pt & { i: number })[] = [];
  let calledAt = 0, missedSweeps = 0, suggestTap = false;
  let call: Round | undefined, gone: { i: number; age: number; ok: boolean } | undefined;
  const pace = () => (0.176 + level * 0.006) * (slow > 0 ? 0.72 : 1);
  function gate(i: number, when = t): Pt {
    const slide = level >= 3 ? Math.sin(when * 1.1 + i * 2) * 22 : 0;
    const lift = level === 2 || level === 4 ? (i === 1 ? 0 : -45)
      : level === 6 ? -22 + Math.cos(when * 1.6 + i * 2) * 22
      : level >= 7 ? -26 + Math.cos(when * 1.7 + i * 2.1) * 26 : 0;
    return { x: 128 + i * 232 + slide, y: gy + lift };
  }
  function dragonX(when=t) {
    return siege ? 360 + Math.sin(when * 1.4) * 123 : 360;
  }
  // From level 5 the dragon's tail sweeps across the tunnels and knocks a shot away.
  const tail = (when = t) => 360 + 430 * Math.sin(when * (0.75 + level * 0.03));
  const swept = (x: number, when = t) => zone >= 2 && !banked && Math.abs(tail(when) - x) < 58;
  const seat = (s: number, v: number, a = bats[s].a): Pt => {
    const k = s ? -1 : 1;
    return { x: px[s] + k * Math.cos(a) * arm * v, y: py + Math.sin(a) * arm * v - 32 };
  };
  /** Which tunnel a flip would reach right now, or -1 for a safe shot between them. */
  function lock(v = u, s = side) {
    if (gone) return -1;
    if (!call) return -1;
    for (let i = 0; i < 3; i++) if (Math.abs(v - spots[s ? i : 2 - i]) < 0.095) return i;
    return -1;
  }
  const recent = new Map<string, number>();
  function cue(key: Parameters<GameCtx["sfx"]>[0], x: number, vol = 0.46, pitch = 0) {
    const now = performance.now();
    if (now - (recent.get(key) ?? -Infinity) < 140) return;
    recent.set(key, now);
    c.sfx(key, { vol, pitch, pan: clamp((x - 360) / 370, -1, 1) });
  }
  function next() {
    if (c.progress >= c.goal) return;
    if (!siege && c.goal - c.progress <= 3) {
      siege = true;
      shake = 0.45;
      cue("growl", 360, 0.76);
    }
    call = c.round(3);
    calledAt = t;
    missedSweeps = 0;
    // Change the physical feed after two successes from one tunnel, even
    // across misses. Keep the engine's options and their order untouched.
    shift = !call.sides && repeats >= 2 && call.options.indexOf(call.target) === lastHit ? 1 + Math.floor(Math.random()*2) : 0;
    hold = level <= 2 ? 2.35 : 1.8;
    armed = false;
    banked = false;
  }
  const slot = (i:number) => (i + shift) % 3;
  const wordAt = (i:number) => call?.options[(i + 3 - shift) % 3];
  next();
  function go(m: Mode) {
    mode = m;
    modeT = 0;
  }
  function launch() {
    if (mode !== "ready") return;
    go("fly");
    b.x = 360;
    b.y = 720;
    b.vx = (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 160);
    b.vy = -930;
    c.sfx("jump");
  }
  function flip(i: number) {
    if (mode === "ready") return launch();
    if (mode === "roll" && i === side && !gone && burn[i] <= 0) armed = true;
    if (burn[i] > 0) {
      cue("sizzle", px[i]);
      return;
    }
    bats[i].up = 0.15;
    if (mode === "roll" && side === i && !gone) {
      from = seat(i, u);
      shot = lock();
      const aim = (i ? -1 : 1) * (0.57 - u);
      to = shot >= 0 ? { ...gate(shot, t + 0.26) } : { x: clamp(360 + aim * 860, 60, 660), y: gy + 130 };
      flips++;
      go("shot");
      cue("flip", px[i], 0.64);
    } else cue("switch", px[i]);
  }
  // A picture tap reserves a physical shot. Wait for its own timing window.
  // If the tail blocks it, bank a neutral return and try on the next roll.
  function reserve(word: Round["target"]) {
    if (!call || gone) return;
    const index = call.options.indexOf(word);
    if (index < 0) return;
    const i = slot(index);
    armed = true;
    hold = 0;
    if (mode === "ready") return launch();
    if (mode !== "roll" || burn[side] > 0) return;
    const aligned = lock();
    if ((aligned === i && !swept(gate(i, t + 0.26).x, t + 0.26)) || (aligned < 0 && u > 0.95)) flip(side);
  }
  navigate(c, reserve, reserve);
  function rebound(x: number, y: number) {
    b.x = clamp(x, 60, 660);
    b.y = y;
    b.vx = (Math.random() - 0.5) * 420;
    b.vy = 170;
    go("fly");
  }
  function lightPin(p: typeof pops[number]) {
    if (p.lit) return;
    p.lit = true;
    c.fx.burst(p.x, p.y, look.glow, 9);
    if (!pops.every(pin => pin.lit)) return;
    net = Math.min(2, net + 1);
    rescue = 0.85;
    burn[0] = burn[1] = 0;
    cue("power", 360, 0.62);
    for (const pin of pops) pin.lit = false;
  }
  function arrive() {
    const i = shot;
    shot = -1;
    if (i < 0) {
      missedSweeps++;
      banked = true;
      cue("rim", to.x);
      return rebound(to.x, to.y);
    }
    if (swept(to.x)) {
      missedSweeps++;
      cue("whip", to.x);
      c.fx.burst(to.x, to.y + 40, look.hide, 18);
      shake = 0.2;
      return rebound(to.x, to.y + 50);
    }
    if (!call || gone) return rebound(to.x, to.y + 50);
    const ok = wordAt(i) === call.target;
    // A late manual flip may reach the wrong tunnel before a second
    // sweep is possible. Offer the direct control on the next call.
    suggestTap = !ok && !chosen(c);
    // This flip is spent. After every third answer free play delays
    // next(), so carrying the old input would drain an untouched ball.
    armed = false;
    gone = { i, age: 0, ok };
    c.answer(ok, to.x, to.y);
    if (ok) {
      repeats = lastHit === i ? repeats + 1 : 1;
      lastHit = i;
      chain++;
      // Route the tunnel's current to the nearest dark cap on that side.
      let nearest: typeof pops[number] | undefined;
      for (const p of pops)
        if (!p.lit && (!nearest || Math.abs(p.x - to.x) < Math.abs(nearest.x - to.x))) nearest = p;
      if (nearest) {
        nearest.hit = 0.25;
        cue(chime, nearest.x, 0.38, (nearest.x - 360) / 55);
        lightPin(nearest);
      }
      // Three consecutive bell strikes refill a lost heart twice per table.
      if (chain === 3 && repairs < 2 && c.lives < fullLives) {
        c.lives++;
        repairs++;
        heart = 1.3;
      }
      go("tube");
      from = { ...to };
      for (let k = 0; k < Math.min(8, 3 + chain) && coins.length < 16; k++) coins.push({ x: 150 + Math.random() * 420, y: 590 + Math.random() * 92, got: 0 });
    } else {
      chain = 0;
      fireT = 1.1;
      red = 0.9;
      shake = 0.5;
      bits.add(to.x, to.y, "#ff7a2a", 20);
      rebound(to.x, 580);
      b.vy = 330;
    }
  }
  function fly(dt: number) {
    const n = Math.ceil(dt * 240);
    for (let k = 0; k < n; k++) {
      const d = dt / n;
      b.vy = Math.min(760, b.vy + 860 * d);
      b.x += b.vx * d;
      b.y += b.vy * d;
      if (b.x < 46 || b.x > 674) {
        b.x = clamp(b.x, 46, 674);
        b.vx *= -0.85;
        cue("metalsmall", b.x, 0.32);
      }
      // Unaimed bounces belong below the picture rail. Only a locked shot
      // can enter a tunnel. Break a repeating orbit with the return chute.
      if (b.y < 560 && b.vy < 0) { b.y = 560; b.vy *= -0.4; }
      if (modeT > 1.65) { b.vy = 450; b.y = Math.max(b.y, 687); }
      for (const p of pops) {
        const dx = b.x - p.x,
          dy = b.y - p.y,
          q = Math.hypot(dx, dy) || 1;
        if (modeT <= 1.65 && q < 34 + R) {
          b.x = p.x + (dx / q) * (35 + R);
          b.y = p.y + (dy / q) * (35 + R);
          const v = Math.min(560, 330 + Math.hypot(b.vx, b.vy) * 0.3) * (p.hit > 0 ? 0.6 : 1);
          b.vx = (dx / q) * v + (Math.random() - 0.5) * 60;
          b.vy = (dy / q) * v;
          // A pin near the top rail must not trap the ball against the rail.
          if (b.y < 560) {
            const sign = dx >= 0 ? 1 : -1;
            b.x = p.x + sign * 53;
            b.y = 560;
            b.vx = sign * 250;
            b.vy = 105;
          }
          if (p.hit > 0) continue; // A compressed cap rebounds silently until reset.
          p.hit = 0.25;
          cue(chime, p.x, 0.42, (p.x - 360) / 55);
          lightPin(p);
          c.fx.burst(b.x, b.y, look.glow, 7);
        }
      }
      for (const m of coins)
        if (!m.got && Math.hypot(m.x - b.x, m.y - b.y) < 40) {
          m.got = 0.01;
          c.extraCoins++;
          cue("coin", m.x);
        }
      // Two slopes lead every falling ball onto a flipper. Only letting it roll off loses it.
      if (b.y > 706 && b.vy > 0) {
        side = b.x < 360 ? 0 : 1;
        u = clamp(((side ? px[1] - b.x : b.x - px[0]) / arm) * 0.35, -0.12, 0.16);
        go("roll");
        cue("rim", b.x, 0.4);
        return;
      }
    }
  }
  function update(dt: number) {
    if (c.over) return;
    reading(c, 0);
    if (freeze > 0) { freeze -= dt; return; }
    dt *= c.speed;
    if (heart > 0) {
      if (heart > 0.65 && heart-dt <= 0.65) cue("harp",360,0.55);
      heart = Math.max(0,heart-dt);
    }
    rescue = Math.max(0, rescue - dt);
    t += dt;
    modeT += dt;
    red = Math.max(0, red - dt);
    shake = Math.max(0, shake - dt);
    hurtT = Math.max(0, hurtT - dt);
    fireT = Math.max(0, fireT - dt);
    slow = Math.max(0, slow - dt);
    bits.update(dt);
    for (const p of pops) p.hit = Math.max(0, p.hit - dt);
    for (let i = coins.length - 1; i >= 0; i--) if (coins[i].got && (coins[i].got += dt) > 0.4) coins.splice(i, 1);
    bats.forEach((p, i) => {
      p.up = Math.max(0, p.up - dt);
      p.a += clamp((p.up > 0 ? -0.5 : 0.42) - p.a, -dt * 14, dt * 7);
      burn[i] = Math.max(0, burn[i] - dt);
    });
    if (gone && mode !== "won" && (gone.age += dt) > (gone.ok ? 1.15 : 0.9)) {
      gone = undefined;
      call = undefined;
    }
    if (!call && !c.cruising && mode !== "won") next();
    if (level >= 9 && mode !== "ready" && mode !== "won") {
      if ((ember -= dt) <= 0) {
        ember = 6.5;
        fireT = 0.7;
        // Never on the flipper that is holding the ball.
        embers.push({ x: dragonX(), y: 565, i: mode === "roll" ? 1 - side : Math.random() < 0.5 ? 0 : 1 });
      }
      for (let k = embers.length - 1; k >= 0; k--) {
        const e = embers[k],
          goal = seat(e.i, 0.5);
        e.x += (goal.x - e.x) * dt * 2.2;
        e.y += dt * 142;
        if (e.y < goal.y) continue;
        if (bats[e.i].up > 0) {
          c.extraCoins += 2;
          c.fx.popup(e.x, e.y - 40, "✦ +2", "#ffe37a");
          cue("coins", e.x);
        } else if (mode !== "roll" || e.i !== side) {
          burn[e.i] = 1.6;
          bits.add(e.x, e.y, "#ff7a2a", 12);
          cue("sizzle", e.x);
        }
        embers.splice(k, 1);
      }
    }
    if (mode === "ready") return;
    trail.unshift({ x: b.x, y: b.y });
    if (trail.length > 13) trail.pop();
    if (mode === "fly") fly(dt);
    else if (mode === "roll") {
      hold -= dt;
      // Cradle the ball while listening. If the player watches a complete
      // scan without flipping, return it along the bat without a drain.
      if (u > 0.95 && !armed) { u = 0; hold = 0.25; }
      if (hold <= 0 && !gone && burn[side] <= 0) u += dt * pace() * (chosen(c) ? 1.65 : 1) * (0.75 + Math.max(0, u) * 0.5);
      const p = seat(side, u);
      b.x = p.x;
      b.y = p.y;
      b.spin += dt * 9 * (side ? -1 : 1);
      if (u > 1.06) {
        if (net > 0) {
          armed = false;
          net--;
          go("fly");
          b.vx = (side ? 1 : -1) * 220;
          b.vy = -720;
          c.sfx("jump");
          return;
        }
        go("lost");
        cue("whip", b.x);
        b.vy = 60;
      }
    } else if (mode === "shot") {
      const f = Math.min(1, modeT / 0.26);
      b.x = from.x + (to.x - from.x) * f;
      b.y = from.y + (to.y - from.y) * f;
      if (f >= 1) arrive();
    } else if (mode === "tube") {
      const f = Math.min(1, modeT / 0.45);
      b.x = from.x + (dragonX() - from.x) * f * f;
      b.y = from.y - 150 * f;
      if (f >= 1) {
        hurtT = 0.8;
        shake = 0.5;
        freeze = 0.06;
        const x = dragonX();
        bits.add(x, 290, look.hide, 24, 1.3);
        if (siege) hp--;
        cue(hp === 0 ? "giantfall" : siege ? "gong" : "bell", x, 0.7);
        c.fx.burst(x, 290, "#ffe37a", 44);
        if (c.progress >= c.goal) {
          go("won");
          embers.length = 0;
          trail.length = 0;
          c.fx.confetti(c.W);
          return;
        }
        rebound(x, 568);
        b.vx = (Math.random() < 0.5 ? -1 : 1) * 260;
      }
    } else if (mode === "lost") {
      b.vy += dt * 900;
      b.y += b.vy * dt;
      if (b.y > 1030) {
        armed = false;
        red = 0.9;
        shake = 0.5;
        chain = 0;
        trail.length = 0;
        go("ready");
        b.x = 360;
        b.y = 720;
        c.hurt(360, 880);
      }
    } else if (mode === "won" && modeT > 2.6) c.finish(c.progress >= c.goal);
  }
  function wing(g: G, k: number, flap: number) {
    poly(g, look.hide, k * 30, 20, k * 120, -60 - flap, k * 235, -38 - flap * 1.4, k * 205, 10 - flap * 0.6, k * 160, 6, k * 132, 44, k * 92, 34, k * 60, 70);
    for (const [x, y] of [
      [205, 10 - flap * 0.6],
      [132, 44],
      [60, 70],
    ])
      line(g, k * 118, -56 - flap, k * x, y, "#00000044", 5);
  }
  function dragon(g: G) {
    const dead = mode === "won",
      p = { x: dragonX(), y: 276 },
      flap = Math.sin(t * (hurtT > 0 ? 20 : 3.4)) * 26,
      size = siege ? 1.03 : 0.89,
      sink = dead ? modeT * modeT * 130 : 0;
    g.save();
    actor(g, p.x, p.y);
    g.translate(p.x + (hurtT > 0 ? Math.sin(t * 60) * 9 : 0), p.y + Math.sin(t * 1.7) * 6 + sink);
    g.scale(size, size);
    if (dead) g.rotate(Math.sin(modeT * 5) * 0.25);
    const wide = dead ? 14 : siege ? 22 : fireT > 0 ? 22 : hurtT > 0 ? 16 : 4;
    if (art(g, `dragon${["red", "blue", "violet", "red", "violet"][zone]}`, 0, 0, 236 + flap * 0.35, { at: 0.55, alpha: hurtT > 0.5 ? 0.6 : 1 })) {
      if (wide > 8) { // the open mouth: the moment to hit it
        oval(g, 0, -66, 23, 5 + wide * 0.6, "#3a0c14"); oval(g, 0, -61, 13, wide * 0.34, "#ff8a3a");
        for (const k of [-0.7, -0.25, 0.25, 0.7]) poly(g, "#fff", k * 20 - 4, -72 - wide * 0.3, k * 20 + 4, -72 - wide * 0.3, k * 20, -63 - wide * 0.2);
      }
      if (hurtT > 0 || dead) for (let i = 0; i < 5; i++) text(g, "✦", Math.cos(t * 5 + i * 1.26) * 66, -118 + Math.sin(t * 5 + i * 1.26) * 18, 28, "#ffe37a");
    } else {
    g.save();
    g.translate(0, -26);
    for (const k of [-1, 1]) wing(g, k, flap);
    g.restore();
    const hide = hurtT > 0.5 ? "#fff1c8" : look.hide;
    oval(g, 0, 40, 56, 48, hide);
    oval(g, 0, 50, 34, 38, look.belly);
    for (let i = 0; i < 4; i++) line(g, -26 + i * 2, 32 + i * 14, 26 - i * 2, 32 + i * 14, "#00000030", 4);
    // head
    for (const k of [-1, 1]) poly(g, "#f4e6c2", k * 22, -52, k * 62, -92, k * 40, -38);
    oval(g, 0, -20, 48, 40, hide);
    const open = dead ? 14 : siege ? 22 : fireT > 0 ? 22 : hurtT > 0 ? 16 : 4;
    oval(g, 0, 8, 36, 18 + open * 0.5, hide);
    oval(g, 0, 12, 26, 4 + open * 0.6, "#3a0c14");
    if (open > 8) for (const k of [-1, -0.35, 0.35, 1]) poly(g, "#fff", k * 20 - 4, 5 - open * 0.25, k * 20 + 4, 5 - open * 0.25, k * 20, 14 - open * 0.2);
    for (const k of [-1, 1]) {
      oval(g, k * 9, -6, 3, 3, "#2a0a12");
      if (hurtT > 0 || dead) {
        line(g, k * 22 - 7, -34, k * 22 + 7, -22, "#2a0a12", 5);
        line(g, k * 22 + 7, -34, k * 22 - 7, -22, "#2a0a12", 5);
      } else {
        oval(g, k * 22, -28, 11, 10, "#ffe98a");
        oval(g, k * 22 + clamp((b.x - p.x) / 60, -4, 4), -26, 4, 7, "#2a0a12");
        line(g, k * 36, -46, k * 10, -36, "#2a0a12", 6);
      }
    }
    }
    g.restore();
    g.restore();
    if (fireT > 0)
      for (let i = 0; i < 14; i++) {
        const f = ((i / 14 + t * 2.2) % 1) * Math.min(1, fireT * 2);
        oval(g, p.x + Math.sin(i * 9 + t * 7) * f * 190, p.y + 20 + f * 400, 14 + f * 34, 14 + f * 34, i % 2 ? "#ff7a2a66" : "#ffd23c66");
      }
  }
  // Demonstrate the existing tap-to-reserve control after missed sweeps.
  // Every tunnel gets the same gesture. The dragon and timing still run.
  const tapCue = () => !!call && !gone && !chosen(c) && !c.over &&
    ((suggestTap && t - calledAt < 4) || missedSweeps >= 2 || t - calledAt >= 12);
  let dawn = 0;
  function draw(g: G) {
    g.save();
    if (shake > 0) g.translate(Math.sin(t * 71) * shake * 15, Math.cos(t * 83) * shake * 11);
    sky(g, ...look.sky);
    g.save();
    g.globalAlpha *= dawn;
    const painted = scene(g, land);
    if (painted) { g.fillStyle = "#0a0d2652"; g.fillRect(-400, -40, 1520, 1100); }
    g.restore();
    if (painted) dawn = Math.min(1, dawn + 0.065);
    for (let i = 0; !painted && i < 46; i++) {
      const y = 130 + ((i * 137) % 860);
      oval(g, (i * 211) % 720, y, 1.6 + (i % 3), 1.6 + (i % 3), i % 4 ? "#ffffff55" : look.glow + "aa");
    }
    // table bed
    poly(g, painted ? "#0a0d2680" : "#00000033", 26, 400, 694, 400, 694, 700, 560, 800, 548, 1010, 172, 1010, 160, 800, 26, 700);
    // tubes from tunnels to the dragon
    if (mode !== "won")
      for (let i = 0; i < 3; i++) {
        const p = gate(i),
          lit = gone?.ok && gone.i === i;
        for (const [w, col] of [
          [34, "#00000055"],
          [22, lit ? "#ffe37a" : look.glow + "55"],
        ] as const) {
          g.strokeStyle = col;
          g.lineWidth = w;
          g.beginPath();
          g.moveTo(p.x, p.y - 60);
          g.quadraticCurveTo(p.x, 330, dragonX(), 310);
          g.stroke();
        }
      }
    dragon(g);
    // rails
    for (const k of [0, 1]) {
      const f = (x: number) => (k ? 720 - x : x);
      for (const [w, col] of [
        [18, "#00000055"],
        [9, look.rail],
      ] as const) {
        line(g, f(26), 400, f(26), 706, col, w);
        line(g, f(26), 706, f(px[0] - 8), py - 6, col, w);
      }
      for (let i = 0; i < 5; i++) oval(g, f(26), 440 + i * 60, 5, 5, Math.floor(t * 5) % 5 === i ? "#fff" : "#00000055");
    }
    const target = mode === "roll" ? lock() : mode === "shot" ? shot : -1;
    if (mode !== "won")
      for (let i = 0; i < 3; i++) {
        const p = gate(i),
          bad = gone && gone.i === i && !gone.ok;
        g.save();
        if (bad) g.translate(Math.sin(gone!.age * 45) * 6, 0);
        g.save();
        actor(g, p.x, p.y);
        slab(g, p.x - 70, p.y - 74, 140, 142, "#12132b", 40);
        slab(g, p.x - 64, p.y - 68, 128, 130, bad ? "#ff6a4a" : target === i ? "#ffe37a" : look.rail, 36);
        slab(g, p.x - 55, p.y - 59, 110, 118, "#1a1b3a", 30);
        g.restore();
        g.restore();
        const w = wordAt(i);
        if (w && !(gone?.ok && gone.i === i)) c.item(g, w, call!.mode, p.x, p.y, 96, { box: 104, hl: +((c.hintOn || gone?.ok === false) && w === call!.target) });
        else text(g, "★", p.x, p.y, 56, "#ffe37a");
        g.restore();
      }
    if (zone >= 2 && !banked && mode !== "won") {
      const x = tail(),
        s = Math.cos(t * (0.75 + level * 0.03));
      let snake = true; // the snake that sweeps in front of the doors
      for (let i = 9; i >= 0 && snake; i--) snake = art(g, i ? (zone === 3 ? "snakeviolet" : "snakebody") : zone === 3 ? "snakeheadviolet" : "snakehead", x - s * i * 26, gy + 91 + Math.sin(t * 5 + i * 0.7) * 5, (i ? 43 : 55) - i * 2, { rot: i || s > 0 ? 0 : Math.PI });
      for (let i = 9; i >= 0 && !snake; i--) oval(g, x - s * i * 26, gy + 91 + Math.sin(t * 5 + i * 0.7) * 5, 30 - i * 2, 27 - i * 2, i % 2 ? look.hide : look.belly);
      if (!snake) poly(g, "#f4e6c2", x + s * 20, gy + 52, x + s * 66, gy + 74, x + s * 20, gy + 98);
    }
    for (let i = 1; i < pops.length; i++) {
      const a = pops[i - 1], z = pops[i];
      const live = rescue > 0 || (a.lit && z.lit);
      line(g, a.x, a.y, z.x, z.y, "#071829aa", 13);
      line(g, a.x, a.y, z.x, z.y, live ? "#a0ffeb" : "#d2eaff55", live ? 7 : 3);
    }
    for (const p of pops) {
      const k = 1 + p.hit * 0.8;
      g.save();
      actor(g, p.x, p.y);
      oval(g, p.x, p.y + 5, 37 * k, 37 * k, "#00000066");
      if (p.lit || rescue > 0) {
        ring(g, p.x, p.y, 46, "#a0ffeb");
        ring(g, p.x, p.y, 50 + 3 * Math.sin(6 * t), look.glow);
      }
      if (art(g, cap, p.x, p.y, 82 * k)) { if (p.hit) ring(g, p.x, p.y, 42 * k, "#ffffff"); g.restore(); g.restore(); continue; }
      oval(g, p.x, p.y, 35 * k, 35 * k, p.hit ? "#ffffff" : look.rail);
      oval(g, p.x, p.y, 25 * k, 25 * k, look.sky[1]);
      text(g, "★", p.x, p.y + 1, 30, p.hit ? "#fff" : look.glow);
      g.restore();
      g.restore();
    }
    for (const m of coins) text(g, "✦", m.x, m.y - m.got * 120, 30, "#ffe37a");
    bits.draw(g);
    // flippers
    bats.forEach((p, i) => {
      const k = i ? -1 : 1,
        X = px[i],
        ux = X + k * Math.cos(p.a) * arm,
        uy = py + Math.sin(p.a) * arm;
      line(g, X, py + 7, ux, uy + 7, "#00000066", 36);
      g.save(); g.translate(X, py); g.rotate(Math.atan2(uy - py, ux - X)); if (i) g.scale(1, -1);
      const pic = fill(g, "flipperbar", -24, -26, arm + 44, 52, { alpha: burn[i] > 0 ? 0.55 : 1 });
      g.restore();
      if (!pic) line(g, X, py, ux, uy, burn[i] > 0 ? "#6b2a1a" : i ? "#ff5f8a" : "#3fa0ff", 34);
      if (!pic) line(g, X, py - 8, ux, uy - 8, "#ffffff77", 6);
      g.save();
      actor(g, X, py);
      if (!pic) oval(g, X, py, 21, 21, "#fff6d8");
      oval(g, X, py, 11, 11, look.rail);
      g.restore();
      g.restore();
      // three marks show where on the flipper each tunnel lines up
      if (mode === "roll" && side === i)
        for (let q = 0; q < 3; q++) {
          const m = seat(i, spots[q]);
          oval(g, m.x, m.y + 32, 7, 7, Math.abs(u - spots[q]) < 0.095 ? "#ffe37a" : "#ffffff88");
        }
      if (burn[i] > 0) for (let q = 0; q < 5; q++) art(g, "pbfire", X + k * (20 + q * 28), py - 14 + Math.sin(t * 12 + q) * 6, 38);
    });
    for (const e of embers) {
      oval(g, e.x, e.y, 26, 26, "#ff7a2a88");
      oval(g, e.x, e.y, 15, 15, "#ffd23c");
    }
    for (let i=0; i<net; i++) line(g, 300, 911 + i*18, 420, 911+i*18, look.glow, 10);
    if (heart > 0) art(g,"pwheart",360,737 - 108*(1.3-heart),62+18*Math.sin(heart*2.4));
    if (rescue > 0) art(g,"shieldball",360,902-120*rescue,72);
    // aim
    if (mode === "roll") {
      const i = target,
        a = seat(side, u),
        e = i >= 0 ? gate(i, t) : { x: clamp(360 + (side ? -1 : 1) * (0.57 - u) * 860, 60, 660), y: gy + 130 };
      for (let k = 1; k < 14; k++) {
        const f = (k / 14) * (i >= 0 ? 0.8 : 1);
        oval(g, a.x + (e.x - a.x) * f, a.y + (e.y - a.y) * f, 5, 5, i >= 0 ? "#ffe37a" : "#ffffff66");
      }
      if (i >= 0) {
        const blocked = swept(gate(i,t+0.26).x,t+0.26);
        ring(g,e.x,e.y,82 + Math.sin(t*12)*3,blocked ? "#ff633c" : "#ffe37a");
      }
    }
    const hot = mode === "tube" || (mode === "shot" && shot >= 0);
    trail.forEach((p, i) => oval(g, p.x, p.y, 15 - i, 15 - i, hot ? (i % 2 ? "#ffd23c88" : "#ff7a2a88") : "#ffffff33"));
    if (mode !== "won") {
      g.save();
      actor(g, b.x, b.y);
      oval(g, b.x, b.y + 3, R + 2, R + 2, "#00000077");
      const steel = art(g, "ironball", b.x, b.y, R * 2.1, { rot: b.spin }); if (steel && hot) ring(g, b.x, b.y, R + 1, "#ffd23c");
      if (!steel) oval(g, b.x, b.y, R, R, hot ? "#ffd23c" : "#dfe6f5");
      if (!steel) oval(g, b.x - 5, b.y - 6, 6, 6, "#ffffff");
      if (!steel) oval(g, b.x + 9 * Math.cos(b.spin), b.y + 9 * Math.sin(b.spin), 3, 3, "#8792ad");
      g.restore();
      g.restore();
    }
    if (siege && mode !== "won") for (let i=0;i<hp;i++) art(g,"gemred",dragonX()+(i-(hp-1)*0.5)*40,314,38);
    // Pulse the launch ball or the actual pivot under the active thumb.
    if (mode === "ready" || (mode === "roll" && flips < 3 && target >= 0)) {
      const launchCue = mode === "ready";
      const x = launchCue ? b.x : px[side], y = launchCue ? b.y : py;
      ring(g, x, y, 39 + 8 * Math.sin(c.t * 6), "#fff4a8");
      ring(g, x, y, 49 + 8 * Math.sin(c.t * 6), "#ffdb6577");
    }
    if (tapCue() && Math.sin(t * 3) > -0.5) {
      for (let i = 0; i < 3; i++) {
        const p = gate(i, t);
        text(g, "👆", p.x, p.y + 69 + 6 * Math.sin(t * 6), 36, "#fff", "#203552");
      }
    }
    if (mode !== "won") dread(g, Math.max(red * 0.75, mode === "roll" && u > 0.9 ? 0.35 : 0));
    g.restore();
  }
  onSurge(c, () => {
    slow = 14;
    net = 2;
  });
  return {
    update,
    draw,
    act() {
      flip(mode === "roll" ? side : 0);
    },
    dir(d: Dir) {
      if (d === "left") flip(0);
      else if (d === "right") flip(1);
      else if (mode === "ready") launch();
    },
    down(p: Pt) {
      if (mode === "ready") return launch();
      // Touching a picture is not a flip: only the lower half works the flippers.
      if (p.y > 560) flip(p.x < 360 ? 0 : 1);
    },
    solve() {
      if (mode === "ready") return launch();
      if (mode !== "roll" || burn[side] > 0) return;
      const i = lock();
      if (i >= 0 && !gone && call && wordAt(i) === call.target && !swept(gate(i, t + 0.26).x, t + 0.26)) flip(side);
      else if (u > 0.96) flip(side);
    },
    dbg: () => ({
      mode,
      side,
      u,
      siege, shift, tapCue: tapCue(),
      hp,
      ready: mode === "ready",
      lock: mode === "roll" ? lock() : -1,
      want: call && !gone ? call.options.indexOf(call.target) : -1,
      clear: mode === "roll" && lock() >= 0 && !swept(gate(lock(), t + 0.26).x, t + 0.26),
      burn: burn[side] > 0,
      b,
    }),
  };
}
