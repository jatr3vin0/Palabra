import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Round, Pt } from "../engine";
import { clamp } from "../draw";
import { glass, line, oval, slab, ring, retain, type G } from "./field";
function label(g: G, s: string, x: number, y: number, n = 28, color = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + n + "px system-ui";
  g.fillText(s, x, y);
}

export const tunel: GameDef = {
  id: "tunel",
  mechanic: "tube-shooter",
  name: { es: "El Túnel de Palabras", en: "Word Tunnel" },
  theme: "night",
  icon: "🕳️",
  goal: 3,
  howto: {
    es: "Gira, ventila el conducto indicado y desciende sin tocar espinas.",
    en: "Rotate, vent the named lane and dive past the spikes.",
  },
  make: (c) => guided(c,"tunel",()=>descent(c, true)),
};
type Bug = {
  a: number;
  d: number;
  v: number;
  flip: number;
  alive: boolean;
  kind?: number;
  timer?: number;
  start?: number;
  dir?: number;
  cargo?: Round;
};
export function descent(c: GameCtx, radio = false) {
  c.manualEnd = true;
  let l = (c as GameCtx & { level?: number }).level ?? 1,
    shape = (l - 1) % 5,
    n = [12, 13, 16, 15, 12][shape],
    open = shape === 1,
    full = 35 + l * 2;
  const names = [T.tubeCircle, T.tubeV, T.tubeSquare, T.tubeTriangle, T.tubeTie],
    nums = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];
  const stats = c as GameCtx & { maxLives?: number; score?: number };
  let split = 0,
    used = false,
    lap = 0,
    warp = false,
    shield = false,
    chain = 0;
  if (radio) c.say(names[shape]);
  const bugs: Bug[] = [],
    rays: Bug[] = [],
    spikes = Array<number>(n).fill(0);
  let lane = 0,
    target = 0,
    t = 0,
    spawn = 0,
    age = 0,
    cool = 0,
    charges = 1,
    dive = 0,
    crashes = 0,
    immune = 0,
    flash = 0,
    kills = 0,
    drag = false;
  const wrap = (a: number) => (open ? clamp(a, 0, n - 1) : (a + n) % n);
  const diff = (a: number, b: number) => (open ? a - b : ((a - b + n * 1.5) % n) - n / 2);
  const angle = (a: number) => (open ? (a / (n - 1) - 0.5) * 4.95 : (a * Math.PI * 2) / n);
  const point = (a: number, d: number) => {
    const r = 44 + 257 * d ** 1.6,
      b = angle(a);
    let x = Math.sin(b),
      y = -Math.cos(b);
    if (open) {
      x = (2 * a) / (n - 1) - 1;
      y = 0.83 - 1.68 * Math.abs(x);
      return { x: 360 + r * x, y: 510 + 257 * d ** 1.6 * y - 44 * (1 - d) };
    }
    if (shape === 2) {
      const scale = 0.91 / Math.max(Math.abs(x), Math.abs(y));
      x *= scale;
      y *= scale;
    }
    if (shape === 3) {
      let u = (a * 3) / n,
        i = Math.floor(u),
        f = u - i;
      x = Math.sin((i * 2 * Math.PI) / 3) * (1 - f) + Math.sin(((i + 1) * 2 * Math.PI) / 3) * f;
      y = -Math.cos((i * 2 * Math.PI) / 3) * (1 - f) - Math.cos(((i + 1) * 2 * Math.PI) / 3) * f + 0.18;
    }
    if (shape === 4) y *= 0.43 + Math.abs(x);
    return { x: 360 + r * x, y: 510 + r * y };
  };
  function turn(p: Pt) {
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      const q = point(i, 0.95),
        v = Math.hypot(p.x - q.x, p.y - q.y);
      if (v < best) {
        best = v;
        target = i;
      }
    }
  }
  function burst() {
    if (dive && !used && l < 9 && !warp) {
      warp = true;
      l += 2;
      shape = (l - 1) % 5;
      n = [12, 13, 16, 15, 12][shape];
      open = shape === 1;
      full = 35 + l * 2;
      spikes.length = n;
      spikes.fill(0);
      rays.length = 0;
      lane = target = age = spawn = dive = 0;
      vent = undefined;
      charges = 1;
      c.say(names[shape]);
      return;
    }
    if (!charges || dive) return;
    used = true;
    charges--;
    flash = 0.56;
    c.sfx("jump");
    for (const m of bugs) {
      if (m.cargo) continue;
      if (m.alive) kills++;
      m.alive = false;
    }
  }
  function damage() {
    if (immune > 0) return;
    chain = 0;
    if (shield) {
      shield = false;
      immune = 1;
      return;
    }
    immune = 1.8;
    const p = point(lane, 1);
    c.hurt(p.x, p.y);
    c.fx.burst(p.x, p.y, "#ff5669", 16);
  }
  let vent: Round | undefined,
    next = 1.2,
    wait = 0,
    hold = 0,
    last = -1;
  let lastCargo = -10,
    fireHold = 0;
  const ports = [2, 8];
  function coolant(dt: number, k: number) {
    if (!radio) return;
    if (!vent && age > next && c.progress < c.goal && spawn < full) {
      vent = c.round(2);
      wait = 0;
      hold = 0;
      ports[0] = (spawn + l) % 6;
      ports[1] = ports[0] + 6;
    }
    if (!vent) return;
    wait += dt;
    if (wait > 4.8) {
      spikes[ports[vent.options.indexOf(vent.target)]] = 0.73;
      vent = undefined;
      next = age + 1.4;
      return;
    }
    if (k !== last || wait < 1.1 || !ports.includes(k)) hold = 0;
    else hold += dt;
    last = k;
    if (hold < 0.42) return;
    const w = vent.target,
      ok = w === vent.options[ports.indexOf(k)];
    c.answer(ok, 360, 510, undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      split = 14;
      charges = Math.max(charges,1);
      spikes[k] = 0;
      immune = 1.5;
    } else {
      spikes[k] = 0.8;
      charges = 0;
    }
    vent = undefined;
    next = age + 1.2;
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    split -= dt;
    const prev = lane;
    if (c.held("down") || (drag && c.ptr.down)) {
      fireHold += dt;
      if (fireHold >= 0.85 && fireHold - dt < 0.85 && !dive) burst();
    } else fireHold = 0;
    immune -= dt;
    flash -= dt;
    cool -= dt;
    const v = +c.held("right") - +c.held("left");
    if (v && Math.abs(diff(target, lane)) < 0.11) target = wrap(Math.round(lane) + v);
    lane = wrap(lane + clamp(diff(target, lane), -dt * 10, dt * 10));
    lap += diff(lane, prev);
    const k = wrap(Math.round(lane));
    if (dive) {
      dive += dt;
      if (dive >= 3.15 - 1.45 * spikes[k] && spikes[k] > 0.18) {
        spikes[k] = 0;
        crashes++;
        immune = 0;
        damage();
        dive = 0.01;
        return;
      }
      if (dive >= 3.2) c.finish(true);
      return;
    }
    age += dt;
    coolant(dt, k);
    if (spawn < full && age > 1.18 + spawn * (1 - 0.024 * l)) {
      const a = (spawn * 5 + Math.floor(spawn / 3) * 2 + l) % n;
      bugs.push({
        a,
        d: 0.04,
        v: 0.174 + 0.008 * l + (spawn % 3) * 0.019,
        kind: spawn % 4,
        flip: spawn % 4 === 0 ? (spawn % 3 ? 1 : -1) : 0,
        alive: true,
      });
      if (radio && !vent && spawn % 11 >= 3 && spawn % 11 <= 8 && age > lastCargo + 8) {
        lastCargo = age;
        const cargo = c.round(2, { mode: "w2p" });
        bugs.push({ a: wrap(a + 3), d: 0.08, v: 0.19, alive: true, flip: 0, cargo, kind: charges ? 5 : 4 });
        next = age + 5.1;
      }
      spawn++;
      if (spawn === full) {
        for (let i = 0; i < n; i++) if ((i + l) % 3 === 0) spikes[i] = 0.48;
      }
    }
    if (cool <= 0) {
      cool = 0.159;
      for (const offset of split > 0 ? [-1, 0, 1] : [0])
        rays.push({ a: wrap(k + offset), d: 1, v: -2.35, alive: true, flip: 0 });
    }
    for (const m of bugs) {
      if (!m.alive) continue;
      if (m.d < 1) {
        m.d = Math.min(1, m.d + dt * m.v);
        if (m.cargo) {
          if (m.d >= 1) {
            m.alive = false;
            if (m.kind === 5) {
              if (c.lives < (stats.maxLives ?? 3)) c.lives++;
              else shield = true;
              c.sfx("good");
            }
          }
          continue;
        }
        if ((m.kind === 2 || m.kind === 3) && m.d > 0.29) {
          m.timer = (m.timer ?? 0) + dt;
          if (m.timer === dt && radio) c.say(m.kind === 2 ? T.zap : T.spines);
          if (m.timer > 1.55) {
            if (m.kind === 2 && k === m.a && m.timer < 1.98) damage();
            if (m.kind === 3) spikes[m.a] = Math.max(spikes[m.a], m.d * 0.82);
          }
        }
        if (m.d > 0.54 && m.flip) {
          m.a = wrap(m.a + m.flip);
          m.flip = 0;
        }
      } else {
        m.start ??= lap;
        const dir = Math.sign(diff(lane, m.a));
        if (dir !== m.dir && dir && radio) c.say(dir > 0 ? T.escapeRight : T.escapeLeft);
        m.dir = dir;
        m.a = wrap(m.a + dir * dt * (1.33 + l * 0.07));
        if (Math.abs(lap - m.start) >= n) {
          m.alive = false;
          kills++;
          continue;
        }
      }
      if (m.d >= 1 && m.start !== undefined && Math.abs(diff(lane, m.a)) < 0.49) {
        m.alive = false;
        damage();
      }
    }
    for (const s of rays) {
      s.d += dt * s.v;
      for (const m of bugs)
        if (m.alive && Math.abs(diff(m.a, s.a)) < 0.53 && Math.abs(s.d - m.d) < 0.07) {
          const p = point(m.a, m.d);
          m.alive = false;
          s.alive = false;
          if (m.kind === 5) {
            stats.score = Math.max(0, (stats.score ?? 0) - 8);
            bugs.push({ a: m.a, d: 0.16, v: 0.2, flip: 0, alive: true, kind: 2 });
            c.sfx("bad");
            break;
          }
          if (m.kind === 4) {
            charges = 1;
            c.sfx("good");
            break;
          }
          if (m.kind === 1)
            for (const j of [-1, 1]) bugs.push({ a: wrap(m.a + j), d: m.d * 0.68, v: 0.21, alive: true, flip: 0 });
          if (++chain % 10 === 0) shield = true;
          kills++;
          c.fx.burst(p.x, p.y, "#ffab84", 6);
          c.sfx("pop");
          break;
        }
      if (s.alive && spikes[s.a] && s.d < spikes[s.a]) {
        spikes[s.a] = Math.max(0, spikes[s.a] - 0.14);
        s.alive = false;
      }
    }
    retain(bugs, (m) => m.alive);
    retain(rays, (s) => s.alive && s.d > 0);
    if (spawn === full && !bugs.length) {
      dive = 0.01;
      c.sfx("flip");

      if (spikes.every(Boolean)) spikes[0] = 0;
    }
  }
  function solve() {
    if (dive) {
      target = spikes.findIndex((s) => !s);
      return;
    }
    if (vent && wait > 0.15) {
      target = ports[vent.options.indexOf(vent.target)];
      return;
    }
    let best = -99;
    for (const m of bugs) {
      if (m.kind === 5) continue;
      const v = m.d - Math.abs(diff(m.a, lane)) * 0.048;
      if (v > best) {
        target = wrap(Math.round(m.a));
        best = v;
      }
      if (charges && m.d > 0.86) {
        burst();
        break;
      }
    }
  }
  function draw(g: G) {
    g.fillStyle = "#0a0c27";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < n; i++) {
      const a = point(i, 0),
        b = point(i, 1),
        active = i === wrap(Math.round(lane));
      line(g, a.x, a.y, b.x, b.y, active ? "#ffeb7e" : "#5260ad", active ? 6 : 3);
      if (i !== n - 1 || !open)
        for (let j = 0; j < 7; j++) {
          const d = ((j + t * 0.86) % 7) / 7,
            p = point(i, d),
            q = point(i + 1, d);
          line(g, p.x, p.y, q.x, q.y, "#393b7a", 3);
        }
      if (spikes[i]) {
        const u = point(i, spikes[i]);
        line(g, a.x, a.y, u.x, u.y, "#ff486d", 10);
        oval(g, u.x, u.y, 8, 8, "#ffd9e6");
      }
      if (dive && spikes[i]) label(g, spikes[i] > 0.5 ? "hondo" : "corto", b.x, b.y - 20, 20);
      if (dive) oval(g, b.x, b.y, 16, 16, spikes[i] ? "#ff5575" : "#44ebad");
    }
    for (const m of bugs) {
      const a = point(m.a, m.d),
        w = 10 + m.d * 15;
      if (m.cargo) {
        c.item(g, m.cargo.target, m.cargo.mode, a.x, a.y, 65);
        label(g, (m.kind === 5 ? "♥ " : "✹ ") + m.cargo.target.es, a.x, a.y - 43, 19);
        continue;
      }
      if (m.timer && m.timer < 2) {
        const b = point(m.a, 1);
        line(g, a.x, a.y, b.x, b.y, m.timer > 1.55 ? "#fff" : "#ff6657", m.timer > 1.55 ? 12 : 4);
        label(g, m.kind === 2 ? T.zap : T.spines, b.x, b.y, 23);
      }
      if (m.kind === 1) ring(g, a.x, a.y, w + 5, "#ffa036");
      for (const j of [-1, 1]) {
        line(g, a.x, a.y, a.x + j * w, a.y - w * 0.73, "#ff9275", 8);
        line(g, a.x, a.y, a.x + j * w, a.y + w * 0.73, "#fa4e94", 8);
      }
      oval(g, a.x, a.y, w * 0.49, w * 0.49, "#fff4a4");
    }
    if (!dive)
      for (const s of rays) {
        const a = point(s.a, s.d);
        oval(g, a.x, a.y, 6, 6, "#fffba5");
      }
    if (vent && !dive)
      vent.options.forEach((w, i) => {
        const a = point(ports[i], 0.82);
        c.item(g, w, vent!.mode, a.x, a.y, 92, { hl: +(c.hintOn && w === vent!.target) });
        ring(g, a.x, a.y, 57, "#ffbd76", 1 - wait / 4.8);
        if (ports[i] === last && hold > 0) ring(g, a.x, a.y, 62, "#63fff8", hold / 0.42);
      });
    if (flash > 0) ring(g, 360, 510, flash * 560, "#a6ffff");
    const p = point(lane, Math.max(0, 1 - dive / 3.3));
    g.save();
    g.translate(p.x, p.y);
    g.rotate(angle(lane));
    for (const j of [-1, 1]) line(g, 0, 14, j * 34, -12, "#8ffcf6", 14);
    oval(g, 0, -5, 11, 18, "#fbffff");
    if (immune > 0 || shield) ring(g, 0, 0, 42, "#fff");
    g.restore();
    slab(g, 0, 149, 720, 51, "#141737", 12);
    label(g, "✦  " + (spawn - bugs.length) + " / " + full, 182, 176);
    label(g, names[shape], 540, 176);
    glass(g, 170, 857, 380, 130, "#282954", 26);
    if (split > 0) label(g, "↯ " + Math.ceil(split), 80, 923);
    label(g, chain + " ×", 635, 923);
    if (dive && !used && !warp && l < 9) label(g, "⤴ " + nums[l + 2], 360, 880, 22);
    label(g, dive ? "↓   " + Math.max(0, 2.35 - dive).toFixed(1) : "✹   " + charges, 360, 924, 43);
  }
  onSurge(c, () => { charges++; split=14; });
  return {
    draw,
    update,
    solve,
    act: burst,
    dir(d: string) {
      if (d === "right" || d === "left") target = wrap(Math.round(lane) + (d === "right" ? 1 : -1));
    },
    down(p: Pt) {
      drag = p.y < 846;
      if (drag) turn(p);
      else burst();
    },
    move(p: Pt) {
      if (drag && c.ptr.down) turn(p);
    },
    dbg: () => ({ t, shape, split, shield, warp, lane, charges, kills, spawn, spikes, dive, crashes, open }),
  };
}
