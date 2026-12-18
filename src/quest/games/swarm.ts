import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { line, oval, ring, slab, retain, type G } from "./field";
export const neon: GameDef = {
  id: "neon",
  mechanic: "twin-stick",
  name: { es: "Enjambre de Neón", en: "Neon Swarm" },
  icon: "💠",
  theme: "night",
  goal: 3,
  howto: {
    es: "Dispara al núcleo nombrado. Sobrevive y escapa por el portal.",
    en: "Hit the named core. Survive and escape through the portal.",
  },
  make: (c) => guided(c, "neon", () => swarm(c, true)),
};
type Foe = Pt & {
  tag?: Round["target"];
  rich?: boolean;
  kind: number;
  hp: number;
  age: number;
};
type Pulse = Pt & { vx: number; vy: number };
function msg(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 27,
  col = "#e7ffff",
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function swarm(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const foes: Foe[] = [],
    shots: Pulse[] = [];
  let x = 360,
    y = 454,
    t = 0,
    spawnT = 0.2,
    id = 0,
    mx = 0,
    my = 0,
    dx = 0,
    dy = 0,
    fire = 0,
    immune = 0,
    charges = 2,
    burst = 0,
    score = 0,
    mult = 1,
    kills = 0,
    dead = 0,
    won = false;
  const gems: (Pt & { ttl: number; bonus: boolean; word?: Round["target"] })[] =
      [],
    seen = new Set<number>(),
    strength = [1, 1];
  let signal: Round | undefined,
    restored = 0,
    returnTime = 0,
    named = 0,
    unlocked = !radio,
    ripple = 0,
    rx = 0,
    ry = 0,
    tier = 0,
    combo = 0,
    magnet = 0;
  let double = false,
    tierTime = 0,
    richDrops = 0;
  const ready = () => unlocked && (!radio || c.progress >= c.goal);
  function gemsTick(dt: number) {
    ripple = Math.max(0, ripple - dt);
    returnTime -= dt;
    magnet -= dt;
    tierTime -= dt;
    double = false;
    for (const f of foes)
      if (f.age >= 0 && f.hp > 0 && f.tag && f.tag.id === signal?.target.id) {
        double = true;
        break;
      }
    for (const gem of gems) {
      gem.ttl -= dt;
      const d = Math.hypot(x - gem.x, y - gem.y);
      if (d < (magnet > 0 ? 208 : 77)) {
        gem.x += (x - gem.x) * dt * 7;
        gem.y += (y - gem.y) * dt * 7;
      }
      if (d > 35) continue;
      gem.ttl = 0;
      combo++;
      if (combo % 7 === 0) magnet = 3;
      if (gem.word && gem.word.id === signal?.target.id && returnTime > 0) {
        mult = Math.max(mult, restored);
        returnTime = 0;
      }
      mult = Math.min(50, mult + (double ? 2 : 1));
      if (radio && signal && Math.floor(mult / 8) > tier) {
        tier = Math.floor(mult / 8);
        tierTime = 2.4;
        c.fx.burst(x, y, "#ffda69", 26);
        c.say(signal.target.es);
      }
      score += mult * (double ? 24 : 12);
      c.sfx("flip");
    }
    retain(gems, (a) => a.ttl > 0);
    if (!signal) return;
    for (let i = 0; i < 2; i++) {
      const a = wells[i],
        weight = strength[i];
      const h = Math.hypot(a.x - x, a.y - y);
      if (h < 189) {
        x += (a.x - x) * dt * 0.25 * weight;
        y += (a.y - y) * dt * 0.25 * weight;
      }
      for (const p of shots)
        if (Math.hypot(p.x - a.x, p.y - a.y) < 235) {
          p.vx += (a.x - p.x) * dt * 2 * weight;
          p.vy += (a.y - p.y) * dt * 2 * weight;
        }
      for (const f of foes)
        if (f.age > 0 && Math.hypot(f.x - a.x, f.y - a.y) < 150) {
          f.x += (a.x - f.x) * dt * 0.42 * weight;
          f.y += (a.y - f.y) * dt * 0.42 * weight;
        }
    }
  }
  const gate = { x: 610, y: 266 };
  function pad(i: number, u: number, v: number) {
    const d = Math.max(1, Math.hypot(u, v));
    if (i === 0) {
      mx = u / d;
      my = v / d;
    } else {
      dx = u / d;
      dy = v / d;
    }
  }
  function panic() {
    if (!charges || dead || c.over) return;
    charges--;
    burst = 0.6;
    immune = 2;
    c.sfx("jump");
    for (const f of foes) if (Math.hypot(x - f.x, y - f.y) < 310) f.hp = 0;
  }
  // Keep both thumb identities even when they cross the midpoint.
  const fingers = new Map<number, number>();
  function pointer(e: PointerEvent) {
    if (!(e.target instanceof HTMLCanvasElement) || c.over) return;
    const r = e.target.getBoundingClientRect();
    const u = ((e.clientX - r.left) * 720) / r.width,
      v = ((e.clientY - r.top) * 1000) / r.height;
    if (e.type === "pointerdown") {
      if (v > 726 && Math.abs(u - 360) < 75) {
        panic();
        return;
      }
      fingers.set(e.pointerId, v < 726 ? 2 : u < 360 ? 0 : 1);
    }
    const i = fingers.get(e.pointerId);
    if (i === undefined) return;
    if (e.type === "pointerup" || e.type === "pointercancel") {
      pad(i, 0, 0);
      fingers.delete(e.pointerId);
      return;
    }
    if (i === 2) pad(1, u - x, v - y);
    else pad(i, u - (i ? 568 : 152), v - 858);
  }
  const events = [
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
  ] as const;
  if (typeof window !== "undefined")
    for (const k of events) window.addEventListener(k, pointer, true);
  function spawn(kind: number) {
    const side = (id * 7 + level) % 4,
      q = (id * 139 + level * 29) % 493;
    id++;
    if (kind === 0 && id % 5 === 0) kind = 3;
    if (radio && !seen.has(kind) && kind !== 2 && !call) {
      seen.add(kind);
      c.say(kind === 0 ? T.hunt : kind === 1 ? T.weave : T.drifter);
    }
    const rich = !!signal && (id % 3 === 0 || (t >= 40 && !unlocked));
    foes.push({
      kind,
      rich,
      tag:
        signal &&
        (rich
          ? signal.target
          : signal.options[0] === signal.target
            ? signal.options[1]
            : signal.options[0]),
      hp: kind === 2 ? 4 : 1,
      x: side === 0 ? 32 : side === 1 ? 688 : 96 + q,
      y: side === 2 ? 225 : side === 3 ? 695 : 211 + q,
      age: -1,
    });
  }
  const wells = [
    { x: 130, y: 340 },
    { x: 588, y: 588 },
  ];
  let call: Round | undefined,
    next = 0,
    warm = 0;
  function siphon(dt: number) {
    if (!radio || c.progress >= c.goal) return;
    if (!call && t >= next && c.progress < (Math.ceil(t / 15) * c.goal) / 3) {
      signal = call = c.round(2);
      warm = 1.45;
    }
    if (!call) return;
    warm -= dt;
    if (warm > 0) return;
    for (const shot of shots)
      for (let i = 0; i < 2; i++) {
        const u = wells[i];
        if (Math.hypot(u.x - shot.x, u.y - shot.y) > 45) continue;
        const w = call.target,
          ok = w === call.options[i];
        shot.x = -300;
        c.answer(ok, u.x, u.y, w, true);
        c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
        call = undefined;
        next = t + 3;
        if (ok) {
          strength[i] = 1;
          charges += 2;
          panic();
          score += 500;
        } else {
          // A wrong well already costs one life. Give the pilot time to move or pulse.
          immune = Math.max(immune, 2.5);
          c.fx.burst(u.x, u.y, "#ff555a", 24);
          strength[i] = Math.min(2.4, strength[i] + 0.45);
          spawn(0);
          spawn(1);
          spawn(0);
        }
        return;
      }
  }
  function tick(dt: number) {
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) {
        x = 360;
        y = 451;
        immune = 2.5;
        for (const f of foes) if (Math.hypot(x - f.x, y - f.y) < 146) f.hp = 0;
      }
      return;
    }
    t += dt;
    fire -= dt;
    spawnT -= dt;
    siphon(dt);
    gemsTick(dt);

    immune = Math.max(0, immune - dt);
    burst = Math.max(0, burst - dt);
    if (ready() && t >= 45 && Math.hypot(x - gate.x, y - gate.y) < 51) {
      won = true;
      c.finish(true);
      return;
    }
    if (t > 56) {
      c.finish(false);
      return;
    }
    if (spawnT <= 0) {
      spawnT = 0.94 - 0.17 * Math.min(2, Math.floor(t / 15)) - level * 0.015;
      spawn(t > 13 && id % 9 === 0 ? 2 : id % 3 === 2 ? 1 : 0);
      if (t > 30 && id % 3 === 0) spawn(0);
    }
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    const norm = Math.hypot(u, v);
    x += (norm ? u / norm : mx) * dt * 265;
    y += (norm ? v / norm : my) * dt * 265;
    if (fire <= 0 && (dx || dy)) {
      shots.push({ x, y, vx: dx * 783, vy: dy * 783 });
      fire = 0.116;
      c.sfx("tick");
    }
    for (const s of shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    for (const f of foes) {
      f.age += dt;
      if (f.age < 0 || f.hp <= 0) continue;
      const dist = Math.max(1, Math.hypot(f.x - x, f.y - y)),
        nx = (x - f.x) / dist,
        ny = (y - f.y) / dist;
      if (f.kind === 2) {
        if (dist < 254) {
          x -= nx * dt * 97;
          y -= ny * dt * 97;
        }
      } else {
        const speed = 96 + level * 3 + t * 0.94,
          side =
            f.kind === 3
              ? Math.cos(f.age * 2) * 174
              : f.kind === 1
                ? Math.sin(f.age * 5) * 132
                : 0;
        f.x = clamp(f.x + dt * (nx * speed - ny * side), 19, 701);
        f.y = clamp(f.y + dt * (ny * speed + nx * side), 211, 705);
      }
      for (const s of shots)
        if (
          s.x >= 0 &&
          Math.hypot(s.x - f.x, s.y - f.y) < (f.kind === 2 ? 38 : 25)
        ) {
          s.x = -200;
          f.hp--;
          if (!f.hp) {
            score += mult * 40;
            ripple = 0.55;
            rx = f.x;
            ry = f.y;
            const good = !!f.tag && f.tag.id === signal?.target.id;
            if (good) {
              if (t > 30 && !unlocked) {
                unlocked = true;
                c.fx.popup(x, y, "⚿", "#fff389");
              }
              if (++named % 3 === 0) {
                charges++;
                c.sfx("good");
              }
            }
            if (f.rich) {
              richDrops++;
              c.fx.burst(f.x, f.y, "#ffe170", 19);
            }
            for (let j = 0; j < (f.rich ? 3 : 1); j++)
              gems.push({
                x: f.x + Math.sin(j * 2) * 19,
                y: f.y + Math.cos(j * 2) * 18,
                ttl: 5,
                bonus: !!f.rich,
                word: f.tag,
              });
            if (good && shots.length >= 3) score += mult * 85;
            kills++;
            c.fx.burst(f.x, f.y, "#ff71dc", 7);
            break;
          }
        }
      if (f.hp && dist < (f.kind === 2 ? 51 : 35) && !immune) {
        f.hp = 0;
        restored = Math.ceil(mult / 2);
        returnTime = 6;
        mult = 0;
        combo = tier = 0;
        magnet = 0;
        dead = 1.06;
        c.hurt(x, y);
        return;
      }
    }
    x = clamp(x, 24, 696);
    y = clamp(y, 224, 691);
    retain(foes, (f) => f.hp > 0);
    retain(shots, (s) => s.x >= 0 && s.x <= 720 && s.y >= 196 && s.y < 720);
  }
  function update(dt: number) {
    const n = Math.ceil(dt * c.speed * 86);
    for (let i = 0; i < n && !c.over; i++) tick((c.speed * dt) / n);
  }
  function solve() {
    if (c.over || dead) return;
    let near = Infinity,
      target: Foe | undefined;
    let u = 360 + 221 * Math.cos(t * 0.94) - x,
      v = 452 + 155 * Math.sin(t * 0.94) - y;
    for (const f of foes) {
      const d = Math.hypot(x - f.x, y - f.y);
      if (d < near && f.age > -0.14) {
        near = d;
        target = f;
      }
      if (d < 138) {
        u += 1.75 * (x - f.x);
        v += 1.75 * (y - f.y);
      }
    }
    if (near < 65 && !immune) panic();
    if (t > 45 && ready()) {
      u = gate.x - x;
      v = gate.y - y;
    }
    pad(0, u, v);
    if (call && warm < 0.81) {
      const p = wells[call.options.indexOf(call.target)];
      pad(1, p.x - x, p.y - y);
    } else if (target) pad(1, target.x - x, target.y - y);
  }
  function draw(g: G) {
    g.fillStyle = "#090d25";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 16; i++)
      line(g, i * 48, 202, i * 48, 722, "#222344", 2);
    for (let i = 0; i < 12; i++)
      line(g, 0, 202 + i * 47, 720, 202 + i * 47, "#222344", 2);
    if (ripple > 0)
      for (let j = 0; j < 12; j++) {
        const b = 202 + 47 * j;
        for (let i = 0; i < 15; i++) {
          const a = i * 48,
            d = Math.hypot(a - rx, b - ry);
          line(
            g,
            a,
            b,
            a + 48,
            b + ripple * 33 * Math.sin(d * 0.035 + ripple * 11),
            "#6155b766",
            3,
          );
        }
      }
    if (signal)
      for (let i = 0; i < 2; i++)
        ring(
          g,
          wells[i].x,
          wells[i].y,
          strength[i] * (37 + 9 * Math.sin(t * 6)),
          signal.options[i] === signal.target ? "#5dd9ff77" : "#ff50d877",
        );
    for (const a of gems)
      oval(g, a.x, a.y, 7, 8, a.bonus ? "#ffd450" : "#49ffad");
    if (double || tierTime > 0)
      msg(g, (double ? "◆ ×2  " : "") + "×" + mult, 360, 219, 23, "#ffe075");
    if (magnet > 0) ring(g, x, y, 61, "#6fffa6");
    if (t >= 45 && ready()) {
      ring(g, gate.x, gate.y, 53, "#95ff92");
      msg(g, "↗", gate.x, gate.y, 47);
    }
    for (const f of foes) {
      const col = ["#ff557f", "#fdca48", "#ad79ff", "#8dffa8"][f.kind];
      if (f.tag && f.age < 0)
        c.item(g, f.tag, signal?.mode ?? "w2p", f.x, f.y, 55);
      if (f.age < 0) {
        ring(
          g,
          f.x,
          f.y,
          37 + 6 * Math.sin(t * 13),
          f.rich ? "#ffda69" : col,
          1 + f.age,
        );
        if (f.rich)
          msg(
            g,
            "×3",
            clamp(f.x, 50, 670),
            clamp(f.y - 47, 227, 671),
            19,
            "#ffe575",
          );
        continue;
      }
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.age * 2);
      if (f.kind === 2) {
        ring(g, 0, 0, 31, col);
        ring(g, 0, 0, 17, col);
        ring(g, 0, 0, 49, "#9777ff55");
      } else {
        g.strokeStyle = col;
        g.lineWidth = 6;
        g.strokeRect(-15, -15, 30, 30);
        if (f.kind === 1) line(g, -13, -13, 13, 13, col, 5);
      }
      g.restore();
      if (f.tag) c.item(g, f.tag, signal?.mode ?? "w2p", f.x, f.y, 42);
    }
    if (t > 30 && !unlocked && signal)
      c.item(g, signal.target, signal.mode, gate.x, gate.y, 64);
    if (call)
      call.options.forEach((w, i) => {
        const p = wells[i];
        ring(
          g,
          p.x,
          p.y,
          52,
          warm > 0 ? "#ffffff77" : "#5fffea",
          warm > 0 ? 1 - warm / 1.45 : 1,
        );
        c.item(g, w, call!.mode, p.x, p.y, 77, {
          hl: +(c.hintOn && w === call!.target),
        });
      });
    for (const s of shots)
      line(g, s.x, s.y, s.x - s.vx * 0.028, s.y - s.vy * 0.028, "#7fffe3", 7);
    if (!dead) {
      if (immune) ring(g, x, y, 32, "#b7ffcd");
      if (burst) ring(g, x, y, 310 * (1 - burst / 0.6), "#8afcff");
      oval(g, x, y, 21, 21, "#56f4ff");
      oval(g, x, y, 13, 13, "#153568");
      line(g, x, y, x + dx * 35, y + dy * 35, "#fff", 9);
    }
    msg(g, "◆ " + Math.min(3, 1 + Math.floor(t / 15)) + "/3", 95, 171, 23);
    msg(
      g,
      t < 45 ? Math.ceil(45 - t) + " s" : "↗ " + Math.ceil(56 - t),
      360,
      171,
      26,
      "#77ffd6",
    );
    msg(g, score + " ×" + mult, 592, 171, 23);
    slab(g, 0, 729, 720, 271, "#0e1733");
    for (let i = 0; i < 2; i++) {
      const u = i ? 568 : 152;
      ring(g, u, 858, 105, i ? "#ff80b6" : "#54cbff");
      oval(
        g,
        u + (i ? dx : mx) * 54,
        858 + (i ? dy : my) * 54,
        42,
        42,
        i ? "#934978" : "#2b6494",
      );
      msg(g, i ? "◎" : "✥", u, 858, 44);
    }
    slab(g, 291, 793, 138, 133, "#392c64", 27);
    msg(g, "◆ " + (named % 3) + "/3", 360, 754, 20);
    msg(g, "✧ " + charges, 360, 860, 31);
  }
  onSurge(c, () => {
    charges += 2;
    panic();
  });
  return {
    draw,
    update,
    solve,
    act: panic,
    hint() {
      if (signal) c.say(signal.target.es);
    },
    destroy() {
      if (typeof window !== "undefined")
        for (const k of events) window.removeEventListener(k, pointer, true);
    },
    dbg: () => ({
      word: signal?.target.es,
      target: call ? call.options.indexOf(call.target) : -1,
      warm,
      tier,
      double,
      richDrops,
      x,
      y,
      dx,
      dy,
      mx,
      my,
      t,
      kills,
      mult,
      named,
      unlocked,
      magnet,
      gems: gems.length,
      charges,
      dead,
      won,
      foes: foes.length,
    }),
  };
}
