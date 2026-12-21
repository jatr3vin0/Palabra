import { onInterrupt } from "./interrupt";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import type { GameCtx, GameDef, Dir, Pt, Round, Session } from "../engine";
import { clamp } from "../draw";
import { glass, oval, line, ring, retain, type G } from "./field";
export const meteoros: GameDef = {
  id: "meteoros",
  mechanic: "drift-shooter",
  name: { es: "Lluvia de Meteoros", en: "Meteor Drift" },
  icon: "☄️",
  theme: "night",
  goal: 3,
  howto: {
    es: "Rompe las rocas. Apunta al mineral nombrado para recuperar un salto.",
    en: "Break the rocks. Face named minerals to restore an emergency jump.",
  },
  make: (c) => guided(c, "meteoros", () => orbit(c, true)),
};
const W = 720,
  H = 644,
  top = 208,
  pi = Math.PI;
// Later fields mirror the lanes and launch from different slots in the same
// belt. The angle determines the initial velocity, independently of location.
const belts = [
  { name: "Anillo del Alba", tint: "#71ffd8", sky: "#102e47", lane: [[633,337,185],[376,577,269],[78,312,7],[354,66,83],[615,108,125],[103,520,321],[622,525,225]], reward: "Interferencia larga", gear: "jam" },
  { name: "Dos Corrientes", tint: "#ffbf80", sky: "#482034", lane: [[88,135,24],[91,519,338],[639,117,154],[642,549,207],[390,89,92],[351,564,276],[165,321,359]], reward: "Cañones laterales", gear: "fork" },
  { name: "Costado del Naufragio", tint: "#afd0ff", sky: "#222950", lane: [[97,69,45],[220,94,62],[640,436,231],[627,572,244],[140,497,312],[588,133,119],[331,88,63]], reward: "Freno de inercia", gear: "brake" },
  { name: "Cuña del Peregrino", tint: "#ffb6ce", sky: "#41264c", lane: [[92,475,327],[641,485,216],[187,114,51],[545,107,139],[356,65,93],[101,291,1],[635,303,184]], reward: "Pulso de rechazo", gear: "pulse" },
  { name: "Cráteres del Silencio", tint: "#bfadff", sky: "#2b224f", lane: [[132,278,338],[158,110,358],[109,467,11],[605,207,169],[626,466,197],[379,541,254],[597,94,151]], reward: "Blindaje largo", gear: "armor" },
  { name: "Cruce del Viento", tint: "#b4ed8e", sky: "#1b4039", lane: [[89,91,61],[631,94,122],[643,552,225],[87,555,322],[119,326,357],[455,92,112],[356,570,266]], reward: "Impulso reforzado", gear: "thrust" },
  { name: "Órbita de las Señales", tint: "#8febff", sky: "#184353", lane: [[395,64,129],[596,219,111],[555,480,163],[339,576,213],[79,452,301],[111,174,341],[238,88,29]], reward: "Baliza de largo alcance", gear: "beacon" },
  { name: "Paso de los Rescates", tint: "#ffd5a4", sky: "#4e2733", lane: [[641,79,147],[80,550,323],[149,121,24],[563,512,193],[188,545,333],[612,98,158],[77,327,13]], reward: "Salto de reserva", gear: "rescue" },
  { name: "Cola de las Cenizas", tint: "#ff9ea9", sky: "#442831", lane: [[148,117,33],[211,546,291],[628,313,181],[571,126,156],[96,438,351],[511,535,233],[364,75,79]], reward: "Cinturón ralentizado", gear: "slow" },
  { name: "Cinturón de la Ruina", tint: "#ffe397", sky: "#423144", lane: [[630,490,224],[89,142,34],[164,556,303],[589,155,122],[82,390,353],[617,326,174],[416,585,252]], reward: "Onda de fragmentación", gear: "nova" },
];
type Body = Pt & { vx: number; vy: number };
type Rock = Body & {
  safeUntil?: number;
  family?: Round;
  ore?: number;
  size: number;
  phase: number;
};
type Bolt = Body & {
  life: number;
  hostile: boolean;
  wrapped: boolean;
  marked?: Rock;
  order?: Round;
};
const wrap = (x: number, w: number) => x - w * Math.floor(x / w);
const gap = (x: number, w: number) => wrap(x + w / 2, w) - w / 2;
const near = (a: Pt, b: Pt) => Math.hypot(gap(b.x - a.x, W), gap(b.y - a.y, H));
const sizes = [19, 35, 57],
  stone = ["#af664a", "#965246", "#79505b"];
