import { plinth, token } from "./relief";
// Ladrillos de Palabras: break into Doubting Castle. Steer the rally at the named door; the ball
// catches fire and brings the wall down above it. Then break Giant Despair's lock and free the pilgrims.
import { chosen, navigate } from "./listening";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Round, Pt } from "../engine";
import { drawArt } from "../art";
import { art, fill, hasArt, light, scene, stones, who } from "./paint";
import { clamp } from "../draw";
import { actor, line, oval, ring, runner, slab, type G } from "./field";
import { debris, dread, poly, sky, text } from "./art";
export const ladrillos: GameDef = {
  id: "ladrillos",
  mechanic: "breakout",
  name: { es: "Ladrillos de Palabras", en: "Word Bricks" },
  icon: "🧱",
  theme: "castle",
  goal: 8,
  howto: {
    es: "Mueve la pala. Lanza la bola a la puerta correcta y derrumba el castillo.",
    en: "Move the paddle. Send the ball at the right door and bring down the castle.",
  },
  make: (c) => guided(c, "ladrillos", () => masonry(c)),
};
type Brick = Pt & { hue: number; fall: number };
type Drop = Pt & { kind: "wide" | "multi" | "coin" | "rock" };
type Ball = Pt & { vx: number; vy: number; lock: number };
const py = 822,
  r = 15,
  left = 27,
  right = 693,
  top = 196,
  reach = 1.3,
  // Leave enough room for a whole eight-unit key step at the shortest paddle tip.
  scoringFace = .84, neutral = .12;
