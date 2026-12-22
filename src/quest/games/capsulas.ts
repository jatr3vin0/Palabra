import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided, cue, effect, powerName, secondsUntil, showRoute } from "./coach";
import { thumbs, axes } from "./thumbs";
// Movement continues through cargo calls, checkpoints and the guardian.
import { T } from "../spoken";
import { clamp } from "../draw";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { glass, line, oval, ring, slab, retain, type G } from "./field";
import { sprite } from "./squadron";
import { capsuleCanyon, canyonScenery } from "./capsuleCanyons";
import { timedCue } from "./radio";

export const capsulas: GameDef = {
  id: "capsulas",
  mechanic: "horizontal-shooter-power",
  icon: "💊",
  theme: "night",
  goal: 5,
  name: { es: "Cápsulas de Poder", en: "Power Capsules" },
  howto: {
    es: "Recoge la carga indicada, equípate y ataca el núcleo abierto.",
    en: "Collect named cargo, equip upgrades and strike the open core.",
  },
  make: (c) =>
    guided(c, "capsulas", () => thumbs(c, "capsulas", flight(c, true))),
};
const routes = [
  [0, -1, -1, 1, 1, 0, -1, 1, 0],
  [0, 1, 0, -1, -1, 1, 0, 1, 0],
  [0, 1, 1, -1, 0, 1, -1, -1, 0],
  [0, -1, 1, 0, -1, 1, 1, -1, 0],
  [0, -1, 0, 1, -1, -1, 1, 1, 0],
  [0, 1, -1, 1, 0, 0, -1, 1, 0],
  [0, 1, 0, 1, -1, 0, 1, -1, 0],
  [0, -1, -1, 1, -1, 1, 0, -1, 0],
  [0, 1, -1, -1, 1, -1, 1, 0, 0],
  [0, -1, 1, -1, 1, -1, -1, 1, 0],
];
const MAX = 6;
const sides = [-1, 1],
  spreadDirs = [-1, 0, 1],
  forward = [0];
