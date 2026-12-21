import { onInterrupt } from "./interrupt";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Pt, Round, Session } from "../engine";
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
// Arena coordinates are also used by the collision pass. The two wells,
 // extraction lane and spawn edge pattern change with the floor plan.
const arenas = [
  { name:"Patio del Alba",  hue:"#68dfff", floor:"#10132e",  core:[[130,340],[588,588]], exit:[610,266], pylon:[], edges:[0,3,2,1], boon:"Pulso de reserva", gear:"charges" },
  { name:"Pasillo Partido", hue:"#ffb1d6", floor:"#3a1840",  core:[[130,335],[573,602]], exit:[602,268], pylon:[[304,344,36,0,0],[427,557,39,0,0]], edges:[0,1,1,0,2], boon:"Disparo triple", gear:"fan" },
  { name:"Urbe de Cristal", hue:"#face83", floor:"#352637",  core:[[549,331],[151,604]], exit:[126,263], pylon:[[232,429,40,0,0],[449,515,42,0,0],[406,301,34,0,0]], edges:[2,3,0,3,1], boon:"Escudo de cristal", gear:"armor" },
  { name:"Cámara Octogonal", hue:"#a2f5a7", floor:"#143342", core:[[220,317],[522,610]], exit:[625,620], pylon:[[105,481,34,0,46],[601,430,34,0,46],[349,586,41,41,0]], edges:[3,1,2,0,3], boon:"Imán reforzado", gear:"magnet" },
  { name:"Jardín de la Penumbra", hue:"#a8a3ff", floor:"#222047", core:[[507,280],[172,594]], exit:[604,585], pylon:[[273,370,55,0,0],[442,550,56,0,0]], edges:[3,3,2,1,0], boon:"Enjambre ralentizado", gear:"slow" },
  { name:"Puentes de la Lisonja", hue:"#ff9b88", floor:"#432535", core:[[130,505],[571,362]], exit:[116,285], pylon:[[276,302,32,0,0],[468,623,40,0,0],[417,463,34,32,0]], edges:[2,0,2,1,3], boon:"Lluvia de gemas", gear:"gems" },
  { name:"Pórticos Errantes", hue:"#95f1e1", floor:"#163442", core:[[544,385],[185,536]], exit:[569,272], pylon:[[250,288,33,53,0],[326,588,46,0,38],[497,508,33,0,65]], edges:[1,1,2,3,0], boon:"Vuelo entre pilares", gear:"phase" },
  { name:"Cantera de Prismas", hue:"#eab1ff", floor:"#3b254a", core:[[137,378],[569,543]], exit:[127,646], pylon:[[264,493,48,0,0],[391,295,40,49,0],[472,586,38,0,0]], edges:[0,3,0,1,2], boon:"Cañón pesado", gear:"heavy" },
  { name:"Corredor del Reflejo", hue:"#ffdeb6", floor:"#463143", core:[[117,524],[574,319]], exit:[585,639], pylon:[[259,344,36,35,0],[358,579,40,58,0],[500,444,34,0,55]], edges:[2,3,2,3,1,0], boon:"Señuelo de luz", gear:"decoy" },
  { name:"Enjambre de la Lisonja", hue:"#ffadf6", floor:"#422650", core:[[543,318],[181,594]], exit:[614,628], pylon:[[219,388,41,0,41],[370,590,46,57,0],[466,360,36,46,0]], edges:[3,2,1,0,2,3], boon:"Descarga doble", gear:"echo" },
];
const enemyInk = ["#ff557f", "#fdca48", "#ad79ff", "#8dffa8"];
const tones = ["#5dd9ff77", "#ff50d877"];
const optionsHL = [{ hl: 0 }, { hl: 1 }];
const spread = [-1, 1] as const;
type Foe = Pt & {
  tag?: Round["target"];
  rich?: boolean;
  kind: number;
  hp: number;
  age: number;
};
type Pulse = Pt & { vx: number; vy: number; order?: number; };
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
function drone(g: G, kind: number, ink: string) {
  if (kind === 2) {
    oval(g, 0, 5, 34, 25, "#100e26");
    oval(g, 0, 0, 33, 29, "#49356f");
    ring(g, 0, 0, 31, ink);
    ring(g, 0, 0, 49, "#9777ff55");
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * i / 2;
      line(g, Math.cos(a) * 15, Math.sin(a) * 15, Math.cos(a) * 30, Math.sin(a) * 30, "#dcb7ff", 6);
    }
    oval(g, 0, 0, 10, 10, "#fff1da");
    return;
  }
  const span = kind === 1 ? 26 : 21, face = kind === 3 ? 19 : 13;
  g.beginPath();
  g.moveTo(-span, -9);
  g.lineTo(-face, -span);
  g.lineTo(face, -span);
  g.lineTo(span, -9);
  g.lineTo(face * .74, span);
  g.lineTo(-face * .74, span);
  g.closePath();
  g.fillStyle = "#24204a";
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.stroke();
  for (const sign of spread) {
    line(g, sign * (span - 4), -8, sign * 7, 2, "#f7eff0", 4);
    line(g, sign * 8, 3, sign * (face * .67), span - 4, ink, 5);
  }
  oval(g, 0, -3, kind === 3 ? 8 : 5, 7, ink);
  if (kind === 1) line(g, -15, -16, 15, 14, "#ffd180", 3);
}