const radius = (r: Rock) => sizes[r.size];
function move(a: Body, dt: number) {
  a.x = wrap(a.x + a.vx * dt, W);
  a.y = wrap(a.y + a.vy * dt, H);
}
function text(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 26,
  col = "#fff7ce",
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function orbit(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const belt = belts[Math.min(10, Math.max(1, level)) - 1];
  const gear = belt.gear;
  const ship: Body = { x: 360, y: 322, vx: 0, vy: 0 },
    rocks: Rock[] = [],
    shots: Bolt[] = [];
  let wave = 0,
    t = 0,
    angle = -pi / 2,
    desired = angle,
    push = 0,
    button = -1,
    shooting = false,
    cool = 0,
    immune = 0,
    dead = 0,
    clear = 0,
    warp = 3,
    hits = 0,
    splits = 0,
    cross = 0,
    raids = 0,
    saucer = 0,
    hostile = 0;
  let call: Round | undefined,
    delay = 2.25,
    lock = 0,
    selected = -1;
  const rewarded = new WeakSet<Round>();
  const escaped = new WeakSet<Round>();
  const ore: Rock[] = [];
  let tracking: Rock | undefined,
    manual = false,
    beacon = false,
    pulses = 0,
    severed = 0,
    snipes = 0,
    scatter = 0,
    announced = 0,
    burstTime = 0,
    fired = 0,
    cutTime = 0,
    aimingCable = false,
    rewardTime = 0,
    fieldAge = 0,
    nova = false;
  const cable: Body = { x: 0, y: 107, vx: 160, vy: 0 };
  const saucerPos = { x: 0, y: 96 };
  const approx = { x: 0, y: 0 };
  const stars = [-1, 1],
    hl = [{ hl: 0 }, { hl: 1 }];
  const fingers = new Map<number, number>();
  let padMask = 0;
  let pendingPointer: PointerEvent | undefined;
  // Observe the browser's pointer identity without bypassing the engine's
  // help, pause or guardian input handling.
  const canvas = (c as Partial<Session>).engine?.canvas;
  const pointerEvents = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
  function observe(e: PointerEvent) {
    pendingPointer = e;
  }
  for (const type of pointerEvents) canvas?.addEventListener(type, observe, true);
  canvas?.addEventListener("lostpointercapture", dropFinger);
  function touchId() {
    const event = pendingPointer;
    pendingPointer = undefined;
    // Trusted input can run microtasks between the capture and bubble
    // listeners. The dispatch phase distinguishes live events from stale ones.
    return event?.pointerType === "touch" && event.eventPhase !== 0 ? event.pointerId : undefined;
  }
  function syncPad() {
    padMask = 0;
    for (const i of fingers.values()) if (i >= 0) padMask |= 1 << i;
  }
  function dropFinger(e: PointerEvent) {
    if (fingers.delete(e.pointerId)) syncPad();
  }
  const heldPad = (i: number) => button === i || (padMask & (1 << i)) !== 0;
  function resetInput() {
    fingers.clear();
    padMask = 0;
    pendingPointer = undefined;
    button = -1;
    shooting = false;
    aimingCable = false;
    manual = false;
    tracking = undefined;
    push = 0;
    desired = angle;
  }
  const unwatch = onInterrupt(resetInput);
  function destroy() {
    for (const type of pointerEvents) canvas?.removeEventListener(type, observe, true);
    canvas?.removeEventListener("lostpointercapture", dropFinger);
    unwatch();
  }
  const quota = () => (radio ? Math.ceil((wave * c.goal) / 3) : 0);

  type Salvage = Body & {
    order?: Round;
    word: Round["target"];
    match: boolean;
    ttl: number;
  };
  let active: Round | undefined,
    wreck: Salvage | undefined,
    tow: Salvage | undefined,
    loose = false,
    jam = 0,
    shock = 0,
    sx = 0,
    sy = 0,
    families = 0,
    saves = 0;
  const repel = (p: Pt, reach = 260) => {
    shock = 0.83;
    sx = p.x;
    sy = p.y;
    for (const r of rocks)
      if (r !== p && r.ore === undefined && near(r, p) < reach) {
        const a = Math.atan2(gap(r.y - p.y, H), gap(r.x - p.x, W));
        r.vx = 112 * Math.cos(a);
        r.vy = 112 * Math.sin(a);
      }
  };
  function drift(a: Salvage | undefined, dt: number) {
    if (!a) return;
    move(a, dt);
    a.ttl -= dt;
    if (near(ship, a) < 44) {
      if (a.match) {
        warp++;
        immune = Math.max(immune, 3);
        saves++;
        c.sfx("good");
        c.fx.burst(ship.x, top + ship.y, "#71ffd8", 28);
        c.fx.popup(ship.x, top + ship.y, "+1 salto", "#74ffd8");
      } else {
        c.sfx("bad");
        c.fx.popup(ship.x, top + ship.y, "×", "#ff7893");
        if (call && call === a.order)
          deliver(ore[call.options.indexOf(a.word)]);
        else {
          immune = 0;
          hurt();
        }
      }
      return;
    }
    if (a.ttl > 0) return a;
  }
  // Lead the moving target in the ship's frame. Choose the fastest intercept
  // from all nine screen images so an edge shot takes the short way around.
  function intercept(p: Body) {
    const u = p.vx - ship.vx,
      v = p.vy - ship.vy,
      a = 531 * 531 - u * u - v * v;
    let best = Infinity,
      theta = angle;
    for (let ax = -1; ax <= 1; ax++)
      for (let ay = -1; ay <= 1; ay++) {
        const x = p.x + ax * W - ship.x,
          y = p.y + ay * H - ship.y;
        const dot = x * u + y * v,
          dist = x * x + y * y;
        const lead = (dot + Math.sqrt(dot * dot + a * dist)) / a;
        if (lead < best) {
          best = lead;
          theta = Math.atan2(y + lead * v, x + lead * u);
        }
      }
    return theta;
  }
  function selectOre() {
    ore.length = 0;
    // Reserve two visible, separated targets without consuming unrelated fragments.
    for (let k = 0; k < 2; k++) {
      let pick: Rock | undefined,
        best = -Infinity;
      for (const r of rocks) {
        if (r.ore !== undefined || r.family || near(ship, r) < 110) continue;
        const distance = k ? near(ore[0], r) : near(ship, r);
        if (distance < 135) continue;
        const rank = r.size * 200 + distance;
        if (rank > best) {
          pick = r;
          best = rank;
        }
      }
      if (!pick) {
        let theta = 0,
          safe = -1;
        for (let j = 0; j < 10; j++) {
          const h = (j * pi) / 5;
          approx.x = wrap(ship.x + 253 * Math.cos(h), W);
          approx.y = wrap(ship.y + 253 * Math.sin(h), H);
          let space = k ? near(ore[0], approx) : 500;
          for (const r of rocks)
            space = Math.min(space, near(r, approx) - radius(r));
          if (space > safe) {
            theta = h;
            safe = space;
          }
        }
        pick = {
          x: wrap(ship.x + 253 * Math.cos(theta), W),
          y: wrap(ship.y + 253 * Math.sin(theta), H),
          vx: -46 * Math.sin(theta),
          vy: 46 * Math.cos(theta),
          size: 1,
          phase: t,
        };
        rocks.push(pick);
      }
      pick.ore = k;
      ore.push(pick);
    }
  }
  function auxiliary(order: Round, activeStill: () => boolean) {
    (c.say as (word: string, done: () => void, valid: () => boolean) => void)(
      order.target.es, () => {}, () => !c.over && activeStill(),
    );
  }
  function salvage(dt: number) {
    if (!radio || c.progress >= quota()) return;
    if (!call) {
      delay -= dt;
      if (delay > 0) return;
      if (!active || active !== retry) active = c.round(2);
      else c.say(active.target.es);
      retry = undefined;
      call = active;
      // Keep the cargo picture stable. A new radio order can turn a decoy
      // into a rescue. Retire unrelated freight before it can hurt the pilot.
      if (tow && tow.order !== call) {
        const current = call.options.find((w) => w.es === tow!.word.es);
        if (!current) {
          c.fx.burst(tow.x, top + tow.y, "#88ebed", 12);
          tow = undefined;
          loose = aimingCable = false;
        } else {
          tow.order = call;
          tow.word = current;
          tow.match = current === call.target;
          if (loose) releaseVelocity(tow);
        }
      }
      selectOre();
      beacon = wave >= 2 || level >= 7;
      lock = 0;
      selected = -1;
      manual = false;
      tracking = undefined;
      announced = t;
    }
    if (!call) return;
    if (tracking && tracking.ore !== undefined) desired = intercept(tracking);
    let i = -1,
      best = 0.16;
    if (manual && shooting)
      for (let j = 0; j < ore.length; j++) {
        const err = Math.abs(gap(intercept(ore[j]) - angle, 2 * pi));
        if (err < best && (!tracking || tracking === ore[j])) {
          i = j;
          best = err;
        }
      }
    if (selected !== i) {
      lock = 0;
      selected = i;
    }
    if (i >= 0) lock += dt;
  }
  let retry: Round | undefined;
  function deliver(r: Rock) {
    const rd = call!;
    const ok = rd.options[r.ore!] === rd.target;
    c.answer(ok, r.x, r.y + top, rd.target);
    for (const rock of ore) rock.ore = undefined;
    ore.length = 0;
    call = tracking = undefined;
    manual = false;
    lock = 0;
    selected = -1;
    delay = 2.1;
    if (!ok) {
      retry = rd;
      immune = 0;
      hurt(true);
      return false;
    }
    r.family = rd;
    warp += gear === "rescue" ? 3 : 2;
    immune = Math.max(immune, gear === "armor" ? 8 : 5);
    jam = Math.max(jam, gear === "jam" ? 8.5 : 6);
    rewardTime = 5;
    if (gear === "brake") {
      ship.vx *= 0.22;
      ship.vy *= 0.22;
    }
    if (gear === "slow") {
      for (const stone of rocks) {
        if (stone === r) continue;
        stone.vx *= 0.47;
        stone.vy *= 0.47;
      }
    }
    if (gear === "pulse") repel(ship);
    nova = gear === "nova";
    c.fx.burst(r.x, top + r.y, "#7affda", 42);
    c.fx.burst(ship.x, top + ship.y, belt.tint, 24);
    c.sfx("win");
    if (beacon) {
      r.safeUntil = t + 0.8;
      repel(r, gear === "beacon" ? 338 : 260);
      pulses++;
      return false;
    }
    return true;
  }
  function restart() {
    let best = -1;
    for (let i = 1; i <= 5; i++)
      for (let j = 1; j <= 5; j++) {
        const p = { x: i * 120, y: j * 107 };
        let closest = 400 - Math.hypot(p.x - 360, p.y - 322);
        for (const r of rocks)
          closest = Math.min(closest, near(r, p) - radius(r));
        if (closest > best) {
          best = closest;
          ship.x = p.x;
          ship.y = p.y;
        }
      }
    ship.vx = ship.vy = 0;
    immune = 3.25;
    push = 0;
  }
  function spawn() {
    wave++;
    call = retry = tracking = undefined;
    delay = 1.55;
    jam = shock = rewardTime = fieldAge = 0;
    nova = false;
    lock = 0;
    selected = -1;
    beacon = false;
    manual = false;
    aimingCable = false;
    loose = false;
    ore.length = 0;
    rocks.length = shots.length = 0;
    tow = wreck = active = undefined;
    saucer = 0;
    hostile = 5;
    warp = 3;
    const count = 3 + wave + Number(level >= 6) + Number(level >= 9);
    for (let i = 0; i < count; i++) {
      const lane = belt.lane[(i + (wave - 1) * 2) % belt.lane.length];
      const flipX = wave === 2 ? -1 : 1, flipY = wave === 3 ? -1 : 1;
      const angle = (lane[2] * pi) / 180;
      const speed = 41 + i * 6 + (wave - 1) * 4 + (level - 1) * 0.9;
      rocks.push({
        x: flipX < 0 ? W - lane[0] : lane[0],
        y: flipY < 0 ? H - lane[1] : lane[1],
        vx: Math.cos(angle) * speed * flipX,
        vy: Math.sin(angle) * speed * flipY,
        size: 2,
        phase: i,
      });
    }
    restart();
  }
  spawn();
  function jump() {
    if (warp && !dead && !clear) {
      warp--;
      const beacon = call
        ? ore[call.options.indexOf(call.target)]
        : rocks.find((r) => r.family && r.family === active);
      c.fx.burst(ship.x, ship.y + top, "#a8cdff", 18);
      restart();
      if (beacon) {
        ship.x = wrap(beacon.x + 96, W);
        ship.y = beacon.y;
        immune = 3.2;
      } else if (radio) {
        ship.x = Math.random() * W;
        ship.y = Math.random() * H;
        if (Math.random() < 0.06) {
          immune = 0;
          hurt();
        }
      }
      c.fx.burst(ship.x, top + ship.y, "#a6d6ff", 22);
      c.sfx("flip");
    }
  }
  function hurt(graded = false) {
    if (immune || dead || clear) return;
    dead = 1.2;
    resetInput();
    if (active) {
      wreck = {
        ...ship,
        vx: ship.vx * 0.2 + 12,
        vy: ship.vy * 0.2,
        ttl: 12,
        word: active.target,
        match: true,
      };
      const order = active, recovery = wreck;
      if (!graded && !call && !retry) auxiliary(order, () => wreck === recovery && !call && !retry);
    }
    c.fx.burst(ship.x, top + ship.y, "#ffb879", 19);
    if (!graded) c.hurt(ship.x, top + ship.y);
  }
  function crack(i: number, s: Bolt) {
    const r = rocks[i];
    rocks.splice(i, 1);
    hits++;
    c.sfx("pop");
    c.fx.burst(r.x, top + r.y, "#eecc98", r.size === 2 ? 20 : 10);
    if (nova && !r.family && r.size) {
      nova = false;
      repel(r, 310);
      c.fx.burst(r.x, top + r.y, belt.tint, 42);
      c.sfx("jump");
    }
    if (r.family) {
      if (active === r.family) {
        jam = Math.max(jam, 6);
        if (saucer && raids % 2 === 0)
          c.fx.popup(r.x, top + r.y, "JAM · 6 s", "#69fff1");
      }
      if (
        !r.size &&
        !rocks.some((o) => o.family === r.family) &&
        !escaped.has(r.family) &&
        !rewarded.has(r.family)
      ) {
        rewarded.add(r.family);
        families++;
        c.fx.burst(r.x, top + r.y, "#ffea96", 26);
        c.fx.popup(r.x, top + r.y, "+1 salto", "#ffdc80");
        warp++;
        c.sfx("good");
      }
      if (s.wrapped) {
        immune = Math.max(immune, 2);
        c.extraCoins += 2;
      }
    }
    if (!r.size) return;
    splits++;
    if (s.wrapped) cross++;
    const a = Math.atan2(s.vy, s.vx) + pi / 2;
    for (const side of stars) {
      const dx = side * Math.cos(a),
        dy = side * Math.sin(a);
      rocks.push({
        x: wrap(r.x + dx * 29, W),
        y: wrap(r.y + dy * 29, H),
        vx: r.vx * 0.68 + dx * 93,
        vy: r.vy * 0.68 + dy * 93,
        phase: t + side,
        family: r.family,

        size: r.size - 1,
      });
    }
  }
  function fire() {
    if (cool || dead || clear || c.over) return;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    shots.push({
      x: ship.x + dx * 17,
      y: ship.y + dy * 17,
      vx: dx * 531 + ship.vx,
      vy: dy * 531 + ship.vy,
      life: 1.06,
      hostile: false,
      marked: selected >= 0 && lock >= 0.12 ? ore[selected] : undefined,
      order: call,
      wrapped: false,
    });
    if (rewardTime > 0 && gear === "fork") {
      for (const side of stars) {
        const a = angle + side * 0.23;
        shots.push({
          x: ship.x + dx * 17, y: ship.y + dy * 17,
          vx: Math.cos(a) * 531 + ship.vx, vy: Math.sin(a) * 531 + ship.vy,
          life: 0.82, hostile: false, wrapped: false,
        });
      }
    }
    cool = 0.238;
    c.sfx("tick");
  }
  function releaseVelocity(a: Salvage) {
    a.vx = a.match ? 18 : 52;
    a.vy = a.match ? 26 : 70;
  }
  // Both the gunsight and the next bolt use the same wrapped intercept.
  // A fast ship can outrun a bolt, so check both roots on each path.
  const sniperSpeed = 191 + level * 3;
  function sight(x: number, next: number) {
    const u = ship.vx,
      v = ship.vy;
    const a = u * u + v * v - sniperSpeed * sniperSpeed;
    let best = 3.2,
      h = Math.atan2(gap(ship.y - 96, H), gap(ship.x - x, W));
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const dx = ship.x - x + i * W,
          dy = ship.y - 96 + j * H;
        const b = dx * u + dy * v,
          d = dx * dx + dy * dy;
        const disc = b * b - a * d;
        if (disc < 0) continue;
        const q = -b - (b >= 0 ? 1 : -1) * Math.sqrt(disc);
        const t1 = q / a,
          t2 = d / q;
        const time = Math.min(t1 > 0 ? t1 : Infinity, t2 > 0 ? t2 : Infinity);
        if (time < best) {
          best = time;
          h = Math.atan2(dy + v * time, dx + u * time);
        }
      }
    return h + (jam > 0 ? (next % 2 ? 1.28 : -1.28) : 0);
  }
  function raid(dt: number) {
    hostile -= dt;
    if (hostile <= 0) {
      hostile = 7.1;
      saucer = 4.4;
      raids++;
      burstTime = 1.45;
      fired = 0;
      if (active) {
        if (!call && !retry && t - announced > 1.7) {
          const order = active;
          auxiliary(order, () => active === order && !call && !retry);
          announced = t;
        }
        if (raids % 2 === 1 && !tow) {
          loose = false;
          const word =
            raids % 4 === 1
              ? active.target
              : (active.options.find((w) => w !== active!.target) ??
                active.target);
          tow = {
            order: active,
            x: -124,
            y: 118,
            vx: 32,
            vy: 14,
            ttl: 10,
            word,
            match: word === active.target,
          };
        } else if (
          raids % 2 === 0 &&
          !call &&
          !rocks.some((r) => r.family === active)
        ) {
          const r = rocks.find((v) => !v.family) ?? rocks[0];
          if (r && !r.family) r.family = active;
        }
      }
    }
    if (saucer <= 0) return;
    saucer = Math.max(0, saucer - dt);
    if (!saucer) {
      if (!loose) tow = undefined;
      return;
    }
    if (tow && !loose) {
      tow.x = W - saucer * 160 - 140;
      tow.y = 118;
    }
    burstTime -= dt;
    const sniper = raids % 2 === 0;
    if (burstTime > 0 || fired >= (sniper ? 3 : 2)) return;
    fired++;
    burstTime = 1.18;
    const x = W - saucer * 160,
      y = 96;
    if (sniper) {
      snipes++;
      if (jam > 0) scatter++;
    }
    const theta = sniper ? sight(x, fired) : Math.random() * pi;
    const speed = sniper ? sniperSpeed : 157;
    shots.push({
      x,
      y,
      vx: speed * Math.cos(theta),
      vy: speed * Math.sin(theta),
      life: 3.2,
      hostile: true,
      wrapped: false,
    });
  }
  function tick(dt: number) {
    t += dt;
    fieldAge += dt;
    if (clear) {
      clear = Math.max(0, clear - dt);
      if (!clear) {
        if (wave === 3) c.finish(true);
        else spawn();
      }
      return;
    }
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) restart();
      return;
    }
    cool = Math.max(0, cool - dt);
    immune = Math.max(0, immune - dt);
    rewardTime = Math.max(0, rewardTime - dt);
    const key =
      +(heldPad(2) || c.held("right")) - +(heldPad(0) || c.held("left"));
    if (key) {
      manual = true;
      tracking = undefined;
      aimingCable = false;
      desired = angle + key * dt * 4.7;
    }
    angle += clamp(gap(desired - angle, 2 * pi), -dt * 6, dt * 6);
    if (c.held("up") || heldPad(1)) push = 0.12;
    if (push > 0) {
      push -= dt;
      const thrust = rewardTime > 0 && gear === "thrust" ? 455 : 273;
      ship.vx += Math.cos(angle) * dt * thrust;
      ship.vy += Math.sin(angle) * dt * thrust;
      const limit = Math.max(1, Math.hypot(ship.vx, ship.vy) / 296);
      ship.vx /= limit;
      ship.vy /= limit;
    }
    move(ship, dt);
    shock -= dt;
    cutTime -= dt;
    jam -= dt;
    wreck = drift(wreck, dt);
    if (loose) tow = drift(tow, dt);

    if (dead || c.over) return;
    for (const r of rocks)
      if (
        r.family &&
        (r.x + r.vx * dt < 0 ||
          r.x + r.vx * dt >= W ||
          r.y + r.vy * dt < 0 ||
          r.y + r.vy * dt >= H)
      )
        escaped.add(r.family);
    if (aimingCable && tow && !loose) {
      cable.x = tow.x + 70;
      cable.y = 107;
      desired = intercept(cable);
    } else aimingCable = false;
    salvage(dt);
    if (dead) return;
    if (shooting) fire();
    for (const r of rocks) {
      move(r, dt);
      if (near(ship, r) < radius(r) + 12) hurt();
    }
    if (dead) return;
    raid(dt);
    saucerPos.x = W - saucer * 160;
    for (const s of shots) {
      s.life -= dt;
      const ox = s.x,
        oy = s.y;
      move(s, dt);
      if (Math.abs(ox - s.x) > 300 || Math.abs(oy - s.y) > 300)
        s.wrapped = true;
      if (s.hostile) {
        if (near(ship, s) < 24) {
          hurt();
          s.life = 0;
          if (dead) break;
        }
        continue;
      }
      if (tow && !loose && saucer > 0) {
        const dx = s.x - tow.x;
        if (
          dx >= 32 &&
          dx <= 105 &&
          Math.abs(s.y - (118 - (22 * dx) / 140)) <= 10
        ) {
          loose = true;
          aimingCable = false;
          severed++;
          cutTime = 0.68;
          s.life = 0;
          releaseVelocity(tow);
          c.fx.burst(s.x, s.y + top, "#56eaff", 26);
          c.sfx("flip");
          continue;
        }
        if (tow.x >= 0 && near(tow, s) < 25) {
          c.fx.burst(tow.x, tow.y + top, "#ff8b59", 24);
          tow = undefined;
          s.life = 0;
          aimingCable = false;
          c.sfx("bad");
          continue;
        }
      }
      if (saucer > 0 && near(s, saucerPos) < (raids % 2 ? 36 : 24)) {
        c.fx.burst(saucerPos.x, 96 + top, "#ff8043", 46);
        saucer = 0;
        if (!loose) tow = undefined;
        s.life = 0;
        immune = Math.max(immune, 3);
        c.extraCoins += 2;
        continue;
      }
      for (let i = rocks.length - 1; i >= 0; i--)
        if (near(s, rocks[i]) <= radius(rocks[i]) + 5) {
          const r = rocks[i];
          // Unaimed fire can break ordinary stone, never answer a radio call.
          if ((r.safeUntil ?? 0) > t) continue;
          if (r.ore !== undefined) {
            if (!call || s.order !== call || s.marked !== r) continue;
            s.life = 0;
            if (!deliver(r)) break;
          }
          crack(i, s);
          s.life = 0;
          break;
        }
      if (dead || c.over) break;
    }
    retain(shots, (s) => s.life > 0);
    if (!rocks.length && c.progress >= quota() && !call && !dead) {
      clear = 1.5;
      c.sfx("good");
    }
  }
  function update(dt: number) {
    const n = Math.ceil(dt * c.speed * 112);
    for (let i = 0; i < n && !c.over; i++) tick((c.speed * dt) / n);
  }
  function point(p: Pt) {
    manual = false;
    tracking = undefined;
    approx.x = p.x;
    approx.y = p.y - top;
    aimingCable =
      !!tow &&
      !loose &&
      Math.abs(approx.x - tow.x - 70) < 38 &&
      Math.abs(approx.y - 107) < 35;
    if (aimingCable) return;
    let best = 72;
    for (const r of ore) {
      const rad = Math.max(41, radius(r));
      const d = Math.hypot(
        approx.x - clamp(r.x, rad, W - rad),
        approx.y - clamp(r.y, rad, H - rad),
      );
      if (d < best) {
        tracking = r;
        best = d;
      }
    }
    manual = !!tracking;
    desired = tracking
      ? intercept(tracking)
      : Math.atan2(approx.y - ship.y, approx.x - ship.x);
  }
  function solve() {
    if (dead || clear || c.over) return;
    let best = Infinity,
      turn = angle,
      threat = false;
    for (const r of rocks) {
      const dx = gap(r.x - ship.x, W),
        dy = gap(r.y - ship.y, H),
        dist = Math.hypot(dx, dy),
        lead = dist / 531;
      const a = Math.atan2(
        dy + (r.vy - ship.vy) * lead,
        dx + (r.vx - ship.vx) * lead,
      );
      const cost = dist - radius(r) + Math.abs(gap(a - angle, 2 * pi)) * 28;
      if (cost < best) {
        best = cost;
        turn = a;
      }
      if (dist - radius(r) < 58) threat = true;
    }
    if (
      immune < 0.32 &&
      (threat || shots.some((s) => s.hostile && near(s, ship) < 75)) &&
      warp
    ) {
      jump();
      return;
    }
    if (call) {
      tracking = ore[call.options.indexOf(call.target)];
      manual = true;
      desired = intercept(tracking);
    } else desired = turn;
    shooting = true;
  }
  function turn(left: boolean) {
    manual = true;
    tracking = undefined;
    aimingCable = false;
    desired = angle + (left ? -0.31 : 0.31);
  }
  function down(p: Pt) {
    const finger = touchId();
    if (p.y >= 886) {
      const pad = clamp(Math.floor(p.x / 144), 0, 4);
      if (finger === undefined) button = pad;
      else {
        fingers.set(finger, pad);
        syncPad();
      }
      if (pad === 3) {
        manual = true;
        shooting = !shooting;
      }
      if (pad === 4) jump();
      if (pad === 1) push = 0.28;
      if (pad === 0 || pad === 2) turn(pad === 0);
    } else if (p.y < top + H) {
      if (finger !== undefined) fingers.set(finger, -1);
      point(p);
      shooting = true;
    }
  }
  const controls = ["↶", "▲", "↷", "◎", "✧"],
    captions = ["Izquierda", "Impulso", "Derecha", "Fuego"];
  function draw(g: G) {
    g.fillStyle = belt.sky;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    // Correct the cockpit and word badges independently of the wrapping physics.
    const view = g.getTransform(),
      ratio = view.d / view.a,
      scaleY = Math.min(1.48, 1 / Math.sqrt(ratio)),
      scaleX = scaleY * ratio;
    g.save();
    g.translate(0, top);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    for (let i = 0; i < 76; i++)
      oval(g, (i * 149) % 719, (i * 321 + t * 4) % 644, 2, 2, "#a3ceff88");
    if (fieldAge < 3) {
      for (const r of rocks) {
        if (r.size !== 2) continue;
        const ink = fieldAge < 2 ? belt.tint + "90" : belt.tint + "48";
        for (let i = 1; i <= 3; i++) {
          const dx = r.vx * i * .22, dy = r.vy * i * .22;
          oval(g, wrap(r.x + dx, W), wrap(r.y + dy, H), 3.5, 3.5, ink);
        }
      }
    }
    for (const r of rocks) {
      const rad = radius(r);
      for (let k = -1; k <= 1; k++)
        for (let j = -1; j <= 1; j++) {
          const x = r.x + k * W,
            y = r.y + j * H;
          if (x < -rad || x > W + rad || y < -rad || y > H + rad) continue;
          g.save();
          g.translate(x, y);
          g.rotate(t * 0.5 + r.phase);
          g.beginPath();
          for (let l = 0; l < 11; l++) {
            const a = (l * 2 * pi) / 11,
              len = rad * (0.95 + 0.13 * Math.sin(l * 53 + r.phase));
            g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
          }
          g.closePath();
          g.fillStyle = stone[r.size];
          g.fill();
          g.strokeStyle = belt.tint;
          g.lineWidth = 3;
          g.stroke();
          oval(g, -rad * 0.33, rad * 0.25, rad * 0.31, rad * 0.25, "#44293d88");
          oval(g, rad * 0.29, -rad * 0.27, rad * 0.21, rad * 0.18, "#44293d88");
          g.restore();
          if (r.family) {
            g.save();
            g.translate(x, y);
            g.scale(scaleX, scaleY);
            c.item(g, r.family.target, r.family.mode, 0, 0, rad * 1.34);
            g.restore();
          }
        }
    }
    if (saucer > 0) {
      const x = W - saucer * 160,
        w = raids % 2 ? 39 : 24;
      const ink = raids % 2 ? "#e788ff" : jam > 0 ? "#62e5de" : "#ff6957";
      oval(g, x, 108, w, 12, "#231532");
      oval(g, x, 88, w * 0.55, 18, ink);
      oval(g, x - w * 0.2, 81, w * 0.16, 5, "#ffeab6");
      oval(g, x, 99, w, 11, "#644484");
      for (let j = -2; j <= 2; j++)
        oval(
          g,
          x + w * j * 0.34,
          98,
          4,
          4,
          (j + Math.floor(t * 6)) % 3 ? ink : "#fff",
        );
      if (raids % 2 === 0 && fired < 3) {
        const h = sight(x, fired + 1);
        const dx = Math.cos(h),
          dy = Math.sin(h);
        for (let i = 0; i < 5; i++) {
          const a = 34 + i * 23,
            b = a + 14;
          line(
            g,
            x + dx * a,
            96 + dy * a,
            x + dx * b,
            96 + dy * b,
            ink,
            burstTime < 0.32 ? 6 : 3,
          );
        }
        ring(g, x + dx * 155, 96 + dy * 155, 8 + burstTime * 9, ink);
        ring(g, x, 97, 36, ink, Math.max(0, burstTime / 1.45));
      }
    }
    for (const s of shots)
      oval(
        g,
        s.x,
        s.y,
        s.hostile ? 10 : 5,
        s.hostile ? 10 : 5,
        s.hostile ? "#ff6691" : "#99fef6",
      );
    if (tow && !loose) {
      line(g, tow.x, tow.y, tow.x + 140, 96, "#90fff7", 4);
      ring(
        g,
        tow.x + 70,
        107,
        15 + 3 * Math.sin(t * 8),
        aimingCable ? "#fff756" : "#90fff7",
      );
    }
    if (tow && loose && cutTime > 0)
      ring(g, tow.x, tow.y, 82 - cutTime * 50, "#bffff4");
    if (shock > 0) {
      const radius = (0.84 - shock) * 316;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const x = sx + i * W,
            y = sy + j * H;
          if (
            x + radius < 0 ||
            x - radius > W ||
            y + radius < 0 ||
            y - radius > H
          )
            continue;
          ring(g, x, y, radius, "#7dfde7", shock / 0.83);
          ring(g, x, y, radius * 0.88, "#bafcff", shock * 0.66);
          for (let k = 0; k < 16; k++) {
            const dx = Math.cos((k * pi) / 8),
              dy = Math.sin((k * pi) / 8);
            line(
              g,
              x + dx * radius * 0.91,
              y + dy * radius * 0.91,
              x + dx * radius,
              y + dy * radius,
              "#79ffdf",
              3,
            );
          }
        }
    }
    for (let i = 0; i < 2; i++) {
      const a = i ? tow : wreck;
      if (a) {
        ring(
          g,
          a.x,
          a.y,
          37,
          a === wreck ? "#fc9e66" : loose && !a.match ? "#ff445a" : "#9ff0fa",
        );
        c.item(g, a.word, a.word.emoji ? "w2p" : "w2e", a.x, a.y, 56);
        if (a === wreck || loose) text(g, a.word.es, a.x, a.y + 51, 18);
      }
    }
    if (!dead) {
      const travel = Math.hypot(ship.vx, ship.vy);
      if (travel > 22)
        line(
          g,
          ship.x,
          ship.y,
          ship.x + ship.vx * 0.35,
          ship.y + ship.vy * 0.35,
          "#64f0ef82",
          3,
        );
      for (const s of shots)
        if (!s.hostile && s.wrapped) ring(g, s.x, s.y, 10, "#ffe086");
    }
    if (call) {
      for (let i = 0; i < ore.length; i++) {
        const r = ore[i],
          w = call.options[i],
          rad = Math.max(41, radius(r));
        const x = clamp(r.x, rad, W - rad),
          y = clamp(r.y, rad, H - rad);
        if (x !== r.x || y !== r.y) line(g, x, y, r.x, r.y, "#fff8ba", 3);
        if (beacon) ring(g, x, y, rad + 10 + 5 * Math.sin(t * 6), "#98fff9");
        ring(g, x, y, rad + 4, i === selected ? "#fff366" : "#e784ff");
        g.save();
        g.translate(x, y);
        g.scale(scaleX, scaleY);
        c.item(
          g,
          w,
          call.mode,
          0,
          0,
          rad * 1.49,
          hl[+(c.hintOn && w === call.target)],
        );
        g.restore();
        if (i === selected)
          ring(g, x, y, rad + 9, "#fff486", Math.min(1, lock / 0.12));
      }
    }
    if (!dead) {
      g.save();
      g.translate(ship.x, ship.y);
      g.scale(scaleX, scaleY);
      g.rotate(Math.atan2(ratio * Math.sin(angle), Math.cos(angle)));
      if (immune) ring(g, 0, 0, 37, "#5dffd6", Math.min(1, immune / 5));
      if (push > 0) {
        const tail = -42 - 9 * Math.sin(t * 47);
        line(g, -15, 0, tail, 0, "#ff7837", 13);
        line(g, -16, 0, tail + 8, 0, "#fff5af", 6);
      }
      g.beginPath();
      g.moveTo(28, 0);
      g.lineTo(-23, 20);
      g.lineTo(-13, 0);
      g.lineTo(-23, -20);
      g.closePath();
      g.fillStyle = "#20579b";
      g.fill();

      for (const side of stars) line(g, 23, 0, -19, side * 17, "#9cf7ff", 8);
      line(g, -15, 0, 14, 0, "#48b4ff", 12);
      oval(g, 2, 0, 11, 7, "#14245b");
      oval(g, 5, -2, 6, 3, "#d5feff");
      g.restore();
    }
    if (rewardTime > 3.45) {
      glass(g, 157, H - 76, 406, 47, "#13243dea", 12);
      text(g, belt.reward, 360, H - 52, 24, belt.tint);
    }
    if (jam > 0)
      text(g, "Interferencia · " + Math.ceil(jam), 360, H - 21, 20, "#7affef");
    if (clear || dead) text(g, clear ? "✓" : "✹", 360, 320, 74);
    g.restore();
    g.save();
    g.translate(360, 868);
    g.scale(scaleX, Math.min(scaleY, 1.25));
    text(
      g,
      "◆ " +
        wave +
        "/3   ● " +
        rocks.length +
        "   ✦ " +
        hits +
        "    Velocidad " +
        Math.round(Math.hypot(ship.vx, ship.vy)) +
        "    Escudo " +
        Math.ceil(immune) +
        "    Saltos " +
        warp,
      0,
      0,
      20,
      "#88ebed",
    );
    g.restore();
    for (let i = 0; i < 5; i++) {
      glass(
        g,
        i * 144 + 5,
        886,
        134,
        107,
        heldPad(i) ? "#287ca1" : i === 3 && shooting ? "#217f78" : "#273c58",
        18,
      );
      g.save();
      g.translate(72 + i * 144, 939);
      g.scale(scaleX, Math.min(1.27, scaleY));
      text(g, controls[i], 0, -16, 32);
      text(
        g,
        i === 4 ? "Salto " + warp : captions[i],
        0,
        21,
        19,
        i === 3 && shooting ? "#78fff0" : "#fff",
      );
      g.restore();
    }
  }
  onSurge(c, () => {
    warp++;
    jam = 8;
    immune = Math.max(immune, 5);
  });
  return {
    draw,
    update,
    solve,
    destroy,
    hint() {
      c.assisted = c.hintOn = true;
      if (call) c.say(call.target.es);
    },
    down,
    move(p: Pt) {
      const finger = touchId();
      if (finger === undefined ? button < 0 && c.ptr.down : fingers.get(finger) === -1)
        point(p);
    },
    up() {
      const finger = touchId();
      if (finger === undefined) button = -1;
      else if (fingers.delete(finger)) syncPad();
    },
    dir(d: Dir) {
      if (d === "down") jump();
      else if (d === "up") push = 0.28;
      else turn(d === "left");
    },
    act() {
      manual = true;
      shooting = !shooting;
    },
    dbg: () => ({
      belt: belt.name,
      gear,
      rewardTime,
      nova,
      ship,
      angle,
      quota: quota(),
      call: call?.target.es,
      choice: call?.options.indexOf(call.target),
      selected,
      lock,
      ore,
      immune,
      beacon,
      pulses,
      tracking: tracking?.ore,
      saucer,
      tow,
      wreck,
      severed,
      snipes,
      scatter,
      hostile,
      announced,
      burstTime,
      bolts: shots,
      button: button < 0 && padMask ? Math.floor(Math.log2(padMask)) : button,
      padMask,
      desired,
      shooting,
      wave,
      hits,
      families,
      jam,
      saves,
      shock,
      loose,
      splits,
      cross,
      dead,
      warp,
      raids,
      left: rocks.length,
      rocks,
      shots: shots.length,
    }),
  };
}
