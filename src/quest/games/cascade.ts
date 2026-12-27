// CONTRACT fixed: [] swappable: [three suspended sling targets]
// La Honda de David: Goliath walks up a canyon. Boulders with pictures hang over the pass.
// Drop the named one on him, piece by piece his armor goes, then one shot at the forehead ends it.
import { drawArt } from "../art";
import { art, scene, who } from "./paint";
import { reading } from "./listening";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { actor, line, oval, ring, runner, slab, tau, type G } from "./field";
export const honda: GameDef = {
  id: "honda",
  mechanic: "slingshot",
  name: { es: "La Honda de David", en: "David's Sling" },
  icon: "🪨",
  theme: "desert",
  goal: 8,
  howto: {
    es: "Arrastra y suelta. Tira la roca correcta sobre el gigante.",
    en: "Pull back and release. Drop the right rock on the giant.",
  },
  make: (c) => guided(c, "honda", () => canyon(c)),
};
type Stone = { aimed: number; fx: number; fy: number; x: number; y: number; age: number; gold: boolean };
type Chip = Pt & { vx: number; vy: number; life: number; size: number; color: string; spin: number };
type Phase = "play" | "drop" | "throw" | "final" | "fall";
const FLIGHT = 0.42,
  HAND = { x: 420, y: 770 };