function cockpit(g: G, x: number, y: number, dx: number, dy: number) {
  g.save();
  g.translate(x, y);
  g.rotate(dx || dy ? Math.atan2(dy, dx) : -Math.PI / 2);
  for (const side of spread) {
    line(g, -8, side * 14, -28, side * 14, "#2eafff7d", 8);
    line(g, -10, side * 16, 8, side * 11, "#48a5da", 10);
    line(g, -7, side * 12, 13, side * 8, "#c7fbff", 4);
  }
  g.beginPath();
  g.moveTo(25, 0);
  g.lineTo(-15, -12);
  g.lineTo(-11, 0);
  g.lineTo(-15, 12);
  g.closePath();
  g.fillStyle = "#56f4ff";
  g.fill();
  oval(g, 1, 0, 11, 6, "#254678");
  line(g, 4, -3, 13, -2, "#e5ffff", 3);
  g.restore();
}

export function swarm(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const arena = arenas[Math.min(10, Math.max(1, level)) - 1];
  const gear = arena.gear;
  const playerPoint = { x: 0, y: 0 };
  const pylons = arena.pylon.map(([x, y, r, dx, dy]) => ({ x, y, r, ox: x, oy: y, dx, dy }));
  const gate = { x: arena.exit[0], y: arena.exit[1] };
  const wells = arena.core.map(([x, y]) => ({ x, y }));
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
    won = false,
    powerTime = 0,
    echo = 0,
    powerX = 0,
    powerY = 0;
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
        auxiliary(signal);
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
  function auxiliary(order: Round) {
    (c.say as (word: string, done: () => void, valid: () => boolean) => void)(
      order.target.es, () => {}, () => !won && !c.over && signal === order,
    );
  }
  function keepOutside(p: Pt, size: number) {
    for (const a of pylons) {
      const dx = p.x - a.x, dy = p.y - a.y;
      const distance = Math.hypot(dx, dy), reach = a.r + size;
      if (distance >= reach) continue;
      if (distance < 0.01) {
        p.x = a.x + reach;
        continue;
      }
      p.x = a.x + dx * reach / distance;
      p.y = a.y + dy * reach / distance;
    }
  }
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
  // A finger owns its stick through crossings, release and cancellation.
  const fingers = new Map<number, number>();
  const owners = [-1, -1];
  let direct = false;
  const canvas = (c as Partial<Session>).engine?.canvas;
  function resetInput() {
    fingers.clear();
    owners[0] = owners[1] = -1;
    mx = my = dx = dy = 0;
  }
  function release(e: PointerEvent) {
    const i = fingers.get(e.pointerId);
    if (i === undefined) return;
    owners[i] = -1;
    pad(i, 0, 0);
    fingers.delete(e.pointerId);
  }
  function pointer(e: PointerEvent) {
    if (e.type === "pointerup" || e.type === "pointercancel" || e.type === "lostpointercapture") {
      release(e);
      return;
    }
    if (!canvas || e.target !== canvas || won || c.over) return;
    const r = canvas.getBoundingClientRect();
    const u = (e.clientX - r.left) * 720 / r.width, v = (e.clientY - r.top) * 1000 / r.height;
    if (e.type === "pointerdown") {
      if (v > 726 && Math.abs(u - 360) < 75) {
        panic();
        return;
      }
      const i = v < 726 || u >= 360 ? 1 : 0;
      if (owners[i] >= 0) return;
      owners[i] = e.pointerId;
      if (i === 1) direct = v < 726;
      fingers.set(e.pointerId, i);
    }
    const i = fingers.get(e.pointerId);
    if (i === undefined) return;
    if (i === 1 && direct) pad(1, u - x, v - y);
    else pad(i, u - (i ? 568 : 152), v - 858);
  }
  const events = ["pointerdown", "pointermove", "pointerup", "pointercancel", "lostpointercapture"] as const;
  for (const k of events) canvas?.addEventListener(k, pointer, true);
  const detach = onInterrupt(resetInput);
  function spawn(kind: number) {
    const side = arena.edges[(id + Math.floor(t / 15)) % arena.edges.length],
      q = (id * 139 + level * 29) % 493;
    id++;
    if (kind === 0 && id % 5 === 0) kind = 3;
    if (radio && !seen.has(kind) && kind !== 2 && !call && !retry) {
      seen.add(kind);
      const cue = kind === 0 ? T.hunt : kind === 1 ? T.weave : T.drifter;
      (c.say as (word: string, done: () => void, valid: () => boolean) => void)(
        cue, () => {}, () => !won && !c.over && foes.some(f => f.kind === kind && f.hp > 0),
      );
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
  let call: Round | undefined,
    retry: Round | undefined,
    orderNumber = 0,
    next = 0,
    warm = 0;
  function siphon(dt: number) {
    if (!radio || c.progress >= c.goal) return;
    if (!call && t >= next && c.progress < (Math.ceil(t / 15) * c.goal) / 3) {
      signal = call = retry ?? c.round(2);
      orderNumber++;
      if (retry) {
        c.say(retry.target.es);
        retry = undefined;
      }
      warm = 1.45;
    }
    if (!call) return;
    warm -= dt;
    if (warm > 0) return;
    for (const shot of shots) {
      if (shot.order !== orderNumber) continue;
      for (let i = 0; i < 2; i++) {
        const u = wells[i];
        if (Math.hypot(u.x - shot.x, u.y - shot.y) > 45) continue;
        const order = call, w = order.target,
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
          powerTime = 5.4;
          powerX = u.x;
          powerY = u.y;
          switch (gear) {
            case "charges": charges++; break;
            case "armor": immune = 6; break;
            case "magnet": magnet = 8; break;
            case "echo": echo = 0.65; break;
          }
          c.fx.burst(u.x, u.y, arena.hue, 45);
          c.fx.burst(x, y, "#fff6c2", 22);
          c.sfx("win");
        } else {
          // Keep the wrong-answer penalty to one heart while the same well
          // reopens. The pilot can still move and aim during this grace period.
          retry = order;
          next = t + 1.65;
          immune = Math.max(immune, 3.8);
          c.fx.burst(u.x, u.y, "#ff555a", 24);
          strength[i] = Math.min(2.4, strength[i] + 0.45);
          spawn(0);
          spawn(1);
          spawn(0);
        }
        return;
      }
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
    powerTime = Math.max(0, powerTime - dt);
    if (echo > 0) {
      echo = Math.max(0, echo - dt);
      if (!echo) {
        for (const f of foes)
          if (Math.hypot(f.x - powerX, f.y - powerY) <= 232) f.hp = 0;
        c.fx.burst(powerX, powerY, arena.hue, 43);
        c.sfx("jump");
      }
    }
    let phase = 0;
    for (const a of pylons) {
      const shift = Math.sin(t * 1.13 + phase++ * 1.8);
      a.x = a.ox + a.dx * shift;
      a.y = a.oy + a.dy * shift;
    }
    fire -= dt;
    spawnT -= dt;
    siphon(dt);
    gemsTick(dt);

    immune = Math.max(0, immune - dt);
    burst = Math.max(0, burst - dt);
    if (ready() && t >= 45 && Math.hypot(x - gate.x, y - gate.y) < 51) {
      won = true;
      resetInput();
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
    playerPoint.x = x;
    playerPoint.y = y;
    if (!(gear === "phase" && powerTime > 0)) keepOutside(playerPoint, 18);
    x = playerPoint.x;
    y = playerPoint.y;
    if (fire <= 0 && (dx || dy)) {
      shots.push({ x, y, vx: dx * 783, vy: dy * 783, order: call ? orderNumber : undefined });
      if (gear === "fan" && powerTime > 0) {
        for (const sign of spread)
          shots.push({ x, y, vx: (dx * .94 - sign * dy * .34) * 783,
            vy: (dy * .94 + sign * dx * .34) * 783 });
      }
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
        const fake = powerTime > 0 && gear === "decoy";
        const qx = fake ? powerX - f.x : x - f.x, qy = fake ? powerY - f.y : y - f.y;
        const d = Math.max(1, Math.hypot(qx, qy));
        const speed = (96 + level * 3 + t * 0.94) * (powerTime > 0 && gear === "slow" ? .54 : 1),
          side =
            f.kind === 3
              ? Math.cos(f.age * 2) * 174
              : f.kind === 1
                ? Math.sin(f.age * 5) * 132
                : 0;
        f.x = clamp(f.x + dt * (qx * speed / d - qy * side / d), 19, 701);
        f.y = clamp(f.y + dt * (qy * speed / d + qx * side / d), 211, 705);
      }
      keepOutside(f, f.kind === 2 ? 25 : 14);
      for (const s of shots)
        if (
          s.x >= 0 &&
          Math.hypot(s.x - f.x, s.y - f.y) < (f.kind === 2 ? 38 : 25)
        ) {
          s.x = -200;
          f.hp -= gear === "heavy" && powerTime > 0 ? 2 : 1;
          if (f.hp <= 0) {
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
            const loot = (f.rich ? 3 : 1) + Number(gear === "gems" && powerTime > 0);
            for (let j = 0; j < loot; j++)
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
      if (f.hp > 0 && Math.hypot(x - f.x, y - f.y) < (f.kind === 2 ? 51 : 35) && !immune) {
        f.hp = 0;
        restored = Math.ceil(mult / 2);
        returnTime = 6;
        mult = 0;
        combo = tier = 0;
        magnet = 0;
        resetInput();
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
  // Forecast the projectile through the actual wells before aiming the
  // practice pilot. Leave a margin for the collision sample on the wrong side.
  function coreAim(target: number) {
    const core = wells[target];
    const aim = Math.atan2(core.y - y, core.x - x);
    const dt = 1 / 88;
    for (let i = 0; i <= 12; i++) {
      const theta = aim + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.048;
      let px = x, py = y, vx = 783 * Math.cos(theta), vy = 783 * Math.sin(theta);
      for (let j = 0; j < 90 && px > 0 && px < 720 && py > 196 && py < 720; j++) {
        const bad = wells[1 - target];
        if (Math.hypot(px - bad.x, py - bad.y) <= 53) break;
        if (Math.hypot(px - core.x, py - core.y) <= 38) return theta;
        for (let k = 0; k < 2; k++) {
          const a = wells[k], ox = a.x - px, oy = a.y - py;
          if (Math.hypot(ox, oy) >= 235) continue;
          vx += ox * dt * 2 * strength[k];
          vy += oy * dt * 2 * strength[k];
        }
        px += vx * dt;
        py += vy * dt;
      }
    }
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
    for (const p of pylons) {
      const dx = x - p.x, dy = y - p.y;
      const distance = Math.hypot(dx, dy);
      if (distance < p.r + 54) {
        const k = 1.18 * (1 - distance / (p.r + 75));
        u += dx * k;
        v += dy * k;
      }
    }
    pad(0, u, v);
    if (call) {
      const aim = warm < .22 ? coreAim(call.options.indexOf(call.target)) : undefined;
      if (aim !== undefined) pad(1, Math.cos(aim), Math.sin(aim));
      else pad(1, 0, 0);
    } else if (target) pad(1, target.x - x, target.y - y);
  }
  function draw(g: G) {
    g.fillStyle = arena.floor;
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
    for (const a of pylons) {
      oval(g, a.x + 4, a.y + 10, a.r + 5, a.r + 2, "#080d26b8");
      oval(g, a.x, a.y, a.r, a.r, "#172247");
      ring(g, a.x, a.y, a.r - 2, arena.hue);
      ring(g, a.x, a.y, a.r * 0.72, arena.hue + "55");
      line(g, a.x - a.r * 0.53, a.y + 5, a.x + a.r * 0.53, a.y - 12, arena.hue + "9c", 4);
    }
    if (signal)
      for (let i = 0; i < 2; i++)
        ring(
          g,
          wells[i].x,
          wells[i].y,
          strength[i] * (37 + 9 * Math.sin(t * 6)),
          call && !c.hintOn ? tones[i] : signal.options[i] === signal.target ? tones[0] : tones[1],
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
      const col = enemyInk[f.kind];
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
      drone(g, f.kind, col);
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
        c.item(g, w, call!.mode, p.x, p.y, 77, optionsHL[+(c.hintOn && w === call!.target)]);
      });
    for (const s of shots) {
      line(g, s.x, s.y, s.x - s.vx * .028, s.y - s.vy * .028, "#61e8db76", 10);
      line(g, s.x, s.y, s.x - s.vx * .022, s.y - s.vy * .022, s.order === undefined && gear === "fan" && powerTime > 0 ? "#e7a7ff" : "#ebffff", 3);
    }
    if (echo > 0) ring(g, powerX, powerY, 232 * (1 - echo / .65), arena.hue);
    if (powerTime > 3.95) {
      slab(g, 171, 657, 378, 48, "#151839de", 13);
      msg(g, arena.boon, 360, 681, 24, arena.hue);
    }
    if (!dead) {
      if (immune) ring(g, x, y, 32, "#b7ffcd");
      if (burst) ring(g, x, y, 310 * (1 - burst / 0.6), "#8afcff");
      cockpit(g, x, y, dx, dy);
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
      for (const k of events) canvas?.removeEventListener(k, pointer, true);
      detach();
    },
    dbg: () => ({
      arena: arena.name,
      gear,
      powerTime,
      wells,
      pylons,
      gate,
      word: signal?.target.es,
      target: call ? call.options.indexOf(call.target) : -1,
      orderNumber,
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