const LOOK = [
  { sky: ["#8fc7e8", "#f6e3b4", "#c9b07a"], brick: ["#b9836a", "#a8725c", "#c89478"], hill: "#7f9a62" },
  { sky: ["#f0a86a", "#f9dca2", "#b98a5a"], brick: ["#9a6a72", "#8a5a66", "#ad7a80"], hill: "#8a6a52" },
  { sky: ["#6f8596", "#b9c4bd", "#6d7a68"], brick: ["#7e8794", "#6d7684", "#8f99a6"], hill: "#4f6052" },
  { sky: ["#51356f", "#c96a78", "#5a3a4a"], brick: ["#6c5a8c", "#5d4c7c", "#7f6ca0"], hill: "#3f2a42" },
  { sky: ["#0a1230", "#2b2f5e", "#191a33"], brick: ["#46507c", "#3a4370", "#56618f"], hill: "#141830" },
];
export function masonry(c: GameCtx) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    zone = Math.min(4, Math.floor((level - 1) / 2)),
    look = LOOK[zone],
    bits = debris();
  let ledge=0, ledgeX=0;
  const [land, tower, masonry, keeper, missile] = [
    ["g1", "keep", "brick", "guardia", "ironball"],
    ["r28", "r-windmill", "crate", "r-crow", "ballgreen"],
    ["snow", "pbcastle", "platsnow", "dragonblue", "snowball"],
    ["lagoon", "r-hiddenhouse", "platwood", "crocshut", "ballblue"],
    ["r23", "r-lockgate", "platbrass", "goliat-3", "ballyellow"],
    ["desert", "r-arch", "stoneblock", "robotguard", "ballred"],
    ["night", "r-castle", "platstone", "ogro-1", "ballviolet"],
    ["cyber", "portal", "platsteel", "dragonviolet", "ironball"],
    ["volcano", "burnthouse", "platlava", "dragonred", "ballred"],
    ["r30", "keep", "stoneblock", "giant1", "ballyellow"],
  ][level - 1];
  const towers = [
    [3,3,2,1,1,1,2,3,3], [1,3,5,2,1,2,5,3,1],
    [6,4,3,1,0,1,3,4,6], [5,2,5,0,1,0,5,2,5],
    [2,6,2,2,1,2,2,6,2], [6,5,1,0,0,0,1,5,6],
    [2,3,6,1,1,1,6,3,2], [6,1,4,2,0,2,4,1,6],
    [3,6,4,1,2,1,4,6,3], [6,3,6,2,2,2,6,3,6],
  ][level - 1];
  const seals = level < 3 ? 1 : level < 5 ? 2 : level < 10 ? 3 : 4;
  let finalShot = false, intent = false, listen = 0, freeze = 0, buffered = false;
  let shards = 0, guard = 0, stunned = 0, shock = 0, impactX = 360;
  let lined = -1, focus = 0, hook = false;
  const full = c.lives;
  const heard = new Map<string, number>();
  function cue(name: Parameters<GameCtx["sfx"]>[0], px: number, vol = 0.45) {
    const now = performance.now();
    if (now - (heard.get(name) ?? -Infinity) < 135) return;
    heard.set(name, now);
    c.sfx(name, { vol, pan: clamp((px - 360) / 400, -1, 1) });
  }
  const b: Ball = { x: 360, y: py - 30, vx: 0, vy: 0, lock: -1 };
  const extras: Ball[] = [],
    drops: Drop[] = [],
    bricks: Brick[] = [],
    trail: Pt[] = [];
  let x = 360,
    goto = 360,
    angle = 0.35, // between two doors, so a stray first tap chooses nothing
    ready = true,
    t = 0,
    drain = 0,
    wide = 0,
    small = 0,
    fire = 0,
    wait = 0,
    returns = 0,
    shake = 0,
    red = 0,
    rage = 0,
    boss = false,
    chains = seals,
    free = 0,
    throwIn = 3,
    touched = false,
    holding = false,
    streak = 0;
  let call: Round | undefined,
    shut: { i: number; age: number; ok: boolean } | undefined;
  // Two towers, a curtain wall and battlements: 9 columns, tall at the sides and the middle.
  for (let col = 0; col < 9; col++) {
    const high = towers[col];
    for (let row = 0; row < high; row++) bricks.push({ x: 56 + col * 76, y: 416 - row * 38, hue: (col * 2 + row) % 3, fall: 0 });
  }
  const total = bricks.length;
  const half = () => (wide > 0 ? 138 : small > 0 ? 66 : 104 - level * 1.5);
  const speed = () => (430 + level * 13 + Math.min(returns, 8) * 14) * (wide > 6 ? 0.85 : 1);
  function door(i: number, when = t): Pt {
    const slide = level === 1 ? 0 : level === 2 ? 12 : zone === 2 ? 16 : 28;
    return {
      x: 130 + i * 230 + Math.sin(when * (0.8 + level * 0.04) + i * 1.9) * slide,
      y: 526 + (level === 3 ? (i === 1 ? -16 : 25) : level === 4 || level === 8 || zone === 4 ? Math.sin(when * 1.2 + i * 2.1) * 26 : 0),
    };
  }
  const lockAt = (when = t): Pt => ({ x: 360 + Math.sin(when * (.57 + level * .048)) * (level < 3 ? 97 : 210), y: 500 + (level >= 5 ? 48 * Math.sin(when * 1.5) : 0) });
  const spots = () => (boss ? 1 : call && wait <= 0 ? 3 : 0);
  const spot = (i: number, when = t) => (boss ? lockAt(when) : door(i, when));
  // Stormy nights slam a shutter over one door at a time. The ball only bounces off it.
  const shuttered = (i: number, when = t) => (zone === 3 || level === 10) && !boss && !finalShot && Math.floor(when / 1.5) % 5 === [0, 2, 4][i];
  function angleTo(i: number, bx: number, delay = 0) {
    let when = t + delay,
      p = spot(i, when);
    for (let k = 0; k < 3; k++) {
      when = t + delay + Math.hypot(p.x - bx, py - p.y - 60) / speed();
      p = spot(i, when);
    }
    return Math.atan2(p.x - bx, py - 28 - p.y);
  }
  // An aim close to a door locks on to it, so a hit is always a choice and never a stray bounce.
  function lockOn(a: number, bx: number, delay = 0) {
    let best = -1,
      gap = 0.13,
      second = 9;
    for (let i = 0; i < spots(); i++) {
      const d = Math.abs(angleTo(i, bx, delay) - a);
      if (d < gap) {
        second = best < 0 ? 9 : gap;
        gap = d;
        best = i;
      } else second = Math.min(second, d);
    }
    // Halfway between two doors is nobody's choice.
    return second - gap < 0.09 ? -1 : best;
  }
  const mirror = (v: number) => {
    const w = right - left;
    return right - Math.abs(((((v - left) % (w * 2)) + 2 * w) % (w * 2)) - w);
  };
  /** Where and when the falling ball meets the paddle. */
  function landing() {
    if (b.vy <= 0) return;
    const time = (py - 28 - b.y) / b.vy;
    return time < 0 ? undefined : { x: mirror(b.x + b.vx * time), time };
  }
  /** Paddle position that sends the falling ball to door i, or past all of them for -1. */
  function steer(i: number) {
    const l = landing();
    if (!l) return b.x;
    const h = half();
    let safe = l.x;
    // Prefer the bounce that hits door i. If it is out of reach, take one that hits nothing.
    for (const off of [i < 0 ? 0.97 : angleTo(i, l.x, l.time) / reach, 0.97, -0.97, 0.45, -0.45, 0.25, -0.25]) {
      const px = clamp(l.x - off * h, -30, 750),
        real = (l.x - px) / h;
      const lock = (boss || Math.abs(real) > neutral) && Math.abs(real) < scoringFace ? lockOn(real * reach, l.x, l.time) : -1;
      if (i >= 0 && lock === i) return px;
      const tip = Math.abs(real) > 0.94,
        near = Math.min(...[0, 1, 2].slice(0, spots()).map((k) => Math.abs(angleTo(k, l.x, l.time) - real * reach)));
      if (lock < 0 && (tip || near > 0.2)) {
        safe = px;
        break;
      }
    }
    return safe;
  }
  function next() {
    if (!finalShot && c.progress === c.goal - 1) {
      boss = true;
      rage = 1;
      shake = 0.6;
      c.setPrompt({ say: "" });
      cue("giantlaugh", 360, 0.65);
      return;
    }
    intent = hook = false;
    lined = -1;
    focus = 0;
    listen = 4;
    buffered = false;
    call = c.round(3);
    // A ball already in the air was aimed at the old doors. It may not choose for the new ones.
    b.lock = -1;
    for (const e of extras) e.lock = -1;
  }
  next();
  function launch(ball: Ball, a: number, i: number) {
    ball.vx = Math.sin(a) * speed();
    ball.vy = -Math.cos(a) * speed();
    ball.lock = i;
  }
  function serve() {
    if (free || c.over) return;
    if (drain > 0) { buffered = true; return; }
    if (!ready) {
      // A second press reels in a descending ball, never chooses a door.
      const l = landing();
      if (l) goto = l.x;
      cue("tick", x, .33);
      return;
    }
    intent = true;
    const i = lockOn(angle, b.x);
    ready = false;
    launch(b, i < 0 ? angle : angleTo(i, b.x), i);
    c.sfx("jump");
  }
  // A picture tap aims at the moving door, including the next return from the paddle.
  // A late tap may miss the catch, but cannot accidentally choose its neighbour.
  function aimAt(word: Round["target"]) {
    if (!call || wait > 0 || boss) return;
    const i = call.options.indexOf(word);
    if (i < 0) return;
    intent = touched = true;
    if (ready) {
      angle = angleTo(i, b.x);
      serve();
      if (!ready) launch(b, angle, i);
    } else if (b.vy > 0) goto = steer(i);
  }
  navigate(c, aimAt, aimAt);
  function crumble(px: number, n: number) {
    const near = bricks.filter((p) => !p.fall).sort((p, q) => Math.abs(p.x - px) - Math.abs(q.x - px) || q.y - p.y);
    near.slice(0, n).forEach((p, k) => (p.fall = 0.001 + k * 0.05));
  }
  function smash(i: number, ball: Ball) {
    const p = door(i);
    ball.lock = -1;
    ball.vy = Math.abs(ball.vy);
    if (!call) return;
    if (shuttered(i)) {
      cue("metal", p.x);
      c.fx.burst(ball.x, ball.y, "#c9d4e8", 12);
      return;
    }
    const ok = call.options[i] === call.target;
    c.answer(ok, p.x, p.y);
    c.setPrompt({ say: "" });
    impactX = p.x;
    shock = .52;
    freeze = .054;
    intent = false;
    shut = { i, age: 0, ok };
    if (ok) {
      streak++;
      if(streak%3===0){
        ledgeX=Math.max(95,Math.min(625,p.x)); ledge=t+4.5;
        for(const q of bricks) if(!q.fall && Math.abs(q.x-ledgeX)<78)q.fall=.001+Math.abs(q.y-420)*.0007;
      }
      if (finalShot) {
        free = .001;
        drops.length = extras.length = 0;
        c.fx.confetti(c.W);
        cue("confetti", p.x);
      }
      if (streak % 3 === 0 && shards) {
        shards--;
        if (c.lives < full) c.lives++;
        cue("harp", p.x);
      }
      if (level === 2 || level === 4) wide = 5.6;
      if (level === 3 || level === 4 || level === 8) stunned = 2.8;
      if (level === 5 || level === 7 || level === 10) guard = 1;
      if (level === 6 || level >= 9) {
        for (const k of [-1, 1]) if (extras.length < 4)
          extras.push({ x:p.x, y:p.y - 52, vx:k * speed() * .62, vy:-speed() * .78, lock:-1 });
        cue("magic", p.x);
      }
      fire = 1.5;
      returns = 0;
      shake = 0.45;
      ball.vy = -Math.abs(ball.vy);
      const standing = bricks.filter((q) => !q.fall).length;
      crumble(p.x, c.progress >= c.goal ? standing : Math.min(standing, Math.max(3, standing - Math.round(total * (1 - c.progress / c.goal)))));
      bits.add(p.x, p.y, "#8a5a34", 22, 1.3);
      c.fx.burst(p.x, p.y, "#ffb347", 34);
      if (streak % 3 === 0) drops.push({ x: p.x, y: p.y, kind: "multi" });
    } else {
      streak = 0;
      red = 0.8;
      shake = 0.3;
      rage = 1;
      small = 5;
      wide = 0;
      guard = 0;
      stunned = 0;
      drops.push({ x: p.x, y: p.y + 40, kind: "rock" });
      if (++shards >= 3 && !c.over) {
        c.fx.burst(x, py, "#ff7c51", 50);
        c.finish(false);
      }
    }
    wait = ok ? 1.48 : 1.6;
  }
  function hitLock(ball: Ball) {
    const p = lockAt();
    ball.lock = -1;
    ball.vy = Math.abs(ball.vy);
    hook = false;
    chains--;
    freeze = .065;
    impactX = p.x;
    shock = .52;
    shake = 0.5;
    rage = 1;
    bits.add(p.x, p.y, "#c9a64a", 18, 1.2);
    cue(chains ? "chain" : "giantfall", p.x, 0.7);
    c.fx.burst(p.x, p.y, "#ffe37a", 36);
    if (chains <= 0) {
      boss = false;
      finalShot = true;
      wait = .92;
      drops.length = extras.length = 0;
    }
  }
  function fly(ball: Ball, dt: number) {
    const steps = Math.ceil((speed() * dt) / 8);
    if (Math.abs(ball.vx) < 12) ball.vx = ball.vx < 0 ? -12 : 12;
    for (let k = 0; k < steps; k++) {
      if (ball === b && ball.lock >= 0 && ball.vy < 0 && spots()) {
        // Follow the moving frame until impact, even on a steep cross-court bank.
        const p = spot(ball.lock);
        const a = Math.atan2(p.x - ball.x, Math.max(1, ball.y - p.y));
        ball.vx = Math.sin(a) * speed();
        ball.vy = -Math.cos(a) * speed();
      }
      ball.x += (ball.vx * dt) / steps;
      ball.y += (ball.vy * dt) / steps;
      if (ball.x < left || ball.x > right) {
        ball.x = mirror(ball.x);
        cue("block", ball.x, 0.32);
        ball.vx *= -1;
      }
      if (ball.y < top) {
        cue("stone", ball.x, 0.36);
        ball.y = top;
        ball.vy = Math.abs(ball.vy);
      }
      // doors and the giant's lock
      // Falling balls drop past the doors, so nothing gets trapped behind them.
      for (let i = 0; i < spots() && ball.vy < 0; i++) {
        const p = spot(i);
        const w = boss ? 48 : 60;
        if (Math.abs(ball.x - p.x) < w + r && Math.abs(ball.y - p.y) < w + r) {
          const pick = chosen(c);
          if (ball.lock === i && (boss || (call && (!pick || call.options[i] === pick)))) {
            if (boss) hitLock(ball);
            else smash(i, ball);
            if (free || c.over) return;
          } else if (ball.lock >= 0 && i !== ball.lock) {
            continue;
          } else if (ball.y > p.y) {
            cue("wood", ball.x);
            // A loose ball bounces off without choosing anything.
            ball.lock = -1;
            const side = Math.abs(ball.x - p.x) > Math.abs(ball.y - p.y);
            if (side) {
              ball.vx = Math.sign(ball.x - p.x || 1) * Math.abs(ball.vx || 60);
              ball.x = clamp(p.x + Math.sign(ball.x - p.x || 1) * (w + r + 1), left, right);
            } else {
              ball.vy = Math.sign(ball.y - p.y || 1) * Math.abs(ball.vy);
              ball.y = p.y + Math.sign(ball.y - p.y || 1) * (w + r + 1);
            }
          }
          break;
        }
      }
      for (const q of bricks) {
        if (q.fall || Math.abs(ball.x - q.x) > 37 + r || Math.abs(ball.y - q.y) > 18 + r) continue;
        q.fall = 0.001;
        if (Math.random() < 0.2) drops.push({ x: q.x, y: q.y, kind: Math.random() < 0.3 ? "wide" : "coin" });
        cue(level === 3 ? "glass" : level === 4 || level === 2 ? "wood" : level === 8 ? "metal" : "brick", q.x);
        if (fire <= 0) {
          if (Math.abs(ball.x - q.x) / 37 > Math.abs(ball.y - q.y) / 18) ball.vx = Math.sign(ball.x - q.x) * Math.abs(ball.vx);
          else ball.vy = Math.sign(ball.y - q.y) * Math.abs(ball.vy);
        }
        break;
      }
      // Use the same intersection as landing() and the projected aim dots.
      // Even a few pixels of integration past the beam can turn a save into an answer.
      if(t<ledge && c.cruising && ball.vy>0 && ball.y>=680 && ball.y-ball.vy*dt/steps<680 && Math.abs(ball.x-ledgeX)<88){
        ball.vy=-Math.abs(ball.vy);ball.y=679;ledge=0;fire=Math.max(fire,2);
        c.fx.burst(ball.x,680,"#ffdb66",12);
      }
      if (ball.vy > 0 && ball.y >= py - 28 && ball.y - ball.vy * dt / steps < py - 28) {
        const contact = mirror(ball.x - (ball.y - py + 28) * ball.vx / ball.vy);
        if (Math.abs(contact - x) < half() + r) ball.x = contact;
      }
      const central = Math.abs(ball.x - x) <= half() * neutral && !chosen(c);
      if (ball === b && call && wait <= 0 && (!intent || central) && ball.vy > 0 && ball.y >= py - 28) {
        // Listening is safe even after a fast rally. Hold the return for a fresh aim.
        x = goto = ball.x;
        ball.y = py - 30;
        ball.vx = ball.vy = 0;
        angle = .35;
        ready = true;
        intent = false;
        cue("metal", x);
        return;
      }
      if (ball.vy > 0 && ball.y > py - 28 && ball.y < py + 8 && Math.abs(ball.x - x) < half() + r) {
        const a = clamp(((ball.x - x) / half()) * reach, -reach, reach);
        // Bonus balls only knock bricks loose. A last-moment save off the very tip of the paddle chooses nothing.
        const target = call && wait <= 0 ? chosen(c) : undefined;
        const at = (boss || Math.abs(ball.x - x) > half() * neutral) && Math.abs(ball.x - x) < half() * scoringFace ? lockOn(a, ball.x) : -1;
        // Do not score a fleeting line through another door while the player is steering.
        const i = ball !== b ? -1 : target && call ? call.options.indexOf(target) :
          boss ? (hook ? 0 : at) : intent && at === lined && focus >= .065 ? at : -1;
        if (ball === b) { focus = 0; lined = -1; }
        if (ball === b) returns++;
        ball.y = py - 28;
        launch(ball, i < 0 ? a : angleTo(i, ball.x), i);
        cue("pop", x);
      }
    }
  }
  function update(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    if (call && wait <= 0) listen = Math.max(0, listen - dt);
    dt *= c.speed;
    // Slow the approach for a new call. The ball still rebounds at full speed after a choice.
    if (call && wait <= 0 && listen > 0 && !ready && b.lock < 0 && b.vy > 0) dt *= .59;
    stunned = Math.max(0, stunned - dt);
    shock = Math.max(0, shock - dt);
    if ((zone === 3 || level === 10) && !boss && !finalShot && Math.floor(t / 1.5) !== Math.floor((t + dt) / 1.5)) cue("gate", 360);
    t += dt;
    shake = Math.max(0, shake - dt);
    red = Math.max(0, red - dt);
    rage = Math.max(0, rage - dt * 0.7);
    wide = Math.max(0, wide - dt);
    small = Math.max(0, small - dt);
    fire = Math.max(0, fire - dt);
    bits.update(dt);
    for (const q of bricks)
      if (q.fall) {
        const old = q.fall;
        q.fall += dt;
        if (old < 0.3 && q.fall >= 0.3) {
          cue("stone", q.x, 0.36);
          bits.add(q.x, q.y, look.brick[q.hue], 3, 0.7);
        }
      }
    for (let i = bricks.length - 1; i >= 0; i--) if (bricks[i].fall > 0.9) bricks.splice(i, 1);
    if (free) {
      free += dt;
      if (free < 1.6 && Math.random() < dt * 14) {
        bits.add(120 + Math.random() * 480, 300 + Math.random() * 200, look.brick[0], 6);
        shake = 0.3;
      }
      if (free > 2.9) c.finish(c.progress >= c.goal);
      return;
    }
    if (shut && (shut.age += dt) > 0.9) shut = undefined;
    if (c.cruising && wait > 0) wait = Math.max(wait, dt + .001);
    if (wait > 0 && (wait -= dt) <= 0) {
      call = undefined;
      next();
    }
    const key = Number(c.held("right")) - Number(c.held("left"));
    if (key) { intent = true; hook = false; }
    if (ready) {
      if (hook && boss && !drain) { angle = angleTo(0, b.x); serve(); return; }
      if (buffered && !drain) { buffered = false; serve(); return; }
      if (key) angle = clamp(angle + key * dt * 1.5, -reach, reach);
      if (drain > 0) drain = Math.max(0, drain - dt);
      x += clamp(360 - x, -dt * 900, dt * 900);
      b.x = x;
      b.y = py - 30;
      goto = x;
      return;
    }
    if (hook && boss && b.vy > 0) goto = steer(0);
    if (key) goto = x + key * 850 * dt;
    // The beam may slide partly off the board, so a ball in the corner can still be sent anywhere.
    goto = clamp(goto, -30, 750);
    const travel = clamp(goto - x, -dt * 1700, dt * 1700);
    x += travel;
    if (call && wait <= 0 && b.vy > 0) {
      const l = landing();
      const off = l ? (l.x - x) / half() : 2;
      const at = l && Math.abs(off) > neutral && Math.abs(off) < scoringFace ? lockOn(off * reach, l.x, l.time) : -1;
      // A long frame can cross a second doorway on the way to the
      // intended shot. Only credit time actually settled on this line.
      if (at !== lined || Math.abs(travel) > Math.max(8, 220 * dt)) {
        lined = at;
        focus = 0;
      } else focus += dt;
    } else { lined = -1; focus = 0; }
    const dot = trail.length < 12 ? {x:0,y:0} : trail.pop()!;
    dot.x = b.x; dot.y = b.y;
    trail.unshift(dot);
    if (call && wait <= 0 && !intent && listen && b.vy > 0) {
      const l = landing();
      if (l) goto = l.x;
    }
    fly(b, dt);
    for (const e of extras) if (!free && !c.over) fly(e, dt);
    for (let i = extras.length - 1; i >= 0; i--) if (extras[i].y > 1010) extras.splice(i, 1);
    if (free || c.over) return;
    if (boss && (throwIn -= dt * c.calm) <= 0) {
      throwIn = Math.max(2.4, 3.8 - level * 0.14);
      rage = 1;
      cue("giant", x);
      drops.push({ x: clamp(x + (Math.random() - 0.5) * 260, 60, 660), y: 330, kind: "rock" });
    }
    if (zone >= 2 && !boss && intent && (throwIn -= dt * c.calm) <= 0) {
      throwIn = 5.5 - zone * 0.5;
      cue("fall", 360);
      drops.push({ x: 80 + Math.random() * 560, y: 250, kind: "rock" });
    }
    for (const d of drops) {
      if (d.kind === "rock" && call && !intent && wait <= 0) continue;
      d.y += dt * (d.kind === "rock" ? 330 * c.calm * (stunned ? .22 : 1) : 190);
      if (d.y > py - 34 && d.y < py + 20 && Math.abs(d.x - x) < half() + 14) {
        d.y = 2000;
        if (d.kind === "rock") {
          if (guard) {
            guard = 0;
            cue("shatter", d.x);
            c.fx.burst(d.x, py - 34, "#6fe8ff", 21);
            continue;
          }
          small = 5;
          wide = 0;
          shake = 0.35;
          red = 0.35;
          bits.add(d.x, py - 20, "#6f7280", 12);
          cue("bad", d.x);
        } else if (d.kind === "wide") {
          wide = 9;
          small = 0;
          c.fx.popup(x, py - 60, "↔", "#7effe4");
          cue("power", d.x);
        } else if (d.kind === "multi") {
          for (const k of [-1, 1]) extras.push({ x, y: py - 40, vx: k * speed() * 0.6, vy: -speed() * 0.8, lock: -1 });
          cue("magic", d.x);
        } else {
          c.extraCoins++;
          c.fx.popup(d.x, py - 50, "+1", "#ffe37a");
          cue("coin", d.x);
        }
      }
    }
    for (let i = drops.length - 1; i >= 0; i--) if (drops[i].y > 1020) drops.splice(i, 1);
    if (b.y > 1010) {
      if ((!boss && (wait > 0 || !intent || listen > 0 || chosen(c))) || hook) {
        b.x = x = goto = clamp(b.x, 93, 627);
        b.y = py - 30;
        b.vx = b.vy = 0;
        b.lock = -1;
        angle = .35;
        ready = true;
        cue("power", x, .36);
        return;
      }
      const spare = extras.pop();
      if (spare) {
        Object.assign(b, spare);
        return;
      }
      ready = true;
      drain = 0.5;
      returns = 0;
      small = 0;
      angle = 0.35;
      streak = 0;
      red = 0.8;
      shake = 0.4;
      trail.length = 0;
      c.hurt(clamp(b.x, 60, 660), py + 60);
    }
  }
  function solve() {
    if (drain > 0 || free) return;
    const i = boss ? 0 : call && wait <= 0 ? call.options.indexOf(call.target) : -1;
    if (i >= 0) intent = true;
    if (ready) {
      if (i < 0) return;
      angle = angleTo(i, b.x);
      serve();
      return;
    }
    const l = landing();
    if (l) goto = i < 0 || wait > 0 || (l.time < 0.5 && shuttered(i, t + l.time + 0.5)) ? steer(-1) : steer(i);
    else goto = b.x;
  }
  /** The giant looks over his wall: he grins, grows angry, roars when the last lock is under fire, and is shocked when it breaks. */
  function giant(g: G) {
    const lean = Math.sin(t * 1.3) * 5,
      up = boss ? 0 : 14 - rage * 12,
      mood = free ? 4 : boss || rage > 0.75 ? 3 : rage > 0.35 ? 2 : 1;
    if (level < 10) {
      const y = 389 + up + (free ? free * free * 156 : 0) - (boss ? Math.abs(Math.sin(t * 4)) * 42 : 0);
      if (level === 1 || level === 5 || level === 7) who(g, keeper, 360 + lean, y, 176 + 19 * rage, t);
      else art(g, keeper, 360 + lean, y, 150 + 16 * rage, {at:1, rot:free ? free * 4 : .1 * Math.sin(t * 3)});
      return;
    }
    art(g, `giant${mood}`, 360 + lean + (free ? Math.sin(t * 40) * 6 : 0), 374 + up + (boss && !free ? -Math.abs(Math.sin(t * 6)) * 8 * rage : 0) + (free ? Math.min(300, free * free * 90) : 0), 206, { at: 1 });
  }
  function draw(g: G) {
    g.save();
    if (shake > 0) g.translate(Math.sin(t * 71) * shake * 16, Math.cos(t * 83) * shake * 11);
    const painted = scene(g, land, 0);
    if (!painted) sky(g, ...look.sky);
    if (zone === 4 && !painted) for (let i = 0; i < 24; i++) oval(g, (i * 137) % 720, 130 + ((i * 71) % 260), 2, 2, "#ffffff88");
    if (zone === 2 || zone === 3)
      for (let i = 0; i < 26; i++) {
        const X = (i * 97 + t * 60) % 760,
          Y = 120 + ((i * 173 + t * 700) % 860);
        line(g, X, Y, X - 6, Y + 26, "#ffffff3a", 2);
      }
    if (!painted) {
    poly(g, look.hill, -20, 560, 140, 490, 330, 545, 520, 480, 740, 555, 740, 1020, -20, 1020);
    // road up to the gate
    poly(g, look.sky[2], 300, 520, 420, 520, 640, 1020, 80, 1020);
    for (let i = 0; i < 12; i++) oval(g, 40 + ((i * 211) % 640), 640 + ((i * 97) % 340), 26, 6, "#00000018");
    }
    // the keep behind the wall
    const sunk = free ? Math.min(300, free * free * 60) : 0;
    g.save();
    g.translate(0, sunk);
    if (!(art(g, tower, 360, 450, 276, { at: 1 }))) {
      poly(g, look.brick[1], 206, 445, 206, 206, 514, 206, 514, 445);
      for (let i = 0; i < 6; i++) slab(g, 206 + i * 55, 184, 33, 34, look.brick[1], 3);
      poly(g, "#1d1426", 252, 445, 252, 290, 290, 238, 360, 220, 430, 238, 468, 290, 468, 445);
    }
    g.restore();
    giant(g);
    // the wall that holds the bricks up
    if (hasArt("brick")) for (let i = 0; i < 9; i++) stones(g, "brick", 15 + i * 76.7, 434, 78, 30);
    else slab(g, 14, 436, 692, 26, look.brick[1], 5);
    for (const q of bricks) {
      const f = Math.max(0, q.fall - 0.25),
        y = q.y + f * f * 900,
        shakeX = q.fall && q.fall < 0.3 ? Math.sin(t * 80) * 3 : 0;
      const scale = 1 - f * .96;
      plinth(g, q.x - 36*scale + shakeX, y - 17*scale, 72*scale, 30*scale, (level + q.hue) % 7, 7, f*7);
      if (!f && q.hue === 1) {
        g.save();
        g.globalAlpha *= .32;
        stones(g, q.fall ? "brickcrack" : masonry, q.x - 36 + shakeX, y - 17, 72, 30);
        g.restore();
      }
    }
    if(t<ledge && c.cruising)plinth(g,ledgeX-86,692,172,14,3,9);
    if (painted) light(g, zone, 0.18); // wall, keep and giant stand in the same light as the land
    // doors
    const shown = call;
    if (shown && !boss)
      for (let i = 0; i < 3; i++) {
        if (shut?.i === i && shut.ok) continue;
        const p = door(i),
          sad = shut?.i === i ? Math.sin(shut.age * 40) * 6 : 0;
        for (const k of [-1, 1]) line(g, p.x + k * 34, 455, p.x + k * 34, p.y - 50, "#4a3a34", 6);
        g.save();
        g.translate(sad, 0);
        g.save();
        actor(g, p.x, p.y);
        if (!drawArt(g, "doorboard", p.x, p.y, 142)) {
          slab(g, p.x - 64, p.y - 64, 128, 128, "#3b2418", 16);
          slab(g, p.x - 58, p.y - 58, 116, 116, "#8a5a34", 12);
          for (const k of [-1, 0, 1]) line(g, p.x + k * 38, p.y - 54, p.x + k * 38, p.y + 54, "#6d4426", 4);
        }
        g.restore();
        g.restore();
        if (shuttered(i) && !art(g, "shutter", p.x, p.y, 140)) {
          slab(g, p.x - 62, p.y - 62, 124, 124, "#59657a", 12);
          for (let k = 0; k < 4; k++) line(g, p.x - 50, p.y - 42 + k * 28, p.x + 50, p.y - 42 + k * 28, "#8a97ad", 7);
        }
        g.restore();
      }
    if (boss && !free) {
      const p = lockAt();
      for (let i = 0; i < 9; i++) {
        const f = i / 8;
        if (i % 3 < chains) oval(g, 360 + (p.x - 360) * f, 396 + (p.y - 430) * f, 9, 6, "#c9d4e8");
      }
      g.save();
      actor(g, p.x, p.y);
      if (!drawArt(g, "lock", p.x, p.y - 6, 122)) {
        ring(g, p.x, p.y - 32, 25, "#d7dfec");
        slab(g, p.x - 42, p.y - 28, 84, 70, "#8a6414", 12);
        slab(g, p.x - 37, p.y - 23, 74, 60, chains === 1 ? "#ff9a4a" : "#f0c04a", 9);
        oval(g, p.x, p.y, 9, 9, "#3b2418");
        slab(g, p.x - 4, p.y, 8, 20, "#3b2418", 2);
      }
      if (chains < 3) line(g, p.x - 30, p.y - 18, p.x - 8, p.y + 4, "#3b2418", 4);
      if (chains < 2) line(g, p.x + 30, p.y - 14, p.x + 6, p.y + 20, "#3b2418", 4);
      g.restore();
      g.restore();
      for (let i=0;i<chains;i++) art(g,"key", 360 + 53 * (i - (chains - 1) / 2), 421, 43);
      ring(g, p.x, p.y, 75 + Math.sin(t * 5) * 7, "#ffe7a2");
    }
    if (shock > 0) art(g, red > 0 ? "e-comet" : "e-boom", impactX, 502 - 100 * (.52 - shock), 212 - shock * 185, {alpha:Math.min(1,shock * 5)});
    bits.draw(g);
    // freed pilgrims run out of the gate
    if (free > 0.7)
      for (let i = 0; i < 3; i++) {
        const f = free - 0.7 - i * 0.25;
        if (f > 0) runner(g, 360 + (i - 1) * f * 150, 470 + f * 150, t + i, "freed", { friend: true });
      }
    // the aim: dots from the paddle, and a ring on the door this bounce will hit
    if (!free && !drain) {
      const l = ready ? { x: b.x, time: 0 } : landing();
      const off = l ? (l.x - x) / half() : 9;
      if (l && l.time < 1.1 && Math.abs(off) <= 1.12) {
        const a = ready ? angle : clamp(off * reach, -reach, reach),
          i = Math.abs(off) < scoringFace || ready ? lockOn(a, l.x, l.time) : -1,
          A = i < 0 ? a : angleTo(i, l.x, l.time),
          far = i < 0 ? 250 : (py - 60 - spot(i).y) / Math.cos(A);
        for (let k = 1; k * 26 < far; k++)
          oval(g, mirror(l.x + Math.sin(A) * k * 26), py - 28 - Math.cos(A) * k * 26, 5, 5, i < 0 ? "#ffffff99" : "#ffe37a");
        if (i >= 0 && (ready || boss || (i === lined && focus >= .065))) {
          const p = spot(i, t);
          ring(g, p.x, p.y, 74 + Math.sin(t * 10) * 3, "#ffe37a");
        }
      }
    }
    for (const d of drops) {
      g.save();
      actor(g, d.x, d.y);
      if (d.kind === "rock") {
        if (!drawArt(g, "boulder", d.x, d.y, 58, { rot: d.y / 60 })) oval(g, d.x, d.y, 27, 27, "#7a7686");
      } else if (d.kind === "coin" && drawArt(g, "coin", d.x, d.y, 54)) {
        // (a painted coin)
      } else {
        oval(g, d.x, d.y, 25, 25, "#fff8dc");
        text(g, { wide: "↔", multi: "●●", coin: "✦" }[d.kind], d.x, d.y, d.kind === "multi" ? 22 : 30, "#e8902a", "#fff8dc");
      }
      g.restore();
      g.restore();
    }
    trail.forEach((p, i) => oval(g, p.x, p.y, 13 - i, 13 - i, fire > 0 ? (i % 2 ? "#ffd23c99" : "#ff6a2a99") : "#ffffff44"));
    for (const e of extras) if (!art(g, "ironball", e.x, e.y, 27)) oval(g, e.x, e.y, 12, 12, "#bfe9ff");
    if (!free) {
      if (fire > 0) oval(g, b.x, b.y, 26, 26, "#ff7a2a88");
      if (!token(g,fire>0?39:15,b.x,b.y,fire>0?55:r*2.6,t*3) && !art(g, fire > 0 ? "pbfire" : missile, b.x, b.y, fire > 0 ? 58 : r * 2.5)) {
        oval(g, b.x, b.y + 2, r + 2, r + 2, "#2a1420");
        oval(g, b.x, b.y, r, r, fire > 0 ? "#ffd23c" : "#e9eef6");
        oval(g, b.x - 4, b.y - 5, 5, 5, "#ffffff");
      }
    }
    // Keep the plates above falling debris and the steel shutters.
    if (shown && !boss && wait <= 0)
      for (let i = 0; i < 3; i++) {
        const p = door(i);
        c.item(g, shown.options[i], shown.mode, p.x, p.y, 106, { box: 110, hl: +(c.hintOn && shown.options[i] === shown.target) });
        // A returning ball briefly goes behind the plate. Show its exit below.
        if (!ready && b.vy > 0 && Math.hypot(b.x - p.x, b.y - p.y) < 68)
          ring(g, b.x + (p.y + 72 - b.y) * b.vx / b.vy, p.y + 72, r, "#fff8dc");
        if (shuttered(i)) art(g, "lock", p.x, p.y + 80, 46);
      }
    // paddle: a stout ram beam carried on two wheels
    const w = half();
    if (wide > 0 || small > 0) { g.globalAlpha = 0.5; slab(g, x - w - 5, py - 20, w * 2 + 10, 42, small > 0 ? "#ff5a4a" : "#3fe6b4", 20); g.globalAlpha = 1; }
    if (!fill(g, "ram", x - w, py - 17, w * 2, 36)) {
      slab(g, x - w, py - 13, w * 2, 28, "#3b2418", 13);
      slab(g, x - w + 3, py - 12, w * 2 - 6, 22, small > 0 ? "#c0504a" : wide > 0 ? "#3fc6a4" : "#c58a4a", 11);
      for (const k of [-1, 1]) slab(g, x + k * (w - 20) - 7, py - 13, 14, 26, "#e8c15a", 4);
      line(g, x - w + 30, py - 6, x + w - 30, py - 6, "#ffffff66", 3);
    }
    if (call && !ready && !wait) ring(g, x, py, w * neutral, "#b6fff4");
    if (guard) art(g, "bigshield", x, py + 20, 54);
    if (stunned) art(g, "ice", x, py + 20, 48);
    if (!free) for (let i=0;i<3;i++) art(g, i < shards ? "r-crack" : "crystal", 311 + 49*i, 915, 46);
    if (!touched && ready && !holding) {
      const u = (c.t % 1.6) / 1.6;
      for (let i=0;i<3;i++) {
        const p = door(i);
        ring(g, p.x, p.y, 74 + u * 17, "#ffedac", 1 - u);
      }
    }
    if (free < 0.1) dread(g, Math.max(red * 0.7, b.vy > 0 && b.y > 700 && Math.abs(b.x - x) > w ? 0.22 : 0));
    g.restore();
  }
  // A corner return can require the beam centre 30 units outside the board.
  // Leave the middle under the finger. In the last fifth of either side,
  // progressively extend the reach, leaving room for the thumb at the bezel.
  function paddleX(px: number) {
    const edge = Math.min(px, 720 - px);
    if (edge >= 144) return px;
    const centre = 144 - (144 - Math.max(18, edge)) * (174 / 126);
    return px < 360 ? centre : 720 - centre;
  }
  function point(p: Pt) {
    angle = p.y < py - 70 ? Math.atan2(p.x - b.x, py - 28 - p.y) : (p.x - 360) / 260;
    angle = clamp(angle, -reach, reach);
  }
  onSurge(c, () => {
    wide = 14;
    small = 0;
  });
  return {
    update,
    draw,
    solve,
    act: serve,
    dir(d: Dir) {
      hook = false;
      intent = true;
      if (d === "up") return serve();
      if (d === "down") return serve();
      const k = d === "right" ? 1 : -1;
      if (ready) {
        // step from door to door
        const at = [0, 1, 2].slice(0, spots()).map((i) => angleTo(i, b.x));
        angle = (k > 0 ? at.find((a) => a > angle + 0.05) : at.reverse().find((a) => a < angle - 0.05)) ?? angle;
      } else goto = (Math.sign(goto - x) === k ? goto : x) + k * 8;
    },
    down(p: Pt) {
      intent = true;
      hook = false;
      if (boss && Math.hypot(p.x - lockAt().x, p.y - lockAt().y) < 100) {
        hook = true;
        if (ready) { angle = angleTo(0, b.x); serve(); }
        else { goto = steer(0); cue("tick", x); }
        return;
      }
      holding = true;
      if (ready) point(p);
      else goto = paddleX(p.x);
    },
    move(p: Pt) {
      if (!holding) return;
      if (ready) point(p);
      else goto = paddleX(p.x);
    },
    cancel() { holding = false; },
    up(p: Pt) {
      if (!holding) return;
      holding = false;
      if (ready) {
        point(p);
        touched = true;
        serve();
      }
    },
    dbg: () => ({
      ready: ready && drain <= 0 && !free,
      free,
      boss,
      x,
      b,
      angle,
      want: call && wait <= 0 ? call.options.indexOf(call.target) : -1,
      steer,
      angleTo: (i: number) => angleTo(i, b.x),
      landing: landing(),
      half: half(),
      shuttered: [0, 1, 2].map((i) => shuttered(i, t + (landing()?.time ?? 0) + 0.5)),
      doors: [0, 1, 2].map((i) => door(i)),
      wait,
      chains,
      bricks: bricks.length,
    }),
  };
}