// Every two levels the canyon changes: still rocks, swinging rocks, wind, a sliding shield, a night of thrown rocks.
const SKIES = [
  ["#f7b27a", "#ffe6b0", "#c77b52", "#8f4b3a", "#e9b77e"],
  ["#58b3d9", "#d9f3ee", "#b9794f", "#7c4636", "#e2bd86"],
  ["#c98b5e", "#f3d59b", "#a4603f", "#6b382d", "#d6a468"],
  ["#6f4a93", "#f49a86", "#7d4560", "#4b2a49", "#b9788a"],
  ["#0c1738", "#34406f", "#3a3557", "#1d1a36", "#5b5175"],
];
function text(g: G, s: string, x: number, y: number, size: number, color = "#fff6d8") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineWidth = size / 6;
  g.strokeStyle = "#2a1420";
  g.lineJoin = "round";
  g.strokeText(s, x, y);
  g.fillStyle = color;
  g.fillText(s, x, y);
}
function poly(g: G, color: string | CanvasGradient, ...p: number[]) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
}
// One hundred units tall, feet at the origin. `armor` counts the pieces still on him.
function goliath(g: G, armor: number, step: number, o: { club: number; hurt: number; dizzy: boolean; night: boolean }) {
  const bronze = o.hurt > 0 ? "#fff1b8" : "#d9963a",
    dark = "#8a5420",
    skin = o.hurt > 0 ? "#ffd9b8" : "#c98a62",
    shade = "#9c6244";
  const s = Math.sin(step);
  oval(g, 0, 1, 31, 4.5, "#1a0d1866");
  for (const k of [-1, 1]) {
    const lift = Math.max(0, k * s) * 5;
    slab(g, k * 10 - 6.5, -36 - lift, 13, 33, shade, 5);
    if (armor > 0) {
      slab(g, k * 10 - 7, -24 - lift, 14, 18, bronze, 4);
      line(g, k * 10, -22 - lift, k * 10, -9 - lift, dark, 1.4);
    }
    slab(g, k * 10 - 8.5, -5 - lift, 17, 6, "#4b2a1e", 3);
  }
  // kilt
  poly(g, "#7d2032", -19, -46, 19, -46, 23, -27, -23, -27);
  for (let i = -2; i <= 2; i++) line(g, i * 8, -44, i * 9.3, -28, "#c1443f", 2.4);
  // torso
  poly(g, skin, -25, -76, 25, -76, 18, -43, -18, -43);
  line(g, 0, -71, 0, -52, shade, 1.4);
  line(g, -13, -61, 13, -61, shade, 1.4);
  if (armor > 1) {
    poly(g, bronze, -25, -77, 25, -77, 19, -45, -19, -45);
    for (let r = 0; r < 4; r++)
      for (let i = -3 + r * 0.4; i <= 3 - r * 0.4; i++) {
        g.strokeStyle = dark;
        g.lineWidth = 1.1;
        g.beginPath();
        g.arc(i * 6, -72 + r * 7, 3.2, 0, Math.PI);
        g.stroke();
      }
  }
  slab(g, -20, -48, 40, 5, "#4b2a1e", 2);
  // club arm
  g.save();
  g.translate(25, -72);
  g.rotate(-0.25 - o.club * 2.3 + s * 0.12);
  slab(g, -6, -3, 12, 27, skin, 6);
  g.translate(0, 23);
  g.rotate(-0.5);
  line(g, 0, 4, 0, -30, "#6b452b", 5);
  oval(g, 0, -35, 7.5, 12, "#7d5534");
  for (const a of [-1, 1]) for (const b of [0, 1]) oval(g, a * 6.6, -40 + b * 9, 1.8, 1.8, "#d8d2c4");
  g.restore();
  // shield arm
  g.save();
  g.translate(-25, -72);
  g.rotate(0.32 - s * 0.1);
  slab(g, -6, -3, 12, 29, skin, 6);
  if (armor > 3) {
    oval(g, -2, 25, 18, 19, dark);
    oval(g, -2, 25, 15.5, 16.5, bronze);
    oval(g, -2, 25, 5.5, 6, "#ffe0a0");
    for (let i = 0; i < 8; i++) oval(g, -2 + 11 * Math.cos((i * tau) / 8), 25 + 12 * Math.sin((i * tau) / 8), 1.4, 1.4, dark);
  }
  g.restore();
  if (armor > 2) for (const k of [-1, 1]) oval(g, k * 25, -75, 9.5, 7.5, bronze);
  // head
  slab(g, -5, -82, 10, 8, shade, 3);
  oval(g, 0, -89, 10.5, 11, skin);
  poly(g, "#2b1a17", -10.5, -89, 10.5, -89, 7, -76, 0, -72, -7, -76);
  oval(g, 0, -83.5, 3.6, 1.6 + o.club * 1.2, "#7a1f2b");
  for (const k of [-1, 1]) {
    if (o.dizzy) {
      line(g, k * 4 - 1.6, -91.6, k * 4 + 1.6, -88.4, "#2b1a17", 1);
      line(g, k * 4 + 1.6, -91.6, k * 4 - 1.6, -88.4, "#2b1a17", 1);
    } else {
      oval(g, k * 4, -90, 2.1, 1.6, "#fff");
      oval(g, k * 4 - s * 0.4, -89.8, 1, 1.2, o.night ? "#ff3b1f" : "#2b1a17");
      line(g, k * 7, -94, k * 1.6, -92, "#2b1a17", 1.7);
    }
  }
  if (armor > 4) {
    g.fillStyle = bronze;
    g.beginPath();
    g.ellipse(0, -93, 12, 11, 0, Math.PI, tau);
    g.fill();
    slab(g, -12.5, -95, 25, 4, dark, 1.5);
    poly(g, "#c02f3a", -2.5, -103, 2.5, -103, 9, -112, -9, -112);
    for (const k of [-1, 1]) slab(g, k * 10.5 - 2, -93, 4, 12, bronze, 1.5);
  } else {
    g.fillStyle = "#2b1a17";
    g.beginPath();
    g.ellipse(0, -97, 9.5, 4, 0, Math.PI, tau);
    g.fill();
  }
}
function david(g: G, spin: number, power: number, loaded: boolean, gold: boolean, ducking: number) {
  // The hero himself, seen from behind: arms up while the sling turns, down after the throw, ducking when the giant strikes.
  runner(g, 360, 962, 0, "honda", { size: 1.5, pose: { view: "rear", f: ducking ? 13 : loaded ? 15 : 8 } });
  const hx = loaded ? HAND.x - 13 : 391,
    hy = loaded ? HAND.y + 34 : 878;
  if (!loaded) {
    line(g, hx, hy, hx + 10, hy + 46, "#e8cf9c", 4);
    return;
  }
  const r = 44 + power * 22,
    x = hx + Math.cos(spin) * r,
    y = hy - 24 + Math.sin(spin) * r * 0.42;
  if (power > 0.05) {
    g.strokeStyle = gold ? "#ffe37a88" : "#fff3d066";
    g.lineWidth = 7;
    g.beginPath();
    g.ellipse(hx, hy - 24, r, r * 0.42, 0, spin - 1.9, spin);
    g.stroke();
  }
  line(g, hx, hy, x, y, "#e8cf9c", 4);
  oval(g, x, y, 14, 14, gold ? "#ffd23c" : "#8d8f9c");
  oval(g, x - 4, y - 4, 5, 5, gold ? "#fffbd6" : "#d6d8e2");
}

