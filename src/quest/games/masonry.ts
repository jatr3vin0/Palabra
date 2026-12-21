import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Round, Pt } from "../engine";
import { clamp } from "../draw";
import { line, oval, slab, retain, type G } from "./field";
export const ladrillos: GameDef = {
  id: "ladrillos",
  mechanic: "breakout",
  name: { es: "Ladrillos de Palabras", en: "Word Bricks" },
  icon: "🧱",
  theme: "castle",
  goal: 3,
  howto: {
    es: "Rompe ambas paredes. Atrapa el objeto nombrado para ensanchar tu pala.",
    en: "Clear both walls. Catch the named supply to widen your paddle.",
  },
  make: (c) => guided(c, "ladrillos", () => masonry(c, true)),
};
type Brick = Pt & { hp: number; row: number };
const py = 903,
  r = 15,
  min = 31,
  max = 689,
  top = 225;
const hues = ["#fb768b", "#ffa764", "#ffcf61", "#55dcc2", "#67afe7"];
function label(g: G, t: string, x: number, y: number, s = 27, col = "#fff4de") {
  g.font = "900 " + s + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
function mirror(x: number) {
  const w = max - min;
  return max - Math.abs(((((x - min) % (w * 2)) + 2 * w) % (w * 2)) - w);
}
export function masonry(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const b = { x: 360, y: py - 32, vx: 0, vy: 0 };
  const bricks: Brick[] = [],
    trail: Pt[] = Array.from({ length: 9 }, () => ({ x: 360, y: 870 }));
  let wall = 0,
    x = 360,
    target = 360,
    ready = true,
    drain = 0,
    clear = 0,
    damage = 0,
    points = 0,
    streak = 0,
    longest = 0,
    returns = 0,
    behind = 0;
  let kit: Round | undefined,
    ky = 0,
    boost = 0,
    cool = 0;
  const extras: (typeof b)[] = [],
    caps: (Pt & { k: number })[] = [],
    shots: Pt[] = [];
  let laser = false,
    sticky = false,
    angle = 0.34,
    gun = 0,
    speedWarn = 0,
    tier = 0,
    warp = false,
    crab = 0,
    time = 0,
    bank = 0;
  const names = [T.chargeThree, T.laserM, T.aimM];
  const cx = (i: number) => 152 + 416 * i;
  let announce = 0,
    cue = 0,
    delay = 0;
  const paddleSpeed = 1550;
  const intercept = () => (b.vy > 0 ? (py - r - 13 - b.y) / b.vy : Infinity);
  const landingX = (seconds: number) => mirror(b.x + Math.max(0, seconds) * b.vx);
  function priority() {
    if (b.vy <= 0 || b.y >= py) return false;
    const seconds = intercept();
    // Make time for a cross-court save when the supply is on the far side.
    const crossing = Math.abs(landingX(seconds) - x) / paddleSpeed;
    return seconds < Math.max(0.54, crossing + 0.25);
  }
  function supply(dt: number) {
    boost -= Math.sign(boost) * Math.min(Math.abs(boost), dt);
    cool -= dt;
    if (!kit) return;
    // Keep a call from forcing a wrong catch while the player returns the ball.
    if (ky >= 695 && priority()) delay = 0.44;
    if (delay > 0) delay -= dt;
    else ky += dt * 183;
    if (ky < py - 37) return;
    const w = kit.target,
      hit = kit.options.findIndex(
        (_, i) => Math.abs(x - cx(i)) < width() / 2 + 19,
      );
    if (hit >= 0) {
      const ok = kit.options[hit] === w;
      c.answer(ok, x, py, undefined, true);
      boost = ok ? 11 : -3;
      if (ok) points += 400;
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
      c.fx.burst(x, py, ok ? "#66ffe3" : "#ff7766", 14);
    }
    kit = undefined;
    cool = 0.35;
  }
  const width = () =>
    Math.max(138, 216 - level * 4 - wall * 13) +
    (boost > 0 ? 124 : boost < 0 ? -42 : 0);
  const speed = () =>
    Math.min(
      1010,
      672 + level * 12 + wall * 24 + damage * 4 + Math.min(tier, 2) * 20,
    );
  function reset() {
    extras.length = caps.length = shots.length = 0;
    laser = sticky = warp = false;
    angle = 0.34;
    delay = 0;
    announce = 0.12;
    speedWarn = 0;
    kit = undefined;
    boost = 0;
    ready = true;
    b.x = target = x = 360;
    b.y = py - 32;
    b.vx = b.vy = 0;
    streak = 0;
    for (const p of trail) {
      p.x = b.x;
      p.y = b.y;
    }
  }
  function setup() {
    wall++;
    damage = 0;
    tier = 0;
    crab = -100;
    bricks.length = 0;
    const rows = 3 + Number(wall === 2) + Number(level >= 8);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < 7; i++) {
        if (wall === 2 && ((i === 3 && j > 0) || (j === rows - 1 && i % 2)))
          continue;
        const d = Math.abs(i - 3);
        if (level === 1 && wall === 1 && !d && j > 0) continue;
        if (
          (level === 2 && d === 3 && j === 0) ||
          (level === 3 && d === 0 && j !== 0) ||
          (level === 4 && j === 1 && d === 2) ||
          (level === 5 && j === 2 && d < 2) ||
          (level === 6 && j === 0 && d === 1) ||
          (level === 7 && j > 0 && d === 1) ||
          (level === 8 && d + j < 2) ||
          (level === 9 && j === 2 && d !== 1) ||
          (level === 10 && j % 2 && d % 2)
        )
          continue;
        const offset = level % 3 === 1 ? 0 : (i % 2) * 12;
        bricks.push({
          x: 75 + i * 95,
          y: 341 + offset + j * 62,
          hp:
            j === 0 && (i === 1 || (level === 1 && wall === 1 && i === 3))
              ? Infinity
              : j === 0 && (level + wall + i) % 4 === 0
                ? 2
                : 1,
          row: j,
        });
      }
    reset();
  }
  setup();
  function serve(dx = angle) {
    if (!ready || drain || clear || c.over) return;
    ready = false;
    b.vx = Math.sin(dx) * speed();
    b.vy = -Math.cos(dx) * speed();
    c.sfx("pop");
  }
  function collide(p: Brick, ball = b) {
    const b = ball;
    const dx = b.x - clamp(b.x, p.x - 45, p.x + 45),
      dy = b.y - clamp(b.y, p.y - 26, p.y + 26);
    if (dx * dx + dy * dy >= r * r || dx * b.vx + dy * b.vy >= 0) return false;
    if (Math.abs(dx) > Math.abs(dy)) {
      b.vx *= -1;
      b.x = p.x + Math.sign(dx) * (45 + r);
    } else {
      b.vy *= -1;
      b.y = p.y + Math.sign(dy) * (26 + r);
    }
    if (!Number.isFinite(p.hp)) return true;
    p.hp--;
    damage++;
    if (damage % 4 === 2)
      caps.push({ x: p.x, y: p.y, k: Math.floor(damage / 4) % 3 });
    if (radio && !kit && cool <= 0 && c.progress < c.goal) {
      kit = c.round(2);
      ky = 535;
    }
    streak++;
    points += streak * 10 * (1 + extras.length);
    if (streak === 5) {
      boost = 5;
      bank++;
    }
    longest = Math.max(streak, longest);
    c.fx.burst(b.x, b.y, hues[p.row], 7);
    c.sfx("tick");
    const factor = speed() / Math.hypot(b.vx, b.vy);
    b.vx *= factor;
    b.vy *= factor;
    return true;
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    cue -= dt;
    if (announce > 0 && (announce -= dt) <= 0 && radio && ready) c.say(T.aimM);
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (wall === 2) c.finish(true);
        else setup();
      }
      return;
    }
    if (drain) {
      drain -= dt;
      if (drain <= 0) {
        drain = 0;
        reset();
      }
      return;
    }
    const key = Number(c.held("right")) - Number(c.held("left"));
    if (ready && key) angle = clamp(angle + key * dt * 1.6, -1.1, 1.1);
    if (key) target = x + key * 850 * dt;
    const half = width() / 2;
    target = clamp(target, 16 + half, 704 - half);
    x += clamp(target - x, -dt * paddleSpeed, dt * paddleSpeed);
    if (ready) {
      b.x = x;
      return;
    }
    supply(dt);
    time += dt;
    gun -= dt;
    if (crab !== -100) crab -= dt;
    if (speedWarn > 0 && (speedWarn -= dt) <= 0) tier++;
    if (radio && !kit && cool <= 0 && damage > 2 && c.progress < c.goal) {
      kit = c.round(2);
      ky = 515;
    }
    if (laser && gun <= 0) {
      gun = 0.43;
      for (const j of [-1, 1])
        shots.push({ x: x + j * (half - 15), y: py - 20 });
    }
    for (const s of shots) {
      s.y -= dt * 690;
      const brick = bricks.find(
        (p) => p.hp > 0 && Math.abs(s.x - p.x) < 45 && Math.abs(s.y - p.y) < 31,
      );
      if (brick) {
        brick.hp--;
        points += 35;
        s.y = 0;
      }
    }
    retain(shots, (p) => p.y > top);
    for (const p of caps) {
      p.y += dt * 172;
      if (p.y > py - 29 && p.y < py + 17 && Math.abs(p.x - x) < half + 15) {
        if (radio) c.say(names[p.k]);
        if (p.k === 0 && !extras.length) {
          for (const j of [-1, 1]) extras.push({ ...b, vx: j * 380, vy: -570 });
        } else if (p.k === 1) laser = true;
        else if (p.k === 2) sticky = true;
        p.y = 1100;
      }
    }
    retain(caps, (p) => p.y < 1010);
    for (const p of extras) {
      p.x += dt * p.vx;
      p.y += dt * p.vy;
      if (p.x < min || p.x > max) {
        p.vx *= -1;
        p.x = mirror(p.x);
      }
      if (p.y < top) p.vy = Math.abs(p.vy);
      if (
        p.vy > 0 &&
        Math.abs(p.y - py + 21) < 21 &&
        Math.abs(p.x - x) < half + r
      )
        p.vy *= -1;
      for (const brick of bricks) if (brick.hp && collide(brick, p)) break;
    }
    retain(extras, (p) => p.y < 1000);
    if (damage > 3 && crab === -100) {
      crab = 0;
      if (radio) c.say(T.crabM);
    }
    if (
      crab <= 0 &&
      damage > 3 &&
      Math.hypot(b.x - 360 - 239 * Math.sin(time), b.y - 583) < 41
    ) {
      caps.push({ x: b.x, y: 583, k: 1 });
      crab = 8;
      b.vx *= -1;
      c.sfx("tick");
    }

    for (let i = trail.length - 1; i >= 0; i--) {
      const p = i ? trail[i - 1] : b;
      trail[i].x = p.x;
      trail[i].y = p.y;
    }
    const steps = Math.ceil(dt * 180);
    for (let i = 0; i < steps; i++) {
      b.x += (b.vx * dt) / steps;
      b.y += (b.vy * dt) / steps;
      if (b.x < min || b.x > max) {
        b.vx *= -1;
        b.x = mirror(b.x);
      }
      if (b.y < top) {
        b.y = 2 * top - b.y;
        b.vy = Math.abs(b.vy);
        behind++;
        warp = true;
      }
      if (
        b.vy > 0 &&
        b.y >= py - r - 13 &&
        b.y <= py &&
        Math.abs(b.x - x) < half + r
      ) {
        const a = clamp(((b.x - x) / half) * 1.14, -1.15, 1.15);
        b.vx = Math.sin(a) * speed();
        cue = 0.65;
        b.vy = -Math.sqrt(speed() ** 2 - b.vx ** 2);
        b.y = py - r - 13;
        returns++;
        if (returns % 4 === 0 && tier < 2) {
          speedWarn = 1;
          if (radio) c.say(T.fasterP);
        }
        if (Math.abs(a) < 0.09) {
          points += 150;
          c.fx.popup(x, 825, "+150", "#fff");
        }
        if (sticky) {
          angle = a;
          announce = 0.12;
          sticky = false;
          ready = true;
          return;
        }
        streak = 0;
        c.sfx("pop");
      }
      for (const p of bricks) if (p.hp && collide(p)) break;
      if (b.y > 1008) {
        laser = false;
        if (extras.length) {
          Object.assign(b, extras.pop()!);
          return;
        }
        drain = 0.98;
        c.hurt(x, py);
        return;
      }
    }
    retain(bricks, (p) => p.hp > 0);
    if (
      !bricks.some((p) => Number.isFinite(p.hp)) &&
      (wall === 1 || !radio || c.progress >= c.goal)
    ) {
      clear = 1.5;
      c.extraCoins += Math.min(5, longest);
      c.sfx("good");
    }
  }
  function pilot() {
    if (clear || drain) return;
    if (ready) {
      serve();
      return;
    }
    // Prioritize the earlier collision. Give the paddle time to reach the
    // requested supply before returning to the predicted ball intercept.

    if (kit && !priority()) {
      target = cx(kit.options.indexOf(kit.target));
      return;
    }
    if (b.vy <= 0) return;
    const tx = landingX(intercept());
    let nearest = Infinity,
      aim = tx;
    for (const p of bricks) {
      if (!Number.isFinite(p.hp)) continue;
      const dist = Math.abs(tx - p.x) + 0.6 * (py - p.y);
      if (dist < nearest) {
        nearest = dist;
        aim = tx - (Math.atan2(p.x - tx, py - p.y - 69) * width()) / 2.28;
      }
    }
    if (Math.abs(aim - tx) < 2 && returns % 3 === 2) aim += tx > 360 ? 28 : -28;
    target = aim;
  }
  function draw(g: G) {
    g.fillStyle = "#141c35";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 12; i++)
      line(g, 36 + i * 59, 216, 36 + i * 59, 976, "#242e4d", 2);
    for (let i = 0; i < 14; i++)
      line(g, 20, 219 + i * 58, 700, 219 + i * 58, "#242e4d", 2);
    for (const u of [10, 710]) line(g, u, 212, u, 933, "#6385a1", 11);
    line(g, 10, 210, 710, 210, "#6385a1", 10);
    label(g, "▤ " + wall + " / 2", 99, 184);
    label(g, String(points).padStart(6, "0"), 350, 184, 27, "#ffdb7d");
    label(g, "◆ " + bricks.length, 619, 184);
    for (const p of bricks) {
      slab(g, p.x - 45, p.y - 25, 90, 52, "#1b1027", 8);
      slab(g, p.x - 45, p.y - 26, 90, 47, hues[p.row], 8);
      line(g, p.x - 34, p.y - 17, p.x + 34, p.y - 17, "#fff8", 4);
      if (!Number.isFinite(p.hp)) {
        slab(g, p.x - 43, p.y - 23, 86, 45, "#ebad20");
        label(g, T.powerGold, p.x, p.y, 21);
      }
      if (p.hp === 2) {
        slab(g, p.x - 37, p.y - 10, 74, 22, "#32395e");
        label(g, T.silverG, p.x, p.y, 19);
      }
    }
    for (let i = 0; i < trail.length && !ready; i++)
      oval(g, trail[i].x, trail[i].y, 11 - i, 11 - i, "#7effe444");
    if (kit)
      kit.options.forEach((w, i) =>
        c.item(g, w, kit!.mode, cx(i), ky, 88, {
          hl: +(c.hintOn && w === kit!.target),
        }),
      );
    if (boost)
      label(
        g,
        (boost > 0 ? "↔ " : "→← ") + Math.ceil(Math.abs(boost)),
        x,
        950,
        24,
        boost > 0 ? "#7effe4" : "#ff7788",
      );
    if (ready) {
      for (let i = 1; i < 9; i++)
        oval(
          g,
          x + Math.sin(angle) * i * 28,
          b.y - Math.cos(angle) * i * 28,
          4,
          4,
          "#fff",
        );
    }
    if (crab <= 0 && damage > 3) {
      const u = 360 + 239 * Math.sin(time),
        v = 583;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++)
          line(
            g,
            u + side * 12,
            v + i * 4,
            u + side * (25 - i * 2),
            v + 7 + i * 4 + Math.sin(i + time * 12) * 4,
            "#ff9672",
            4,
          );
        oval(g, u + side * 24, v - 10, 9, 8, "#ed5143");
        oval(g, u + side * 29, v - 15, 4, 6, "#ffbf87");
      }
      oval(g, u, v, 19, 14, "#d93932");
      oval(g, u, v - 4, 18, 10, "#ff8661");
      for (const side of [-1, 1]) oval(g, u + side * 7, v - 7, 3, 4, "#222335");
    }
    for (const p of extras) oval(g, p.x, p.y, r, r, "#a9edff");
    for (const s of shots) line(g, s.x, s.y, s.x, s.y + 22, "#fc8", 6);
    for (const p of caps) {
      slab(g, p.x - 42, p.y - 15, 84, 30, "#116866");
      label(g, names[p.k], p.x, p.y, 16);
    }
    if (speedWarn > 0) label(g, T.fasterP, 360, 628, 22);
    if (warp && wall === 1)
      for (const i of [58, 662]) label(g, T.exitM, i, 245, 21);
    if (ready) label(g, T.aimM, 360, 697, 31, "#82ffe1");
    if (!drain) {
      oval(g, b.x, b.y, r, r, "#c4fffa");
      oval(g, b.x - 3, b.y - 4, 9, 9, "#fff");
    }
    const w = width();
    slab(g, x - w / 2, py - 13, w, 30, "#22cbb1", 14);
    slab(g, x - w / 2 + 17, py - 10, w - 34, 13, "#b3fafa", 5);
    for (const j of [-1, 1])
      oval(g, x + j * (w / 2 - 15), py + 1, 16, 16, "#ffa752");
    for (const j of [-1, 1])
      label(
        g,
        j === 1 ? "derecha" : "izquierda",
        x + j * w * 0.24,
        py,
        14,
        "#134148",
      );
    if (ready || cue > 0) {
      for (const j of [-1, 0, 1]) {
        const u = x + j * w * 0.36;
        line(g, u, py - 20, u + j * 34, py - 55, "#91fbea", 3);
        oval(g, u + j * 34, py - 55, 4, 4, "#fff");
      }
    }
    if (kit && delay > 0) label(g, "Ⅱ", 360, ky, 25);
    if (!boost) label(g, "× " + streak, 360, 960, 28, "#a7bce0");
    if (clear || drain) {
      slab(g, 126, 605, 468, 79, "#182240");
      label(g, clear ? "WALL CLEAR" : "BALL LOST", 360, 646, 30);
    }
  }
  onSurge(c, () => {
    boost = 14;
  });
  return {
    update: tick,
    draw,
    solve: pilot,
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    dir(d: Dir) {
      if (d === "down" && warp && wall === 1) {
        clear = 1.2;
        c.extraCoins += 2;
        warp = false;
        return;
      }
      if (d === "up") serve();
      else if (d !== "down") target = x + (d === "right" ? 67 : -67);
    },
    act() {
      serve();
    },
    down(p: Pt) {
      if (warp && wall === 1 && p.y < 300 && Math.abs(p.x - 360) > 225) {
        clear = 1.2;
        c.extraCoins += 2;
        warp = false;
        return;
      }
      if (ready)
        serve(p.y < 820 ? clamp(Math.atan2(p.x - x, py - p.y), -1, 1) : 0.34);
      target = p.x;
    },
    move(p: Pt) {
      if (ready) angle = clamp((p.x - x) / 160, -1, 1);
      target = p.x;
    },
    dbg: () => ({
      x,
      b,
      bank,
      extras,
      caps,
      sticky,
      tier,
      speedWarn,
      clear,
      points,
      angle,
      laser,
      warp,
      bricks,
      wall,
      damage,
      returns,
      longest,
      behind,
      boost,
      ky,
      kit,
      ready,
      drain,
    }),
  };
}
