import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { thumbs, axes } from "./thumbs";
import type { GameCtx, GameDef, Pt, Round, Session } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { glass, line, oval, ring, slab, retain, runner, type G } from "./field";
import { sprite } from "./squadron";
import { valleyRoutes } from "./valleyRoutes";
import { valleyScenery } from "./valleyScenery";

export const defensor: GameDef = {
  id: "defensor",
  mechanic: "defender",
  icon: "🛡️",
  theme: "sunset",
  goal: 3,
  name: { es: "Defensor del Valle", en: "Valley Defender" },
  howto: {
    es: "Vuela bajo y lleva viajeros al refugio indicado.",
    en: "Fly low and deliver travelers to the named shelter.",
  },
  make: (c) =>
    guided(c, "defensor", () => thumbs(c, "defensor", patrol(c, true))),
};
type Traveller = {
  route?: Round;
  chute?: boolean;
  x: number;
  y: number;
  v: number;
  status: "waiting" | "ground" | "lifted" | "fall" | "aboard" | "safe" | "lost";
};
type Raider = {
  x: number;
  y: number;
  phase: number;
  cool: number;
  hp?: number;
  tag?: Round["target"];
  pod?: boolean;
  hunter?: boolean;
  dive?: number;
  swarm?: boolean;
  mode: "seeking" | "lifting" | "rogue" | "scout";
  passenger: Traveller;
  dead: boolean;
};
type Ray = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  enemy: boolean;
  life: number;
};
const hunterCycle = 3.75;
const hunterAim = 1.15;
const hunterDive = 2.06;
const hunterRecover = 2.71;
const hunterReach = 440;

