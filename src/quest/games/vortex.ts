// CONTRACT fixed: [] swappable: [rail ports]
import { art, scene } from "./paint";
import { across, stage } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";
import { clamp, placed } from "../draw";
import { line, oval, slab, ring, retain, type G } from "./field";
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
  goal: 8,
  howto: {
    es: "Gira, ventila el conducto indicado y desciende sin tocar espinas.",
    en: "Rotate, vent the named lane and dive past the spikes.",
  },
  make: (c) => guided(c, "tunel", () => descent(c, true)),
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
};
export function descent(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const l = c.level ?? 1, shape = l - 1;
  const [land, core, invader, color, n] = ([
    ["space","asteroid","alien1a","#58f5ff",12],
    ["peaks","crystal","jetblue","#98ffb3",13],
    ["mine","e-battery","e-beetle","#ffd574",16],
    ["ruins","e-ufo","alien2a","#ff90c9",15],
    ["deep","crab","jellyfish","#59e0ff",12],
    ["station","mothship1","shipviolet","#ffd069",16],
    ["planet","bossalien","alien3a","#ff99e0",15],
    ["cyber","dragonblue","jetwhite","#81ffc0",16],
    ["volcano","dragonred","jetred","#ffac60",18],
    ["night","dragonviolet","bat","#e5acff",15],
  ] as const)[shape];
  const open = l === 2 || l === 7, full = 35 + l * 2;
  const initialLives = c.lives;
  let recoil = 0, impact = 0, active = false, repairs = 0, heart = 0;
  const remove = controls(c, "tunel", ["✹"]);
  let split = 0,
    lap = 0,
    shield = false,
    chain = 0;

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
  let rush = 0,
    rail = 0,
    tapped = -1,
    broken = 0,
    queued = false;
  const played = new Map<string, number>();
  function cue(sound: Parameters<GameCtx["sfx"]>[0], vol: number, x = 360, ms = 140) {
    const now = performance.now();
    if (now - (played.get(sound) ?? -Infinity) < ms) return;
    played.set(sound, now);
    c.sfx(sound, { pan: clamp((x - 360) / 390, -1, 1), vol });
  }
  function drill(dt: number) {
    rush -= dt;
    const depth = Math.abs(rush * 2 - 1);
    for (const m of bugs) {
      const distance = Math.abs(diff(rail, m.a));
      if (!m.alive || (distance > 1.1 && m.d > 0.22) || Math.abs(m.d - depth) > 0.16) continue;
      const p = point(m.a, m.d);
      m.alive = false;
      kills++;
      chain++;
      cue("pop", 0.5, p.x);
      c.fx.burst(p.x, p.y, color, 12);
    }
    if (rush <= 0.5 && rush + dt > 0.5) {
      spikes[wrap(rail + 1)] = spikes[wrap(rail - 1)] = 0;
      recoil = 0.52;
      impact = 0.055;
      if (c.progress === c.goal) {
        cue("boombig", 0.85);
        for (const m of bugs) {
          if (!m.alive) continue;
          const p = point(m.a,m.d);
          c.fx.burst(p.x,p.y,color,18);
          m.alive = false;
          kills++;
        }
        spikes.fill(0);
      } else c.sfx("jump");
      c.fx.burst(360, 515, color, 24);
    }
  }
  const wrap = (a: number) => (open ? clamp(a, 0, n - 1) : (a + n) % n);
  const diff = (a: number, b: number) => (open ? a - b : ((a - b + n * 1.5) % n) - n / 2);
  const angle = (a: number) => (open ? (a / (n - 1) - 0.5) * 4.95 : (a * Math.PI * 2) / n);
  const point = (a: number, d: number) => {
    const r = 54 + 223 * d ** 1.6,
      b = angle(a) + (l >= 6 ? (1 - d) * 0.57 : 0);
    let x = Math.sin(b),
      y = -Math.cos(b);
    if (l === 6) {
      const scale = 0.96 / (Math.abs(x)+Math.abs(y));
      x *= scale;
      y *= scale;
    }
    if (l >= 8) {
      const petals = l === 8 ? 4 : l === 9 ? 6 : 5;
      const scale = 0.837 + 0.15 * Math.cos(petals*b);
      x *= scale;
      y *= scale;
    }
    if (l === 7) {
      const arc = 4.5 * (a/(n-1)-0.5);
      return { x:360+r*Math.sin(arc), y:490+r*Math.cos(arc) };
    }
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
    if (shape === 4) y *= 0.6 + 0.72 * Math.abs(x);
    return { x: 360 + r * x, y: 522 + r * y };
  };
  // The landscape viewport ends at 800. Reserve space for the full round
  // picture, whose physical height follows the wider horizontal scale.
  function socket(i: number) {
    const pos = point(i, 0.82);
    if (stage.wide) pos.y = clamp(pos.y, 316, stage.b - 116);
    return pos;
  }
  function turn(p: Pt) {
    active = true;
    tapped = -1;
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
    active = true;
    if (vent && ports.includes(target)) {
      tapped = target;
      cue("servo", 0.42, point(target, 1).x);
      return;
    }
    if (dive) {
      spikes[wrap(Math.round(lane))] = 0;
      flash = 0.45;
      cue("tick", 0.4);
      return;
    }
    if (!charges) {
      queued = true;
      cue("tick", 0.4);
      return;
    }
    queued = false;
    charges--;
    flash = 0.56;
    cue("thunder", 0.72);
    for (const m of bugs) {
      if (m.alive) kills++;
      m.alive = false;
    }
  }
  function damage() {
    if (immune > 0 || c.t < 5 || (vent && (!active || wait < 3.7 || tapped >= 0))) return;
    chain = 0;
    if (shield) {
      shield = false;
      immune = 1;
      const q = point(lane, 1);
      effect(c, "guard", q.x, q.y);
      cue("guard", 0.66, q.x);
      return;
    }
    immune = 1.8;
    const p = point(lane, 1);
    c.hurt(p.x, p.y);
    c.fx.burst(p.x, p.y, "#ff5669", 16);
  }
  let vent: Round | undefined,
    next = 1.2,
    cooldown = 0,
    wait = 0,
    hold = 0,
    last = -1;
  let fireHold = 0;
  const ports = [0, 4, 8];
  function coolant(dt: number, k: number) {
    if (!radio) return;
    if (!c.cruising && !vent && age > next && c.progress < c.goal) {
      active = false;
      vent = c.round(3);
      rays.length = 0;
      wait = 0;
      tapped = -1;
      hold = 0;
      // Never offer a port under a parked ship. Waiting to hear a word
      // cannot select one, even when the current steering target is in transit.
      let start = (spawn + l + c.progress) % n;
      for (let step = 0; step < n; step++) {
        const resting = wrap(Math.round(target));
        if (![0, Math.floor(n / 3), Math.floor(2 * n / 3)].some(offset => (start + offset) % n === resting)) break;
        start = (start + 1) % n;
      }
      for (let i = 0; i < 3; i++) ports[i] = (start + Math.floor((i * n) / 3)) % n;
      ports.splice(0, 3, ...placed(ports, (k) => socket(k).x, (k) => socket(k).y, vent.options.map((w) => w.es))); // "derecha" in the opening furthest to the right, "arriba" in the highest
    }
    if (!vent) return;
    wait += dt;
    if (k !== last || tapped !== k || Math.abs(diff(lane, k)) > 0.1 || !ports.includes(k))
      hold = 0;
    else hold += dt;
    last = k;
    if (hold < 0.105) return;
    tapped = -1;
    const w = vent.target,
      ok = w === vent.options[ports.indexOf(k)];
    const p = socket(k);
    if (ok && c.combo === 2 && repairs < 2 && c.lives < initialLives) {
      repairs++;
      heart = 1;
      c.lives++;
    }
    c.answer(ok, p.x, p.y, w);
    if (ok) {
      rush = 1;
      rail = k;
      shield = true;
      split = 14;
      charges = Math.max(charges, 1);
      spikes[k] = 0;
      immune = 1.5;
    } else {
      spikes[k] = 0.8;
      broken = 0.81;
      shield = false;
      split = 0;
      immune = 1.2;
      c.fx.burst(p.x, p.y, "#ff436a", 24);
      charges = 0;
    }
    vent = undefined;
    next = age + 2.45;
  }
  function update(dt: number) {
    if (c.over) return;
    if (impact > 0) { impact -= dt; return; }
    dt *= c.speed;
    recoil = Math.max(0, recoil-dt);
    if (heart > 0) {
      if (heart > 0.65 && heart-dt <= 0.65) cue("bell",0.42);
      heart = Math.max(0,heart-dt);
    }
    t += dt;
    broken -= dt;
    if (rush > 0) drill(dt);
    if (!vent && queued && charges && bugs.some((m) => m.d > 0.45)) burst();
    cooldown -= dt;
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
    if (v) active = true;
    if (tapped < 0 && v && Math.abs(diff(target, lane)) < 0.11) target = wrap(Math.round(lane) + v);
    const pace = dt * (tapped >= 0 ? 22 : 10);
    lane = wrap(lane + clamp(diff(target, lane), -pace, pace));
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
      if (dive >= 3.2) {
        c.fx.burst(360, 515, color, 44);
        c.finish(c.progress >= c.goal);
      }
      return;
    }
    age += dt;
    coolant(dt, k);
    // The climbers hold just inside the throat until the pilot commits.
    if (vent && !active && tapped < 0) return;
    const waveLimit = radio ? Math.ceil((full * (c.progress + 1)) / c.goal) : full;
    if (c.progress < c.goal && spawn < Math.min(full, waveLimit) && age > 1.18 + spawn * (1 - 0.024 * l) && cooldown <= 0) {
      cooldown = 0.92 - 0.022 * l;
      const a = (spawn * 5 + Math.floor(spawn / 3) * 2 + l) % n;
      bugs.push({
        a,
        d: 0.04,
        v: 0.174 + 0.008 * l + (spawn % 3) * 0.019,
        kind: l === 1 ? 0 : l === 2 ? 1 : l === 3 ? 2 :
          l === 4 ? 1 + spawn % 2 : l === 5 ? 3 : l >= 8 && spawn % 6 === 0 ? 2 : spawn % 4,
        flip: (l >= 4 && spawn % 4 === 0) || (l >= 6 && spawn % 7 === 1) ? (spawn % 3 ? 1 : -1) : 0,
        alive: true,
      });

      spawn++;
      if (spawn === full) {
        for (let i = 0; i < n; i++) if ((i + l) % 3 === 0) spikes[i] = 0.48;
      }
    }
    if (cool <= 0) {
      cool = 0.159;
      if (!vent) cue(split > 0 ? "zap" : "blow", 0.33, point(k, 1).x, 280);
      for (const offset of split > 0 ? [-1, 0, 1] : [0]) {
        const a = wrap(k + offset);
        // Occupied lanes fire from an inner turret, beyond the picture.
        const d = vent && ports.includes(a) ? 0.54 : 1;
        rays.push({ a, d, v: -2.35, alive: true, flip: 0 });
      }
    }
    for (const m of bugs) {
      if (!m.alive) continue;
      if (m.d < 1) {
        m.d = Math.min(1, m.d + dt * m.v);

        if ((m.kind === 2 || m.kind === 3) && m.d > 0.29) {
          m.timer = (m.timer ?? 0) + dt;

          if (m.timer > 1.55) {
            if (m.timer - dt <= 1.55) cue(m.kind === 2 ? "field" : "ratchet", 0.51, point(m.a, 1).x);
            if (l >= 9 && m.kind === 3) spikes[wrap(m.a + 1)] = Math.max(spikes[wrap(m.a + 1)], 0.42);
            if (m.kind === 2 && k === m.a && m.timer < 1.98) damage();
            if (m.kind === 3) spikes[m.a] = Math.max(spikes[m.a], m.d * 0.82);
          }
        }
        if (m.d > 0.54 && m.flip) {
          cue("swish", 0.35, point(m.a, m.d).x);
          m.a = wrap(m.a + m.flip);
          m.flip = 0;
        }
      } else {
        m.start ??= lap;
        const dir = Math.sign(diff(lane, m.a));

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

          if (m.kind === 1)
            for (const j of [-1, 1]) bugs.push({ a: wrap(m.a + j), d: m.d * 0.68, v: 0.21, alive: true, flip: 0 });
          if (++chain % 10 === 0) shield = true;
          kills++;
          cue(m.kind === 1 ? "bubbles" : m.kind === 2 ? "glass" : m.kind === 3 ? "tin" : "pop", 0.48, p.x);
          c.fx.burst(p.x, p.y, "#ffab84", 9);
          break;
        }
      if (s.alive && spikes[s.a] && s.d < spikes[s.a]) {
        cue("metalsmall", 0.38, point(s.a, s.d).x);
        spikes[s.a] = Math.max(0, spikes[s.a] - 0.14);
        s.alive = false;
      }
    }
    retain(bugs, (m) => m.alive);
    retain(rays, (s) => s.alive && s.d > 0);
    if (!bugs.length && (radio ? c.progress >= c.goal && rush <= 0 : spawn === full)) {
      for (let i = 0; i < n; i++) {
        if (l >= 2 && (i + l) % (l >= 8 ? 2 : 3) === 0) spikes[i] = 0.51;
      }
      spikes[rail] = 0;
      rays.length = 0;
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
    if (vent && wait > 1.25) {
      pin(vent.target);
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
  function pin(word: Round["target"]) {
    const i = vent?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    if (tapped !== ports[i]) cue("servo", 0.45, point(ports[i], 1).x);
    target = tapped = ports[i];
  }
  navigate(c, pin, pin);
  function draw(g: G) {
    g.fillStyle = "#0a0c27";
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, land, 0, {scroll: -t*5});
    if (painted) { g.fillStyle = "#070a2499"; g.fillRect(stage.l - 20, 0, stage.r - stage.l + 40, 1000); }
    if (stage.wide && !painted) for (let i = 0; i < 120; i++) oval(g, across(i * 211), 150 + ((i * 97) % 700), 2 + (i % 2), 2, "#9fb4ff66");
    const halo = g.createRadialGradient(360, 522, 9, 360, 522, 334);
    halo.addColorStop(0, color + "80");
    halo.addColorStop(0.35, color + "23");
    halo.addColorStop(1, "#12112b00");
    g.fillStyle = halo;
    g.fillRect(0, 199, 720, 650);
    oval(g, 360, 522, 39, 39, "#050722");
    for (let j = 0; j < 4; j++) ring(g, 360, 522, 18 + ((t * 68 + j * 12) % 48), color + "6a", 0.68);
    if (dive) for (let j = 0; j < 8; j++) ring(g, 360, 522, (dive * 301 + j * 52) % 416, color + "66");
    if (broken > 0) ring(g, 360, 522, broken * 340, "#ff514f");
    for (let i = 0; i < n; i++) {
      const a = point(i, 0),
        b = point(i, 1),
        active = i === wrap(Math.round(lane));
      if (l >= 6) {
        let prev = a;
        for (let j = 1; j <= 8; j++) {
          const next = point(i, j / 8);
          line(g, prev.x, prev.y, next.x, next.y, active ? "#ffeb7e" : color + "74", active ? 6 : 3);
          prev = next;
        }
      } else line(g, a.x, a.y, b.x, b.y, active ? "#ffeb7e" : color + "74", active ? 6 : 3);
      oval(g, b.x, b.y, 7, 7, color);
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

      if (dive) oval(g, b.x, b.y, 16, 16, spikes[i] ? "#ff5575" : "#44ebad");
    }
    if (!dive && (c.progress < c.goal || rush > 0.5)) {
      const size = (l === 5 || l === 10 ? 113 : 84) - 36*recoil;
      art(g, core, 360 + recoil*8*Math.sin(32*t), 522, size, {rot: Math.sin(t*2)*0.15});
      ring(g,360,522,53+8*recoil,color,1-c.progress/c.goal);
    }
    if (heart > 0) art(g,"pwheart",360-232*(1-heart),220+300*heart,50+30*Math.sin(heart*Math.PI));
    for (const m of bugs) {
      const a = point(m.a, m.d),
        w = 10 + m.d * 15;

      if (m.timer && m.timer < 2) {
        const b = point(m.a, 1);
        line(g, a.x, a.y, b.x, b.y, m.timer > 1.55 ? "#fff" : "#ff6657", m.timer > 1.55 ? 12 : 4);
        label(g, m.kind === 2 ? "⚡" : "▲", b.x, b.y, 23);
      }
      if (m.kind === 1) ring(g, a.x, a.y, w + 5, "#ffa036");
      if (art(g, m.kind === 2 ? "jellyfish" : invader, a.x, a.y, w * 2.7, {rot:Math.sin(t*5+m.a)*0.18})) continue;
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
    if (flash > 0) ring(g, 360, 510, flash * 560, "#a6ffff");
    const p = point(lane, Math.max(0, 1 - dive / 3.3));
    if (stage.wide) p.y = clamp(p.y, 254, stage.b - 54);
    if (vent) {
      // The small central sections of the lobed and triangular tubes compress
      // a normal lane. Render a short outrigger so the ship never hides the icon.
      for (const port of ports) {
        const a = socket(port);
        if (stage.wide) {
          // Dock beside a vertical port when the rim has no room behind it.
          const dy = (p.y - a.y) * 0.56;
          if (Math.abs(dy) < 83) {
            const clearance = Math.sqrt(83*83 - dy*dy);
            if (Math.abs(p.x - a.x) < clearance) {
              const side = a.x < 144 ? 1 : a.x > 576 ? -1 : p.x < a.x ? -1 : 1;
              const x = a.x + side * clearance;
              line(g,p.x,p.y,x,p.y,color,4);
              p.x = x;
            }
          }
          continue;
        }
        const d = Math.hypot(p.x - a.x, p.y - a.y);
        if (d >= 100) continue;
        const X = clamp(a.x + ((p.x - a.x) * 100) / Math.max(1, d), 39, 681);
        const Y = clamp(a.y + ((p.y - a.y) * 100) / Math.max(1, d), 241, 815);
        line(g, p.x, p.y, X, Y, color, 4);
        p.x = X;
        p.y = Y;
      }
    }
    if (rush > 0) {
      const f = 1 - Math.abs(rush * 2 - 1),
        b = point(rail, 0);
      p.x += (b.x - p.x) * f;
      p.y += (b.y - p.y) * f;
      const origin = point(rail, 1);
      line(g, origin.x, origin.y, p.x, p.y, color + "55", 42);
      line(g, origin.x, origin.y, p.x, p.y, color, 12);
      ring(g, p.x, p.y, 49, color);
    }
    g.save();
    g.translate(p.x, p.y);
    g.rotate(angle(lane) + Math.max(0, rush) * 6.28);
    if (!art(g, "shiphero", 0, 0, 84, { rot: Math.PI })) {
    for (const j of [-1, 1]) line(g, 0, 14, j * 34, -12, "#8ffcf6", 14);
    oval(g, 0, -5, 11, 18, "#fbffff");
    }
    if (immune > 0 || shield) ring(g, 0, 0, vent ? 35 : 42, "#fff");
    g.restore();
    if (vent && !dive)
      vent.options.forEach((w, i) => {
        const a = socket(ports[i]);
        const muzzle = point(ports[i], 0.54);
        oval(g, muzzle.x, muzzle.y, 9, 9, "#ffee91");
        c.item(g, w, vent!.mode, a.x, a.y, 102, { hl: +(c.hintOn && w === vent!.target) });
        ring(g, a.x, a.y, 60, "#ffbd76", Math.min(1, wait / 3.7));
        if (ports[i] === target) ring(g, a.x, a.y, 63 + Math.sin(t*6)*3, "#ffe264");
      });
    slab(g, 0, 149, 720, 51, "#141737", 12);
    label(g, "✦  " + kills + "   ◈ " + c.progress + " / " + c.goal, 182, 176);
    label(g, "✹ " + charges + "   ×" + chain, 540, 176);
  }
  onSurge(c, () => {
    charges++;
    split = 14;
  });
  return {
    destroy: remove,
    draw,
    update,
    solve,
    act: burst,
    dir(d: string) {
      if (d === "up") burst();
      if (d === "right" || d === "left") {
        active = true;
        tapped = -1;
        // Repeated key events on approach must not skip the rail before arrival.
        target = wrap(d === "right" ? Math.floor(lane + 0.1) + 1 : Math.ceil(lane - 0.1) - 1);
      }
    },
    down(p: Pt) {
      drag = p.y < 846;
      if (drag) turn(p);
      else burst();
    },
    move(p: Pt) {
      if (drag && c.ptr.down) turn(p);
    },
    dbg: () => ({
      t,
      shape,
      split,
      shield,
      tapped,
      lane,
      charges,
      kills,
      spawn,
      spikes,
      dive,
      crashes,
      open,
      bugs,
      ports,
      target,
      n,
      wait,
      live: !!vent,
    }),
  };
}