const tiers = ["", "", "#49ebff", "#c997ff", "#ffc44b"];
const markers = [{ hl: 0 }, { hl: 1 }];
type Enemy = {
  x: number;
  y: number;
  origin: number;
  mark?: number;
  hp: number;
  kind: number;
  phase: number;
  fire: number;
  flash: number;
};
type Bolt = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  bad: boolean;
  ring?: boolean;
  echo?: Round;
  wall?: number;
  lock?: Enemy;
  tag?: boolean;
  nose?: boolean;
};
type Cell = { x: number; y: number; vy: number };
function label(
  g: G,
  s: string,
  x: number,
  y: number,
  size = 24,
  color = "#effaff",
  width = 665,
) {
  g.fillStyle = color;
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, width);
}
export function flight(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = clamp((c as GameCtx & { level?: number }).level ?? 1, 1, 10);
  // Keep the three opening routes and all eight bends in each.
  const SPAN = level === 1 ? 2112 : level === 2 ? 2496 : 2880;
  const vent = SPAN * (1110 / 2880);
  const canyon = capsuleCanyon(level), scenery = canyonScenery(level);
  const sections = level >= 8 ? 5 : level >= 4 ? 4 : 3,
    END = SPAN * sections;
  const speed = 123,
    coreMax = 40 + level * 3;
  const enemies: Enemy[] = [],
    bolts: Bolt[] = [],
    cells: Cell[] = [];
  let x = 146,
    y = 565,
    tx = x,
    ty = y,
    distance = 0,
    checkpoint = 0,
    t = 0,
    age = 0,
    respawn = 0,
    immune = 2.5,
    armor = 2;
  // Flying past both couriers recirculates their order without grading it.
  let resupply = false,
    gateDelay = 0,
    gateRadio = 0,
    gunsOn = true,
    returning: Round | undefined,
    bonusRescue = false,
    replayed = false,
    repeatCargo = 0,
    delivery: Round | undefined,
    dispatch = 3.25,
    wingTime = 0,
    lastVolley = 0,
    tier = 1,
    boost = 0,
    wrong = 0;
  const couriers = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];
  let signal: Round | undefined,
    echo: Round | undefined,
    recovery = 0,
    saved = 0,
    velocity = 0,
    missile = false,
    beam = false,
    launch = 0,
    called = 1,
    slow = 0,
    locked = false,
    rebounds = 0,
    reform = 0,
    cracks = 0,
    ringKills = 0,
    warning = -1,
    flightRestart = 0,
    lastCall = 0,
    clean = true;
  let brakeX = 0,
    brakeY = 0,
    brakeLane = 1,
    brakes = 0,
    locks = 0,
    clearedSites = 0,
    reflections = 0,
    salvo = 0;
  const slots = [
    T.slotSpeed,
    T.slotRocket,
    T.slotDouble,
    T.slotLaser,
    T.slotOption,
    T.slotShield,
  ];
  const ventSide = (section: number) => canyon.vents[section % canyon.vents.length];
  const ventClearance = (section: number) =>
    section * SPAN + vent - distance - Math.max(x, tx) - 61;
  const boiling = (j: number) =>
    centre(j * SPAN + vent) + ventSide(j) *
    (half(j * SPAN + vent) - 54 - canyon.sweep * (.45 + .55 * Math.sin(t * canyon.beat + j)));
  function manifest(dt: number) {
    wingTime -= dt;
    boost -= dt;
    wrong -= dt;
    if (!radio) return;
    if (distance >= END && !resupply) return;
    if (resupply && c.progress >= c.goal) {
      gateDelay -= dt;
      if (gateDelay <= 0) startGate();
      return;
    }
    if (!delivery) {
      dispatch -= dt;
      if (
        dispatch > 0 ||
        (!resupply && distance > END - 590) ||
        (c.progress >= c.goal && recovery <= 0)
      )
        return;
      // A checkpoint rescue after quota reuses the last earned order.
      // It restores equipment without generating an extra word grade.
      bonusRescue = c.progress >= c.goal && !!echo;
      const back = bonusRescue ? echo : returning;
      returning = undefined;
      if (back) {
        signal = delivery = back;
        c.setPrompt({
          say: back.target.es,
          es: back.target.es,
          emoji: back.target.emoji,
        });
        c.say(back.target.es);
      } else signal = delivery = c.round(2);
      replayed = false;
      repeatCargo = 2.1;
      couriers[0].x = Math.max(765, x + 365);
      couriers[1].x = couriers[0].x + 200;
    }
    // Call once at launch, then repeat only if the cargo is still approaching.
    if (repeatCargo > 0 && (repeatCargo -= dt) <= 0) {
      const target = couriers[delivery.options.indexOf(delivery.target)];
      if (target.x > x + 80) {
        replayed = true;
        c.say(delivery.target.es);
      }
    }
    for (let i = 0; i < delivery.options.length; i++) {
      const p = couriers[i];
      p.x -= dt * 153;
      const wx = distance + p.x;
      p.y = centre(wx) + (i ? 1 : -1) * Math.min(113, half(wx) - 47);
      if (Math.hypot((x - p.x) * axes(c).wide, y - p.y) >= 74) continue;
      const w = delivery.target,
        ok = delivery.options[i] === w;
      if (!bonusRescue) c.answer(ok, x, y, w, !ok);
      else if (!ok) c.hurt(x, y);
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
      if (ok) {
        bank = (bank % MAX) + 1;
        tier = Math.min(4, tier + 1);
        boost = 5.8;
        // The shock front clears incoming fire, including the red hoops.
        retain(bolts, (b) => !b.bad);
        powerName(
          c,
          ["", "", "Twin fire", "Triple fire", "Quad fire"][
            Math.max(tier, spread ? 3 : 1)
          ],
        );
        echo = delivery;
        if (recovery > 0) {
          escort = Math.max(escort, saved);
          recovery = 0;
        }
        // A separate brake pod makes deceleration optional, even on a correct delivery.
        if (velocity >= 2 && slow <= 0 && distance < END - 520) {
          slow = 5.5;
          brakeX = Math.max(665, x + 235);
          brakeLane = i ? -1 : 1;
          c.say(T.slotSlow);
          effect(
            c,
            "guide",
            0,
            0,
            "Lento   ·   Catch to trim speed, dodge to keep it",
          );
        }
        immune = Math.max(immune, 1.9);
        armor = 2;
        c.fx.burst(x, y, "#a0ffe9", 14);
      } else {
        wrong = 2.5;
        tier = 1;
        boost = 0;
        immune = Math.max(immune, 2.65);
        streak = 0;
        // The guided answer already debits the missed cargo once.
        c.fx.burst(x, y, "#ff8a39", 22);
      }
      delivery = undefined;
      dispatch = resupply || level === 1 ? 2.1 : 3.6;
      if (resupply && c.progress >= c.goal) gateDelay = 1.8;
      return;
    }
    if (couriers[delivery.options.length - 1].x < -92) {
      effect(
        c,
        "guide",
        0,
        0,
        "Missed   ·   " + delivery.target.es + " · " + delivery.target.en,
      );
      c.setPrompt({
        say: delivery.target.es,
        es: delivery.target.es,
        en: delivery.target.en,
        emoji: delivery.target.emoji,
      });
      if (!bonusRescue) returning = delivery;
      delivery = undefined;
      dispatch = 1.7;
    }
  }
  let heat = 0,
    bank = 0,
    escort = 0,
    spread = false,
    engine = false,
    barrier = false,
    kills = 0,
    streak = 0;
  let nextPack = 270,
    nextCell = 355,
    pack = 0,
    core = coreMax,
    cycle = 0,
    storm = 0,
    victory = 0,
    flash = 0,
    roll = 0;
  let art: HTMLCanvasElement[] | undefined;
  const trail = Array.from({ length: 90 }, () => ({ x, y }));
  let tail = 0,
    trailClock = 0;
  const installedGear = [false, false, false, false, false, false];
  const gear = ["»", "➤", "⋗", "ϟ", "✦", "⬡"];
  const route = (section: number) => routes[(level - 1 + section * 3) % 10];
  function centre(wx: number) {
    if (wx <= 0 || wx >= END) return 561;
    const s = Math.floor(wx / SPAN),
      a = (wx % SPAN) / (SPAN / 8),
      i = Math.floor(a),
      f = (1 - Math.cos((a - i) * Math.PI)) / 2,
      points = route(s);
    return (
      561 +
      (points[i] + (points[i + 1] - points[i]) * f) *
        (100 + Math.min(2, s) * 15)
    );
  }
  function half(wx: number) {
    if (wx <= 0 || wx >= END) return 271;
    const section = Math.floor(wx / SPAN),
      a = wx % SPAN;
    return (
      222 -
      level * 3 -
      Math.min(2, section) * 12 +
      30 * Math.cos(wx / 128) +
      36 * Math.cos(a / 302) +
      Math.max(0, 1 - Math.min(a, SPAN - a) / 240) * 40
    );
  }
  function rock(wx: number, Y: number, r: number) {
    return Math.abs(Y - centre(wx)) + r >= half(wx);
  }
  const gateX = (n: number) => (n + 1) * SPAN - SPAN * (1040 / 2880);
  function gateY(n: number) {
    return centre(gateX(n)) + Math.sin(t * (.67 + canyon.beat * .12 + n * .26) + n) * canyon.gate;
  }
  const bossY = () => 562 + Math.sin(cycle * 0.96) * 136;
  const portY = (index: number) =>
    562 + (index ? 1 : -1) * (128 + 25 * Math.sin(1.9 * cycle));
  const exposed = () => cycle % 5.2 > 1.45 && cycle > 2;
  function steer(X: number, Y: number) {
    // The hull, not the old portrait camera, sets the left and right limits.
    const edge = 42 / axes(c).wide;
    tx = clamp(X, edge, distance >= END ? 412 : 720 - edge);
    ty = clamp(Y, 275, 856);
  }
  function equip() {
    if (!bank || respawn > 0 || victory || c.over) return;
    if (bank === 1) {
      engine = true;
      velocity = Math.min(3, velocity + 1);
    }
    if (bank === 2) missile = true;
    if (bank === 3) spread = true;
    if (bank === 4) beam = true;
    if (bank === 5) escort = Math.min(2, escort + 1);
    if (bank === 6) barrier = true;
    if (bank === called && radio) {
      barrier = true;
      immune = Math.max(immune, 2);
      c.extraCoins += 2;
      called = 0;
    }
    armor = 2;
    c.sfx("good");
    effect(c, "gain", x, y, "✓  Equipped   ·   " + slots[bank - 1]);
    c.fx.popup(x, y - 59, gear[bank - 1], "#7dffdd");
    bank = 0;
  }
  function harm() {
    if (immune > 0 || respawn > 0 || victory || c.over) return;
    clean = false;
    streak = 0;
    immune = level < 4 ? 2.25 : 1.75;
    if (barrier || armor > 0) {
      effect(
        c,
        "guard",
        x,
        y,
        barrier ? "Shield blocked the hit" : "Armor absorbed the hit",
      );
      if (barrier) barrier = false;
      else armor--;
      c.fx.burst(x, y, "#68ebff", 12);
      c.sfx("bad");
      return;
    }
    c.fx.burst(x, y, "#ff8d52", 24);
    c.hurt(x, y);
    tier = 1;
    boost = 0;
    respawn = 1.05;
  }
  function startGate() {
    resupply = false;
    gateRadio = 3.2;
    gunsOn = true;
    cycle = storm = reform = 0;
    bolts.length = 0;
    locked = false;
    if (radio) {
      cue(c, "Shoot the matching gate");
      signal = c.round(2);
    }
  }
  function resume() {
    flightRestart++;
    warning = -1;
    if (delivery && !bonusRescue) returning = delivery;
    delivery = undefined;
    gunsOn = true;
    dispatch = 0.22;
    recovery = 6.9;
    saved = escort;
    slow = velocity = 0;
    beam = missile = locked = false;
    reform = 0;
    boost = 0;
    distance = checkpoint;
    tx = x = 140;
    ty = y = centre(distance + x);
    age = 0;
    armor = 2;
    immune = 3;
    spread = barrier = engine = false;
    escort = bank = 0;
    nextCell = distance + 215;
    nextPack = distance + 200;
    pack = Math.floor(distance / SPAN) * 8;
    enemies.length = bolts.length = cells.length = 0;
    for (let i = 0; i < 4; i++) cells.push({ x: 259 + 73 * i, y: 561, vy: 0 });
    for (const p of trail) {
      p.x = x;
      p.y = y;
    }
    if (distance === END) {
      core = coreMax;
      cycle = storm = 0;
      if (resupply && c.progress >= c.goal) startGate();
      else if (!resupply && signal) c.say(signal.target.es);
    }
  }
  function fire(
    X: number,
    Y: number,
    dx: number,
    dy: number,
    bad = false,
    nose = false,
  ) {
    bolts.push({ x: X, y: Y, dx, dy, bad, nose });
  }
  function spawn() {
    const section = Math.floor(distance / SPAN),
      kind = canyon.formation[(pack + section) % canyon.formation.length];
    if (kind === 2 && radio) {
      // Paired emplacements are fixed in world space. Alternate wall and target.
      const side = (pack >> 2) % 2 ? 1 : -1;
      const style = (pack + Math.floor(pack / 4) + level) % 2 ? 2 : 4;
      for (let i = 0; i < 2; i++) {
        const X = 760 + 90 * i;
        enemies.push({
          x: X,
          y: centre(distance + X),
          origin: (i ? -side : side) * (style === 2 ? 0.7 : 0.84),
          mark: i,
          hp: style === 2 ? 4 : 2,
          kind: style,
          phase: 0,
          fire: 1.7 + i * 0.9,
          flash: 0,
        });
      }
      pack++;
      return;
    }
    const n = kind === 2 ? 1 : 3 + (pack % 2);
    for (let j = 0; j < n; j++) {
      const X = 760 + 73 * j,
        origin =
          kind === 2 ? (pack % 2 ? -1 : 1) * 0.78 : (j - (n - 1) / 2) * 0.38;
      enemies.push({
        x: X,
        y: centre(distance + X),
        origin,
        mark: kind === 2 ? Math.floor(pack / 4) % 2 : undefined,
        hp: kind === 2 ? 5 : 1 + (kind === 3 ? 1 : 0),
        kind,
        phase: j * 0.74,
        fire: j === 0 ? 1.35 : 4.3,
        flash: 0,
      });
    }
    pack++;
  }
  function marked(e: Enemy) {
    return signal && e.mark !== undefined
      ? signal.options[e.mark % signal.options.length]
      : undefined;
  }
  function live(e: Enemy) {
    return !radio || (!!signal && marked(e) === signal.target);
  }
  function crawl() {
    // Snapshot both the actual mount and its spoken order. Switching the
    // order in flight invalidates the old lock instead of retargeting it.
    for (let side = -1; side <= 1; side += 2) {
      let lock: Enemy | undefined;
      for (const e of enemies)
        if (
          e.kind === 4 &&
          e.hp > 0 &&
          e.origin * side > 0 &&
          e.x > x + 34 &&
          e.x < 741 &&
          live(e) &&
          (!lock || e.x < lock.x)
        )
          lock = e;
      if (!lock) continue;
      bolts.push({
        x: x + 26,
        y,
        wall: side,
        dx: 310,
        dy: 0,
        bad: false,
        lock,
        echo: signal,
      });
      locks++;
      launch = 0.69;
      c.sfx("flip");
    }
  }
  function attack(dt: number) {
    cycle += dt;
    storm -= dt;
    if (cycle < 1.5 || storm > 0) return;
    const fan = core < coreMax * 0.5 ? 2 : 1;
    const angle = Math.atan2(y - bossY(), 565 - x);
    for (let k = -fan; k <= fan; k++)
      fire(
        555,
        bossY(),
        -230 * Math.cos(angle + k * 0.36),
        230 * Math.sin(angle + k * 0.36),
        true,
      );
    storm = resupply ? 2.9 : exposed() ? 1.53 : 1.18;
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    age += dt;
    immune -= dt;
    heat -= dt;
    flash -= dt;
    if (victory) {
      victory += dt;
      x += dt * 525;
      if (victory > 1.55) c.finish(true);
      return;
    }
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0) resume();
      return;
    }
    launch -= dt;
    reform -= dt;
    recovery -= dt;
    slow -= dt;
    const j = Math.floor(distance / SPAN),
      local = distance % SPAN,
      ventUp = ventSide(j) > 0;
    const clearance = ventClearance(j);
    if (radio && j < sections && clearance > 0 && clearance < 380 && warning !== j) {
      warning = j;
      const approach = flightRestart;
      timedCue(c, ventUp ? T.jetUp : T.jetDown, () =>
        !c.over && !respawn && flightRestart === approach &&
        Math.floor(distance / SPAN) === j ? secondsUntil(c, ventClearance(j) / speed) : 0,
      );
      if (!delivery) {
        effect(
          c,
          "guide",
          0,
          0,
          ventUp ? "⚠  Climb above the vent" : "⚠  Dive below the vent",
        );
      }
    }
    if (
      radio &&
      !delivery &&
      distance < END &&
      distance > 500 &&
      Math.floor(t / 10) !== lastCall &&
      dispatch > 1.4
    ) {
      lastCall = Math.floor(t / 10);
      called = 1 + ((lastCall + level - 1) % 6);
      c.say(slots[called - 1]);
      effect(
        c,
        "guide",
        0,
        0,
        "★  Equip for a shield   ·   " + slots[called - 1],
      );
    }
    const step = (505 + velocity * 88) * dt;
    const rim = 42 / axes(c).wide;
    x = clamp(x, rim, 720 - rim);
    tx = clamp(tx, rim, 720 - rim);
    const ax = axes(c).x || +c.held("right") - +c.held("left"),
      ay = axes(c).y || +c.held("down") - +c.held("up");
    if (ax || ay) {
      const stride = step / Math.max(1, Math.hypot(ax, ay));
      steer(x + (ax * stride) / Math.sqrt(axes(c).wide), y + ay * stride);
    }
    roll +=
      (clamp((ty - y) * 0.009, -0.34, 0.34) - roll) * Math.min(dt * 12, 1);
    x += clamp(tx - x, -step, step);
    y += clamp(ty - y, -step, step);
    trailClock += dt;
    while (trailClock >= 1 / 60) {
      trailClock -= 1 / 60;
      tail = (tail + 1) % trail.length;
      trail[tail].x = x;
      trail[tail].y = y;
    }
    const shift = Math.min(dt * speed, END - distance);
    distance += shift;
    if (distance >= checkpoint + SPAN) {
      checkpoint += SPAN;
      if (clean) {
        c.extraCoins += 4;
        barrier = true;
        if (checkpoint < END) {
          switch (level) {
            case 2: immune = Math.max(immune, 2.9); break;
            case 3: tier = Math.max(tier, 2); boost = Math.max(boost, 4.2); break;
            case 4: immune = Math.max(immune, 1.1); break;
            case 5: c.extraCoins += 3; break;
            case 6: boost = Math.max(boost, 8); break;
            case 7: wingTime = Math.max(wingTime, 9); break;
            case 8: retain(bolts, b => !b.bad); break;
            case 9: beam = true; break;
            case 10: wingTime = Math.max(wingTime, 6); immune = Math.max(immune, 2.5); break;
          }
          effect(c, "gain", x, y, canyon.reward);
        }
        c.sfx("good");
      }
      clean = true;
      c.sfx("flip");
      armor = 2;
      if (checkpoint < END)
        c.fx.popup(360, 418, "◆ " + (checkpoint / SPAN + 1), "#76ffda");
      if (checkpoint === END) {
        resupply = radio && c.progress < c.goal;
        if (resupply) {
          dispatch = 0.45;
          recovery = 0;
          gunsOn = true;
          effect(c, "guide", 0, 0, "Shields up · Catch the remaining cargo");
        } else {
          delivery = returning = undefined;
          startGate();
        }
        enemies.length = bolts.length = 0;
        steer(x, y);
      }
    }
    if (distance < END) {
      if (distance >= nextPack) {
        spawn();
        nextPack += Math.max(
          305,
          461 - level * 12 - Math.floor(distance / SPAN) * 24,
        );
      }
      if (distance >= nextCell) {
        cells.push({ x: 750, y: centre(distance + 750), vy: 0 });
        nextCell += 546;
      }
    } else attack(dt);
    const wx = distance + x,
      mid = centre(wx),
      limit = half(wx) - 24;
    if (j < sections && Math.hypot(local + x - vent, boiling(j) - y) < 61)
      harm();
    if (rock(wx, y, 20)) {
      harm();
      ty = y = clamp(y, mid - limit, mid + limit);
    }
    for (let n = 0; n < sections; n++) {
      if (Math.hypot((wx - gateX(n)) * axes(c).wide, y - gateY(n)) < 57) harm();
    }
    if (respawn <= 0) manifest(dt);
    if (slow > 0) {
      brakeX -= dt * 163;
      const a = distance + brakeX;
      brakeY = centre(a) + brakeLane * Math.min(96, half(a) - 44);
      if (distance >= END || brakeX < -55) slow = 0;
      else if (Math.hypot((x - brakeX) * axes(c).wide, y - brakeY) < 59) {
        slow = 0;
        brakes++;
        velocity = Math.max(0, velocity - 1);
        engine = velocity > 0;
        c.fx.burst(x, y, "#73f5ff", 29);
        c.sfx("good");
        effect(c, "gain", x, y, T.slotSlow + "  ·  −1 " + T.slotSpeed);
      }
    }
    if (c.over) return;
    if (
      distance === END &&
      !resupply &&
      signal &&
      !locked &&
      (gateRadio -= dt) <= 0
    ) {
      c.say(signal.target.es);
      gateRadio = 5.2;
    }
    const hold =
      distance === END && radio && !resupply && !locked && cycle < 1.45;
    if (heat <= 0 && !hold && gunsOn) {
      heat = boost > 0 ? 0.078 : beam ? 0.102 : 0.168;
      if (missile && launch <= 0 && distance < END) crawl();
      salvo++;
      const guns = Math.max(tier, spread ? 3 : 1);
      lastVolley = guns;
      if (guns % 2) fire(x + 29, y, 735, 0, false, true);
      else
        for (const sign of sides)
          fire(x + 26, y + sign * 11, 735, 0, false, true);
      if (guns >= 3)
        for (const sign of sides) fire(x + 16, y + sign * 24, 695, sign * 142);
      for (let k = 1; k <= (wingTime > 0 ? 2 : escort); k++) {
        const p = trail[(tail + 90 - k * 19) % 90];
        const X = p.x - 18 * k,
          Y = p.y + k * 27 * (k === 1 ? 1 : -1);
        for (const dir of spread || boost > 0 ? spreadDirs : forward) {
          fire(X, Y, 745, dir * 169);
          if (boost > 0) {
            const shot = bolts[bolts.length - 1];
            shot.echo = echo;
            shot.tag = dir === 0 && salvo % 4 === 0;
          }
        }
      }
    }
    for (const a of cells) {
      a.x -= shift;
      a.y = centre(distance + a.x) + Math.sin((distance + a.x) / 66) * 59;
      if (Math.hypot((x - a.x) * axes(c).wide, y - a.y) < 53) {
        bank = (bank % MAX) + 1;
        armor = Math.min(2, armor + 1);
        immune = Math.max(immune, 1.1);
        a.x = -100;
        c.sfx("tick");
        c.fx.burst(x, y, "#f7c362", 9);
        effect(c, "gain", x, y, "+  Capsule   ·   Equip " + slots[bank - 1]);
      }
    }
    retain(cells, (a) => a.x > -40);
    for (const e of enemies) {
      e.flash -= dt;
      e.phase += dt;
      e.fire -= dt;
      const fixed = e.kind === 2 || e.kind === 4;
      e.x -= shift + dt * (fixed ? 0 : e.kind === 1 ? 131 : 64);
      const local = distance + e.x;
      e.y =
        centre(local) +
        e.origin * half(local) +
        (fixed ? 0 : Math.sin(e.phase * 2.35) * 47);
      if (e.kind === 3) e.y += (y - e.y) * clamp((410 - e.x) / 360, 0, 0.9);
      if (e.kind !== 4 && e.x < 660 && e.x > 115 && e.fire <= 0) {
        const angle = Math.atan2(y - e.y, x - e.x);
        fire(e.x, e.y, Math.cos(angle) * 189, Math.sin(angle) * 189, true);
        if (e.kind === 2) bolts[bolts.length - 1].ring = true;
        e.fire = e.kind === 2 ? 1.9 : 4;
      }
      if (Math.hypot((x - e.x) * axes(c).wide, y - e.y) < 48) {
        if (!fixed) e.hp = 0;
        harm();
      }
    }
    for (const b of bolts) {
      b.x += b.dx * dt;
      b.y += b.dy * dt;
      if (b.wall) {
        const a = distance + b.x;
        if (
          !b.lock ||
          b.lock.hp <= 0 ||
          b.echo !== signal ||
          !live(b.lock) ||
          b.x > b.lock.x + 35
        ) {
          b.x = -200;
          continue;
        }
        const edge = centre(a) + b.wall * half(a) * 0.84;
        // Dive to the rock, then trace the contour without clipping a bend.
        b.y += clamp(edge - b.y, -dt * 1320, dt * 1320);
        if (b.lock.x - b.x < 60) b.y = edge;
      }
      if (rock(distance + b.x, b.y, 3)) {
        b.x = -200;
        continue;
      }
      if (b.bad) {
        if (Math.hypot((x - b.x) * axes(c).wide, y - b.y) < 27) {
          b.x = -200;
          harm();
        }
        continue;
      }
      let hoop: Bolt | undefined;
      if (!b.wall)
        for (const a of bolts)
          if (a.ring && a.x > 0 && Math.hypot(b.x - a.x, b.y - a.y) < 25) {
            hoop = a;
            break;
          }
      if (hoop) {
        ringKills++;
        c.fx.burst(hoop.x, hoop.y, "#fff", 4);
        hoop.x = b.x = -200;
        if (ringKills % 3 === 0) {
          bank = (bank % MAX) + 1;
          c.sfx("good");
        }
        continue;
      }
      if (
        distance === END &&
        !resupply &&
        signal &&
        !locked &&
        b.x >= 483 &&
        b.x < 535
      ) {
        const index = b.y > 562 ? 1 : 0;
        if (Math.abs(b.y - portY(index)) < 61) {
          b.x = -200;
          if (!b.nose || cycle < 1.45) continue;
          if (signal.options[index] === signal.target) {
            locked = true;
            effect(
              c,
              "gain",
              502,
              portY(index),
              "✓  Gate open   ·   Aim at the core",
            );
            cracks++;
            c.fx.burst(502, portY(index), "#70ffdc", 54);
            c.sfx("good");
          } else if (reform <= 0) {
            rebounds++;
            reform = 0.82;
            c.fx.burst(502, portY(index), "#ff8560", 23);
            effect(
              c,
              "guard",
              502,
              portY(index),
              "Switch lanes · " + signal.target.es,
            );
            c.sfx("bad");
          }
          continue;
        }
      }
      if (distance === END && b.x > 549 && Math.abs(b.y - bossY()) < 109) {
        if (
          !resupply &&
          (!radio || locked) &&
          exposed() &&
          Math.abs(b.y - bossY()) < 46
        ) {
          core--;
          flash = 0.1;
          if (core <= 0) {
            effect(c, "blast", 608, bossY());
            effect(c, "gain", x, y, "✓  Core destroyed");
            c.fx.burst(608, bossY(), "#ff9a42", 54);
            victory = 0.01;
            c.sfx("good");
            break;
          }
        }
        b.x = -200;
        continue;
      }
      for (const e of enemies)
        if (e.hp > 0 && Math.hypot(b.x - e.x, b.y - e.y) < 32) {
          if (b.wall && e !== b.lock) continue;
          if (e.kind === 4 && !b.wall) continue;
          if (e.kind === 2 && !live(e)) {
            // Armored mouths deflect shots and prime the next destructible ring.
            b.x = -200;
            if (e.flash <= 0) {
              reflections++;
              e.flash = 0.25;
              e.fire = Math.min(e.fire, 0.48);
              c.sfx("tick");
            }
            break;
          }
          if (
            e.kind === 3 &&
            (escort || wingTime > 0) &&
            boost > 0 &&
            e.hp > 1 &&
            b.echo?.target !== echo?.target
          ) {
            b.x = -200;
            break;
          }
          e.flash = 0.12;
          b.x = -200;
          if (--e.hp === 0) {
            if (e.kind === 4) {
              clearedSites++;
              c.extraCoins += 2;
              c.fx.popup(e.x, e.y, T.slotRocket + "  +2", "#ffdb65");
              c.fx.burst(e.x, e.y, "#ff9e42", 30);
            }
            kills++;
            streak++;
            c.sfx("pop");
            effect(c, "blast", e.x, e.y);
            c.fx.burst(e.x, e.y, "#ffcf56", 10);
            if (streak % 9 === 0) {
              armor = Math.min(2, armor + 1);
              c.extraCoins++;
            }
          }
          break;
        }
    }
    retain(enemies, (e) => e.hp > 0 && e.x > -55);
    retain(bolts, (b) => b.x >= -12 && b.x < 750 && b.y > 205 && b.y < 900);
  }
  function draw(g: G) {
    if (!art) art = [0, 1, 2, 3, 4].map(sprite);
    // The full span now shares one projection for terrain, hazards and touch.
    axes(c).showGear?.(bank ? slots[bank - 1] : "");
    const view = axes(c).wide;
    scenery(g, distance);
    horizon(g, c, 0.42);
    for (let i = 0; i < 73; i++) {
      const X = 746 - ((i * 229 + t * (22 + (i % 6) * 20)) % 746),
        Y = 251 + ((i * 433) % 619);
      line(g, X, Y, X + 3 + (i % 12), Y, "#b1e9ff88", 1.4);
    }
    // The illuminated canyon walls use the same boundaries as collisions.
    for (let sign = -1; sign <= 1; sign += 2) {
      for (let i = 0; i < 24; i++) {
        const index = Math.floor(distance / 34) + i,
          X = index * 34 - distance,
          wx = index * 34;
        const Y = centre(wx) + half(wx) * sign,
          X2 = X + 34,
          Y2 = centre(wx + 34) + half(wx + 34) * sign;
        const edge = sign === 1 ? 905 : 178;
        g.fillStyle = canyon.walls[((index % 3) + 3) % 3];
        g.beginPath();
        g.moveTo(X, edge);
        g.lineTo(X, Y);
        g.lineTo(X2 + 1, Y2);
        g.lineTo(X2 + 1, edge);
        g.fill();
        line(g, X, Y + sign * 13, X2, Y2 + sign * 13, canyon.walls[1], 22);
        line(g, X, Y, X2, Y2, canyon.seam, 3);
        const cut = 37 + (index % 6) * 11;
        g.beginPath();
        g.moveTo(X, Y + sign * 20);
        g.lineTo(X2, Y2 + sign * 20);
        g.lineTo(X + 9, Y + sign * cut);
        g.closePath();
        g.fillStyle = canyon.walls[1] + (index % 2 ? "98" : "55");
        g.fill();
        line(g, X + 10, Y + sign * cut, X2, Y2 + sign * 19, "#b59aff33", 2);
        if (index % 4 === 1) {
          for (let k = 0; k < 3; k++)
            line(
              g,
              X + 9 + k * 6,
              Y + sign * (cut + 7),
              X + 13 + k * 6,
              Y + sign * (cut + 15),
              sign > 0 ? "#47eed894" : "#c494ffbb",
              3,
            );
        }
        if (index % 7 === 1) oval(g, X + 15, Y + sign * 13, 5, 5, "#ffe5ab");
      }
    }
    for (let n = 0; n < sections; n++) {
      const X = gateX(n) - distance,
        Y = gateY(n);
      if (X < -72 || X > 790) continue;
      g.save();
      g.translate(X, Y);
      g.scale(1 / view, 1);
      g.rotate(t * 2.1);
      for (let j = 0; j < 6; j++) {
        g.rotate(Math.PI / 3);
        slab(g, -8, -47, 16, 42, "#fa794b", 4);
      }
      oval(g, 0, 0, 33, 33, "#561c4c");
      ring(g, 0, 0, 26, "#ffb149");
      ring(g, 0, 0, 13, "#fff2b5");
      g.restore();
    }
    const sector = Math.floor(distance / SPAN);
    if (sector < sections) {
      const a = sector * SPAN + vent - distance,
        b = boiling(sector),
        side = ventSide(sector);
      if (a > -60 && a < 740) {
        line(g, a, b, a, b + side * 148, "#ec5137", 54);
        line(g, a, b, a, b + side * 148, "#ffbb42", 24);
        oval(g, a, b, 35, 36, "#ff9233");
        oval(g, a, b, 21, 22, "#ffefa8");
        label(
          g,
          side > 0 ? "↑ " + T.jetUp : "↓ " + T.jetDown,
          clamp(a, 90, 630),
          b - side * 72,
          27,
          "#ffdb72",
        );
      }
    }
    for (const a of cells) {
      g.save();
      g.translate(a.x, 0);
      g.scale(1 / view, 1);
      g.translate(-a.x, 0);
      oval(g, a.x, a.y, 32, 32, "#ffae4044");
      ring(g, a.x, a.y, 25, "#ffbd4f");
      slab(g, a.x - 11, a.y - 17, 22, 34, "#ff9031", 10);
      slab(g, a.x - 11, a.y - 17, 22, 17, "#fff5cd", 9);
      g.restore();
    }
    for (const e of enemies) {
      g.save();
      g.translate(e.x, e.y);
      g.scale(1 / view, 1);

      if (e.kind === 2 || e.kind === 4) {
        const w = marked(e),
          side = Math.sign(e.origin);
        const lit = !!(w && signal && showRoute(c, signal) && live(e));
        const glow = lit ? "#7affdc" : e.flash > 0 ? "#ff6b49" : "#ffc474";
        if (e.kind === 2) {
          // Square basalt faces distinguish hostile mouths from circular cargo.
          const jaw = 3 + 6 * Math.max(0, 1 - e.fire * 2);
          glass(g, -48, -57, 96, 105, "#384667", 14);
          slab(g, -42, -54, 84, 20, "#8091ad", 6);
          for (let k = -1; k <= 1; k += 2) {
            line(g, 36 * k, -40, 10 * k, -33, glow, 8);
            line(g, 41 * k, -17, 37 * k, 29, "#8396bc", 6);
          }
          slab(g, -35, -24, 70, 56 + jaw, "#14182c", 11);
          glass(g, -42, 31 + jaw, 84, 14, "#6a7894", 4);
          if (e.fire < 0.55)
            ring(g, 0, 4, 32 + (12 * jaw) / 9, "#ffc068", 1 - e.fire / 0.55);
        } else {
          line(g, 0, 0, 0, side * 58, "#596998", 40);
          glass(g, -54, -30, 108, 60, "#263853", 10);
          for (let i = -1; i <= 1; i++)
            slab(g, i * 31 - 11, side * 33 - 5, 22, 10, glow, 3);
          label(g, w?.es ?? T.slotRocket, 0, -2, 23, glow, 100);
          if (missile && live(e) && e.x > x) {
            ring(g, 0, 0, 53 + 5 * Math.sin(11 * t), "#ff993a", 0.8);
            label(g, T.slotRocket, 0, -side * 51, 21, "#ffdb76");
          }
        }
        if (e.flash > 0) oval(g, 0, 0, 44, 34, "#ffe3a956");
        if (e.kind === 2 && signal && w)
          c.item(g, w, signal.mode, 0, 5, 54, markers[+lit]);
        g.restore();
      } else {
        g.rotate(Math.PI / 2);
        g.drawImage(art[1 + e.kind], -52, -52, 104, 104);
        if (e.flash > 0) oval(g, 0, 0, 23, 23, "#fff6beaa");
        g.restore();
      }
    }
    if (slow > 0) {
      g.save();
      g.translate(brakeX, brakeY);
      g.scale(1 / view, 1);
      glass(g, -51, -29, 102, 58, "#124d73", 23);
      line(g, -28, -19, 28, -19, "#84fcff", 4);
      label(g, T.slotSlow, 0, 4, 26, "#b0ffff", 94);
      for (let i = 0; i < 2; i++) {
        const a = 51 + i * 14 + 5 * Math.cos(9 * t);
        line(g, a, -12, a + 8, 0, "#5cefff", 6);
        line(g, a + 8, 0, a, 12, "#5cefff", 6);
      }
      g.restore();
    }
    if (distance === END && !victory) {
      const Y = bossY(),
        X = 607 + Math.max(0, 1 - cycle) * 275;
      g.save();
      g.translate(X, Y);
      g.scale(1 / view, 1);
      g.rotate(Math.PI / 2);
      g.drawImage(art[4], -145, -145, 290, 290);
      g.restore();
      oval(
        g,
        X - 22,
        Y,
        43,
        43,
        flash > 0 ? "white" : exposed() ? "#ffc94b" : "#331e4f",
      );
      ring(g, X - 22, Y, 43, exposed() ? "#fff6cb" : "#ee5285");
      if (!exposed())
        for (let j = -2; j <= 2; j++)
          line(g, X - 68, Y + j * 17, X + 16, Y + j * 17, "#9f87c6", 11);
      if (resupply) {
        ring(g, X, Y, 130 + 6 * Math.sin(t * 5), "#83e9ff", 0.7);
        slab(g, X - 90, Y - 36, 180, 72, "#152750ed", 22);
        label(g, "◆ " + c.progress + " / " + c.goal, X, Y, 34, "#a2f5ff", 166);
      } else if (signal && !locked) {
        for (let i = 0; i < signal.options.length; i++) {
          const w = signal.options[i],
            h = portY(i),
            wrongPort = w !== signal.target && reform > 0;
          const tint = wrongPort
            ? "#ff835b"
            : cycle < 1.45
              ? "#abb3df"
              : "#63efff";
          line(g, 502, h, X - 22, Y, tint + "77", 8);
          g.save();
          g.translate(502, h);
          g.scale(1 / view, 1);
          const offset = wrongPort ? reform * 59 : 0;
          for (let side = -1; side <= 1; side += 2) {
            const dx = side * (53 + offset);
            glass(g, dx - 14, -60, 28, 120, "#513f91", 10);
            line(g, dx, -43, dx, 43, tint, 7);
          }
          if (!wrongPort || reform < 0.46)
            c.item(g, w, signal.mode, 0, 0, 84, {
              hl: +(showRoute(c, signal) && w === signal.target),
            });
          ring(g, 0, 0, 63 + offset, tint, 0.75);
          g.restore();
        }
      }
      slab(g, 132, 259, 456, 16, "#261e49");
      slab(g, 132, 259, (456 * core) / coreMax, 16, "#ff6477");
    }
    if (delivery) {
      for (let i = 0; i < delivery.options.length; i++) {
        const p = couriers[i],
          hint = +(
            showRoute(c, delivery) && delivery.options[i] === delivery.target
          );
        line(g, p.x + 18, p.y, p.x + 92, p.y, "#8cfae987", 8);
        g.save();
        g.translate(p.x, p.y);
        g.scale(1 / view, 1);
        oval(g, 0, 0, 60, 60, "#071b37");
        if (hint) {
          const dy = -92 + Math.sin(t * 7) * 6;
          line(g, -16, dy, 0, dy + 14, "#ffda60", 10);
          line(g, 0, dy + 14, 16, dy, "#ffda60", 10);
        }
        ring(g, 0, 0, 55, hint ? "#ffcd57" : "#43e9d3");
        ring(g, 0, 0, 62 + 5 * Math.sin(6 * t), "#8bfff0aa", 0.75);
        c.item(g, delivery.options[i], delivery.mode, 0, 0, 84, markers[hint]);
        if (replayed && level <= 2 && delivery.mode === "w2p") {
          slab(g, -77, 65, 154, 38, "#091938e8", 13);
          label(
            g,
            delivery.options[i].es,
            0,
            84,
            view > 1 ? 32 : 25,
            "#fff",
            144,
          );
        }
        g.restore();
      }
    }
    const ink = tiers[tier];
    if (wrong > 0)
      ring(g, x, y, 63 + 9 * Math.sin(t * 9), "#ff765d", Math.min(1, wrong));
    for (const b of bolts) {
      if (b.ring) ring(g, b.x, b.y, 24, "#ffca84");
      if (b.tag && b.echo) {
        g.save();
        g.translate(b.x - 23 / view, b.y - 16);
        g.scale(1 / view, 1);
        c.item(g, b.echo.target, b.echo.mode, 0, 0, 33);
        g.restore();
      }
      if (b.echo && !b.wall && b.dy === 0)
        line(g, b.x - 22, b.y, b.x, b.y, "#ffdc73", 16);
      if (b.wall) {
        line(g, b.x - 36, b.y, b.x, b.y, "#ff8c3977", 13);
        oval(g, b.x, b.y, 17, 7, "#ffac32");
        oval(g, b.x + 6, b.y - 1, 9, 4, "#fff5bd");
        continue;
      }
      if (b.bad) {
        g.save();
        g.translate(b.x, b.y);
        g.scale(1 / view, 1);
        g.translate(-b.x, -b.y);
        oval(g, b.x, b.y, 15, 15, "#ff424c88");
        oval(g, b.x, b.y, 10, 10, "#ff395b");
        ring(g, b.x, b.y, 16, "#ff8855cc");
        oval(g, b.x, b.y, 6, 6, "#fff0b8");
        g.restore();
      } else {
        const tailX = b.x - (beam ? 54 : boost > 0 ? 33 : 22),
          tailY = b.y - b.dy * 0.04;
        line(
          g,
          tailX,
          tailY,
          b.x,
          b.y,
          (ink || "#19caff") + "52",
          boost > 0 ? 21 : 13,
        );
        line(g, tailX, tailY, b.x, b.y, ink || "#19caff", 9);
        line(g, tailX, tailY, b.x, b.y, "#faffff", 4);
      }
    }
    if (respawn <= 0) {
      for (let k = 1; k <= (wingTime > 0 ? 2 : escort); k++) {
        const p = trail[(tail + 90 - k * 19) % 90],
          X = p.x - 18 * k,
          Y = p.y + k * 27 * (k === 1 ? 1 : -1);
        oval(g, X, Y, 13, 13, "#ff9b38");
        oval(g, X, Y, 7, 7, "#fff7bb");
      }
      g.save();
      g.translate(x, y);
      g.scale(1 / view, 1);
      g.rotate(Math.PI / 2 + roll);
      if (tier > 1)
        for (const side of sides) {
          g.save();
          g.scale(side, 1);
          const reach = 21 + tier * 10;
          g.beginPath();
          g.moveTo(8, -27);
          g.lineTo(reach, 12);
          g.lineTo(reach + 2, 36);
          g.lineTo(8, 22);
          g.closePath();
          g.fillStyle = "#172856";
          g.fill();
          g.strokeStyle = ink;
          g.lineWidth = 3;
          g.stroke();
          line(g, reach - 6, -12, reach - 6, 30, ink, 9);
          line(
            g,
            reach - 6,
            23,
            reach - 6,
            boost > 0 ? 83 + 12 * Math.sin(t * 39) : 46,
            ink + "88",
            12,
          );
          line(g, reach - 6, 23, reach - 6, boost > 0 ? 67 : 42, "white", 4);
          if (tier >= 3) line(g, reach - 20, -13, reach - 20, 21, "white", 5);
          g.restore();
        }
      oval(g, 0, 39, 8, 13 + Math.sin(t * 48) * 5, "#52eeff");
      g.drawImage(art[0], -55, -55, 110, 110);
      if (immune > 0 || barrier)
        ring(g, 0, 0, 48, barrier ? "#61f8d7" : "#f8ffffaa");
      g.restore();
    }
    slab(g, 0, 171, 720, 69, "#0b0e26");
    label(
      g,
      distance >= END
        ? "◈  CORE"
        : "◆  " + (checkpoint / SPAN + 1) + " / " + sections,
      102,
      201,
      25,
      "#a3ecff",
    );
    slab(g, 197, 198, 310, 8, "#434461");
    slab(g, 197, 198, Math.max(3, (310 * distance) / END), 8, "#4de2d9");
    for (let i = 0; i < 3; i++)
      slab(g, 560 + i * 38, 193, 31, 17, i <= armor ? "#68e5ff" : "#3d3457");
    if (
      delivery ||
      (distance === END && !resupply && !locked && signal && cycle >= 1.55)
    ) {
      const target = (delivery ?? signal!).target;
      g.save();
      g.translate(360, delivery ? 273 : 315);
      g.scale(1 / view, 1);
      glass(g, -153, -26, 306, 52, "#0c254cef", 20);
      label(g, target.es, 0, 0, 31, "#cbffed", 231);
      for (let j = 0; j < 3; j++) {
        const h = 6 + 10 * Math.abs(Math.sin(t * 6 + j));
        line(g, -132 + j * 7, -h, -132 + j * 7, h, "#7fffd7", 4);
      }
      g.restore();
    }
    if (!delivery && distance < END) label(g, canyon.name, 350, 238, 23, canyon.seam, 350);
    if (velocity && !delivery)
      label(
        g,
        T.slotSpeed + " ×" + velocity,
        350,
        264,
        21,
        velocity > 1 ? "#ffb461" : "#a2faff",
      );
    if (tier > 1) {
      label(g, "×" + Math.max(tier, spread ? 3 : 1), 524, 202, 24, ink);
      if (boost > 0) slab(g, 197, 218, 310 * Math.min(1, boost / 5.8), 10, ink, 5);
    }
    if (recovery > 0 || slow > 0)
      label(
        g,
        recovery > 0 ? "↺ " + saved + " · " + recovery.toFixed(1) : T.slotSlow,
        delivery ? 575 : 350,
        277,
        29,
        "#ffdb72",
      );
    if (!respawn && !victory && distance < END) {
      g.save();
      g.translate(66 / view, 306);
      g.scale(1 / view, 1);
      glass(g, -59, -38, 118, 76, gunsOn ? "#15395ad9" : "#8b3f29ed", 22);
      label(
        g,
        gunsOn ? "▶ AUTO" : "Ⅱ OFF",
        0,
        0,
        24,
        gunsOn ? "#92eaff" : "#ffe489",
        105,
      );
      g.restore();
    }
    glass(g, 0, 887, 720, 113, "#080d25");
    installedGear[0] = engine;
    installedGear[1] = missile;
    installedGear[2] = spread;
    installedGear[3] = beam;
    installedGear[4] = escort > 0;
    installedGear[5] = barrier;
    for (let i = 0; i < MAX; i++) {
      const X = 4 + i * 119,
        lit = bank === i + 1,
        installed = installedGear[i];
      glass(
        g,
        X,
        898,
        115,
        90,
        lit ? "#ffc96a" : installed ? "#135661" : "#202748",
        15,
      );
      const ink = lit ? "#321731" : installed ? "#88ffe6" : "#a5b1ca";
      g.save();
      g.translate(X + 58, 0);
      g.scale(1 / view, 1);
      g.translate(-X - 58, 0);
      label(
        g,
        gear[i] +
          (i === 0 && velocity ? velocity : i === 4 && escort ? escort : ""),
        X + 58,
        925,
        32,
        ink,
      );

      label(g, slots[i], X + 58, 962, view > 1 ? 29 : 21, ink, 108 * view);
      g.restore();
      if (i === called - 1) line(g, X + 12, 893, X + 99, 893, "#6dfff1", 6);
    }
    if (
      respawn > 0 ||
      victory ||
      age < 2.9 ||
      (distance === END && cycle < 1.55)
    ) {
      g.save();
      g.translate(360, 0);
      g.scale(1 / view, 1);
      g.translate(-360, 0);
      const gateBanner = distance === END && !respawn && !victory;
      const bannerY = gateBanner ? 317 : 389;
      slab(g, 90, bannerY - 33, 540, 66, "#101634ed", 20);
      label(
        g,
        victory
          ? "✦  SECTOR CLEAR  ✦"
          : respawn > 0
            ? "↺  CHECKPOINT"
            : distance === END
              ? resupply
                ? "◆  COLLECT CARGO"
                : radio && !locked
                  ? "◈  AIM AT THE NAMED GATE"
                  : "◈  HIT THE OPEN CORE"
              : (axes(c).wide > 1 ? "✥  STEER  ·  " : "↕  DRAG TO FLY  ·  ") +
                canyon.name,
        360,
        bannerY,
        30,
        "#ffdc93",
      );
      g.restore();
    }
  }
  function pilot() {
    if (respawn > 0 || victory) return;
    let Y = centre(distance + 178);
    if (distance >= END) {
      Y =
        signal && !locked && !resupply
          ? portY(signal.options.indexOf(signal.target))
          : bossY() + Math.cos(cycle * 0.96) * 58;
    } else {
      for (let n = 0; n < sections; n++)
        if (Math.abs(gateX(n) - (distance + 148)) < 127)
          Y = centre(gateX(n)) + (gateY(n) > centre(gateX(n)) ? -106 : 106);
      const cell = cells.find((a) => a.x > 105 && a.x < 350);
      if (cell && Math.abs(cell.y - Y) < 75) Y = cell.y;
    }
    for (const b of bolts)
      if (b.bad && b.x > x && b.x < x + 106 && Math.abs(b.y - Y) < 41)
        Y += Y < centre(distance + x) ? 72 : -72;
    if (delivery) {
      const p = couriers[delivery.options.indexOf(delivery.target)];
      // On a sharp bend the rear courier can project onto the lead one's
      // altitude. Hold the safe lane until the front hull is fully behind us.
      if (p.x < (p === couriers[1] ? 260 : 328) && p.x > 65) Y = p.y;
      else
        for (const other of couriers)
          if (other !== p && other.x < 440 && other.x > 61)
            Y = clamp(
              other.y + (other === couriers[0] ? 148 : -148),
              centre(distance + x) - half(distance + x) + 27,
              centre(distance + x) + half(distance + x) - 27,
            );
    }
    steer(140, Y);
    if (
      (bank === 2 && !missile) ||
      (bank === 3 && !spread) ||
      (bank === 4 && !beam) ||
      (bank === 5 && escort < 2) ||
      bank === 6
    )
      equip();
  }
  let drag: Pt | undefined;
  onSurge(c, () => {
    retain(bolts, (b) => !b.bad);
    wingTime = 8;
    boost = 5.8;
    armor = 2;
  });
  return {
    update: tick,
    draw,
    solve: pilot,
    hint() {
      c.assisted = c.hintOn = true;
      const r = delivery ?? signal;
      if (r) c.say(r.target.es);
    },
    down(p: Pt) {
      if (
        !respawn &&
        !victory &&
        distance < END &&
        p.x * axes(c).wide <= 125 &&
        Math.abs(p.y - 306) <= 38
      ) {
        gunsOn = !gunsOn;
        drag = undefined;
        c.sfx("tick");
        effect(
          c,
          "guide",
          0,
          0,
          gunsOn ? "Auto fire" : "Guns held · Dodge the rings",
        );
        return;
      }
      if (p.y >= 887) {
        equip();
        return;
      }
      drag = p;
      steer(p.x, p.y - 55);
    },
    move(p: Pt) {
      if (drag) {
        steer(tx + p.x - drag.x, ty + p.y - drag.y);
        drag = p;
      }
    },
    up() {
      drag = undefined;
    },
    act: equip,
    capsuleKit: () => ({guns:Math.max(tier, spread ? 3 : 1), escorts:escort, shield:barrier}),
    dbg: () => ({
      canyon: canyon.name,
      gunsOn,
      resupply,
      replayed,
      bonusRescue,
      salvo,
      brakeX,
      brakeY,
      slow,
      brakes,
      locks,
      clearedSites,
      reflections,
      signal: signal?.target.es,
      sites: enemies
        .filter((e) => e.kind === 2 || e.kind === 4)
        .map((e) => ({
          x: e.x,
          y: e.y,
          kind: e.kind,
          hp: e.hp,
          word: marked(e)?.es,
          live: live(e),
        })),
      rings: bolts.filter((b) => b.ring).length,
      crawlers: bolts.filter((b) => b.wall).length,
      gapText:
        distance < END
          ? Math.ceil(END - distance) + " m to core"
          : resupply
            ? c.progress + " / " + c.goal + " cargo"
            : core + " core HP",
      x,
      y,
      checkpoint,
      beam,
      velocity,
      missile,
      recovery,
      locked,
      ringKills,
      cracks,
      rebounds,
      reform,
      gateTarget:
        signal && distance === END && !resupply && !locked
          ? signal.options.indexOf(signal.target)
          : -1,
      called,
      distance,
      ventClearance: ventClearance(Math.floor(distance / SPAN)),
      spokenLead: secondsUntil(c, ventClearance(Math.floor(distance / SPAN)) / speed),
      armor,
      respawn,
      core,
      cycle,
      kills,
      bank,
      engine,
      escort,
      spread,
      barrier,
      victory,
      units: enemies.length,
      cells: cells.length,
      wingTime,
      tier,
      lastVolley,
      boost,
      wrong,
      couriers: delivery ? couriers : [],
      target: delivery ? delivery.options.indexOf(delivery.target) : -1,
    }),
  };
}