function text(
  g: G,
  str: string,
  x: number,
  y: number,
  size = 25,
  ink = "#fff",
  width = 645,
) {
  g.fillStyle = ink;
  g.font = "800 " + size + "px system-ui";
  g.textBaseline = "middle";
  g.textAlign = "center";
  g.fillText(str, x, y, width);
}
export function patrol(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const width = 2100 + level * 110,
    total = 5 + Math.floor(level / 3) + Number(level >= 5),
    needed = Math.min(
      total,
      Math.max(Math.ceil(total * 0.6), radio ? c.goal : 0),
    );
  const wrap = (v: number) => ((v % width) + width) % width;
  const diff = (a: number, b: number) => wrap(a - b + width / 2) - width / 2;
  const map = valleyRoutes[Math.max(0, Math.min(9, level - 1))];
  const landmarks = valleyScenery(level, width);
  const base = width / 2;
  const hubs = radio ? [base - map.west, base + map.east] : [base];
  const [bearing, lift, award] = map.relief;
  let markerX = 0, markerY = 0, markerTime = 0, relieved = false;
  let reliefFlash = 0, boost = 0, twin = 0;
  let skyPaint: G | undefined, sky: CanvasGradient;
  let dispatch: Round | undefined,
    lastPort = -1,
    bonus = 0,
    landing = 0;
  const nearest = () =>
    Math.abs(diff(hubs[0], x)) <= Math.abs(diff(hubs[1] ?? hubs[0], x)) ? 0 : 1;
  const destination = () =>
    dispatch ? dispatch.options.indexOf(dispatch.target) : nearest();
  const ridge = (X: number) => {
    const direction = diff(X, base);
    const gap = Math.abs(direction);
    const profile = direction < 0 ? map.westRidge : map.summit;
    const inside = gap < 330;
    const pos = inside ? 96 + level * 7 : profile[0];
    const radius = inside ? 112 : profile[1];
    const k = Math.max(0, 1 - Math.abs(gap - pos) / radius);
    return k * k * (3 - 2 * k) * (inside ? 65 + 4 * level : profile[2]);
  };
  const land = (X: number) =>
    791 +
    50 * Math.cos((6 * Math.PI * X) / width) +
    12 * Math.cos(((level + 4) * Math.PI * 2 * X) / width) -
    ridge(X);
  type Charge = {
    x: number;
    y: number;
    age: number;
    ready: number;
    played: boolean;
  };
  const charges: Charge[] = [];
  // Keep silent play possible when the browser cannot play the recording.
  const armed = (q: Charge) =>
    c.t >= q.ready && (q.played || c.t >= q.ready + 3);
  function announce(X: number) {
    const q = {
      x: X,
      y: land(X) - 167,
      age: 0,
      ready: c.t + 1.85,
      played: false,
    };
    charges.push(q);
    const say: (name: string, played: () => void) => void = c.say.bind(c);
    say(T.valleyPulse, () => {
      q.played = true;
    });
  }
  let rejected = -1,
    bump = 0,
    collected = 0,
    changed = 0,
    released = 0,
    recovered = 0,
    podsSaved = 0,
    swarms = 0,
    drained = 0;
  const onBoard = () => people.find(isAboard);
  function isAboard(p: Traveller) {
    return p.status === "aboard";
  }
  const people: Traveller[] = [],
    raiders: Raider[] = [],
    rays: Ray[] = [];
  let x = base,
    y = 535,
    vx = 0,
    vy = 0,
    face = 1,
    aimX = 0,
    aimY = 0,
    fire = 0,
    time = 0,
    inv = 1.6,
    shield = 2,
    burst = radio ? 0 : 2,
    burstFX = 0,
    respawn = 0;
  let wave = 1,
    spawn = 1.6,
    sent = 0,
    pause = 0,
    score = 0,
    saved = 0,
    lost = 0,
    win = 0,
    flash = 0;
  let ship: HTMLCanvasElement | undefined;
  const sx = (X: number) => 360 + diff(X, x);
  for (let i = 0; i < total; i++) {
    const X = wrap(
      base +
        (i % 2 ? -1 : 1) *
          (210 + ((Math.floor(i / 2) * width) / (total + 1)) * 0.84),
    );
    people.push({
      x: X,
      y: land(X) - 26,
      v: 0,
      status: i < 2 ? "ground" : "waiting",
    });
  }

  const waveSize = () => 2 + wave + Math.floor(level / 5);
  const waves = 3 + Number(level >= 6);
  let jump = 0,
    recharge = 0,
    alarm = 0,
    intercepts = 0,
    chain = 0,
    catches = 0,
    last: Round | undefined,
    signal: Round | undefined,
    lock = 0;
  let deadline = 52;
  function warp() {
    if (respawn > 0 || jump > 0 || recharge > 0 || win || c.over || !radio)
      return;
    signal = dispatch ?? c.round(2);
    if (dispatch) c.say(dispatch.target.es);
    jump = 2.1;
    aimX = 0;
    vx = 0;
    lock = 0;
    if (!dispatch) last = signal;
  }
  function travel(dt: number) {
    recharge -= dt;
    if (jump <= 0 || !signal) return;
    jump -= dt;
    if (Math.abs(vx) > 20) lock = Math.sign(vx);
    if (jump > 0) return;
    const safe =
      lock !== 0 && signal.target === signal.options[lock > 0 ? 1 : 0];
    x = safe ? hubs[lock > 0 ? 1 : 0] : Math.random() * width;
    y = 516;
    vx = vy = 0;
    if (safe) {
      inv = Math.max(inv, 2);
      score += 250;
      c.sfx("good");
    } else if (Math.random() < 0.45) {
      shield = 0;
      inv = 0;
      damage();
    }
    recharge = 8;
    signal = undefined;
  }
  function deploy() {
    if (!last && radio && sent > 0 && !jump) last = c.round(2);
    const p = people.find(
      (p) =>
        p.status === "ground" &&
        !raiders.some(
          (a) => !a.dead && a.passenger === p && a.mode === "seeking",
        ),
    );
    const hunt = p && sent % 3 !== 2;
    const target = p ?? people[0];
    raiders.push({
      x: wrap((hunt ? target.x : x) + (sent % 2 ? -1 : 1) * (hunt ? 151 : 430)),
      y: 342,
      phase: 0,
      cool: 1.8,
      mode: hunt ? "seeking" : "scout",
      passenger: target,
      pod: !hunt && radio,
      tag: (dispatch ?? last)?.options[sent % 2],
      dead: false,
    });
    sent++;
    spawn = Math.max(2.6, 5.3 - level * 0.12 - wave * 0.26);
  }
  function fall(p: Traveller) {
    p.status = "fall";
    p.v = 5;
  }
  function intercept(a: Raider) {
    if (a.dead) return;
    a.dead = true;
    if (a.pod) {
      const good = a.tag && a.tag.id === (dispatch ?? last)?.target.id;
      if (good) {
        podsSaved++;
        score += 450;
        c.extraCoins++;
        c.fx.popup(sx(a.x), a.y - 69, "+450  ◆ +1", "#88ffce");
        c.fx.burst(sx(a.x), a.y, "#90ffcc", 28);
      } else {
        swarms++;
        c.fx.burst(sx(a.x), a.y, "#ff466c", 42);
        for (let i = 0; i < 5; i++)
          raiders.push({
            mode: "scout",
            swarm: true,
            x: wrap(a.x + 89 * Math.cos(i * 1.257)),
            y: a.y + 84 * Math.sin(i * 1.257),
            phase: i * 1.26,
            cool: 3.1,
            dead: false,
            passenger: a.passenger,
          });
      }
    }
    if (a.mode === "rogue" && a.passenger.status === "lost") {
      const p = a.passenger;
      p.x = a.x;
      p.y = Math.min(a.y, land(a.x) - 135);
      p.chute = true;
      fall(p);
      lost--;
      released++;
      c.fx.burst(sx(p.x), p.y, "#a7ffe7", 44);
      c.sfx("jump");
    }
    score += 120;
    c.sfx("pop");
    c.fx.burst(sx(a.x), a.y, "#ffb03e", a.hunter ? 44 : 12);
    if (a.hunter) c.fx.burst(sx(a.x), a.y, "#fff0aa", 24);
    if (a.mode === "lifting") fall(a.passenger);
  }
  function pulse() {
    if (!burst || respawn > 0 || win || c.over) return;
    burst--;
    drained++;
    sweep();
  }
  function sweep() {
    burstFX = 0.54;
    c.sfx("jump");
    for (const a of raiders)
      if (Math.abs(diff(a.x, x)) < 398 * axes(c).wide) {
        a.pod = false;
        intercept(a);
      }
    retain(rays, (b) => !b.enemy);
  }
  function damage() {
    if (inv > 0 || respawn > 0 || c.over) return;
    chain = 0;
    inv = 2;
    flash = 0.23;
    c.sfx("bad");
    if (shield) {
      shield--;
      return;
    }
    dispatch = undefined;
    for (const p of people)
      if (isAboard(p)) {
        p.x = x;
        p.y = y;
        fall(p);
      }
    c.hurt(360, y);
    respawn = 1.2;
    c.fx.burst(360, y, "#ff8953", 54);
    c.fx.burst(360, y, "#ffdf95", 24);
  }
  function fly(dx: number, dy: number) {
    aimX = clamp(dx, -1, 1);
    aimY = clamp(dy, -1, 1);
    if (Math.abs(aimX) > 0.09) face = Math.sign(aimX);
  }
  let pointer: Pt | undefined,
    releaseAt = 0;
  function stick(p: Pt) {
    fly(((p.x - 360) * axes(c).wide) / 128, (p.y - 52 - y) / 106);
  }
  function route(dt: number) {
    const dx = axes(c).x || +c.held("right") - +c.held("left"),
      dy = axes(c).y || +c.held("down") - +c.held("up");
    if (pointer) stick(pointer);
    if (releaseAt && time >= releaseAt) {
      releaseAt = 0;
      fly(0, 0);
    }
    if (dx || dy) {
      fly(dx, dy);
    }
    vx += (aimX * (boost > 0 ? 501 : 392) - vx) * Math.min(1, dt * 8);
    vy += (aimY * 342 - vy) * Math.min(1, dt * 12);
    if (dx || dy) aimX = aimY = 0;
    const step = wrap(x + vx * dt),
      ground = land(step) - 24;
    if (y + vy * dt > ground && ground < land(x) - 24 && ridge(step) > 4) {
      if (bump <= 0) {
        bump = 0.72;
        c.fx.burst(360, y + 16, "#ffb15d", 12);
        c.sfx("tick");
      }
      vx = 0;
    } else x = step;
    y = clamp(y + vy * dt, 332, land(x) - 24);
    if (fire <= 0) {
      fire = 0.18;
      rays.push({
        x: wrap(x + 34 * face),
        y,
        dx: face * 836,
        dy: 0,
        enemy: false,
        life: 0.59,
      });
      if (twin > 0) {
        rays.push({
          x: wrap(x + 31 * face),
          y: y - 25, dx: face * 836, dy: 0, enemy: false, life: 0.59,
        });
      }
    }
  }
  function hunt(a: Raider, dt: number) {
    const beat = a.phase % hunterCycle;
    if (beat >= hunterAim && beat - dt < hunterAim) c.sfx("tick");
    if (beat >= hunterDive && beat - dt < hunterDive) c.sfx("pop");
    if (beat < hunterAim) {
      const gap = diff(x, a.x);
      a.x = wrap(a.x + clamp(gap, -dt * 262, dt * 262));
      a.y += clamp(y - a.y, -dt * 116, dt * 116);
      a.dive = diff(x, a.x) < 0 ? -1 : 1;
    } else if (beat >= hunterDive) {
      const speed = beat < hunterRecover ? hunterReach : 55;
      a.x = wrap(a.x + (a.dive ?? 1) * dt * speed);
    }
    // Fix altitude throughout the dive and the recovery so the amber
    // warning lane matches the collision path.
    a.y = clamp(a.y, 342, 566);
  }
  function attack(a: Raider, dt: number) {
    a.phase += dt;
    a.cool -= dt;
    const p = a.passenger;
    if (a.mode === "seeking" && p.status !== "ground") a.mode = "scout";
    if (a.mode === "seeking") {
      a.x = wrap(a.x + clamp(diff(p.x, a.x), -dt * 102, dt * 102));
      a.y += (69 + level * 3) * dt;
      if (a.y >= p.y - 55) {
        a.mode = "lifting";
        p.status = "lifted";
        // Keep this traveler's shelter even when the ship takes a new call.
        if (radio && !p.route)
          p.route = dispatch ?? signal ?? last ?? (last = c.round(2));

        c.sfx("tick");
      }
    } else if (a.mode === "lifting") {
      a.y -= dt * (50 + level * 2);
      p.y = a.y + 53;
      p.x = a.x;
      if (a.y <= 308) {
        p.status = "lost";
        lost++;
        a.mode = "rogue";
        a.hp = 4;
        a.tag = p.route?.target ?? (dispatch ?? last)?.target;
        changed++;
        c.fx.burst(sx(a.x), a.y, "#ff7049", 30);

        a.phase = 0;
        c.sfx("bad");
      }
    } else if (a.hunter) {
      if (a.phase > 15 && saved >= needed) {
        a.dead = true;
        return;
      }
      hunt(a, dt);
    } else {
      const gap = diff(x, a.x),
        speed = a.swarm ? 221 : a.mode === "rogue" ? 221 : 136;
      a.x = wrap(a.x + clamp(gap, -speed * dt, speed * dt));
      a.y +=
        clamp(y - a.y, -dt * 87, dt * 87) + Math.sin(a.phase * 3) * dt * 71;
      if (a.swarm && a.phase > 11) {
        a.dead = true;
        return;
      }
      a.y = clamp(a.y, 326, land(a.x) - 60);
    }
    const gap = diff(x, a.x);
    if (a.cool <= 0 && Math.abs(gap) < 342 && (!a.hunter || a.phase % hunterCycle >= hunterRecover)) {
      const angle = Math.atan2(y - a.y, gap);
      a.cool = a.hunter ? 1.4 : 3.8 - level * 0.13;
      rays.push({
        x: a.x,
        y: a.y,
        dx: Math.cos(angle) * 168,
        dy: Math.sin(angle) * 168,
        enemy: true,
        life: 3.5,
      });
    }
    if (Math.hypot(gap, y - a.y) < 48 && respawn <= 0) {
      if (a.mode !== "rogue") intercept(a);
      else {
        a.x = wrap(a.x - 144 * (gap >= 0 ? 1 : -1));
        a.cool = 0.45;
      }
      damage();
    }
  }
  function keepCharge(q: { age: number }) {
    return q.age < 12;
  }
  function relief() {
    markerTime = 0;
    reliefFlash = 1.8;
    relieved = true;
    score += 950;
    switch (level) {
      case 1: c.extraCoins += 4; break;
      case 2: shield = 2; break;
      case 3: recharge = 0; break;
      case 4: burst = Math.min(3, burst + 1); break;
      case 5: deadline += 20; break;
      case 6: inv = Math.max(inv, 8); break;
      case 7: boost = 10; break;
      case 8: twin = 10; break;
      case 9: sweep(); break;
      case 10:
        if (c.lives < ((c as Session).maxLives ?? 3)) {
          c.lives++;
          (c as Session).pushHud?.();
        } else shield = 2;
        break;
    }
    c.sfx("good");
    c.fx.burst(360, y, "#8dfff4", 58);
    c.fx.burst(360, y, "#ffe79b", 29);
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    time += dt;
    inv -= dt;
    burstFX -= dt;
    fire -= dt;
    flash -= dt;
    bump -= dt;
    boost -= dt;
    twin -= dt;
    reliefFlash -= dt;
    markerTime -= dt;
    if (markerTime > 0 && !win && respawn <= 0 &&
        Math.hypot(diff(markerX, x), markerY - y) < 49) relief();
    if (rejected >= 0 && Math.abs(diff(hubs[rejected], x)) > 114) rejected = -1;
    for (const q of charges) {
      q.age += dt;
      if (!armed(q) || respawn > 0 || burst >= 3) continue;
      if (Math.hypot(diff(q.x, x), q.y - y) < 62) {
        q.age = 99;
        burst++;
        collected++;
        c.sfx("good");
        c.fx.burst(360, y, "#8ffaf2", 28);
        c.fx.popup(360, y - 78, T.valleyPulse + " +1", "#9cfff7");
      }
    }
    retain(charges, keepCharge);

    if (win) {
      win += dt;
      if (win >= 1.5) c.finish(true);
      return;
    }
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0) {
        x = base;
        y = 535;
        vx = vy = 0;
        shield = 2;
        inv = 3;
        fly(0, 0);
      }
    } else route(dt);
    if (respawn <= 0) travel(dt);
    if (saved < needed && respawn <= 0) {
      deadline -= dt;
      if (deadline <= 0) {
        deadline = 26;
        shield = 0;
        inv = 0;
        damage();
        if (c.over) return;
      }
    }
    alarm += dt;
    if (
      alarm > 23 &&
      (sent < waveSize() ||
        raiders.length > 0 ||
        (wave === waves && saved < needed)) &&
      !raiders.some((a) => a.hunter)
    ) {
      raiders.push({
        mode: "scout",
        hunter: true,
        x: wrap(x + 421),
        y: 360,
        phase: 0,
        cool: 0.95,
        hp: 3,
        dead: false,
        passenger: people[0],
      });
      alarm = 0;
    }
    spawn -= dt;
    if (sent < waveSize() && spawn <= 0) deploy();
    for (const a of raiders) if (!a.dead) attack(a, dt);
    for (const b of rays) {
      b.x = wrap(b.x + b.dx * dt);
      b.y += b.dy * dt;
      b.life -= dt;
      if (b.enemy) {
        const counter = rays.find(
          (r) =>
            !r.enemy &&
            r.life > 0 &&
            Math.hypot(diff(r.x, b.x), b.y - r.y) < 17,
        );
        if (counter) {
          counter.life = b.life = 0;
          intercepts++;
          score += 45;
          c.fx.burst(sx(b.x), b.y, "#9aeaff", 6);
          continue;
        }
        if (Math.hypot(diff(x, b.x), y - b.y) < 26) {
          damage();
          b.life = 0;
        }
      } else if (b.life > 0)
        for (const a of raiders)
          if (!a.dead && Math.hypot(diff(a.x, b.x), a.y - b.y) < 37) {
            if (!a.hp || --a.hp <= 0) intercept(a);
            else c.fx.burst(sx(a.x), a.y, "#ff9964", 5);
            b.life = 0;
            break;
          }
    }
    retain(rays, (b) => b.life > 0 && b.y > 292 && b.y < 853);
    retain(raiders, (a) => !a.dead);
    for (const p of people) {
      if (p.status === "fall") {
        p.v = p.chute ? Math.min(82, p.v + dt * 43) : p.v + dt * 99;
        p.y += p.v * dt;
        if (p.y >= land(p.x) - 24) {
          if (p.chute || p.v > 216) {
            p.chute = false;
            p.status = "lost";
            lost++;
            c.sfx("bad");
          } else {
            p.status = "ground";
            p.y = land(p.x) - 26;
          }
        }
      }
      if (
        respawn <= 0 &&
        (!radio || !onBoard()) &&
        (p.status === "fall" || p.status === "ground") &&
        Math.hypot(diff(p.x, x), p.y - y) < 67
      ) {
        if (p.status === "fall") {
          catches++;
          chain++;
          inv = Math.max(inv, 1.6);
          if (p.chute) {
            p.chute = false;
            recovered++;
            c.extraCoins += 2;
            c.fx.burst(360, y, "#ffe780", 38);
            c.fx.popup(360, y + 55, "◆ +2", "#ffe590");
          }
          score += 300 * chain;
          c.fx.popup(360, y - 73, "×" + chain, "#ffee97");
        }
        p.status = "aboard";
        score += 80;
        c.sfx("flip");
        c.fx.burst(360, y, "#68ffc5", 9);
      }
    }
    bonus -= dt;
    landing -= dt;
    const rider = onBoard();
    if (rider) {
      if (radio && !dispatch && jump <= 0) {
        if (rider.route) {
          dispatch = last = rider.route;
          const w = dispatch.target;
          c.setPrompt({ es: w.es, say: w.es, en: w.en, emoji: w.emoji });
          c.say(w.es);
        } else {
          dispatch = last = c.round(2);
          rider.route = dispatch;
        }
        rejected = -1;
        for (const a of raiders)
          if (a.pod && !a.tag) a.tag = dispatch.options[sent % 2];
        landing = 1.15;
      }
      const i = nearest(),
        pad = hubs[i];
      if (
        jump <= 0 &&
        landing <= 0 &&
        i !== rejected &&
        Math.abs(diff(pad, x)) < 85 &&
        y > land(pad) - 105 &&
        Math.abs(vx) < 215
      ) {
        const ok = !dispatch || i === destination();
        if (dispatch) {
          const w = dispatch.target;
          // The same passenger and order remain aboard after a detour.
          if (!ok || c.progress < c.goal) c.answer(ok, 360, y, w, true);
          c.setPrompt({ say: w.es, emoji: w.emoji, es: w.es, en: w.en });
          if (!ok) {
            rejected = i;
            landing = 1.35;
            burst = Math.max(0, burst - 1);
            c.say(w.es);
            c.sfx("bad");
            c.fx.burst(360, y, "#ff6239", 30);
            return;
          }
          lastPort = destination();
          dispatch = undefined;
          bonus = 1.6;
        }
        for (const p of people)
          if (p.status === "aboard") {
            p.status = "safe";
            saved++;
            score += 500;
            c.extraCoins++;
          }
        shield = 2;
        deadline = 52;
        recharge = 0;
        alarm = 0;
        if (radio) {
          announce(wrap(pad + (i === 0 ? 137 : -137)));
          if (!relieved && markerTime <= 0) {
            markerX = wrap(pad + bearing * 228);
            markerY = Math.max(364, land(markerX) - lift);
            markerTime = 9.8;
          }
        } else burst = Math.min(3, burst + 1);
        c.sfx("good");
      }
    }
    // A transformed passenger can still be freed. Only a missed catch
    // or fatal fall removes that rescue from the possible total.
    let possible = total - lost;
    for (const a of raiders) if (!a.dead && a.mode === "rogue") possible++;
    if (possible < needed) {
      c.finish(false);
      return;
    }
    if (sent >= waveSize() && !raiders.length) {
      if (wave === waves) {
        if (saved >= needed) win = 0.01;
      } else if ((pause += dt) >= 3.8) {
        pause = 0;
        wave++;
        for (let i = 0; i < people.length; i++) {
          const p = people[i];
          if (p.status === "waiting" && (i < wave * 2 || wave === waves))
            p.status = "ground";
        }
        sent = 0;
        spawn = 0.5;
      }
    }
  }
  function paint(g: G) {
    if (!ship) ship = sprite(0);
    if (skyPaint !== g) {
      skyPaint = g;
      sky = g.createLinearGradient(0, 225, 0, 880);
      sky.addColorStop(0, map.sky[0]);
      sky.addColorStop(0.52, map.sky[1]);
      sky.addColorStop(1, map.sky[2]);
    }
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 70; i++)
      oval(
        g,
        (i * 89 + 720 - ((x * 0.1) % 720)) % 720,
        300 + ((i * 57) % 288),
        1.6,
        1.6,
        "#fff8e1ab",
      );
    const view = axes(c).wide,
      margin = 360 * (view - 1);
    g.save();
    g.scale(1 / view, 1);
    g.translate(margin, 0);
    oval(g, 556 - level * 16, 574 - 8 * level, 110 - 5 * level, 110 - 5 * level, map.sky[2]);
    for (let i = 0; i < 6; i++)
      slab(g, 399, 580 + i * 16, 205, 3 + i, "#df7962", 1);
    for (let j = 0; j < 3; j++) {
      g.beginPath();
      g.moveTo(-margin, 1000);
      for (let i = -margin; i <= 732 + margin; i += 12) {
        const w = (wrap(x + (i - 360) * (4 - j)) / width) * Math.PI * 2;
        g.lineTo(
          i,
          649 + j * 68 + Math.sin(w * 3 + j) * 64 + Math.sin(13 * w + j) * 27,
        );
      }
      g.lineTo(720 + margin, 1000);
      g.fillStyle = map.hills[j];
      g.fill();
    }
    landmarks(g, x, margin);
    for (let i = -margin; i < 720 + margin; i += 10) {
      const Y = land(x + i - 360);
      slab(g, i, Y, 11, 1000 - Y, "#15192e", 0);
      line(g, i, Y, i + 10, land(x + i - 350), "#ef9a76", 4);
    }
    for (let i = 0; i < hubs.length; i++) {
      const X = sx(hubs[i]),
        Y = land(hubs[i]);
      slab(g, X - 85, Y - 73, 170, 90, "#106369");
      slab(g, X - 53, Y - 59, 106, 72, "#12293a");
      line(g, X - 88, Y - 72, X + 88, Y - 72, "#72ffbc", 10);
      text(g, "✚", X, Y - 27, 37, "#81ffb6");
      if (dispatch && dispatch.options[i]) {
        line(g, X, Y - 72, X, Y - 137, "#b7fff7", 4);
        if (wave >= 3) {
          slab(g, X - 83, Y - 172, 166, 55, "#182142", 9);
          text(g, dispatch.options[i].es, X, Y - 145, 25, "white", 160);
        } else
          c.item(g, dispatch.options[i], dispatch.mode, X, Y - 144, 83, {
            hl: +(c.hintOn && i === destination()),
          });
      } else if (bonus > 0 && i === lastPort) ring(g, X, Y - 30, 53, "#8affe8");
    }
    if (markerTime > 0) {
      const X = sx(markerX);
      const flutter = 6 * Math.sin(time * 5);
      ring(g, X, markerY, 37 + flutter, "#ffe39d");
      slab(g, X - 29, markerY - 14, 58, 31, "#276561", 6);
      line(g, X - 16, markerY, X + 16, markerY, "#d0ffdf", 6);
      line(g, X, markerY - 11, X, markerY + 11, "#d0ffdf", 6);
    }
    for (const q of charges) {
      const X = sx(q.x),
        ready = armed(q);
      ring(
        g,
        X,
        q.y,
        39 + 4 * Math.sin(q.age * 6),
        ready ? "#85ffec" : "#7a89c9",
        1 - q.age / 12,
      );
      const ink = ready ? "#7dfaff" : "#b6bdea";
      if (ready) {
        ring(
          g,
          X,
          q.y,
          44 + 16 * ((q.age * 1.4) % 1),
          ink,
          1 - ((q.age * 1.4) % 1),
        );
        for (let i = 0; i < 6; i++) {
          const a = time * 3 + (i * Math.PI) / 3;
          oval(g, X + 46 * Math.cos(a), q.y + 46 * Math.sin(a), 4, 4, ink);
        }
      }
      glass(g, X - 49, q.y - 22, 98, 44, ready ? "#197b86" : "#394477", 12);
      text(g, T.valleyPulse, X, q.y, 25, "#fff", 93);
      slab(g, X - 41, q.y + 27, 82 * (1 - q.age / 12), 5, ink, 2);
    }
    if (bump > 0) text(g, "↑", 360, y - 64, 53, "#ffdb6a");
    for (const p of people)
      if (
        p.status === "ground" ||
        p.status === "lifted" ||
        p.status === "fall"
      ) {
        const X = sx(p.x);
        g.save();
        g.translate(X, p.y);
        g.scale(0.56, 0.56);
        runner(g, 0, 23, time, p.status === "ground" ? "#ffee63" : "#ff975a");
        g.restore();
        if (p.chute) {
          const sway = Math.sin(time * 5) * 10;
          line(g, X, p.y - 8, X + sway - 34, p.y - 50, "#afffff", 3);
          line(g, X, p.y - 8, X + sway + 34, p.y - 50, "#afffff", 3);
          for (let j = -1; j <= 1; j++)
            oval(
              g,
              X + sway + j * 23,
              p.y - 53,
              17,
              j ? 10 : 16,
              j ? "#35dfca" : "#fff194",
            );
          ring(g, X, p.y, 46 + 5 * Math.sin(time * 8), "#83ffda");
        }
        if (p.status === "fall") ring(g, X, p.y, 38, "#ffea66");
      }
    for (const a of raiders) {
      const X = sx(a.x),
        Y = a.y;
      if (a.mode === "lifting") line(g, X, Y, X, Y + 48, "#ff80bc99", 31);
      if (a.swarm) {
        line(g, X - 18, Y - 12, X, Y + 10, "#ffae55", 8);
        line(g, X + 18, Y - 12, X, Y + 10, "#ffae55", 8);
        continue;
      }
      if (a.hunter) {
        for (let k = -1; k <= 1; k += 2) {
          line(g, X + k * 18, Y, X + k * 57, Y - 36, "#ff315b", 10);
          line(g, X + k * 57, Y - 36, X + k * 42, Y + 24, "#ffbb69", 5);
        }
        const beat = a.phase % hunterCycle;
        const facing = a.dive ?? 1;
        if (beat >= hunterAim && beat < hunterDive) {
          const length = (hunterRecover - hunterDive) * hunterReach;
          const end = X + length * facing;
          line(g, X, Y, end, Y, "#ff986e7e", 15);
          line(g, end, Y, end - facing * 20, Y - 13, "#ffe1a2", 5);
          line(g, end, Y, end - facing * 20, Y + 13, "#ffe1a2", 5);
        } else if (beat >= hunterDive && beat < hunterRecover) {
          line(g, X - facing * 84, Y, X, Y, "#ff654ad9", 16);
        }
        ring(g, X, Y, 49 + 6 * Math.sin(time * 11), beat >= hunterRecover ? "#d1f1ff" : "#ff3046");
        for (let k = 0; k < (a.hp ?? 0); k++)
          slab(g, X - 24 + k * 17, Y + 22, 14, 6, "#ffce87", 2);
      }
      if (a.mode === "rogue") {
        for (let j = -1; j <= 1; j += 2) {
          const h = 28 + 8 * Math.sin(a.phase * 9);
          line(g, X + j * 24, Y, X + j * 50, Y - h, "#ff905e", 10);
          line(g, X + j * 50, Y - h, X + j * 60, Y - h + 15, "#ff7c98", 7);
        }
        if (a.tag) {
          const h = Y < 390 ? Y + 54 : Y - 60;
          slab(g, X - 75, h - 20, 150, 39, "#651836", 10);
          text(g, a.tag.es, X, h, 23, "#fff", 140);
        }
        for (let k = 0; k < (a.hp ?? 0); k++)
          slab(g, X - 36 + k * 19, Y + 21, 16, 6, "#ff8569", 2);
      } else if (a.pod && a.tag)
        c.item(g, a.tag, a.tag.emoji ? "w2p" : "w2e", X, Y - 57, 67);
      if (a.pod) ring(g, X, Y, 43, "#e4a2ff");
      oval(g, X, Y - 8, 23, 22, "#ed647e");
      oval(g, X, Y - 11, 16, 14, "#361c4e");
      oval(g, X, Y + 4, 46, 14, a.mode === "rogue" ? "#ff6043" : "#bb477a");
      for (let j = -1; j <= 1; j++) oval(g, X + 24 * j, Y + 4, 6, 4, "#ffea78");
    }
    for (const b of rays) {
      const X = sx(b.x);
      if (b.enemy) {
        oval(g, X, b.y, 15, 15, "#f6214c");
        oval(g, X, b.y, 7, 7, "#fff579");
      } else line(g, X, b.y, X - Math.sign(b.dx) * 45, b.y, "#7ffcff", 6);
    }
    if (respawn <= 0) {
      g.save();
      g.translate(360, y);
      g.rotate((face * Math.PI) / 2 + vy * 0.0007 * face);
      g.drawImage(ship, -49, -49, 98, 98);
      if (inv > 0) ring(g, 0, 0, 52, "#aafffb");
      g.restore();
    }
    if (dispatch && wave < 3)
      c.item(
        g,
        dispatch.target,
        dispatch.target.emoji ? "w2p" : "w2e",
        360,
        y - 66,
        61,
      );
    else if (dispatch)
      text(g, dispatch.target.es, 360, y - 73, 24, "#ffeaad", 205);
    if (jump > 0 && signal)
      signal.options.forEach((w, i) => {
        const a = 140 + i * 440;
        c.item(g, w, signal!.mode, a, 521, 95);
        ring(
          g,
          a,
          521,
          67,
          lock === (i ? 1 : -1) ? "#88ffe4" : "#ffbf65",
          jump / 2.1,
        );
      });
    if (burstFX > 0) {
      const u = 1 - burstFX / 0.54;
      for (let i = 0; i < 3; i++) {
        const r = (u - i * 0.09) * Math.max(520, 398 * view);
        if (r > 0) ring(g, 360, y, r, i ? "#86e8ff" : "#fbffe2", 1 - u * 0.7);
      }
      for (let j = 0; j < 28; j++) {
        const angle = (j * Math.PI) / 14,
          dx = Math.cos(angle),
          dy = Math.sin(angle);
        line(
          g,
          360 + dx * 110 * u,
          y + dy * 110 * u,
          360 + dx * 440 * u,
          y + dy * 440 * u,
          "#94fff761",
          6,
        );
      }
    }
    if (flash > 0) {
      g.fillStyle = "#ff435233";
      g.fillRect(-margin, 297, 720 * view, 592);
    }
    g.restore();
    slab(g, 0, 171, 720, 128, "#0b112d");
    text(g, "◆ " + wave + " / " + waves, 99, 202, 25, "#fbda9c");
    text(g, "✚ " + saved + " / " + needed, 352, 202, 25, "#70ffbd");
    text(g, "⬡ " + shield + "    " + score, 594, 202, 24, "#a2ecff");
    const radar = (X: number) => 360 + (diff(X, x) * 660) / width;
    slab(g, 30, 231, 660, 54, "#263052", 9);
    for (let i = 0; i < hubs.length; i++) {
      const rx = radar(hubs[i]);
      slab(g, rx - 6, 250, 12, 32, i ? "#fcca65" : "#6effbc", 1);
      if (dispatch && wave >= 3)
        text(
          g,
          dispatch.options[i].es,
          clamp(rx, 85, 635),
          243,
          17,
          "#fff",
          100,
        );
    }
    if (dispatch)
      ring(
        g,
        radar(hubs[destination()]),
        262,
        16 + 7 * Math.sin(time * 8),
        "#89ffe2",
      );
    for (const p of people)
      if (p.status === "ground" || p.status === "fall" || p.status === "lifted")
        oval(g, radar(p.x), 273, 6, 6, "#ffe46b");
    for (const q of charges)
      ring(
        g,
        radar(q.x),
        247,
        armed(q) ? 10 : 6,
        armed(q) ? "#94ffff" : "#8991bb",
      );
    for (const a of raiders) {
      const rx = radar(a.x);
      oval(g, rx, 245, 7, 7, "#ff4e75");
      if (a.mode === "rogue" || a.hunter)
        ring(g, rx, 245, 11 + 3 * Math.sin(time * 9), "#ffc965");
    }
    for (const p of people)
      if (p.chute) ring(g, radar(p.x), 273, 11, "#65fff1");
    if (markerTime > 0) ring(g, radar(markerX), 260, 12, "#ffdc79");
    line(g, 360, 232, 360, 283, "#fff", 4);
    text(g, reliefFlash > 0 ? award : map.name, 360, 302, 18, "#ffe4ac");
    slab(g, 0, 888, 720, 112, "#111732");
    if (dispatch) {
      for (let i = 0; i < dispatch.options.length; i++) {
        const gap = diff(hubs[i], x);
        if (Math.abs(gap) < 340) continue;
        const X = gap > 0 ? 626 : 94,
          Y = 365 + i * 87;
        if (wave >= 3) text(g, dispatch.options[i].es, X, Y, 25, "#fff", 138);
        else
          c.item(g, dispatch.options[i], dispatch.mode, X, Y, 60, {
            hl: +(c.hintOn && i === destination()),
          });
        text(g, gap > 0 ? "▶" : "◀", gap > 0 ? 699 : 21, Y, 23, "#8cffff");
      }
    }
    if (deadline < 18 && saved < needed)
      text(g, "⏱ " + Math.ceil(deadline), 356, 323, 24, "#ff994a");
    const passengers = Number(!!onBoard());
    glass(g, 12, 897, 189, 94, "#315279", 16);
    text(g, recharge > 0 ? Math.ceil(recharge) + "" : "SALTO", 104, 943, 28);
    text(
      g,
      dispatch
        ? "✚  ×" + passengers + "  •  RADIO"
        : passengers
          ? (diff(hubs[nearest()], x) < 0 ? "◀  " : "") +
            "✚  ×" +
            passengers +
            (diff(hubs[nearest()], x) >= 0 ? "  ▶" : "")
          : "◀    RADAR    ▶",
      300,
      940,
      22,
      "#a7ffde",
      178,
    );
    glass(g, 400, 897, 306, 93, burst ? "#5241aa" : "#353754", 19);
    text(g, "◉  PULSO  ×" + burst, 553, 944, 29);
    if (
      (time < 2.7 && !dispatch && !saved && !jump) ||
      win ||
      respawn > 0 ||
      (pause > 0 && wave < waves)
    ) {
      slab(g, 85, 418, 550, 80, "#0f1234dd", 22);
      text(
        g,
        win
          ? "VALLEY SECURED"
          : respawn > 0
            ? "↺"
            : time < 2.7
              ? "PICK UP • RETURN TO ✚"
              : "WAVE " + (wave + 1),
        360,
        458,
        31,
        "#ffe19a",
      );
    }
  }
  function pilot() {
    if (respawn > 0 || win) return;
    let X = hubs[destination()],
      Y = land(X) - 60;
    const aboard = !!onBoard();
    const faller = !aboard && people.find((p) => p.status === "fall");
    const person = !aboard && people.find((p) => p.status === "ground");
    // Finish a pickup with a hunter in pursuit. Only a real abduction
    // can take priority over a traveler who is already on the ground.
    const a = raiders.find((a) => a.mode === "lifting") ??
      (saved < needed && (aboard || person)
        ? raiders.find((a) => a.mode === "seeking" && !aboard)
        : raiders[0]);
    if (faller) {
      X = faller.x;
      Y = faller.y + 26;
    } else if (
      a &&
      (!aboard ||
        a.mode === "lifting" ||
        Math.abs(diff(a.x, x)) < 164)
    ) {
      const side = diff(a.x, x) > 0 ? 1 : -1;
      X = wrap(a.x - side * 185);
      Y = a.y;
      face = side;
      if (Math.abs(diff(X, x)) < 58) {
        fly(0, (Y - y) / 60);
        return;
      }
      if (burst && Math.abs(diff(a.x, x)) < 130) {
        pulse();
        return;
      }
    } else if (!aboard && person) {
      X = person.x;
      Y = person.y;
    } else if (!aboard && a) {
      X = a.x;
      Y = a.y;
    }
    if (
      dispatch &&
      Math.abs(diff(hubs[1 - destination()], x)) < 163 &&
      Math.abs(diff(X, x)) > 190
    )
      Y = Math.min(Y, 577);
    const gap = diff(X, x);
    if (Math.abs(gap) > 70)
      for (let r = 25; r < Math.min(Math.abs(gap), 195); r += 25)
        Y = Math.min(Y, land(x + Math.sign(gap) * r) - 68);
    fly(gap / 85, (Y - y) / 62);
  }
  // The existing expedition super sweeps independently. It never grants a stored pulse.
  onSurge(c, () => {
    sweep();
    recharge = 0;
  });
  return {
    update: tick,
    draw: paint,
    solve: pilot,
    hint() {
      c.hintOn = c.assisted = true;
      const w = signal ?? dispatch;
      if (w) c.say(w.target.es);
    },
    act: pulse,
    valleyKit: () => ({ shields: shield, pulse: burst }),
    down(p: Pt) {
      if (p.y >= 887 && p.x < 215) warp();
      else if (p.y >= 887 && p.x > 397) pulse();
      else {
        releaseAt = 0;
        pointer = p;
        stick(p);
      }
    },
    move(p: Pt) {
      if (pointer && c.ptr.down) pointer = p;
    },
    up() {
      if (pointer) {
        pointer = undefined;
        releaseAt = time + 0.1;
      }
    },
    dbg: () => ({
      charges,
      route: map.name, markerX, markerY, markerTime, relieved, award, boost, twin,
      released,
      recovered,
      podsSaved,
      swarms,
      changed,
      drained,
      collected,
      bump,
      rejected,
      landing,
      ground: land(x),
      word: dispatch?.target.es,
      deadline,
      gapText: Math.max(0, needed - saved) + " rescues left",
      x,
      y,
      vx,
      jump,
      recharge,
      intercepts,
      catches,
      chain,
      alarm,
      base,
      hubs,
      target: dispatch ? destination() : -1,
      width,
      saved,
      lost,
      needed,
      wave,
      score,
      burst,
      shield,
      sent,
      people,
      raiders,
      win,
    }),
  };
}