export function canyon(c: GameCtx) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    zone = Math.min(4, Math.floor((level - 1) / 2)),
    [sky, haze, rock, deep, path] = SKIES[zone],
    march = 27 - level * 1.15; // seconds from the far end of the pass to David
  // Material, swing, lift and impact belong to the pass, never the answer.
  const [pass, material, swing, lift, impact] = ([
    ["g16","boulder",0,0,"brick"],
    ["meadow","rock",0,36,"wood"],
    ["snow","icerock",42,0,"glass"],
    ["ruins","stoneblock",35,36,"stone"],
    ["desert","redrock",13,18,"boom"],
    ["peaks","crystal",36,25,"glock"],
    ["castle","ironball",23,0,"metal"],
    ["mine","cubegold",38,19,"anvil"],
    ["night","gemviolet",42,22,"shatter"],
    ["volcano","gemorange",46,32,"boom"],
  ] as const)[level-1];
  const guarded = zone === 3 || level === 10;
  let breached = false, committed = false, freeze = 0, queued = -1;
  const fullLives = c.lives;
  let lastTurn = -Infinity, repairs = 0, mend = 0;
  let phase: Phase = "play",
    phaseT = 0,
    t = 0,
    read = 0,
    cool = 0,
    near = 0.12,
    step = 0,
    push = 0,
    dizzy = 0,
    flash = 0,
    shake = 0,
    chain = 0,
    gold = false,
    calls = 0,
    wind = 0,
    fall = 0,
    lane = 1,
    keyed = false,
    pulls = 0,
    whirl = 0,
    red = 0;
  let call: Round | undefined,
    shown: Round | undefined, // stays on the boulders while one of them is falling
    stone: Stone | undefined,
    pull: { x: number; y: number; dx: number; dy: number; gain: number } | undefined,
    hot = -1,
    threat: { age: number; time: number } | undefined,
    hurled: { x: number; y: number; age: number } | undefined;
  const chips: Chip[] = [],
    heights = [0, 0, 0];
  const armor = () => (phase === "final" || phase === "fall" ? 0 : Math.max(0, 5 - Math.floor((c.progress * 5) / c.goal)));
  const size = () => 185 + near * 330,
    feet = () => 575 + near * 262,
    gx = () => 360 + Math.sin(step * 0.5) * (10 + near * 16) + (phase === "final" ? Math.sin(t * 2.1) * 58 : 0);
  const brow = (): Pt => ({ x: gx(), y: feet() - size() * 0.94 });
  function rockAt(i: number, when = t): Pt {
    const beat = when * (0.86 + level * 0.05) + i * 2.1;
    const high = i === 1 ? 282 : 329;
    return {
      x: 128 + i * 232 + Math.sin(beat) * swing,
      y: high + heights[i] + lift * (i === 1 ? 0.55 : 1) * Math.sin(beat * 1.6),
    };
  }
  const shieldX = (when = t) => 360 + 262 * Math.sin(when * (0.62 + level * 0.03));
  const covered = (i: number, when = t) => guarded && !gold && Math.abs(shieldX(when) - rockAt(i, when).x) < 74;
  function threatAt(extra = 0): Pt {
    const f = clamp((threat!.age + extra) / threat!.time, 0, 1);
    return { x: gx() + 60 + (330 - gx() - 60) * f, y: feet() - size() * 0.8 + (800 - feet() + size() * 0.8) * f - Math.sin(f * Math.PI) * 60 };
  }
  let reserved = -1;
  function next() {
    reserved = -1;
    keyed = false;
    queued = lane = -1;
    committed = false;
    phase = "play";
    phaseT = 0;
    if (!breached && c.progress === c.goal-1) {
      phase = "final";
      shown = undefined;
      near = Math.min(near, 0.3);
      shake = 0.5;
      dizzy = 0;
      gold = true;
      c.setPrompt({ say: "", sub: "◎" });
      c.sfx("giant");
      return;
    }
    if (c.cruising) { shown = undefined; read = 0; return; }
    call = shown = c.round(3);
    calls++;
    hot = -1;
    read = (level <= 2 ? 4.4 : 3.85) * Math.max(1, c.speed);
    for (let i = 0; i < 3; i++) heights[i] = Math.round(Math.random() * 18 - 9);
    if (zone === 2 || level >= 8) wind = (Math.random() < 0.5 ? -1 : 1) * (38 + level * 4 + Math.random() * 30);
    if ((level === 5 && calls % 3 === 0) || (zone === 4 && calls % 2 === 0)) threat = { age: -0.7, time: 3.9 };
  }
  next();
  function chipsAt(x: number, y: number, color: string, n: number, force = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * tau,
        v = (90 + Math.random() * 300) * force;
      chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, life: 0.7 + Math.random() * 0.5, size: 7 + Math.random() * 15, color, spin: a });
    }
  }
  const drag = () => {
    const p = pull!;
    return { x: clamp(360 - p.dx * 2.7, 24, 696), y: clamp(760 - Math.max(0, p.dy) * p.gain, 215, 760) };
  };
  function shoot(p: Pt, aimed = -1) {
    if (stone || cool > 0 || c.over || phase === "fall" || phase === "drop" || phase === "throw") return;
    committed = true;
    stone = { aimed, fx: HAND.x, fy: HAND.y, x: clamp(p.x + wind, 0, 720), y: p.y, age: 0, gold };
    read = 0;
    c.sfx("flip", { pan: (stone.x - 360) / 540, vol: 0.55 });
  }
  function land(s: Stone) {
    stone = undefined;
    cool = 0.18;
    if (s.y > 405 && threat && threat.age > 0) {
      const p = threatAt();
      if (Math.hypot(p.x - s.x, p.y - s.y) < 74) {
        threat = undefined;
        c.sfx("shatter");
        c.fx.burst(p.x, p.y, "#ffb35c", 26);
        chipsAt(p.x, p.y, "#7a7183", 12);
        c.extraCoins++;
        c.fx.popup(p.x, p.y - 40, "✦ +1", "#ffe37a");
        return;
      }
    }
    if (phase === "final") {
      const b = brow();
      if (Math.hypot(b.x - s.x, b.y - s.y) < 34 + size() * 0.09) {
        // The duel breaks his visor. Return the last spoken boulder to finish.
        breached = true;
        near = 0.32;
        gold = true;
        flash = 0.45;
        shake = 0.42;
        c.sfx("gong");
        c.fx.burst(b.x, b.y, "#fff3a6", 36);
        next();
        return;
      }
    } else if (call) {
      let best = -1,
        dist = 82;
      for (let i = 0; i < 3; i++) {
        const p = rockAt(i),
          d = Math.hypot(p.x - s.x, p.y - s.y);
        if (d < dist) {
          best = i;
          dist = d;
        }
      }
      if (best >= 0) {
        // A shield can cross into the path during the last fractional frame.
        // Keep the selected rock until a clear flight, never grade its neighbor.
        if (s.aimed >= 0 && best !== s.aimed) {
          reserved = s.aimed;
          return;
        }
        if (covered(best)) {
          if (s.aimed >= 0) reserved = s.aimed;
          c.sfx("guard");
          c.fx.burst(s.x, s.y + 40, "#ffd98a", 18);

          return;
        }
        strike(best, s);
        return;
      }
    }
    // Straight at the giant: only a golden stone gets through the bronze.
    if (Math.abs(s.x - gx()) < size() * 0.27 && s.y > feet() - size() && s.y < feet()) {
      if (s.gold && phase === "play") {
        gold = false;
        chain = 0;
        dizzy = 4.5;
        push = 0.24;
        flash = 0.3;
        c.extraCoins += 2;
        c.fx.popup(gx(), feet() - size() - 10, "✦ +2", "#ffe37a");
        c.sfx("coins");
        c.fx.burst(s.x, s.y, "#ffe37a", 40);
      } else {
        c.sfx("anvil");
        c.fx.burst(s.x, s.y, "#ffe9b0", 9);
      }
      return;
    }
    c.sfx("landstone");
    c.fx.burst(s.x, s.y, "#d9b98c", 8);
  }
  function strike(i: number, s: Stone) {
    const p = rockAt(i),
      ok = call!.options[i] === call!.target;
    reserved = -1;
    hot = i;
    freeze = 0.05;
    c.answer(ok, p.x, p.y);
    call = undefined;
    threat = undefined;
    phaseT = 0;
    if (ok) {
      phase = "drop";
      chain++;
      push = s.gold ? 0.5 : 0.3;
      gold = !s.gold && chain % 2 === 0;
      if (s.gold) {
        c.extraCoins++;
        if (c.lives < fullLives && repairs < 2) {
          repairs++;
          c.lives++;
          mend = 1.4;
          c.sfx("power");
        }
      }
    } else {
      phase = "throw";
      chain = 0;
      gold = false;
      hurled = { x: p.x, y: p.y, age: 0 };
    }
  }
  function slam() {
    near = 0.22;
    red = 1;
    shake = 0.8;
    gold = false;
    chain = 0;
    threat = undefined;
    c.hurt(360, 850);
  }
  function update(dt: number) {
    if (phase === "play" && !call && !c.over) {
      // Intercept real projectiles. Never let an ungraded shot land on
      // the next set of word stones.
      if (c.cruising && !threat && c.playLeft > 1) threat = { age: -.45, time: 2.4 };
      else if (!c.cruising && !stone && !pull) { threat = undefined; next(); }
    }
    if (c.over && phase !== "fall") return;
    if (freeze > 0) { freeze -= dt; return; }
    dt *= c.speed;
    read = reading(c, read - dt);
    t += dt;
    mend = Math.max(0,mend-dt);
    cool = Math.max(0, cool - dt);
    dizzy = Math.max(0, dizzy - dt);
    flash = Math.max(0, flash - dt);
    shake = Math.max(0, shake - dt);
    red = Math.max(0, red - dt);
    phaseT += dt;
    whirl += dt * (pull ? 9 + power() * 13 : 3);
    for (const a of chips) {
      a.life -= dt;
      a.vy += dt * 900;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.spin += dt * 7;
    }
    for (let i = chips.length - 1; i >= 0; i--) if (chips[i].life <= 0) chips.splice(i, 1);
    if (push > 0 && phase !== "drop") {
      const d = Math.min(push, dt * 0.9);
      push -= d;
      near = Math.max(0, near - d);
    }
    if (stone && (stone.age += dt) >= FLIGHT) land(stone);
    if (phase === "drop") {
      if (phaseT >= 0.42 && phaseT - dt < 0.42) {
        const y = feet() - size() * 0.7;
        chipsAt(gx(), y, rock, 16);
        chipsAt(gx(), y, "#e0a043", 9, 1.3);
        c.sfx(impact,{pan:(rockAt(hot).x-360)/520});
        if (c.progress >= c.goal) {
          phase = "fall";
          fall = 0;
          shake = 0.72;
          flash = 0.55;
          push = 0;
          shown = undefined;
          c.fx.burst(gx(),y,"#ffe48a",57);
          c.sfx("giant");
          return;
        }
        c.fx.burst(gx(), y, "#ffcf7a", 34);
        flash = 0.28;
        shake = 0.4;
        dizzy = 0.9;
      }
      if (phaseT >= 0.42 && push > 0) {
        const d = Math.min(push, dt * 1.1);
        push -= d;
        near = Math.max(0, near - d);
      }
      if (phaseT > 0.85) next();
      return;
    }
    if (phase === "throw") {
      if (hurled && (hurled.age += dt) > 0.75) {
        hurled = undefined;
        red = 0.8;
        shake = 0.5;
        c.sfx("stone");
        chipsAt(360, 860, rock, 18);
        near = Math.min(0.9, near + 0.06);
      }
      if (phaseT > 1.05) next();
      return;
    }
    if (phase === "fall") {
      fall += dt * (fall < 0.3 ? 0.3 : 0.75);
      if (fall >= 1 && fall - dt * 0.75 < 1) {
        shake = 0.9;
        chipsAt(360, 720, "#d8b17c", 34, 1.4);
        c.fx.confetti(c.W);
        c.sfx("giantfall");
      }
      if (fall > 1.75) c.finish(c.progress >= c.goal);
      return;
    }
    // Wait for a moving shield to clear the chosen boulder. A free pull
    // always takes precedence and retains its own wind and trajectory.
    if (reserved >= 0 && call && !stone && !pull && cool <= 0 && !covered(reserved, t + FLIGHT) && !covered(reserved, t + FLIGHT + 0.048)) {
      const selected = reserved, p = rockAt(selected, t + FLIGHT);
      reserved = -1;
      shoot({ x: p.x - wind, y: p.y }, selected);
    }
    if (queued >= 0 && !stone && cool <= 0 && call) {
      reserved = queued;
      queued = -1;
    }
    if (threat && read <= 0) {
      threat.age += dt*c.calm;
      if (threat.age >= 0 && threat.age - dt*c.calm < 0) c.sfx("whoosh");
      if (!committed && threat.age >= threat.time * 0.55) threat.age = threat.time * 0.55;
      if (threat.age >= threat.time) {
        threat = undefined;
        red = 1;
        shake = 0.6;
        chipsAt(360, 850, "#7a7183", 18);
        c.hurt(360, 850);
        if (c.over) return;
      }
    }
    if (dizzy > 0 || (read > 0 && phase === "play")) return;
    const old = step;
    step += dt * (phase === "final" ? 11 : 4.4 + near * 2);
    if (Math.floor(step / Math.PI) !== Math.floor(old / Math.PI) && near > 0.4) {
      shake = Math.max(shake, 0.08 + near * 0.1);
      c.sfx("tick", { vol: 0.32 + near * 0.31, pitch: -4 });
    }
    near += dt*c.calm / (phase === "final" ? 8.5 : march);
    if (!committed || c.t < 5 || reserved >= 0) near = Math.min(near,0.46);
    if (near >= 1) slam();
  }
  const power = () => (pull ? clamp((Math.max(0, pull.dy) * pull.gain) / 430, 0, 1) : 0);
  // Arrow keys and the help button aim for you: where the target will be when the stone arrives.
  function lead(i: number): Pt {
    if (threat && threat.age > 0.25) return { ...threatAt(FLIGHT), x: threatAt(FLIGHT).x - wind };
    const p = phase === "final" ? { x: 360 + Math.sin((step + 11 * FLIGHT) * 0.5) * (10 + near * 16) + Math.sin((t + FLIGHT) * 2.1) * 58, y: brow().y } : rockAt(i, t + FLIGHT);
    return { x: p.x - wind, y: p.y };
  }
  function act() {
    if (phase === "final" || (phase === "play" && !call && threat)) return shoot(lead(1));
    if (!call || phase !== "play") return;
    if (stone || cool > 0) {
      if (lane >= 0) queued = lane;
      return;
    }
    // Without a direction, strike the breastplate or intercept a projectile.
    // A fresh boulder requires a fresh aim, including after a golden hit.
    if (threat && threat.age > 0.25) return shoot(lead(1));
    if (lane < 0) return shoot({x:gx()-wind,y:feet()-size()*0.26});
    reserved = lane;
    read = reading(c,0);
  }
  function dir(d: Dir) {
    if (d === "up") return act();
    if (d === "down") {
      if (phase === "final") return act();
      if (!stone && (call || c.cruising) && cool <= 0) shoot({x:gx()-wind,y:feet()-size()*0.26});
      return;
    }
    keyed = true;
    lane = lane < 0 ? (d === "right" ? 0 : 2) : (lane + (d === "right" ? 1 : 2)) % 3;
    if (performance.now()-lastTurn > 150) {
      c.sfx("lever", {vol:0.32,pan:(lane-1)*0.55});
      lastTurn = performance.now();
    }
  }
  function solve() {
    if (stone || cool > 0 || (phase !== "play" && phase !== "final")) return;
    if (call) lane = call.options.indexOf(call.target);
    if (phase === "play" && !(threat && threat.age > 0.25) && covered(lane, t + FLIGHT)) return;
    act();
  }
  function scenery(g: G) {
    if (scene(g, pass, level===1 ? 0 : zone)) return;
    const s = g.createLinearGradient(0, 120, 0, 600);
    s.addColorStop(0, sky);
    s.addColorStop(1, haze);
    g.fillStyle = s;
    g.fillRect(0, 0, 720, 1000);
    if (zone === 4) {
      for (let i = 0; i < 26; i++) oval(g, (i * 137) % 720, 150 + ((i * 71) % 230), 2.2, 2.2, i % 3 ? "#ffffff99" : "#ffe9a8");
      oval(g, 600, 235, 34, 34, "#fdf3cf");
      oval(g, 586, 227, 31, 31, sky);
    } else oval(g, zone === 3 ? 190 : 470, zone === 3 ? 470 : 300, 62, 62, zone === 3 ? "#ffe0a3" : "#fff6cf");
    poly(g, deep + "66", 0, 520, 130, 400, 230, 500, 330, 430, 450, 505, 560, 410, 720, 520, 720, 640, 0, 640);
    // the pass
    const f = g.createLinearGradient(0, 560, 0, 1000);
    f.addColorStop(0, haze);
    f.addColorStop(0.35, path);
    f.addColorStop(1, rock);
    g.fillStyle = f;
    g.fillRect(0, 560, 720, 440);
    for (let i = 0; i < 9; i++) {
      const z = (i / 9) ** 2,
        y = 590 + z * 400;
      oval(g, 360 + ((i * 97) % 5 - 2) * (30 + z * 120), y, 16 + z * 62, 3 + z * 8, deep + "44");
    }
    // canyon walls
    for (const k of [-1, 1]) {
      const X = (n: number) => 360 + k * n;
      poly(g, deep, X(360), 170, X(300), 215, X(262), 330, X(212), 470, X(170), 590, X(250), 640, X(360), 760);
      poly(g, rock, X(360), 190, X(322), 240, X(300), 350, X(270), 470, X(236), 600, X(300), 670, X(360), 800);
      for (let i = 0; i < 6; i++) line(g, X(360), 270 + i * 74, X(300 - i * 7), 282 + i * 62, deep + "88", 6);
    }
    if (zone === 0) {
      // a stone bridge and two ledges carry the rocks
      poly(g, rock, 60, 396, 660, 396, 640, 424, 470, 416, 360, 408, 250, 416, 80, 424);
      line(g, 60, 396, 660, 396, haze, 5);
    }
  }
  function boulder(g: G, i: number) {
    const p = rockAt(i);
    const falling = phase === "drop" && hot === i;
    if (falling) {
      const f = Math.min(1, phaseT / 0.42),
        q = f * f;
      p.x += (gx() - p.x) * f;
      p.y += (feet() - size() * 0.75 - p.y) * q - Math.sin(f * Math.PI) * 40;
      if (f >= 1) return;
    } else if (phase === "throw" && hot === i) return;
    if (level > 1 && !falling) line(g, p.x + (360 - p.x) * 0.04, 150, p.x, p.y - 55, "#5b3a26", 7);
    g.save();
    actor(g, p.x, p.y);
    g.translate(p.x, p.y);
    if (falling) g.rotate(phaseT * 6 * (i - 1 || 1));
    if (!drawArt(g, material, 0, 0, 142)) {
    poly(g, deep, -70, 14, -58, -44, -18, -72, 34, -68, 68, -30, 72, 26, 40, 66, -26, 70, -60, 48);
    poly(g, zone === 4 ? "#8b83a8" : "#b58d72", -63, 10, -52, -41, -17, -65, 31, -62, 61, -28, 64, 21, 36, 56, -24, 60, -54, 42);
    poly(g, "#ffffff2e", -52, -41, -17, -65, 31, -62, 8, -38, -34, -24);
    }
    g.restore();
    if (shown && !falling) {
      const w = shown.options[i];
      c.item(g, w, shown.mode, p.x, p.y, 96, { box: 104, hl: +((c.hintOn || phase === "throw") && w === shown.target) });
      if (keyed && lane === i && phase === "play") ring(g, p.x, p.y, 78, "#ffd44f");
    }
    g.restore();
  }
  function draw(g: G) {
    g.save();
    if (shake > 0) g.translate(Math.sin(t * 71) * shake * 15, Math.cos(t * 83) * shake * 11);
    scenery(g);
    // Goliath: his armor flies off piece by piece (goliat-1..4), he strides, lifts his club, reels and falls
    const pose = phase === "fall" ? (fall < 0.45 ? 10 : fall < 0.9 ? 11 : 12) : flash > 0 ? 9 : dizzy > 0 ? 10 : near > 0.8 ? 7 : near < 0.8 && Math.abs(Math.sin(step)) > 0.55 && phase === "play" ? 5 : [4, 4, 3, 2, 1, 1][armor()] ?? 1;
    const painted = who(g, `goliat-${pose}`, gx(), feet() - Math.abs(Math.sin(step)) * 5 * near, size() * 1.32, t, { face: pose === 5 && Math.cos(step) < 0 ? -1 : 1, hit: flash, shadow: true });
    g.save();
    actor(g, gx(), feet());
    const down = phase === "fall" ? clamp((fall - 0.3) / 0.7, 0, 1) ** 2 : 0;
    g.translate(gx() - down * size() * 0.5, feet() + down * 60 - Math.abs(Math.sin(step)) * 5 * near);
    g.rotate(down * 1.45);
    g.scale(size() / 100, (size() / 100) * (1 - down * 0.25));
    if (!painted)
    goliath(g, armor(), step, {
      club: near > 0.8 && phase !== "fall" ? (near - 0.8) * 5 : 0,
      hurt: flash,
      dizzy: dizzy > 0 || phase === "fall",
      night: zone === 4,
    });
    g.restore();
    g.restore();
    const b = brow();
    if (dizzy > 0 || (phase === "fall" && fall < 0.5))
      for (let i = 0; i < 4; i++)
        text(g, "★", b.x + Math.cos(t * 5 + (i * tau) / 4) * size() * 0.2, b.y - 16 + Math.sin(t * 5 + (i * tau) / 4) * 10, 18 + near * 14, "#ffe37a");
    if (phase === "final") {
      const r = 34 + size() * 0.09;
      ring(g, b.x, b.y, r + Math.sin(t * 9) * 5, "#fff27a");
      oval(g, b.x, b.y - 4, 9, 9, "#ff4a34");
    }

    if (guarded && phase === "play" && !gold) {
      const x = shieldX();
      line(g, 0, 459, 720, 459, "#5b3a26", 6);
      g.save();
      actor(g, x, 459);
      if (!drawArt(g, "bigshield", x, 459, 102)) {
      oval(g, x, 459, 70, 44, "#7d4b1d");
      oval(g, x, 457, 62, 37, "#d9963a");
      oval(g, x, 455, 17, 11, "#ffe6ad");
      }
      g.restore();
      g.restore();
    }
    if (wind) {
      const k = Math.sign(wind);
      for (let i = 0; i < 9; i++) {
        const x = (((t * wind * 5 + i * 173) % 860) + 860) % 860 - 70,
          y = 250 + ((i * 67) % 400);
        line(g, x, y, x - k * (40 + Math.abs(wind) * 0.5), y, "#ffffff66", 3);
      }
      text(g, (k > 0 ? "→" : "←").repeat(Math.abs(wind) > 72 ? 2 : 1), 538, 192, 34, "#ffffff");
    }
    if (threat && threat.age > 0) {
      const p = threatAt(),
        f = threat.age / threat.time;
      g.save();
      actor(g, p.x, p.y);
      if (!drawArt(g, "boulder", p.x, p.y, 40 + f * 92, { rot: threat.age * 5 })) {
      oval(g, p.x, p.y, 20 + f * 46, 20 + f * 46, "#2a2238");
      oval(g, p.x - 4, p.y - 4, 16 + f * 40, 16 + f * 40, "#7a7183");
      }
      g.restore();
      g.restore();
      ring(g, p.x, p.y, 40 + f * 40, "#ff6a4a", 1 - f);
    }
    if (hurled) {
      const f = hurled.age / 0.75,
        x = hurled.x + (360 - hurled.x) * f,
        y = hurled.y + (840 - hurled.y) * f - Math.sin(f * Math.PI) * 120,
        r = 60 + f * 90;
      g.save();
      actor(g, x, y);
      if (!drawArt(g, "boulder", x, y, 2 * r, { rot: f * 4 })) {
        oval(g, x, y, r, r, deep);
        oval(g, x - 8, y - 8, r - 12, r - 12, "#b58d72");
      }
      g.restore();
      g.restore();
    }
    for (const a of chips) {
      g.save();
      g.globalAlpha = Math.min(1, a.life * 2);
      g.translate(a.x, a.y);
      g.rotate(a.spin);
      slab(g, -a.size / 2, -a.size / 2, a.size, a.size * 0.8, a.color, 3);
      g.restore();
    }
    if (shown && phase !== "fall") for (let i = 0; i < 3; i++) boulder(g,i);
    // aim
    const aim = pull && pull.dy > 14 ? drag() : undefined;
    if (aim && !stone && (phase === "play" || phase === "final")) {
      const X = clamp(aim.x + wind, 0, 720),
        n = 13,
        show = level < 7 ? n : 8;
      for (let i = 1; i < show; i++) {
        const f = i / n;
        const x = HAND.x + (aim.x - HAND.x) * f + (X - aim.x) * f * f,
          y = HAND.y + (aim.y - HAND.y) * f - Math.sin(f * Math.PI) * 46;
        oval(g, x, y, 8 - f * 4, 8 - f * 4, gold ? "#ffe37a" : "#fff8dc");
      }
      if (show === n) {
        ring(g, X, aim.y, 25, gold ? "#ffd23c" : "#ffffff");
        oval(g, X, aim.y, 5, 5, "#ff4a34");
      }
    }
    if (stone) {
      const f = stone.age / FLIGHT,
        x = stone.fx + (stone.x - stone.fx) * f,
        y = stone.fy + (stone.y - stone.fy) * f - Math.sin(f * Math.PI) * 46;
      if (stone.gold) oval(g, x, y, 30 - f * 12, 30 - f * 12, "#ffe37a77");
      if (!art(g, stone.gold ? "slingstone" : "boulder", x, y, 40 - f * 18, { rot: stone.age * 14 })) oval(g, x, y, 17 - f * 8, 17 - f * 8, stone.gold ? "#ffd23c" : "#6f7280");
    }
    david(g, whirl, power(), !stone && phase !== "fall", gold, red > 0 ? 1 : 0);
    if (!keyed && !pull && pulls < 2 && phase === "play" && !stone) {
      const u = (c.t % 1.5) / 1.5;
      line(g, 520, 790, 520, 790 + 130 * u, "#ffffff88", 10);
      ring(g, 520, 790 + 130 * u, 27, "#fff6cd");
      text(g, "↓", 520, 790 + 130 * u, 36);
    }
    // danger closes in from the edges
    const fear = Math.max(red * 0.75, clamp((near - 0.62) * 1.5, 0, 0.55) * (0.65 + 0.35 * Math.sin(t * 9)));
    if (fear > 0.02 && phase !== "fall") {
      const v = g.createRadialGradient(360, 560, 260, 360, 560, 640);
      v.addColorStop(0, "#ff200000");
      v.addColorStop(1, "#ff2000");
      g.globalAlpha = fear;
      g.fillStyle = v;
      g.fillRect(-20, -20, 760, 1040);
      g.globalAlpha = 1;
    }
    g.restore();
    if (mend) art(g,"pwheart",470,828,62);
    // armor left on the giant
    if (phase !== "fall")
      for (let i = 0; i < 5; i++) {
        const on = i < armor();
        oval(g, 288 + i * 36, 176, 14, 14, "#2a1420aa");
        oval(g, 288 + i * 36, 176, 10, 10, on ? "#e8a63f" : "#ffffff33");
      }
  }
  onSurge(c, () => {
    gold = true;
    dizzy = Math.max(dizzy, 4);
    wind = 0;
    threat = undefined;
  });
  return {
    draw,
    update,
    solve,
    act,
    dir,
    down(p: Pt) {
      if (phase === "fall") return;
      reserved = queued = -1;
      // The pull starts wherever the thumb lands. Low on the screen there is less room, so it counts for more.
      pull = { x: p.x, y: p.y, dx: 0, dy: 0, gain: Math.max(2.9, 545 / Math.max(48, 925 - p.y)) };
      keyed = false;
    },
    move(p: Pt) {
      if (pull) {
        pull.dx = p.x - pull.x;
        pull.dy = p.y - pull.y;
      }
    },
    cancel() { pull = undefined; },
    up(p: Pt) {
      if (!pull) return;
      pull.dx = p.x - pull.x;
      pull.dy = p.y - pull.y;
      const far = pull.dy > 24,
        aim = drag();
      pull = undefined;
      if (far && !stone && cool <= 0.18 && (phase === "play" || phase === "final")) {
        pulls++;
        cool = 0;
        shoot(aim);
      } else if (!far && (phase === "play" || phase === "final")) {
        if (phase === "final" && Math.hypot(p.x - brow().x, p.y - brow().y) < 100) return act();
        if (call) {
          for (let i = 0; i < 3; i++) {
            const a = rockAt(i);
            if (Math.hypot(p.x - a.x, p.y - a.y) > 78) continue;
            keyed = true;
            lane = i;
            if (stone || cool > 0) queued = i;
            else reserved = i;
            read = reading(c, 0);
            return;
          }
        }
        if (threat && Math.hypot(p.x - threatAt().x, p.y - threatAt().y) < 86)
          return shoot({ x: threatAt(FLIGHT).x - wind, y: threatAt(FLIGHT).y });
        if (p.y < 420 && call) return;
        shoot(p);
      }
    },
    dbg: () => ({
      phase,
      read,
      lane,
      marked: !!call,
      want: call ? call.options.indexOf(call.target) : -1,
      pull,
      ready: !stone && cool <= 0 && (phase === "play" || phase === "final"),
      blocked: [0, 1, 2].map((i) => covered(i, t + FLIGHT)),
      threat: !!threat && threat.age > 0.25,
      near,
      gold,
      armor: armor(),
      rocks: [0, 1, 2].map((i) => rockAt(i, t + FLIGHT)),
      wind,
      stone: !!stone,
      brow: brow(),
    }),
  };
}
