import { onInterrupt } from "./interrupt";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided, powerName } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Round, Pt } from "../engine";
import { clamp } from "../draw";
import { glass, line, oval, slab, ring, type G } from "./field";
function label(g: G, s: string, x: number, y: number, n = 28, color = "#fff") {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.font = "900 " + n + "px system-ui";
  g.fillText(s, x, y, 430);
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
  make: (c) => guided(c, "tunel", () => descent(c, true), true),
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
  choice?: number;
  grace?: number;
  turnAt?: number;
  lastPos?: number;
  distance?: number;
  center?: boolean;
  intent?: number;
};
export function descent(c: GameCtx, radio = false) {
  c.manualEnd = true;
  // One continuous rail per outline. The bridge and V have physical ends.
  const counts = [12, 13, 16, 15, 12, 10, 13, 14, 16, 16];
  let l = clamp((c as GameCtx & { level?: number }).level ?? 1, 1, 10),
    shape = l - 1,
    n = counts[shape],
    open = shape === 1 || shape === 6,
    full = 35 + l * 2;
  const names = [
      T.tubeCircle,
      T.tubeV,
      T.tubeSquare,
      T.tubeTriangle,
      T.tubeTie,
      T.starJade,
      T.bridgeD,
      T.blShield,
      T.cmHeart,
      T.sunT,
    ],
    nums = [
      "",
      "uno",
      "dos",
      "tres",
      "cuatro",
      "cinco",
      "seis",
      "siete",
      "ocho",
      "nueve",
      "diez",
    ];
  const gates = [
    T.blThree,
    T.blFour,
    T.blFive,
    T.blSix,
    T.blSeven,
    T.blEight,
    T.blNine,
    T.blTen,
  ];
  const highlights = [{ hl: 0 }, { hl: 1 }];
  const surfaces = [
    ["#091c2eeb","#173d4cdd"], ["#122340eb","#254677dd"],
    ["#231837eb","#423458dd"], ["#092b2aeb","#21544bdd"],
    ["#2c1b42eb","#692c59dd"], ["#3d1c38eb","#75404cdd"],
    ["#2e2633eb","#625238dd"], ["#173324eb","#39573cdd"],
    ["#321737eb","#624365dd"], ["#3a2035eb","#824152dd"],
  ] as const;
  const colors = [
    "#5be9ef",
    "#649bfa",
    "#b58dff",
    "#54e6b8",
    "#ee89ca",
    "#ff7c58",
    "#edca4a",
    "#85ef50",
    "#c59fff",
    "#f969a4",
  ];
  const stats = c as GameCtx & { maxLives?: number; score?: number };
  let split = 0,
    used = false,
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
    drag = false,
    powerTime = 0,
    armor = 0,
    bridgeEnd = -1,
    solar = 0,
    medic = false;
  const powers = [
    "",
    "",
    "",
    "",
    "",
    "★ ×5",
    "⇆ TURBO",
    "◆ ×2",
    "♥ +1",
    "☀ −50%",
  ];
  // Interpolate between the same vertices as the rendered rim. A pilot
  // crossing a concavity stays on the wire instead of cutting across air.
  const crestX = [
      0, 0.46, 0.92, 0.92, 0.84, 0.63, 0.36, 0, -0.36, -0.63, -0.84, -0.92,
      -0.92, -0.46,
    ],
    crestY = [
      -1, -0.8, -0.7, -0.3, 0.14, 0.52, 0.8, 1, 0.8, 0.52, 0.14, -0.3, -0.7,
      -0.8,
    ],
    heartX = [
      0, 0.3, 0.68, 0.95, 1, 0.82, 0.55, 0.26, 0, -0.26, -0.55, -0.82, -1,
      -0.95, -0.68, -0.3,
    ],
    heartY = [
      -0.53, -0.9, -0.94, -0.7, -0.27, 0.1, 0.44, 0.74, 1, 0.74, 0.44, 0.1,
      -0.27, -0.7, -0.94, -0.9,
    ];
  const hub = 573;
  const rotation = () => (shape === 9 ? 0.16 * age : 0);

  const wrap = (a: number) => (open ? clamp(a, 0, n - 1) : (a + n) % n);
  const diff = (a: number, b: number) =>
    open ? a - b : ((a - b + n * 1.5) % n) - n / 2;
  const angle = (a: number) =>
    shape === 6
      ? (a / (n - 1) - 0.5) * 4
      : open
        ? (a / (n - 1) - 0.5) * 4.95
        : (a * Math.PI * 2) / n + rotation();
  // Geometry consumers read these coordinates synchronously. Avoid allocating a point for every wire.
  const points = Array.from({ length: 32 }, () => ({ x: 0, y: 0 }));
  let cursor = 0;
  function coords(x: number, y: number) {
    const p = points[cursor++ & 31];
    p.x = x;
    p.y = y;
    return p;
  }
  const point = (a: number, d: number) => {
    const r = 44 + 257 * d ** 1.6,
      b = angle(a);
    let x = Math.sin(b),
      y = -Math.cos(b);
    if (shape === 6) {
      x = (2 * a) / (n - 1) - 1;
      y = -0.94 + 1.64 * x * x;
      return coords(360 + r * x, hub + (r - 44) * 0.84 * y - 44 * (1 - d));
    }
    if (shape >= 5) {
      const i = Math.floor(a) % n,
        j = (i + 1) % n,
        f = a - Math.floor(a);
      if (shape === 7 || shape === 8) {
        const xs = shape === 7 ? crestX : heartX,
          ys = shape === 7 ? crestY : heartY;
        x = xs[i] + f * (xs[j] - xs[i]);
        y = ys[i] + f * (ys[j] - ys[i]);
      } else {
        const u = angle(i),
          v = angle(j),
          dip = shape === 5 ? 0.56 : 0.76,
          r1 = i % 2 ? dip : 1,
          r2 = j % 2 ? dip : 1;
        x = Math.sin(u) * r1 * (1 - f) + Math.sin(v) * r2 * f;
        y = -Math.cos(u) * r1 * (1 - f) - Math.cos(v) * r2 * f;
      }
    }
    if (shape === 1) {
      x = (2 * a) / (n - 1) - 1;
      y = 0.83 - 1.68 * Math.abs(x);
      return coords(360 + r * x, hub + 257 * d ** 1.6 * y - 44 * (1 - d));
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
      x =
        Math.sin((i * 2 * Math.PI) / 3) * (1 - f) +
        Math.sin(((i + 1) * 2 * Math.PI) / 3) * f;
      y =
        -Math.cos((i * 2 * Math.PI) / 3) * (1 - f) -
        Math.cos(((i + 1) * 2 * Math.PI) / 3) * f +
        0.18;
    }
    if (shape === 4) y *= 0.43 + Math.abs(x);
    return coords(360 + r * x, hub + 0.76 * r * y);
  };
  function turn(p: Pt) {
    aimed = true;
    // A touch inside the tunnel should steer to the moving object, even on the V.
    if (vent && task === "vent")
      for (let i = 0; i < 2; i++) {
        const q = point(ports[i], 0.82);
        if (Math.hypot(p.x - q.x, p.y - q.y) < 53) {
          target = ports[i];
          return;
        }
      }
    let nearest = 35;
    for (const b of bugs)
      if (b.cargo && b.alive) {
        const q = point(b.a, b.d);
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < nearest) {
          nearest = dist;
          target = b.a;
        }
      }
    if (nearest < 35) return;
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

  // Vent, fuel and protected cargo own the radio in turn. A new target must never
  // displace a pending retry, including one that outlives the last enemy.
  let vent: Round | undefined,
    previous: Round | undefined,
    pending: Round | undefined;
  let task: "vent" | "fuel" | "heart" | "none" = "none",
    next = 1.6,
    wait = 0,
    hold = 0,
    last = -1,
    aimed = false,
    firing = false,
    fireHold = 0,
    lastHeart = -9,
    clean = true,
    warpLeft = 0,
    chases = 0,
    escaped = 0,
    saves = 0,
    reloads = 0,
    pursuit = 0,
    protectedUntil = 0;
  const ports = [2, 8];
  const pool: Bug[] = [];
  function create(list: Bug[], a: number, d: number, v: number, kind: number) {
    const m = pool.pop() ?? { a, d, v, flip: 0, alive: true };
    m.a = a;
    m.d = d;
    m.v = v;
    m.kind = kind;
    m.alive = true;
    m.flip = 0;
    m.timer =
      m.start =
      m.dir =
      m.cargo =
      m.grace =
      m.turnAt =
      m.lastPos =
      m.distance =
      m.choice =
        undefined;
    m.center = false;
    m.intent = 0;
    list.push(m);
    return m;
  }
  function trim(list: Bug[]) {
    let j = 0;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m.alive) list[j++] = m;
      else pool.push(m);
    }
    list.length = j;
  }
  function stop() {
    drag = firing = false;
    fireHold = 0;
  }
  const destroy = onInterrupt(stop);
  function sign(text: string) {
    if (radio && t >= protectedUntil) {
      c.say(text);
      protectedUntil = t + 1.1;
    }
  }
  function prize(text: string, x: number, y: number) {
    c.fx.popup(x, y, text, "#9ffff6");
    c.fx.burst(x, y, "#40fdda", 34);
    c.sfx("win");
  }
  function burst() {
    if (dive) {
      if (used || !clean || l > 8 || warp || dive >= 2.85) return;
      warp = true;
      l += 2;
      powerTime = armor = solar = 0;
      medic = false;
      bridgeEnd = -1;
      shape = l - 1;
      n = counts[shape];
      open = shape === 1 || shape === 6;
      full = 35 + l * 2;
      spikes.length = n;
      spikes.fill(0);
      for (const r of rays) r.alive = false;
      trim(rays);
      lane = target = age = spawn = dive = 0;
      stop();
      if (radio) {
        warpLeft = 2;
        c.goal += 2;
      }
      previous = undefined;
      next = 1.5;
      lastHeart = -9;
      if (radio) c.say(names[shape]);
      prize("↑ " + nums[l], 360, 520);
      return;
    }
    if (!charges) return;
    used = true;
    charges = 0;
    flash = 0.56;
    c.sfx("jump");
    for (const m of bugs) {
      if (!m.alive || m.cargo) continue;
      kills++;
      m.alive = false;
      const p = point(m.a, m.d);
      c.fx.burst(p.x, p.y, "#95faff", 18);
    }
    c.fx.burst(360, 510, "#afffff", 44);
    if (task === "none") next = Math.min(next, age + 1.1);
  }
  function damage() {
    if (immune > 0) return;
    chain = 0;
    if (armor > 0 || medic) {
      const reserve = medic;
      if (armor > 0) armor--;
      else medic = false;
      const p = point(lane, 1);
      immune = 1.2;
      c.fx.burst(p.x, p.y, "#84ffe6", 32);
      c.fx.popup(p.x, p.y, reserve ? "−1 ♥" : "−1 ◆", "#b7fffc");
      c.sfx("flip");
      return;
    }
    if (shield) {
      shield = false;
      immune = 1;
      c.sfx("flip");
      return;
    }
    clean = false;
    immune = 1.8;
    const p = point(lane, 1);
    c.hurt(p.x, p.y);
    c.fx.burst(p.x, p.y, "#ff5669", 34);
  }
  function required() {
    return radio && (c.progress < c.goal || warpLeft > 0);
  }
  function endedTask() {
    for (const b of bugs) if (b.cargo) b.alive = false;
    task = "none";
    vent = undefined;
    hold = wait = 0;
    next = age + 1.4;
    aimed = false;
  }
  function startTask(k: number) {
    if (!radio || age < next || task !== "none") return;
    const need = required();
    const heart =
      !!previous &&
      !pending &&
      charges > 0 &&
      spawn < full - 3 &&
      age - lastHeart >= 11 &&
      age > 6;
    if (!need && !heart && (charges || spawn >= full - 2)) return;
    task = heart ? "heart" : !charges ? "fuel" : "vent";
    // Repeat a timed-out call without requesting another review item.
    if (pending || heart || !need) {
      vent = pending ?? previous;
      if (!vent) {
        task = "none";
        return;
      }
      c.say(vent.target.es);
      c.setPrompt({
        say: vent.target.es,
        es: vent.target.es,
        en: vent.target.en,
      });
    } else vent = c.round(2);
    pending = undefined;
    protectedUntil = t + 1.8;
    wait = hold = 0;
    last = -1;
    aimed = false;
    ports[0] = (spawn + l + Math.floor(age)) % n;
    ports[1] = (ports[0] + Math.floor(n / 2)) % n;
    for (let j = 0; j < 2; j++) if (ports[j] === k) ports[j] = (k + 2) % n;
    if (heart) {
      lastHeart = age;
      const b = create(
        bugs,
        wrap(k + (open && k > n / 2 ? -4 : 4)),
        0.19,
        0.165,
        5,
      );
      b.cargo = vent;
    } else if (task === "fuel") {
      for (let j = 0; j < (need ? 2 : 1); j++) {
        const b = create(bugs, ports[j], 0.19, 0.14, 4);
        b.cargo = vent;
        b.choice = need ? j : vent.options.indexOf(vent.target);
      }
    }
  }
  function empower(k: number) {
    const gun = task === "vent" ? "Triple fire" : "Reload";
    if (shape < 5) {
      powerName(c, gun);
      return;
    }
    powerTime = 6;
    if (shape === 6) bridgeEnd = k < n / 2 ? n - 1 : 0;
    if (shape === 7) armor = 2;
    if (shape === 8) {
      if (c.lives < (stats.maxLives ?? 3)) c.lives++;
      else medic = true;
    }
    if (shape === 9) {
      solar = 1;
      for (let i = 0; i < n; i++) {
        if (spikes[i]) {
          const p = point(i, spikes[i]);
          c.fx.burst(p.x, p.y, "#ffe78a", 12);
        }
        spikes[i] = 0;
      }
    }
    const gift =
      shape === 5
        ? "5 beams"
        : shape === 6
          ? "Turbo"
          : shape === 7
            ? "Armor ×2"
            : shape === 8
              ? medic
                ? "Reserve"
                : "+1 life"
              : "Solar slow";
    powerName(
      c,
      shape === 5 && task === "vent" ? gift + " · 6 s" : gun + " + " + gift,
    );
    c.fx.popup(360, hub - 65, powers[shape], "#ffec8a");
  }
  function collect(i: number, k: number) {
    if (!vent) return;
    const w = vent.target,
      ok = w === vent.options[i],
      p = point(k, 0.86);
    if (c.progress < c.goal) {
      c.answer(ok, p.x, p.y, w);
      if (ok && warpLeft) warpLeft--;
    }
    if (ok) {
      previous = vent;
      empower(k);
      immune = 1.5;
      spikes[k] = 0;
      if (task === "vent") {
        split = 14;
        prize(shape === 5 ? "×5 → ×3" : "×3 · 14 s", p.x, p.y);
      } else {
        charges = 1;
        reloads++;
        prize("+1 ✹", p.x, p.y);
      }
      if (warp) c.extraCoins += 2;
    } else {
      clean = false;
      immune = 1.5;
      spikes[k] = 0.8;
      pending = vent;
      c.fx.burst(p.x, p.y, "#ff4b49", 34);
      c.fx.popup(360, 505, w.es + " · " + w.en, "#fff");
    }
    endedTask();
  }
  function coolant(dt: number, k: number) {
    startTask(k);
    if (!vent) return;
    wait += dt;
    if (task !== "vent") return;
    if (wait > 5.8) {
      spikes[ports[vent.options.indexOf(vent.target)]] = 0.73;
      clean = false;
      pending = vent;
      endedTask();
      return;
    }
    if (
      !aimed ||
      k !== last ||
      wait < 1.1 ||
      !ports.includes(k) ||
      Math.abs(diff(target, lane)) > 0.12
    )
      hold = 0;
    else hold += dt;
    last = k;
    if (hold >= 0.42) collect(ports.indexOf(k), k);
  }
  function chase(m: Bug, dt: number, prev: number) {
    if (m.start === undefined) {
      m.start = t;
      m.grace = 0.96;
      m.distance = 0;
      m.turnAt = 0;
      chases++;
    }
    const delta = diff(lane, prev);
    if (open) {
      // At each end of the V the pilot must reverse and traverse the opposite arm.
      if (m.lastPos === undefined && (lane < 0.25 || lane > n - 1.25))
        m.lastPos = lane;
      if (m.lastPos !== undefined && Math.abs(m.lastPos - lane) > n - 1.5)
        m.distance = n;
    } else m.distance = (m.distance ?? 0) + delta;
    if (Math.abs(m.distance ?? 0) >= n - 0.05) {
      m.alive = false;
      kills++;
      escaped++;
      c.extraCoins++;
      prize("+1 ↻", 360, 485);
      return;
    }
    const dir = Math.sign(diff(lane, m.a));
    if (dir && dir !== m.dir && t >= m.turnAt! && t >= protectedUntil) {
      m.dir = dir;
      m.turnAt = t + 0.45;
      sign(dir > 0 ? T.escapeRight : T.escapeLeft);
    }
    m.grace = Math.max(0, m.grace! - dt);
    if (!m.grace) {
      m.a = wrap(m.a + dir * dt * (1.33 + l * 0.07));
      if (Math.abs(diff(lane, m.a)) < 0.49) {
        // A point-blank shot fired this frame gets to collide before contact damage.
        if (
          rays.some(
            (r) => r.alive && r.d === 1 && Math.abs(diff(m.a, r.a)) < 0.53,
          )
        )
          return;
        m.alive = false;
        damage();
      }
    }
    pursuit = Math.max(pursuit, 1);
  }

  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    split -= dt;
    powerTime = Math.max(0, powerTime - dt);
    solar = Math.max(0, solar - dt);
    if (!powerTime) bridgeEnd = -1;
    pursuit = 0;
    const prev = lane;
    if (c.held("down") || (firing && c.ptr.down)) {
      fireHold += dt;
      if (fireHold >= 0.85 && fireHold - dt < 0.85 && !dive) burst();
    } else fireHold = 0;
    immune -= dt;
    flash -= dt;
    cool -= dt;
    const v = +c.held("right") - +c.held("left");
    if (v && Math.abs(diff(target, lane)) < 0.11) {
      target = wrap(Math.round(lane) + v);
      aimed = true;
    }
    const stride = dt * (shape === 6 && powerTime > 0 ? 17 : 10);
    lane = wrap(lane + clamp(diff(target, lane), -stride, stride));
    if (bridgeEnd >= 0 && Math.abs(bridgeEnd - lane) < 0.08) {
      bridgeEnd = -1;
      shield = true;
      c.extraCoins++;
      prize("+1 ◆", 360, hub);
    }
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
    if (c.over) return;
    if (spawn < full && age > 1.18 + spawn * (1 - 0.024 * l)) {
      const pair = Math.floor(spawn / 2);
      // Star tips alternate with valleys, bridge attackers converge from
      // the ends, shield and heart waves mirror, solar volleys spiral.
      const a =
        shape === 5
          ? (spawn * 3) % n
          : shape === 6
            ? spawn % 2
              ? n - 1 - (pair % 7)
              : pair % 7
            : shape === 7
              ? wrap((spawn % 2 ? -1 : 1) * (1 + (pair % 7)))
              : shape === 8
                ? wrap((spawn % 2 ? -1 : 1) * ((pair * 3) % n))
                : shape === 9
                  ? (spawn * 3 + Math.floor(spawn / n)) % n
                  : (spawn * 5 + Math.floor(spawn / 3) * 2 + l) % n;
      const m = create(
        bugs,
        a,
        0.04,
        0.174 + 0.008 * l + (spawn % 3) * 0.019,
        spawn % 4,
      );
      if (!m.kind) m.flip = spawn % 3 ? 1 : -1;
      spawn++;
      if (spawn === full)
        for (let i = 0; i < n; i++) if ((i + l) % 3 === 0) spikes[i] = 0.48;
    }
    if (cool <= 0) {
      cool = 0.159;
      const spread = shape === 5 && powerTime > 0 ? 2 : split > 0 ? 1 : 0;
      // Even the open well's edge covers three distinct lanes.
      const center = open ? clamp(k, spread, n - 1 - spread) : k;
      for (let i = -spread; i <= spread; i++) {
        const r = create(rays, wrap(center + i), 1, -2.35, -1);
        r.center = r.a === k;
        r.intent = +(aimed && wait > 1 && Math.abs(diff(target, lane)) < 0.12);
      }
    }
    for (const m of bugs) {
      if (!m.alive) continue;
      if (m.d >= 1) {
        chase(m, dt, prev);
        continue;
      }
      m.d = Math.min(
        1,
        m.d + dt * m.v * (shape === 9 && powerTime > 0 && !m.cargo ? 0.5 : 1),
      );
      if (m.cargo) {
        if (m.d >= 1) {
          if (m.kind === 5) {
            saves++;
            if (c.lives < (stats.maxLives ?? 3)) c.lives++;
            else shield = true;
            prize("+ ♥", 360, 515);
          } else if (required()) {
            pending = m.cargo;
            clean = false;
          }
          endedTask();
        }
        continue;
      }
      if ((m.kind === 2 || m.kind === 3) && m.d > 0.29) {
        m.timer = (m.timer ?? 0) + dt;
        if (m.timer === dt) sign(m.kind === 2 ? T.zap : T.spines);
        if (m.timer > 1.55) {
          if (m.kind === 2 && k === m.a && m.timer < 1.98) damage();
          if (m.kind === 3) spikes[m.a] = Math.max(spikes[m.a], m.d * 0.82);
        }
      }
      if (m.d > 0.54 && m.flip) {
        if (open && (m.a + m.flip < 0 || m.a + m.flip >= n)) m.flip *= -1;
        m.a = wrap(m.a + m.flip);
        m.flip = 0;
      }
    }
    for (const s of rays) {
      s.d += dt * s.v;
      for (const m of bugs) {
        if (
          !m.alive ||
          Math.abs(diff(m.a, s.a)) >= 0.53 ||
          Math.abs(s.d - m.d) >= 0.073
        )
          continue;
        if (m.cargo && (!s.center || !s.intent)) continue;
        const p = point(m.a, m.d);
        m.alive = false;
        s.alive = false;
        if (m.kind === 5) {
          clean = false;
          stats.score = Math.max(0, (stats.score ?? 0) - 8);
          create(bugs, m.a, 0.16, 0.2, 2);
          c.fx.burst(p.x, p.y, "#ff5f7c", 30);
          c.sfx("bad");
          endedTask();
          break;
        }
        if (m.kind === 4) {
          collect(m.choice!, m.a);
          break;
        }
        if (m.kind === 1)
          for (let j = 0; j < 2; j++) {
            const at =
              open && m.a === 0
                ? j + 1
                : open && m.a === n - 1
                  ? n - 2 - j
                  : wrap(m.a + (j ? 1 : -1));
            create(bugs, at, m.d * 0.68, 0.21, 6);
          }
        if (++chain % 10 === 0) shield = true;
        kills++;
        c.fx.burst(
          p.x,
          p.y,
          m.kind === 2 ? "#9dfbff" : "#ffab84",
          m.start !== undefined ? 32 : 15,
        );
        c.sfx("pop");
        break;
      }
      if (s.alive && spikes[s.a] && s.d < spikes[s.a]) {
        spikes[s.a] = Math.max(0, spikes[s.a] - 0.14);
        if (spikes[s.a] < 0.18) spikes[s.a] = 0;
        const p = point(s.a, s.d);
        c.fx.burst(p.x, p.y, "#ef8bca", 7);
        s.alive = false;
      }
      if (s.d <= 0) s.alive = false;
    }
    trim(bugs);
    trim(rays);
    if (!c.over && spawn === full && !bugs.length && !required() && !vent) {
      dive = 0.01;
      stop();
      c.sfx("flip");
      if (spikes.every(Boolean)) spikes[0] = 0;
      if (radio && clean && !used && !warp && l < 9) c.say(gates[l - 1]);
    }
  }
  function solve() {
    if (dive) {
      target = spikes.findIndex((s) => !s);
      return;
    }
    if (vent && task !== "heart" && wait > 0.15) {
      target = ports[vent.options.indexOf(vent.target)];
      aimed = true;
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

  // Keep actors and collectible art in proportion even when the wireframe
  // expands to a wide viewport. Orient ships along the actual firing rail.
  function bearing(a: number, aspect: number) {
    const origin = point(a, 0),
      rim = point(a, 1);
    return Math.atan2((rim.x - origin.x) * aspect, origin.y - rim.y);
  }
  function draw(g: G) {
    const aspect = g.canvas.width / (0.72 * g.canvas.height) || 1;
    const fit = clamp(Math.sqrt(aspect), 0.88, 1.32),
      sx = fit / aspect;

    g.fillStyle = "#0a0c27";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    const ink = colors[l - 1];
    for (let i = 0; i < 62; i++) {
      const z = (i * 0.618 + t * 0.27 * (dive ? 3 : 1)) % 1,
        r = 34 + 510 * z * z,
        a = i * 4.127;
      g.globalAlpha = 0.22 + 0.68 * z;
      line(
        g,
        360 + Math.cos(a) * r,
        hub + Math.sin(a) * r,
        360 + Math.cos(a) * (r + z * 11),
        hub + Math.sin(a) * (r + z * 11),
        ink,
        1 + z * 1.5,
      );
    }
    g.globalAlpha = 1;
    // Shade the tunnel faces first so the horizon never hides a hazard rail.
    for (let i = 0; i < n - Number(open); i++) {
      const u = point(i, 0),
        v = point(i + 1, 0),
        w = point(i + 1, 1),
        z = point(i, 1);
      g.beginPath();
      g.moveTo(u.x, u.y);
      g.lineTo(v.x, v.y);
      g.lineTo(w.x, w.y);
      g.lineTo(z.x, z.y);
      g.closePath();
      g.fillStyle = surfaces[shape][i%2];
      g.fill();
      line(g, w.x, w.y, z.x, z.y, "#131337", 12);
      line(g, w.x, w.y, z.x, z.y, ink, 4);
    }
    ring(g, 360, hub, 31 + 4 * Math.sin(t * 4), ink);
    oval(g, 360, hub, 25, 25, "#080b22");

    for (let i = 0; i < n; i++) {
      const a = point(i, 0),
        b = point(i, 1),
        active = i === wrap(Math.round(lane));
      if (active) {
        g.globalAlpha = 0.18 + 0.06 * Math.sin(t * 9);
        line(g, a.x, a.y, b.x, b.y, "#ffe887", 30);
        g.globalAlpha = 1;
      }
      oval(g, b.x, b.y, 7, 7, active ? "#ffdd5d" : ink);
      line(
        g,
        a.x,
        a.y,
        b.x,
        b.y,
        active ? "#ffeb7e" : "#5260ad",
        active ? 6 : 3,
      );
      if (i !== n - 1 || !open)
        for (let j = 0; j < 7; j++) {
          const d = ((j + t * 0.86 + dive * 4) % 7) / 7,
            p = point(i, d),
            q = point(i + 1, d);
          g.globalAlpha = 0.15 + 0.5 * d;
          line(g, p.x, p.y, q.x, q.y, ink, 1 + 2 * d);
          g.globalAlpha = 1;
        }
      if (spikes[i]) {
        const u = point(i, spikes[i]);
        line(g, a.x, a.y, u.x, u.y, "#ff486d", 10);
        line(g, a.x, a.y, u.x, u.y, "#ffcc9c", 3);
        const theta = Math.atan2(u.y - a.y, u.x - a.x);
        for (let j = 1; j <= 3; j++) {
          const q = point(i, (spikes[i] * j) / 3);
          for (let side = -1; side <= 1; side += 2)
            line(
              g,
              q.x,
              q.y,
              q.x - 13 * Math.cos(theta + side * 0.74),
              q.y - 13 * Math.sin(theta + side * 0.74),
              "#ff5977",
              5,
            );
        }
        oval(g, u.x, u.y, 6, 6, "#ffe2b8");
      }
      if (dive && spikes[i])
        label(g, spikes[i] > 0.5 ? "hondo" : "corto", b.x, b.y - 20, 20);
      if (dive) oval(g, b.x, b.y, 16, 16, spikes[i] ? "#ff5575" : "#44ebad");
    }
    for (const m of bugs) {
      const a = point(m.a, m.d),
        w = 10 + m.d * 15;
      if (m.cargo) {
        const index = m.choice ?? m.cargo.options.indexOf(m.cargo.target);
        const item = m.cargo.options[index];
        g.save();
        g.translate(a.x, a.y);
        g.scale(sx, fit);
        ring(
          g,
          0,
          0,
          38 + 3 * Math.sin(t * 7),
          m.kind === 5 ? "#62ffac" : "#ffe364",
        );
        c.item(g, item, m.cargo.mode, 0, 0, 65);
        label(
          g,
          m.kind === 5 ? "♥" : "✹",
          0,
          -48,
          26,
          m.kind === 5 ? "#5ffdc2" : "#ffdf74",
        );
        g.restore();
        continue;
      }
      if (m.timer && m.timer < 2) {
        const b = point(m.a, 1);
        line(
          g,
          a.x,
          a.y,
          b.x,
          b.y,
          m.timer > 1.55 ? "#fff" : "#ff6657",
          m.timer > 1.55 ? 12 : 4,
        );
        if (m.timer > 1.55 && m.kind === 2) {
          const base = point(m.a, 0);
          line(g, base.x, base.y, b.x, b.y, "#79dcff", 16);
          line(g, base.x, base.y, b.x, b.y, "#ffffff", 5);
        }
        const wx = clamp(b.x, 65, 655);
        slab(
          g,
          wx - 56,
          b.y - 17,
          112,
          34,
          Math.sin(m.timer * 15) > 0 ? "#bb2249" : "#6d0f3b",
          9,
        );
        label(g, m.kind === 2 ? T.zap : T.spines, wx, b.y, 23);
      }
      g.save();
      g.translate(a.x, a.y);
      g.scale(sx, fit);
      g.rotate(bearing(m.a, aspect) + 0.12 * Math.sin(t * 6 + m.a));
      const tint =
        m.kind === 1
          ? "#ffa037"
          : m.kind === 2
            ? "#66c9ff"
            : m.kind === 3
              ? "#ff4c65"
              : "#d978fa";
      oval(g, 0, 5, w, w * 0.75, "#130e2a");
      if (m.kind === 2) {
        ring(g, 0, 0, w * (1.05 + 0.21 * Math.sin(t * 14)), tint);
        line(g, -w, -w * 0.6, w * 0.65, w * 0.8, "#fff", 5);
      } else if (m.kind === 1) {
        slab(g, -w, -0.75 * w, 2 * w, w * 1.5, "#97422a", 8);
        slab(g, -w, -0.68 * w, 2 * w, w * 0.5, tint, 5);
      }
      for (let j = -1; j <= 1; j += 2) {
        const flap = m.kind === 0 ? 0.4 * Math.sin(t * 12) : 0;
        line(g, j * w * 0.3, 0, j * w, -w * (0.74 + flap), tint, 8);
        line(g, j * w * 0.3, 0, j * w, w * (0.74 + flap), tint, 7);
        if (m.kind === 3)
          line(g, j * w * 0.52, 0, j * w * 0.75, -w * 1.36, "#ffefa1", 4);
      }
      oval(g, 0, 0, w * 0.64, w * 0.65, "#402165");
      oval(g, 0, -w * 0.18, w * 0.43, w * 0.36, tint);
      oval(g, -w * 0.15, -w * 0.28, w * 0.22, w * 0.15, "#fff");
      if (m.grace) ring(g, 0, 0, w + 9, "#ff656d", m.grace / 0.96);
      g.restore();
    }
    if (!dive)
      for (const s of rays) {
        const a = point(s.a, s.d);
        const b = point(s.a, Math.min(1, s.d + 0.09)),
          hot = shape === 5 && powerTime > 0;
        line(
          g,
          b.x,
          b.y,
          a.x,
          a.y,
          hot ? "#ff934c99" : "#4deaff91",
          hot ? 11 : 7,
        );
        line(g, b.x, b.y, a.x, a.y, hot ? "#fff785" : "#d5ffff", 3);
        oval(g, a.x, a.y, 6, 6, "#fffba5");
      }
    if (vent && task === "vent" && !dive)
      for (let i = 0; i < 2; i++) {
        const w = vent.options[i];
        const a = point(ports[i], 0.82);
        g.save();
        g.translate(a.x, a.y);
        g.scale(sx, fit);
        c.item(
          g,
          w,
          vent.mode,
          0,
          0,
          92,
          highlights[+(c.hintOn && w === vent.target)],
        );
        ring(g, 0, 0, 57, "#ffbd76", 1 - wait / 5.8);
        if (ports[i] === last && hold > 0)
          ring(g, 0, 0, 62, "#63fff8", hold / 0.42);
        g.restore();
      }
    if (flash > 0) ring(g, 360, hub, flash * 560, "#a6ffff");
    if (solar > 0) {
      g.globalAlpha = solar;
      for (let i = 0; i < 16; i++) {
        const a = point(i, 1 - solar),
          b = point(i + 1, 1 - solar);
        line(g, a.x, a.y, b.x, b.y, "#ffde57", 16 * solar);
        line(g, a.x, a.y, b.x, b.y, "#fff9d4", 4);
      }
      g.globalAlpha = 1;
    }
    if (bridgeEnd >= 0) {
      const p = point(bridgeEnd, 1);
      ring(g, p.x, p.y, 26 + 5 * Math.sin(t * 8), "#ffdf5d");
      label(g, "◆", p.x, p.y, 30, "#fff4a0");
    }
    const p = point(lane, Math.max(0, 1 - dive / 3.3));
    g.save();
    g.translate(p.x, p.y);
    g.scale(sx, fit);
    g.rotate(bearing(lane, aspect) + Math.PI);
    for (let j = -1; j <= 1; j += 2) {
      line(g, j * 18, 8, j * 25, 30 + 6 * Math.sin(t * 20), "#ff9048", 9);
      line(g, 0, 14, j * 34, -12, "#2466a1", 18);
      line(g, 0, 9, j * 34, -17, "#8ffcf6", 10);
      oval(g, j * 33, -15, 6, 10, split > 0 ? "#ffdf46" : "#e5ffff");
    }
    oval(g, 0, -5, 13, 21, "#fbffff");
    oval(g, 0, -7, 8, 12, "#1482be");
    oval(g, -3, -11, 3, 6, "#fff");
    if (armor > 0) {
      for (let i = 0; i < armor; i++) {
        const size = 44 + i * 8;
        g.beginPath();
        g.moveTo(0, -size);
        g.lineTo(size * 0.84, -size * 0.61);
        g.quadraticCurveTo(size * 0.84, size * 0.6, 0, size);
        g.quadraticCurveTo(
          -size * 0.84,
          size * 0.6,
          -size * 0.84,
          -size * 0.61,
        );
        g.closePath();
        g.fillStyle = "#56f5ed18";
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = "#99ffdf";
        g.stroke();
      }
    }
    if (medic) label(g, "♥", 0, -39 - 4 * Math.sin(t * 8), 31, "#ff8ea5");
    if (immune > 0 || shield) ring(g, 0, 0, 42, "#fff");
    g.restore();
    slab(g, 0, 814, 720, 34, "#101535ef", 9);
    label(g, "✦ " + spawn + " / " + full, 91, 831, 21);
    label(g, names[shape], 360, 831, 23, ink);
    if (shape === 7 && armor > 0)
      label(g, "◆ ×" + armor, 614, 831, 22, "#9bfff1");
    else if (medic) label(g, "♥ +1", 614, 831, 22, "#ff85ad");
    else if (powerTime && shape !== 7 && shape !== 8)
      label(
        g,
        powers[shape] + " · " + Math.ceil(powerTime),
        614,
        831,
        20,
        "#ffe887",
      );
    else if (shield) label(g, "◆", 614, 831, 23, "#98fff5");
    glass(g, 133, 854, 454, 127, firing ? "#814b2d" : "#222853", 26);
    const gate = dive && !used && clean && !warp && l < 9 && dive < 2.85;
    if (split > 0)
      label(
        g,
        (shape === 5 && powerTime ? "×5 · " : "×3 · ") +
          Math.ceil(shape === 5 && powerTime ? powerTime : split),
        70,
        923,
        22,
        "#7dfcfb",
      );
    label(g, chain + " ×", 649, 923);
    label(
      g,
      gate
        ? "↑ " + nums[l + 2]
        : dive
          ? "↓ " + Math.max(0, 3.2 - dive).toFixed(1)
          : charges
            ? "✹  HOLD · " + charges
            : "✹  0",
      360,
      934,
      30,
      gate ? "#fdd668" : "#fff",
    );
    if (fireHold > 0 && !dive && charges)
      slab(g, 165, 958, 390 * Math.min(1, fireHold / 0.85), 8, "#ffc147", 4);
    label(
      g,
      dive
        ? gate
          ? "Warp / stay green"
          : "Steer into green"
        : task === "fuel"
          ? "Shoot · " + vent!.target.es
          : task === "heart"
            ? "Protect · " + vent!.target.es
            : task === "vent"
              ? "Park · " + vent!.target.es
              : warpLeft
                ? "↑ " + warpLeft
                : pursuit
                  ? "Rim chase!"
                  : "Drag to steer",
      360,
      883,
      23,
      "#bffaff",
    );
  }

  onSurge(c, () => {
    split = 14;
    shield = true;
    immune = 1.5;
  });
  return {
    draw,
    update,
    solve,
    destroy,
    wellKit: () => ({charges, armor: armor + Number(shield), spread: split>0}),
    act() {
      if (dive) burst();
      else {
        cool = 0;
        aimed = true;
      }
    },
    dir(d: string) {
      if (d === "right" || d === "left") {
        aimed = true;
        target = wrap(Math.round(lane) + (d === "right" ? 1 : -1));
      }
    },
    down(p: Pt) {
      stop();
      if (p.y < 846) {
        drag = true;
        turn(p);
      } else if (p.x >= 133 && p.x <= 587) {
        if (dive) burst();
        else firing = true;
      }
    },
    move(p: Pt) {
      if (drag && c.ptr.down) turn(p);
    },
    up: stop,
    hint() {
      c.hintOn = c.assisted = true;
      if (vent) c.say(vent.target.es);
    },
    dbg: () => ({
      t,
      shape,
      well: names[shape],
      powerTime,
      armor,
      medic,
      bridgeEnd,
      solar,
      split,
      shield,
      warp,
      lane,
      charges,
      kills,
      spawn,
      spikes,
      dive,
      crashes,
      open,
      n,
      l,
      full,
      used,
      clean,
      task,
      hold,
      fireHold,
      ports,
      wait,
      warpLeft,
      chases,
      escaped,
      saves,
      reloads,
      word: vent?.target.es,
      correct: vent?.options.indexOf(vent.target),
      aimed,
      markers: ports.map((i) => ({ ...point(i, 0.82) })),
      positions: Array.from({ length: n }, (_, i) => ({ ...point(i, 0.95) })),
      enemies: bugs.map((m) => ({ ...m, cargo: !!m.cargo })),
      shots: rays.map((m) => m.a),
    }),
  };
}
