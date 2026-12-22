import type { Dir, GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { clamp } from "../draw";
import { pictogramReady } from "../pictos";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";

export const cometOrders = [
  "Break the named ore, then shoot both halves of the comet",
  "Shoot the tow cable, catch the named cargo and fly through the gate",
  "Mine the named crystal, pulse near the escort and fire into the open core",
] as const;

const width = 720, height = 620, top = 240, tau = Math.PI * 2;
const ice = "#a3fff4", gold = "#ffdd8a", flame = "#ff866c";
const wrap = (value: number, size: number) => value - size * Math.floor(value / size);
const gap = (value: number, size: number) => wrap(value + size / 2, size) - size / 2;
const distance = (a: Pt, b: Pt) => Math.hypot(gap(a.x - b.x, width), gap(a.y - b.y, height));

type Body = Pt & { vx: number; vy: number };
type Rock = Body & { live: boolean; radius: number; spin: number; crust: boolean; warning: boolean };
type Bolt = Body & { life: number; wrapped: boolean };
type Event = "none" | "wrong" | "crash" | "ore" | "cut" | "cargo" | "split" | "pulse" | "strike";

function drift(body: Body, dt: number) {
  body.x = wrap(body.x + body.vx * dt, width);
  body.y = wrap(body.y + body.vy * dt, height);
}
function label(g: G, text: string, x: number, y: number, size: number, color = ice, maxWidth = 640) {
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "800 " + size + "px system-ui";
  g.fillStyle = color;
  g.fillText(text, x, y, maxWidth);
}

export function cometTrial(c: GameCtx) {
  const vocabulary = arenaWords(c), words: Word[] = [];
  const ship: Body = { x: 360, y: 501, vx: 0, vy: 0 };
  const head: Body = { x: 178, y: 157, vx: 102, vy: 29 };
  const tug: Body = { x: 148, y: 198, vx: 101, vy: 21 };
  const anchor = { x: 0, y: 0 }, gate = { x: 528, y: 433 };
  const mark = { x: ship.x, y: top + ship.y };
  const ore = Array.from({ length: 3 }, (): Rock =>
    ({ x: 0, y: 0, vx: 0, vy: 0, live: false, radius: 31, spin: 0, crust: false, warning: false }));
  const fragments = Array.from({ length: 28 }, (): Rock =>
    ({ x: 0, y: 0, vx: 0, vy: 0, live: false, radius: 0, spin: 0, crust: false, warning: false }));
  const bolts = Array.from({ length: 25 }, (): Bolt => ({ x: 0, y: 0, vx: 0, vy: 0, life: 0, wrapped: false }));
  const pictures = new Map<string, HTMLCanvasElement>();
  const cards: (HTMLCanvasElement | undefined)[] = [];
  const pointerModes = new Map<number, number>();
  let pointerEvent: PointerEvent | undefined, mask = 0, mouse = -1;
  let phase = 0, time = 0, next = 0, angle = -Math.PI / 2, target = angle, thrust = 0;
  let fired = false, cooldown = 0, shield = 0, reserve = 0, shieldEarned = 0, wreckTime = 0;
  let shotCount = 0, seamHits = 0, seamCross = 0, branch = 0, shell = 0, core = 0;
  let released = false, carrying = false, cargoGate = false, armed = false, pulseReady = false, pulseSize = 0;
  let order = 0, named = 0, slots = 3, call = false, heard = false, callAt = 0, revealed = false;
  let hintFor = 0, warning = false, surge = 0, opened = false, skew = 0;
  let pending: Event = "none";
  let guidePush = false, guideFire = false;
  let tracking: Rock | undefined;
  const word = () => words[named].es;
  const orderReady = () => heard || time - callAt >= 1.5;
  const held = (pad: number) => mouse === pad || (mask & (1 << pad)) !== 0;

  function picture(w: Word) {
    const cached = pictures.get(w.id);
    if (cached || typeof document === "undefined" || !pictogramReady(w.emoji)) return cached;
    const tile = document.createElement("canvas");
    tile.width = 116; tile.height = 110;
    const g = tile.getContext("2d");
    if (!g) return;
    c.item(g, w, w.emoji ? "w2p" : "w2e", 58, 53, 57);
    pictures.set(w.id, tile);
    return tile;
  }
  function announcement() {
    order++; call = true; heard = revealed = false; callAt = time;
    c.setPrompt({ say: word(), en: "Follow the Spanish flight order", emoji: "" });
  }
  function spot(body: Pt) {
    mark.x = body.x; mark.y = body.y + top;
  }
  function cancel() {
    pointerModes.clear(); pointerEvent = undefined; mask = 0; mouse = -1;
    fired = guidePush = guideFire = false;
    tracking = undefined;
    thrust = 0; target = angle;
  }
  function replenish() {
    for (let i = 0; i < slots; i++) {
      const r = ore[i];
      r.x = 121 + i * 238; r.y = 261 + i % 2 * 67;
      r.vx = (i - 1) * 15; r.vy = i % 2 ? -22 : 17;
      r.live = phase !== 1;
    }
  }
  function reset(stage: number, sequence: number, earned: boolean) {
    cancel();
    phase = stage;
    const attempt = sequence - stage;
    slots = vocabulary.deal(words, 1 + attempt % 2);
    named = (attempt + stage) % slots;
    for (let i = 0; i < slots; i++) cards[i] = picture(words[i]);
    time = cooldown = shieldEarned = wreckTime = pulseSize = surge = hintFor = 0;
    next = 2.4;
    ship.x = 360; ship.y = 511; ship.vx = ship.vy = 0;
    head.x = 178; head.y = 143; head.vx = 112; head.vy = 21;
    tug.x = 162; tug.y = 125; tug.vx = 93; tug.vy = 17;
    angle = target = -Math.PI / 2;
    shield = 1.6;
    reserve = phase === 0 ? earned ? 3 : 2 : Math.max(1, reserve);
    shell = phase === 0 ? 2 : 0;
    core = phase === 2 ? 3 : 0;
    shotCount = seamHits = seamCross = branch = skew = 0;
    carrying = released = cargoGate = armed = pulseReady = warning = opened = false;
    pending = "none";
    for (const shot of bolts) shot.life = 0;
    for (const rock of fragments) rock.live = false;
    replenish();
    announcement();
  }
  function spawn(x: number, y: number, vx: number, vy: number, radius: number, crust = false, red = false) {
    for (const rock of fragments) {
      if (rock.live) continue;
      rock.x = wrap(x, width); rock.y = wrap(y, height);
      rock.vx = vx; rock.vy = vy; rock.radius = radius;
      rock.crust = crust; rock.warning = red; rock.live = true; rock.spin = time * .85;
      return;
    }
  }
  function shoot() {
    if (cooldown > 0 || wreckTime > 0) return;
    for (const shot of bolts) {
      if (shot.life > 0) continue;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      shot.x = wrap(ship.x + dx * 26, width); shot.y = wrap(ship.y + dy * 26, height);
      shot.vx = dx * 570 + ship.vx * .46; shot.vy = dy * 570 + ship.vy * .46;
      shot.life = 1.19; shot.wrapped = false;
      shotCount++; cooldown = .26;
      c.sfx("pop");
      return;
    }
  }
  function jump() {
    if (!reserve || wreckTime > 0) return;
    reserve--; shield = Math.max(shield, 1.42);
    c.fx.burst(ship.x, top + ship.y, ice, 28);
    ship.x = wrap(ship.x + Math.cos(angle) * 211, width);
    ship.y = wrap(ship.y + Math.sin(angle) * 211, height);
    c.fx.burst(ship.x, top + ship.y, ice, 38);
    c.sfx("flip");
  }
  function pulse() {
    if (!pulseReady || wreckTime > 0 || pulseSize > 0) return;
    let pushed = 0;
    for (const r of fragments) {
      if (!r.live || distance(r, ship) >= 255) continue;
      const a = Math.atan2(gap(r.y - ship.y, height), gap(r.x - ship.x, width));
      r.vx = Math.cos(a) * 236; r.vy = Math.sin(a) * 236;
      pushed++;
    }
    pulseSize = 1;
    if (pushed) {
      shield = Math.max(shield, 1.25);
      pulseReady = false; surge = 5.4; skew += pushed;
      spot(ship); pending = "pulse";
    }
  }
  function fail(where: Pt, wrong: boolean): Event {
    spot(where);
    wreckTime = .85; shield = 2.65;
    ship.vx = ship.vy = 0;
    cancel();
    for (const shot of bolts) shot.life = 0;
    if (wrong) {
      if (phase === 1) {
        carrying = released = false;
        for (const r of ore) r.live = false;
      } else replenish();
      announcement();
    } else if (carrying) {
      const parcel = ore[named];
      parcel.x = wrap(ship.x + 143, width); parcel.y = wrap(ship.y + 36, height);
      parcel.vx = 13; parcel.vy = -7; parcel.live = true;
      carrying = false;
    }
    return wrong ? "wrong" : "crash";
  }
  function mine(): Event {
    for (const r of ore) r.live = false;
    armed = true; reserve = Math.min(reserve + 1, 4);
    shield = Math.max(shield, 1.2); shieldEarned++;
    c.setPrompt({ say: word(), es: word(), en: cometOrders[phase] });
    if (phase === 0) {
      spawn(head.x - 30, head.y, head.vx - 69, head.vy - 30, 36, true);
      spawn(head.x + 36, head.y + 48, head.vx + 14, head.vy + 39, 36, true);
    } else {
      pulseReady = true;
      spawn(ship.x + 187, ship.y + 14, -36, -27, 33);
      spawn(ship.x - 167, ship.y + 41, 22, -64, 30);
    }
    return "ore";
  }
  function updateField(dt: number) {
    if (phase === 0) {
      head.vx = 83 + Math.sin(time * 1.3) * 35; head.vy = 32 + 52 * Math.cos(time * .85);
    } else if (phase === 1) {
      head.vx = 89 * Math.sin(time * 1.31); head.vy = 64 * Math.cos(time);
      tug.vy = 19 + 46 * Math.sin(time * 1.46);
      drift(tug, dt);
      anchor.x = wrap(tug.x - 72, width); anchor.y = wrap(tug.y + 10, height);
      gate.x = 526 + 113 * Math.sin(time * .76);
      gate.y = 392 + 83 * Math.cos(time * .94);
    } else {
      head.vx = 161 + 46 * Math.sin(time * 1.25);
      head.vy = 51 * Math.cos(time * 1.84);
      const cycle = time % 3.7;
      opened = surge > 0 && cycle > .8 && cycle < 2.9;
    }
    drift(head, dt);
    if (time >= next) {
      next += phase === 2 ? 1.42 : phase === 1 ? 1.6 : 1.95;
      const a = branch++ * (phase === 1 ? 1.58 : 2.36);
      const speed = phase === 2 ? 126 : phase === 1 ? 109 : 91;
      const x = phase === 0 ? (branch * 163 + 54) % width : head.x + 60 * Math.cos(a);
      const y = phase === 0 ? 25 : head.y + 69 * Math.sin(a);
      const red = branch % 4 === 2;
      spawn(x, y, speed * Math.cos(a), phase === 0 ? speed : speed * Math.sin(a), 20 + branch % 3 * 5, false, red);
      if (red) warning = true;
    }
    for (const rock of fragments) {
      if (!rock.live) continue;
      rock.spin += dt * (rock.crust ? .66 : 1.64);
      if (phase === 1 && !rock.crust) {
        const a = .56 * dt, vx = rock.vx;
        rock.vx -= rock.vy * a;
        rock.vy += vx * a;
      }
      drift(rock, dt);
    }
    for (const r of ore) if (r.live) drift(r, dt);
  }
  function shootAt(shot: Bolt): Event {
    if (phase === 1 && !released && distance(shot, anchor) < 30) {
      shot.life = 0;
      if (!orderReady()) return "none";
      released = true;
      for (let i = 0; i < slots; i++) {
        const r = ore[i];
        r.x = wrap(anchor.x + (i - 1) * 112, width);
        r.y = wrap(anchor.y + (i % 2 ? 76 : -37), height);
        r.vx = 37 + i * 12; r.vy = i % 2 ? 23 : -32;
        r.live = true;
      }
      spot(anchor);
      return "cut";
    }
    if (phase !== 1) for (let i = 0; i < slots; i++) {
      const r = ore[i];
      if (!r.live || distance(shot, r) >= r.radius) continue;
      shot.life = 0;
      if (!orderReady()) return "none";
      if (i !== named) return fail(r, true);
      if (shot.wrapped) seamHits++;
      spot(r);
      return mine();
    }
    if (phase === 2 && armed && distance(shot, head) < 49) {
      shot.life = 0;
      if (!opened || surge <= 0) return "none";
      if (shot.wrapped) seamHits++;
      core--; spot(head); surge = 0; opened = false;
      pulseReady = true;
      spawn(head.x + 105, head.y + 22, -58, 49, 29);
      return core ? "split" : "strike";
    }
    for (const rock of fragments) {
      if (!rock.live || distance(shot, rock) >= rock.radius + 3) continue;
      rock.live = false; shot.life = 0; spot(rock);
      if (shot.wrapped) seamHits++;
      if (rock.crust && rock.radius > 21) {
        spawn(rock.x - 17, rock.y - 10, rock.vx - 56, rock.vy - 52, 18, true);
        spawn(rock.x + 24, rock.y + 20, rock.vx + 75, rock.vy + 44, 18, true);
        shell++;
        return "split";
      }
      if (rock.crust && --shell === 0) return "strike";
      return "split";
    }
    return "none";
  }
  function step(dt: number): Event {
    time += dt;
    if (!armed && !carrying && !heard && !revealed && orderReady()) {
      revealed = true;
      c.setPrompt({ say: word(), es: word(), en: "Follow the Spanish flight order" });
    }
    cooldown = Math.max(0, cooldown - dt);
    shield = Math.max(0, shield - dt);
    hintFor = Math.max(0, hintFor - dt);
    pulseSize = Math.max(0, pulseSize - dt * 2);
    if (surge > 0) {
      surge = Math.max(0, surge - dt);
      if (!surge && core) pulseReady = true;
    }
    thrust = Math.max(0, thrust - dt);
    updateField(dt);
    for (let i = 0; i < slots; i++) if (!cards[i]) cards[i] = picture(words[i]);
    if (wreckTime > 0) {
      wreckTime = Math.max(0, wreckTime - dt);
      if (!wreckTime) {
        ship.x = wrap(ship.x + 112, width); ship.y = wrap(ship.y + 132, height);
        shield = Math.max(shield, 1.8);
      }
      return "none";
    }
    const rotate = Number(held(2) || c.held("right")) - Number(held(0) || c.held("left"));
    if (rotate) {
      tracking = undefined;
      angle = target = angle + rotate * dt * 4.3;
    } else {
      if (tracking?.live) target = intercept(tracking);
      angle += clamp(gap(target - angle, tau), -dt * 6.4, dt * 6.4);
    }
    if (guidePush || thrust > 0 || held(1) || c.held("up")) {
      ship.vx += Math.cos(angle) * 325 * dt;
      ship.vy += Math.sin(angle) * 325 * dt;
    }
    const speed = Math.hypot(ship.vx, ship.vy), cap = carrying ? 221 : 282;
    const drag = Math.min(1, cap / Math.max(1, speed)) * Math.exp(-dt * .66);
    ship.vx *= drag; ship.vy *= drag;
    const previous = ship.x;
    drift(ship, dt);
    if (Math.abs(previous - ship.x) > width / 2) seamCross++;
    if (guideFire || fired && (!tracking?.live || Math.abs(gap(target - angle, tau)) < .17)) shoot();
    let result = pending;
    pending = "none";
    for (const shot of bolts) {
      if (shot.life <= 0) continue;
      shot.life -= dt;
      const beforeX = shot.x, beforeY = shot.y;
      drift(shot, dt);
      shot.wrapped ||= Math.abs(beforeX - shot.x) > width / 2 || Math.abs(beforeY - shot.y) > height / 2;
      const impact = shootAt(shot);
      if (impact === "strike" || impact === "wrong" || impact === "ore" || impact === "cut") return impact;
      if (impact !== "none") result = impact;
    }
    if (phase === 1 && released) {
      for (let i = 0; i < slots && !carrying; i++) {
        const r = ore[i];
        if (!r.live || distance(ship, r) >= 35) continue;
        if (i !== named) return fail(r, true);
        for (const parcel of ore) parcel.live = false;
        carrying = true;
        reserve = Math.min(4, reserve + 1);
        shield = Math.max(shield, 2.8);
        c.setPrompt({ say: word(), es: word(), en: cometOrders[phase] });
        spot(ship);
        return "cargo";
      }
      if (carrying && distance(ship, gate) < 53) {
        cargoGate = true; spot(gate);
        return "strike";
      }
    }
    if (shield <= 0) {
      for (const r of fragments) {
        if (r.live && distance(r, ship) < r.radius + 13) {
          if (!r.crust) r.live = false;
          return fail(ship, false);
        }
      }
      if (distance(ship, head) < 54 && (phase !== 0 || !armed)) return fail(ship, false);
    }
    return result;
  }

  function intercept(r: Body) {
    const dx = gap(r.x - ship.x, width), dy = gap(r.y - ship.y, height);
    const vx = r.vx - ship.vx * .46, vy = r.vy - ship.vy * .46;
    let lead = Math.hypot(dx, dy) / 570;
    for (let i = 0; i < 4; i++) lead = Math.hypot(dx + lead * vx, dy + lead * vy) / 570;
    return Math.atan2(dy + vy * lead, dx + vx * lead);
  }
  function nearestRock(crustOnly: boolean) {
    let nearest: Rock | undefined, best = Infinity;
    for (const rock of fragments) {
      if (!rock.live || (crustOnly && !rock.crust)) continue;
      const d = distance(rock, ship);
      if (d < best) { nearest = rock; best = d; }
    }
    return nearest;
  }
  function guide() {
    guidePush = guideFire = false;
    tracking = undefined;
    if (wreckTime > 0) return;
    const nearest = nearestRock(false);
    if (phase === 2 && pulseReady && nearest && distance(nearest, ship) < 247) pulse();
    if (shield < .32 && nearest && distance(nearest, ship) < nearest.radius + 48 && reserve) {
      angle = target = Math.atan2(gap(ship.y - nearest.y, height), gap(ship.x - nearest.x, width));
      jump();
      return;
    }
    if (!orderReady()) return;
    if (phase === 1 && released) {
      const cargo = ore[named], dest = carrying ? gate : cargo;
      const dx = gap(dest.x - ship.x, width), dy = gap(dest.y - ship.y, height);
      let steer = Math.atan2(dy - ship.vy * .32, dx - ship.vx * .32);
      if (!carrying) for (let i = 0; i < slots; i++) {
        if (i === named || !ore[i].live) continue;
        const other = ore[i];
        const rx = gap(other.x - ship.x, width), ry = gap(other.y - ship.y, height);
        const d = Math.hypot(rx, ry);
        if (d > 122 || d > Math.hypot(dx, dy)) continue;
        const lane = Math.atan2(ry, rx), side = gap(steer - lane, tau);
        if (Math.abs(side) < .86) steer = lane + (side < 0 ? -1 : 1) * 1.28;
      }
      target = steer;
      guidePush = Math.abs(gap(steer - angle, tau)) < .9 || Math.hypot(dx, dy) < 100;
      return;
    }
    const r = phase === 1 ? tug : !armed ? ore[named] : phase === 0 ? nearestRock(true) : head;
    if (!r) return;
    if (phase === 1) {
      const dx = gap(anchor.x - ship.x, width), dy = gap(anchor.y - ship.y, height);
      const t = Math.hypot(dx, dy) / 510;
      target = Math.atan2(dy + (tug.vy - ship.vy * .46) * t, dx + (tug.vx - ship.vx * .46) * t);
    } else target = intercept(r);
    guideFire = Math.abs(gap(target - angle, tau)) < .15 && (phase !== 2 || !armed || surge > 0);
    if (phase === 2 && armed && pulseReady && nearest) {
      const d = distance(nearest, ship);
      if (d > 245) {
        target = Math.atan2(gap(nearest.y - ship.y, height), gap(nearest.x - ship.x, width));
        guidePush = Math.abs(gap(target - angle, tau)) < .58;
      }
    }
  }

  function sync() {
    mask = 0;
    for (const pad of pointerModes.values()) if (pad >= 0) mask |= 1 << pad;
  }
  function id() {
    const e = pointerEvent;
    pointerEvent = undefined;
    return e?.pointerType === "touch" && e.eventPhase !== 0 ? e.pointerId : undefined;
  }
  function listen(canvas: HTMLCanvasElement | undefined) {
    const events = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
    const observe = (e: PointerEvent) => { pointerEvent = e; };
    const lose = (e: PointerEvent) => { if (pointerModes.delete(e.pointerId)) sync(); };
    for (const type of events) canvas?.addEventListener(type, observe, true);
    canvas?.addEventListener("lostpointercapture", lose);
    return () => {
      for (const type of events) canvas?.removeEventListener(type, observe, true);
      canvas?.removeEventListener("lostpointercapture", lose);
      cancel();
    };
  }
  function aim(p: Pt) {
    guideFire = guidePush = false;
    const y = p.y - top;
    let nearest = 51;
    tracking = undefined;
    if (phase !== 1) for (const r of ore) {
      const d = Math.hypot(r.x - p.x, r.y - y);
      if (r.live && d < nearest) { nearest = d; tracking = r; }
    }
    target = tracking ? intercept(tracking) : Math.atan2(y - ship.y, p.x - ship.x);
  }
  function down(p: Pt) {
    const finger = id();
    if (p.y >= 895) {
      const pad = clamp(Math.floor(p.x / 120), 0, 5);
      if (finger === undefined) mouse = pad;
      else { pointerModes.set(finger, pad); sync(); }
      guideFire = guidePush = false;
      if (pad === 0 || pad === 2) {
        tracking = undefined;
        target = angle + (pad === 0 ? -.32 : .32);
      }
      if (pad === 1) thrust = .32;
      if (pad === 3) toggle();
      if (pad === 4) jump();
      if (pad === 5) pulse();
    } else if (p.y >= top && p.y < top + height) {
      if (finger !== undefined) pointerModes.set(finger, -1);
      aim(p);
      fired = true;
    }
  }
  function move(p: Pt) {
    const finger = id();
    if (finger === undefined ? mouse < 0 && c.ptr.down : pointerModes.get(finger) === -1) aim(p);
  }
  function up() {
    const finger = id();
    if (finger === undefined) mouse = -1;
    else if (pointerModes.delete(finger)) sync();
  }
  function dir(d: Dir) {
    guideFire = guidePush = false;
    if (d === "down") jump();
    else if (d === "up") thrust = .32;
    else {
      tracking = undefined;
      target = angle + (d === "left" ? -.32 : .32);
    }
  }
  function toggle() { guideFire = false; fired = !fired; }
  function hint() { hintFor = 3; if (!armed && !carrying) announcement(); }

  const buttons = ["Turn ◀", "Thrust", "Turn ▶", "Fire", "Jump", "Pulse"];
  const stageColor = ["#7b6fbc", "#5bd6bc", "#ff9d71"];
  function cometArt(g: G, x: number, y: number, color: string, reduced: boolean) {
    g.save(); g.translate(x, y + top);
    const turn = reduced ? 0 : time * (phase === 0 ? .45 : phase === 1 ? -.95 : 1.1);
    const count = phase === 2 ? 8 : phase === 1 ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const a = turn + i * tau / count;
      const long = phase === 2 && i % 2 === 0;
      g.save(); g.rotate(a);
      g.beginPath();
      g.moveTo(32, -15); g.lineTo(61, -23); g.lineTo(long ? 88 : 72, -8);
      g.lineTo(56, 17); g.lineTo(33, 11); g.closePath();
      g.fillStyle = long ? "#b05256" : "#624568"; g.fill();
      g.strokeStyle = opened ? gold : color; g.lineWidth = 3; g.stroke();
      line(g, 43, -13, 64, -11, "#ffe0b4ad", 5);
      g.restore();
    }
    oval(g, 0, 0, 52, 47, "#604365");
    oval(g, 0, 4, 39, 33, opened ? "#ffb765" : "#200e33");
    ring(g, 0, 0, 51, opened ? gold : color);
    line(g, -48, -25, -17, -42, ice, 6);
    line(g, 21, 35, 55, 1, flame, 5);
    if (phase === 2) {
      const throat = opened ? 23 + (reduced ? 0 : 5 * Math.sin(time * 13)) : 10;
      oval(g, 0, 1, throat, throat, opened ? "#fff2a5" : "#a54b67");
      for (let i = 0; i < core; i++) oval(g, i * 18 - 18, 26, 5, 6, opened ? "#fff" : flame);
    }
    g.restore();
  }
  function rockArt(g: G, x: number, y: number, r: number, spin: number, crust: boolean) {
    g.save(); g.translate(x, y + top); g.rotate(spin);
    const rx = r;
    g.beginPath();
    g.moveTo(-rx, -r * .17); g.lineTo(-rx * .62, -r * .81); g.lineTo(rx * .22, -r);
    g.lineTo(rx * .93, -r * .43); g.lineTo(rx * .73, r * .56); g.lineTo(rx * .10, r * .92);
    g.lineTo(-rx * .74, r * .62); g.closePath();
    g.fillStyle = crust ? "#9b5e6c" : "#483d62"; g.fill();
    g.lineWidth = 4; g.strokeStyle = crust ? gold : "#b693c5"; g.stroke();
    line(g, -rx * .62, -r * .60, rx * .19, -r * .73, "#ffdbbf9c", 5);
    line(g, rx * .25, -r * .56, -rx * .12, 0, crust ? "#fff098" : "#9877a2", 6);
    line(g, -rx * .12, 0, rx * .53, r * .39, "#251a44", 7);
    g.restore();
  }
  function paint(g: G, title: string, transition: boolean, won: boolean, reduced: boolean) {
    const matrix = g.getTransform(), fit = Math.min(1, Math.abs(matrix.d / matrix.a));
    g.fillStyle = phase === 0 ? "#11132f" : phase === 1 ? "#0b2633" : "#2c1835";
    g.fillRect(0, 176, 720, 824);
    const color = stageColor[phase];
    if (phase === 0) {
      oval(g, 129, 491, 178, 166, "#30294e");
      oval(g, 155, 466, 168, 149, "#11132f");
      for (let i = 0; i < 4; i++)
        line(g, 32, 543 + i * 26, 209 + i * 37, 480 + i * 15, "#6d5fa730", 7);
    } else if (phase === 1) {
      for (let i = 0; i < 5; i++) {
        const y = 300 + 117 * i;
        line(g, 0, y + 35, 720, y - 60, "#3d817448", 4);
        line(g, 58 + i * 143, y, 179 + i * 143, y - 16, "#a4ffe347", 9);
      }
    } else {
      for (let i = 0; i < 6; i++)
        line(g, 520 + 28 * i, 252, 170 + i * 31, 858, "#ff975825", 12);
      oval(g, 601, 617, 125, 111, "#6a383d76");
      ring(g, 601, 617, 130, "#ffb89c52");
    }
    for (let i = 0; i < 60; i++) {
      const y = 248 + (i * 137) % 597;
      const x = (i * 157 + Math.floor(reduced ? 0 : time * (3 + i % 3))) % width;
      oval(g, x, y, (1.3 + i % 4 * .48) * fit, 1.6, i % 6 ? "#a7b9de80" : "#ffdda1b0");
    }
    g.save();
    g.beginPath(); g.rect(0, top, width, height); g.clip();
    for (let i = 1; i <= 7; i++) {
      const x = wrap(head.x - head.vx * i * .09, width);
      const y = wrap(head.y - head.vy * i * .09 + Math.sin(i * .56 + time) * 14, height) + top;
      oval(g, x, y, (66 - i * 5) * fit, 23 - i * 1.8, phase === 2 ? "#ff684e53" : "#b994ff49");
    }
    for (let tile = -1; tile <= 1; tile++) {
      const x = head.x + tile * width;
      if (x < -94 || x > width + 94) continue;
      cometArt(g, x, head.y, color, reduced);
      if (head.y < 93) cometArt(g, x, head.y + height, color, reduced);
      if (head.y > height - 93) cometArt(g, x, head.y - height, color, reduced);
    }
    for (const r of fragments) {
      if (!r.live) continue;
      const spin = reduced ? 0 : r.spin;
      if (r.warning) {
        line(g, r.x - r.vx * .31, r.y + top - r.vy * .31, r.x, r.y + top, "#ff8a64a1", 8);
        ring(g, r.x, r.y + top, r.radius + 5, flame);
      }
      rockArt(g, r.x, r.y, r.radius, spin, r.crust);
      const x = r.x < r.radius ? r.x + width : r.x > width - r.radius ? r.x - width : r.x;
      const y = r.y < r.radius ? r.y + height : r.y > height - r.radius ? r.y - height : r.y;
      if (x !== r.x) rockArt(g, x, r.y, r.radius, spin, r.crust);
      if (y !== r.y) rockArt(g, r.x, y, r.radius, spin, r.crust);
      if (x !== r.x && y !== r.y) rockArt(g, x, y, r.radius, spin, r.crust);
    }
    if (phase === 1) {
      if (!released) for (let tile = -1; tile <= 1; tile++) {
        const x = tug.x + tile * width, y = top + tug.y;
        line(g, x - 74, y + 10, x, y, gold, 5);
        ring(g, x - 72, y + 10, 27, flame);
        slab(g, x - 27, y - 14, 59, 26, "#6388b4", 8);
        line(g, x - 16, y + 15, x + 41, y + 15, ice, 4);
      }
      oval(g, gate.x, gate.y + top, 55, 51, carrying ? "#49ffe854" : "#17243d99");
      ring(g, gate.x, gate.y + top, 51, carrying ? gold : color);
      line(g, gate.x - 39, top + gate.y - 31, gate.x + 39, top + gate.y - 31, ice, 5);
    }
    for (let i = 0; i < slots; i++) {
      const r = ore[i], card = cards[i];
      if (!r.live) continue;
      const y = top + r.y;
      oval(g, r.x, y, r.radius + 5, r.radius + 5, "#55b9c25c");
      if (hintFor > 0 && i === named) ring(g, r.x, y, r.radius + 12, gold);
      if (card) g.drawImage(card, r.x - 53 * fit, y - 47, 106 * fit, 96);
      else label(g, words[i].en, r.x, y, 20, ice, (2 * r.radius + 4));
    }
    for (const b of bolts) if (b.life > 0) {
      const tx = b.x - b.vx * .035, ty = top + b.y - b.vy * .035;
      line(g, tx, ty, b.x, top + b.y, b.wrapped ? gold : ice, 6);
    }
    if (wreckTime <= 0) {
      g.save(); g.translate(ship.x, ship.y + top); g.scale(fit, 1); g.rotate(angle);
      if (shield > 0) ring(g, 0, 0, 38, "#a3fff49c");
      g.beginPath(); g.moveTo(34, 0); g.lineTo(-16, -22); g.lineTo(-26, -13);
      g.lineTo(-13, 0); g.lineTo(-26, 13); g.lineTo(-16, 22); g.closePath();
      g.fillStyle = "#84d5d7"; g.fill(); g.strokeStyle = "#efffff"; g.lineWidth = 4; g.stroke();
      oval(g, 6, 0, 12, 8, "#262d61");
      if (thrust > 0 || held(1) || Math.hypot(ship.vx, ship.vy) > 65) {
        line(g, -21, 0, -40 - 13 * Math.sin(time * 31), 0, flame, 10);
        line(g, -23, 0, -35, 0, gold, 5);
      }
      if (carrying) oval(g, -34, 31, 12, 12, gold);
      g.restore();
    }
    if (pulseSize > 0) ring(g, ship.x, ship.y + top, 42 + (1 - pulseSize) * 213, ice);
    g.restore();
    slab(g, 0, 176, 720, 63, "#101630", 0);
    label(g, title, 360, 196, 28, color);
    label(g, won ? "¡Victoria!" : !orderReady() ? "Listen for the order" : phase === 2 && armed
      ? opened ? "Core open · Fire!" : pulseReady ? "Pulse near the escort" : "Wait for the core to open"
      : phase === 1 && carrying ? "Carry the cargo through the gate" : cometOrders[phase], 360, 223, 23, ice, 690);
    for (let i = 0; i < buttons.length; i++) {
      const x = i * 120 + 60;
      glass(g, x - 57, 898, 114, 88, held(i) || i === 3 && fired || i === 5 && pulseReady ? "#336b71" : "#34395c");
      label(g, i === 4 ? "Jump " + reserve : buttons[i], x, 941, 24, i === 5 && !pulseReady ? "#afbdd4" : ice, 105);
    }
    if (transition) {
      slab(g, 55, 385, 610, 155, "#131833", 16);
      label(g, ["Fracture", "Salvage", "Comet heart"][phase], 360, 435, 37, color);
      label(g, cometOrders[phase], 360, 492, 23, ice, 580);
    }
  }

  return {
    reset, cancel, step, guide, paint, listen, down, move, up, dir, toggle, pulse, hint,
    remember: vocabulary.remember, word, version: () => order, mark: () => mark,
    takeCall: () => { const ready = call; call = false; return ready; },
    takeWarning: () => { const ready = warning; warning = false; return ready; },
    acknowledge: (version: number) => { if (version === order) heard = true; },
    debug: () => ({ phase, time, angle, ship: { ...ship }, head: { ...head }, anchor: { ...anchor }, gate: { ...gate },
      fired, reserve, shield, shieldEarned, wreckTime, shotCount, seamHits, seamCross, shell, core, carrying, released,
      cargoGate, armed, pulseReady, skew, surge, opened, heard, revealed, ready: orderReady(), call: word(), named, mask,
      rocks: fragments.filter(r => r.live).map(r => ({ ...r })),
      ore: ore.filter(r => r.live).map(r => ({ ...r })), bolts: bolts.filter(b => b.life > 0).map(b => ({ ...b })) }),
  };
}
