import { extra, more, stage } from "../stage";
import { navigate } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
// CONTRACT fixed: [equipment slots, vent warnings] swappable: [three reactor couriers]
import { guided, effect, showRoute } from "./coach";
import { axes } from "./thumbs";
// The cavern, checkpoint and guardian have no dependency on words or lesson progress.
import { T } from "../spoken";
import { clamp } from "../draw";
import type { GameCtx, GameDef, Pt, Round } from "../engine";
import { glass, line, oval, ring, slab, retain, type G } from "./field";
import { sprite, galaxy } from "./squadron";
import { art as thing, floor, scene } from "./paint";

export const capsulas: GameDef = {
  id: "capsulas",
  mechanic: "horizontal-shooter-power",
  icon: "💊",
  theme: "night",
  goal: 8,
  name: { es: "Cápsulas de Poder", en: "Power Capsules" },
  howto: {
    es: "Recoge la carga indicada, equípate y ataca el núcleo abierto.",
    en: "Collect named cargo, equip upgrades and strike the open core.",
  },
  make: (c) => guided(c, "capsulas", () => flight(c, true)),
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
const SPAN = 2880,
  MAX = 6;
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
type Bolt = { x: number; y: number; dx: number; dy: number; bad: boolean; ring?: boolean; echo?: Round; wall?: number };
type Cell = { x: number; y: number; vy: number };
function label(g: G, s: string, x: number, y: number, size = 24, color = "#effaff", width = 665) {
  g.fillStyle = color;
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y, width);
}
export function flight(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = clamp((c as GameCtx & { level?: number }).level ?? 1, 1, 10);
  const sections = level >= 8 ? 4 : level >= 4 ? 3 : 2,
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
    respawn = 0,
    immune = 2.5,
    armor = 2;
  const remove = controls(c, "capsulas", ["↑", "↓"]);
  let approach = 0,
    delivery: Round | undefined,
    dispatch = 1.65,
    wingTime = 0,
    lastVolley = 0,
    tier = 1,
    boost = 0,
    wrong = 0;
  const band = Math.floor((level - 1) / 2);
  let targetLane = -1,
    dash = 0,
    returning = 0,
    trailFire = 0;
  const couriers = Array.from({ length: 3 }, () => ({ x: 0, y: 0 }));
  let echo: Round | undefined,
    recovery = 0,
    saved = 0,
    velocity = 0,
    missile = false,
    beam = false,
    launch = 0,
    called = 1,
    slow = 0,
    locked = false,
    cracks = 0,
    ringKills = 0,
    warning = -1,
    lastCall = 0,
    clean = true;
  const slots = [T.slotSpeed, T.slotRocket, T.slotDouble, T.slotLaser, T.slotOption, T.slotShield];
  const boiling = (j: number) =>
    centre(j * SPAN + 1110) + (j % 2 ? -1 : 1) * (half(j * SPAN + 1110) - 54 - 55 * Math.sin(t * 3));
  const cues = { zap: 0, field: 0, metal: 0, boom: 0, fire: 0, punch: 0, glass: 0, servo: 0 };
  function cue(name: keyof typeof cues, at: number, vol = 0.44) {
    const now = performance.now();
    if (now < cues[name]) return false;
    cues[name] = now + (name === "zap" ? 360 : name === "field" ? 920 : 165);
    c.sfx(name, { pan: clamp((at - 360) / 390, -1, 1), vol });
    return true;
  }
  const land = ["space","planet","snow","station","deep","mine","jungle","cyber","volcano","palace"][level-1];
  const lining = ["cave","desert","snow","metal","water","earth","meadow","asphalt","lava","castle"][level-1];
  const guardian = ["hoverer","wasp1","dragonblue","robot1","jellyfish","crab","mothship1","warship","dragonred","dragonviolet"][level-1];
  let deflect = 0, shieldHeard = false, control = 0, combos = 0, repairs = 0, stop = 0;
  function aligned() {
    return clamp(Math.round((y-couriers[1].y)/154)+1,0,2);
  }
  function dashTo(i:number) {
    if(!delivery || targetLane>=0 || i<0) return;
    targetLane=i;
    dash=0;
    drag=undefined;
    c.sfx("jump");
  }
  function releaseCore() {
    victory = 0.01;
    bolts.length = 0;
    effect(c,"blast",590,bossY());
    c.sfx("boombig");
    c.fx.burst(590,bossY(),"#ff9a42",54);
    for(let i=0;i<5;i++) c.fx.burst(130+110*i,350+(i%2)*250,"#8afffd",18);
  }
  function manifest(dt: number) {
    deflect -= dt;
    wingTime -= dt;
    boost -= dt;
    wrong -= dt;
    if (!radio) return;
    if (!delivery) {
      dispatch -= dt;
      if (c.cruising || dispatch > 0 || c.progress >= c.goal) return;
      // The last convoy only launches from the broken reactor.
      if (c.progress===c.goal-1 && core>0) return;
      if (distance<END && distance < END*c.progress/(c.goal-1)) return;
      delivery = c.round(3);
      control=0;
      shieldHeard = false;
      retain(bolts, (b) => b.bad);
      approach = 0;
      targetLane = -1;
      dash = 0;
    }
    approach += dt;
    if (targetLane >= 0) dash = Math.min(1, dash + dt * 1.48);
    // A courier waits until its picture is tapped or the pilot fires along its lane.
    const flightX = core<=0 ? 435 : 563;
    const useDash = targetLane >= 0;
    const convoyX = useDash ? flightX + (x-flightX)*dash*dash : flightX;
    const mid = core<=0 ? 518 : clamp(centre(distance + flightX), 483, 544);
    for (let i = 0; i < 3; i++) {
      const p = couriers[i];
      p.x = convoyX;
      p.y = mid + (i - 1) * 154;
      if (useDash && i === targetLane) {
        x += clamp(p.x - x, -dt * 390, dt * 390);
        y += clamp(p.y - y, -dt * 890, dt * 890);
        tx = x;
        ty = y;
      }
      if (!useDash || targetLane !== i || dash < 0.82) continue;
      if (Math.hypot(x - p.x, y - p.y) >= 61) continue;
      const ok = delivery.options[i] === delivery.target;
      c.answer(ok, x, y, delivery.target);
      stop=0.06;
      combos = ok ? combos+1 : 0;
      if (combos>=3 && repairs<2 && c.lives<((c as GameCtx & {maxLives?:number}).maxLives ?? 3)) {
        c.lives++; repairs++; combos=0;
        c.sfx("power");
        c.fx.burst(x,y,"#ff91a6",12);
      }
      if (ok && c.progress >= c.goal-1) {
        locked = true;
        cracks++;
      }

      if (ok) {
        bank = (bank % MAX) + 1;
        tier = Math.min(4, tier + 1);
        boost = 5.8;
        trailFire = 2.8;
        // The shock front clears incoming fire, including the red hoops.
        retain(bolts, (b) => !b.bad);

        echo = delivery;
        if (recovery > 0) {
          escort = Math.max(escort, saved);
          recovery = 0;
        }
        if (slow > 0) {
          velocity = Math.max(0, velocity - 1);
          engine = velocity > 0;
          slow = 0;
        }
        immune = 1.9;
        armor = 2;
        c.fx.burst(x, y, "#a0ffe9", 14);
      } else {
        wrong = 2.5;
        trailFire = 0;
        wingTime = 0;
        tier = 1;
        boost = 0;
        immune = 2.65;
        streak = 0;

        c.fx.burst(x, y, "#ff8a39", 22);
      }
      if (useDash) returning = 0.68;
      targetLane = -1;
      dash = 0;
      delivery = undefined;
      dispatch = 2.45;
      if(ok && core<=0 && c.progress>=c.goal) releaseCore();
      return;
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
  let art: HTMLCanvasElement[] | undefined, sky: HTMLCanvasElement | undefined;
  const trail = Array.from({ length: 90 }, () => ({ x, y }));
  let tail = 0,
    trailClock = 0;
  const gear = ["»", "➤", "⋗", "ϟ", "✦", "⬡"];
  const route = (section: number) => routes[(level - 1 + section * 3) % 10];
  function centre(wx: number) {
    if (wx <= 0 || wx >= END) return 561;
    const s = Math.floor(wx / SPAN),
      a = (wx % SPAN) / 360,
      i = Math.floor(a),
      f = (1 - Math.cos((a - i) * Math.PI)) / 2,
      points = route(s);
    return 561 + (points[i] + (points[i + 1] - points[i]) * f) * (100 + Math.min(2, s) * 15);
  }
  function half(wx: number) {
    if (wx <= 0 || wx >= END) return 271;
    // Couriers travel in a moving chamber. Use the same geometry in terrain and hit tests.

    const section = Math.floor(wx / SPAN),
      a = wx % SPAN;
    const base =
      222 -
      level * 3 -
      Math.min(2, section) * 12 +
      30 * Math.cos(wx / 128) +
      36 * Math.cos(a / 302) +
      Math.max(0, 1 - Math.min(a, SPAN - a) / 240) * 40;
    if (!delivery) return base;
    const blend = clamp((240 - Math.abs(wx - distance - couriers[0].x)) / 148, 0, 1);
    const axis = centre(wx);
    const chamber = Math.max(265, Math.abs(axis - clamp(axis, 482, 553)) + 226);
    return base + (chamber - base) * blend * blend * (3 - 2 * blend);
  }
  function rock(wx: number, Y: number, r: number) {
    return Math.abs(Y - centre(wx)) + r >= half(wx);
  }
  const gateX = (n: number) => (n + 1) * SPAN - 1040;
  function gateY(n: number) {
    return centre(gateX(n)) + Math.sin(t * (1 + n * 0.26) + n) * 47;
  }
  let sight = 0;
  const bossY = (lead=0) => 562 + Math.sin((cycle+lead*c.calm) * 0.96) * 136;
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
    c.sfx("power");
    effect(c, "gain", x, y);
    c.fx.popup(x, y - 59, gear[bank - 1], "#7dffdd");
    bank = 0;
  }
  // Bullets wear down one armor bar. Ramming a ship smashes full armor, and costs a heart without it.
  function harm(ram = false) {
    if (t < 5*c.speed || immune > 0 || (delivery && (approach < 4*c.speed || control<=0)) || targetLane >= 0 || respawn > 0 || victory || c.over) return;
    clean = false;
    streak = 0;
    immune = 2.1;
    if (barrier || armor > (ram ? 1 : 0)) {
      effect(c, "guard", x, y, barrier ? "Shield blocked the hit" : "Armor absorbed the hit");
      if (barrier) barrier = false;
      else armor = ram ? 0 : armor - 1;
      c.sfx("guard");
      c.fx.burst(x, y, "#68ebff", 12);
      return;
    }
    c.hurt(x, y);
    c.fx.burst(x, y, "#ff8d52", 24);
    tier = 1;
    boost = 0;
    respawn = 1.05;
  }
  function resume() {
    targetLane = -1;
    trailFire = returning = dash = 0;
    dispatch = 0.22;
    recovery = 6.9;
    saved = escort;
    velocity = 0;
    beam = missile = locked = false;
    locked = c.progress >= c.goal-1;
    boost = 0;
    distance = checkpoint;
    tx = x = 140;
    ty = y = centre(distance + x);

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
      cells.length = 0;
      if (core>0) core = Math.min(coreMax,core+6);
      cycle = storm = 0;
    }
  }
  function fire(X: number, Y: number, dx: number, dy: number, bad = false) {
    bolts.push({ x: X, y: Y, dx, dy, bad });
  }
  function spawn() {
    const section = Math.floor(distance / SPAN),
      kind = level===1 ? 0 : pack===0 ? [0,1,2,1,3,2,1,3,2,3][level-1] : (pack + level + section) % 4;
    cue("servo", 710);
    const n = kind === 2 ? 1 : 3 + (pack % 2);
    for (let j = 0; j < n; j++) {
      const X = 760 + (level>=4 ? 96*Math.abs(j-1) : 73*j),
        origin = kind === 2 ? (pack % 2 ? -1 : 1) * 0.78 : (j - (n - 1) / 2) * 0.38;
      enemies.push({
        x: X,
        y: centre(distance + X),
        origin,
        mark: kind === 2 ? Math.floor(pack / 4) % 2 : undefined,
        hp: kind === 2 ? 5 : 1,
        kind,
        phase: level===2 || level===4 || level>=8 ? (j % 2)*Math.PI : j*0.74,
        fire: j === 0 ? 1.35 : 4.3,
        flash: 0,
      });
    }
    pack++;
  }
  function attack(dt: number) {
    if(core<=0) return;
    cycle += dt*c.calm;
    storm -= dt*c.calm;
    if (cycle < 1.5 || storm > 0) return;
    c.sfx("thunder", { vol: 0.5 });
    const fan = (core < coreMax * 0.5 ? 2 : 1) + Number(band >= 3);
    if (band >= 2 && storm <= 0) {
      const flank = band === 4 ? Math.sin(cycle * 3) * 100 : 90;
      fire(555, bossY() + flank, -242, -24, true);
    }
    const angle = Math.atan2(y - bossY(), 565 - x);
    for (let k = -fan; k <= fan; k++)
      fire(555, bossY(), -230 * Math.cos(angle + k * 0.36), 230 * Math.sin(angle + k * 0.36), true);
    storm = exposed() ? 1.53 : 1.18;
  }
  function tick(dt: number) {
    if (c.over) return;
    if(stop>0){stop-=dt;return;}
    sight-=dt;
    control-=dt;
    dt *= c.speed;
    t += dt;
    trailFire = Math.max(0, trailFire - dt);
    returning = Math.max(0, returning - dt);
    if (returning > 0) {
      steer(145, centre(distance + 145));
    }

    immune -= dt;
    heat -= dt;
    flash -= dt;
    if (victory) {
      victory += dt;
      x += dt * 525;
      if (victory > 1.55) c.finish(c.progress >= c.goal);
      return;
    }
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0) resume();
      return;
    }
    launch -= dt;

    recovery -= dt;
    slow -= dt;
    const j = Math.floor(distance / SPAN),
      local = distance % SPAN;
    if (j < sections && local + x > 880 && local + x < 1110 && warning !== j) {
      warning = j;
      if (radio && !delivery && dispatch > 1.8*c.speed) {
        c.say(j % 2 ? T.jetDown : T.jetUp);
        effect(c, "guide", 0, 0, j % 2 ? "⚠  Dive below the vent" : "⚠  Climb above the vent");
      }
    }
    if (radio && !delivery && distance < END && distance > 500 && Math.floor(t / 10) !== lastCall && dispatch > 1.95*c.speed && warning!==j) {
      lastCall = Math.floor(t / 10);
      called = 1 + ((lastCall + level - 1) % 6);
      c.say(slots[called - 1]);
      effect(c, "guide", 0, 0, "★  Equip for a shield   ·   " + slots[called - 1]);
    }
    if (velocity >= 2 && slow <= 0 && radio && !delivery && dispatch < 1.6) {
      slow = 8;
      if(dispatch>1.4*c.speed) c.say(T.slotSlow);
      effect(c, "guide", 0, 0, "Match cargo to slow your ship");
    }
    const step = (505 + velocity * 88) * dt;
    const rim = 42 / axes(c).wide;
    x = clamp(x, rim, 720 - rim);
    tx = clamp(tx, rim, 720 - rim);
    const ax = axes(c).x || +c.held("right") - +c.held("left"),
      ay = axes(c).y || +c.held("down") - +c.held("up");
    if ((ax || ay) && targetLane<0) {
      control=0.22;
      const stride = step / Math.max(1, Math.hypot(ax, ay));
      steer(x + (ax * stride) / Math.sqrt(axes(c).wide), y + ay * stride);
    }
    roll += (clamp((ty - y) * 0.009, -0.34, 0.34) - roll) * Math.min(dt * 12, 1);
    x += clamp(tx - x, -step, step);
    y += clamp(ty - y, -step, step);
    trailClock += dt;
    while (trailClock >= 1 / 60) {
      trailClock -= 1 / 60;
      tail = (tail + 1) % trail.length;
      trail[tail].x = x;
      trail[tail].y = y;
    }
    if (delivery && targetLane<0) {
      tx = Math.min(tx,couriers[0].x-108);
    }
    const shift = Math.min(dt * speed * (boost > 0 ? 1.17 : 1), END - distance);
    distance += shift;
    if (distance >= checkpoint + SPAN) {
      checkpoint += SPAN;
      if (clean) {
        c.extraCoins += 4;
        barrier = true;
        c.sfx("coins");
      }
      clean = true;
      c.sfx("flip");
      armor = 2;
      c.fx.popup(360, 418, "◆ " + (checkpoint / SPAN + 1), "#76ffda");
      if (checkpoint === END) {
        locked = c.progress >= c.goal-1;
        enemies.length = bolts.length = cells.length = 0;
        steer(x, y);
      }
    }
    if (distance < END) {
      if (distance >= nextPack) {
        spawn();
        nextPack += Math.max(305, 461 - level * 12 - Math.floor(distance / SPAN) * 24);
      }
      if (distance >= nextCell) {
        cells.push({ x: stage.r + 30, y: centre(distance + stage.r + 30), vy: 0 });
        nextCell += 546;
      }
    } else attack(dt);
    const wx = distance + x,
      mid = centre(wx),
      limit = half(wx) - 24;
    if (j < sections && Math.hypot(local + x - 1110, boiling(j) - y) < 61) harm();
    if (targetLane < 0 && rock(wx, y, 20)) {
      harm();
      ty = y = clamp(y, mid - limit, mid + limit);
    }
    for (let n = 0; n < sections; n++) {
      if (Math.hypot((wx - gateX(n)) * axes(c).wide, y - gateY(n)) < 57) harm();
    }
    if (respawn <= 0) manifest(dt);
    if (c.over || victory) return;
    const hold = core<=0 || (distance === END && !locked && Math.abs(y - bossY()) > 90);
    if (heat <= 0 && !hold) {
      heat = boost > 0 ? 0.078 : beam ? 0.102 : 0.168;
      if (missile && launch <= 0 && distance < END) {
        launch = 0.82;
        for (const wall of [-1, 1]) bolts.push({ x: x + 26, y, wall, dx: 343, dy: 0, bad: false });
      }
      const guns = Math.max(tier, spread ? 3 : 1);
      cue("zap", x, 0.3);
      lastVolley = guns;
      if (guns % 2) fire(x + 29, y, 735, 0);
      else for (const sign of [-1, 1]) fire(x + 26, y + sign * 11, 735, 0);
      if (guns >= 3) for (const sign of [-1, 1]) fire(x + 16, y + sign * 24, 695, sign * 142);
      if (trailFire > 0) {
        const past = trail[(tail + 68) % 90];
        fire(past.x - 40, past.y - 32, 756, 0);
        bolts[bolts.length - 1].echo = echo;
      }
      for (let k = 1; k <= (wingTime > 0 ? 2 : escort); k++) {
        const p = trail[(tail + 90 - k * 19) % 90];
        const X = p.x - 18 * k,
          Y = p.y + k * 27 * (k === 1 ? 1 : -1);
        for (const dir of spread || boost > 0 ? [-1, 0, 1] : [0]) {
          fire(X, Y, 745, dir * 169);
          if (boost > 0) bolts[bolts.length - 1].echo = echo;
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
        a.x = -Infinity;
        c.sfx("tick");
        c.fx.burst(x, y, "#f7c362", 9);
        effect(c, "gain", x, y, "+  Capsule   ·   Equip " + slots[bank - 1]);
      }
    }
    retain(cells, (a) => a.x > stage.l - 40);
    for (const e of enemies) {
      e.flash -= dt;
      e.phase += dt*c.calm;
      e.fire -= dt;
      e.x -= shift + dt * (e.kind === 2 ? 0 : e.kind === 1 ? 131 : 64);
      const local = distance + e.x;
      e.y = centre(local) + e.origin * half(local) + (e.kind === 2 ? 0 : Math.sin(e.phase * 2.35) * 47);
      if (level===5 || level===9) e.y+=48*Math.sin(e.phase*3+e.origin*4);
      if (level===6 || level>=8) e.x+=dt*45*Math.sin(e.phase*4);
      if (e.kind === 3) e.y += (y - e.y) * clamp((410 - e.x) / 360, 0, 0.45);
      if (e.x < 660 && e.x > 115 && e.fire <= 0) {
        cue("fire", e.x);
        const angle = Math.atan2(y - e.y, x - e.x);
        fire(e.x, e.y, Math.cos(angle) * 189, Math.sin(angle) * 189, true);
        if (e.kind === 2) bolts[bolts.length - 1].ring = true;
        e.fire = e.kind === 2 ? 1.9 : 4;
      }
      if (Math.hypot((x - e.x) * axes(c).wide, y - e.y) < 48) {
        e.hp = 0;
        harm(true);
      }
    }
    for (const b of bolts) {
      const fly=dt*(b.bad?c.calm:1);
      b.x += b.dx * fly;
      b.y += b.dy * fly;
      if (b.wall) {
        const a = distance + b.x;
        b.y = centre(a) + b.wall * half(a) * 0.78;
      }
      if (rock(distance + b.x, b.y, 3)) {
        b.x = -Infinity;
        continue;
      }
      // The courier convoy intercepts fire on its perimeter. Hull contact
      // is the only way to claim cargo, even with a beam or escort equipped.
      if (delivery && couriers.some((p) => Math.hypot((p.x - b.x) * axes(c).wide, p.y - b.y) < 80)) {
        if (!shieldHeard) shieldHeard = cue("field", b.x, 0.31);
        deflect = 0.16;
        b.x = -Infinity;
        continue;
      }
      if (b.bad) {
        if (Math.hypot((x - b.x) * axes(c).wide, y - b.y) < 27) {
          b.x = -Infinity;
          harm();
        }
        continue;
      }
      const hoop = bolts.find((a) => a.ring && a.x > 0 && Math.hypot(b.x - a.x, b.y - a.y) < 25);
      if (hoop) {
        ringKills++;
        cue("glass", hoop.x);
        c.fx.burst(hoop.x, hoop.y, "#fff", 4);
        hoop.x = b.x = -Infinity;
        if (ringKills % 3 === 0) {
          bank = (bank % MAX) + 1;
          c.sfx("coin");
        }
        continue;
      }

      if (distance === END && core>0 && b.x > 549 && Math.abs(b.y - bossY()) < 109) {
        if ((!radio || locked) && exposed() && Math.abs(b.y - bossY()) < 46) {
          cue("metal", 608);
          core=Math.max(0,core-(b.echo ? 2 : 1));
          flash = 0.1;
          if (core <= 0) {
            c.sfx("glass");
            c.fx.burst(590,bossY(),"#acfaff",28);
            bolts.length=0;
            dispatch=0.45;
            stop=0.075;
            if(!radio) releaseCore();
            break;
          }
        }
        b.x = -Infinity;
        continue;
      }
      for (const e of enemies)
        if (e.hp > 0 && Math.hypot(b.x - e.x, b.y - e.y) < 32) {
          if (b.wall && e.kind !== 2) continue;
          if (e.kind === 3 && (escort || wingTime > 0) && boost > 0 && e.hp > 1 && b.echo?.target !== echo?.target) {
            b.x = -Infinity;
            break;
          }
          e.flash = 0.12;
          b.x = -Infinity;
          if (e.hp > 1) cue("punch", e.x);
          if (--e.hp === 0) {
            kills++;
            streak++;
            const burst = cue("boom", e.x, 0.62);
            effect(c, "blast", e.x, e.y);
            if (burst) c.fx.burst(e.x, e.y, "#ffcf56", 10);
            if (streak % 9 === 0) {
              armor = Math.min(2, armor + 1);
              c.extraCoins++;
            }
          }
          break;
        }
    }
    retain(enemies, (e) => e.hp > 0 && e.x > stage.l - 55);
    retain(bolts, (b) => b.x >= stage.l - 12 && b.x < stage.r + 30 && b.y > 205 && b.y < 900);
  }
  navigate(c, (word) => dashTo(delivery?.options.indexOf(word) ?? -1));
  function draw(g: G) {
    if (!art) {
      art = [0, 1, 2, 3, 4].map(sprite);
    }
    // The full span now shares one projection for terrain, hazards and touch.

    const view = axes(c).wide;
    g.fillStyle = "#0a0d2a"; g.fillRect(stage.l - 4, stage.t - 4, stage.r - stage.l + 8, 184 - stage.t); // behind the hearts and the words: always painted, or old pictures stay there
    const deep = scene(g, land, 0, { top: 178, scroll: -distance * 0.06 });
    if (!deep) {
      sky ??= galaxy(184 + level * 27);
      for (let left = stage.l; left < stage.r; left += 720) g.drawImage(sky, left, 0);
    }
    else { g.fillStyle = "#0a0d2a5c"; g.fillRect(stage.l, 178, stage.r - stage.l, stage.b - 178); }
    for (let i = 0; i < more(deep ? 26 : 73); i++) {
      const X = stage.r + 26 - ((i * 229 + t * (22 + (i % 6) * 20)) % (746 + extra())),
        Y = 251 + ((i * 433) % 619);
      line(g, X, Y, X + 3 + (i % 12), Y, "#b1e9ff88", 1.4);
    }
    // Basalt columns follow the same boundary function used by collisions.
    const from = Math.floor((distance + stage.l) / 34) * 34, till = distance + stage.r + 68;
    let solid = true;
    for (let sign = -1; sign <= 1 && solid; sign += 2) {
      const edge = sign === 1 ? Math.max(905, stage.b) : 178, rim = (wx: number) => centre(wx) + half(wx) * sign;
      g.save();
      g.beginPath();
      g.moveTo(from - distance, edge);
      for (let wx = from; wx <= till; wx += 17) g.lineTo(wx - distance, rim(wx));
      g.lineTo(till - distance, edge);
      g.closePath();
      g.clip();
      solid = floor(g, lining, stage.l, 178, stage.r - stage.l, edge - 178 || stage.b - 178, { size: 270, ox: -distance, mood: [3, 0, 0, 1, 4][band] });
      if (sign < 0) solid = floor(g, lining, stage.l, 178, stage.r - stage.l, 560, { size: 270, ox: -distance, mood: [3, 0, 0, 1, 4][band] });
      if (solid) for (let wx = from; wx <= till; wx += 17) { // a dark edge under the rim, then the lit rim itself
        line(g, wx - distance, rim(wx) + sign * 13, wx + 17 - distance, rim(wx + 17) + sign * 13, "#0a0c2466", 24);
        line(g, wx - distance, rim(wx), wx + 17 - distance, rim(wx + 17), ["#c99bff", "#9fe6ff", "#7fe9c8", "#ffb45e", "#a9b8ff"][band], 6);
      }
      g.restore();
    }
    for (let sign = -1; sign <= 1 && !solid; sign += 2) {
      for (let i = 0; i < 24 + Math.ceil(extra() / 34); i++) {
        const index = Math.floor((distance + stage.l) / 34) + i,
          X = index * 34 - distance,
          wx = index * 34;
        const Y = centre(wx) + half(wx) * sign,
          X2 = X + 34,
          Y2 = centre(wx + 34) + half(wx + 34) * sign;
        const edge = sign === 1 ? 905 : 178;
        g.fillStyle = ["#191b38", "#292448", "#171933", "#33224a"][((index % 4) + 4) % 4];
        g.beginPath();
        g.moveTo(X, edge);
        g.lineTo(X, Y);
        g.lineTo(X2 + 1, Y2);
        g.lineTo(X2 + 1, edge);
        g.fill();
        line(g, X, Y + sign * 13, X2, Y2 + sign * 13, "#433865", 22);
        line(g, X, Y, X2, Y2, sign > 0 ? "#61dfd7" : "#c688ff", 3);
        const cut = 37 + (index % 6) * 11;
        g.beginPath();
        g.moveTo(X, Y + sign * 20);
        g.lineTo(X2, Y2 + sign * 20);
        g.lineTo(X + 9, Y + sign * cut);
        g.closePath();
        g.fillStyle = index % 2 ? "#564a8859" : "#6957954f";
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
      if (X < stage.l - 72 || X > stage.r + 70) continue;
      g.save();
      g.translate(X, Y);
      g.scale(1 / view, 1);
      g.rotate(t * 2.1);
      const rolls = thing(g, "asteroid", 0, 0, 98);
      if (rolls) { ring(g, 0, 0, 54, "#ff7a4bb0"); g.restore(); continue; }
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
      const a = sector * SPAN + 1110 - distance,
        b = boiling(sector),
        side = sector % 2 ? -1 : 1;
      if (a > stage.l - 60 && a < stage.r + 20) {
        line(g, a, b, a, b + side * 148, "#ec5137", 54);
        line(g, a, b, a, b + side * 148, "#ffbb42", 24);
        if (!thing(g, "e-boom", a, b, 104 + 10 * Math.sin(t * 13))) {
          oval(g, a, b, 35, 36, "#ff9233");
          oval(g, a, b, 21, 22, "#ffefa8");
        }
        label(g, sector % 2 ? "↓" : "↑", clamp(a, 90, 630), b - side * 72, 41, "#ffdb72");
      }
    }
    for (const a of cells) {
      g.save();
      g.translate(a.x, 0);
      g.scale(1 / view, 1);
      g.translate(-a.x, 0);
      oval(g, a.x, a.y, 32, 32, "#ffae4044");
      ring(g, a.x, a.y, 27, "#ffbd4f");
      if (!thing(g, "e-pill", a.x, a.y, 46)) {
        slab(g, a.x - 11, a.y - 17, 22, 34, "#ff9031", 10);
        slab(g, a.x - 11, a.y - 17, 22, 17, "#fff5cd", 9);
      }
      g.restore();
    }
    for (const e of enemies) {
      if (thing(g, e.kind===2 ? "alien2a" : ["hoverer","wasp1","alien1a","robot2","jellyfish","crab","bat","alien3b","wasp1","alien1b"][level-1], e.x, e.y + Math.sin(t * 5 + e.origin) * 3, 78)) {
        if (e.flash > 0) thing(g, "e-boom", e.x, e.y, 60);
        continue;
      }
      g.save();
      g.translate(e.x, e.y);
      g.scale(1 / view, 1);
      g.rotate(Math.PI / 2);
      g.drawImage(art[1 + e.kind], -52, -52, 104, 104);
      if (e.flash > 0) oval(g, 0, 0, 23, 23, "#fff6beaa");
      g.restore();
    }

    if (distance === END && !victory) {
      const Y = bossY(),
        X = 607 + Math.max(0, 1 - cycle) * 275;
      g.save();
      g.translate(X, Y);
      g.scale(1 / view, 1);
      const beast = thing(g, guardian, 0, 0, core<=0 ? 184 : 242, {rot:0.12*Math.sin(3*t)});
      if (level>=5 && core>0) for(let i=0;i<level-2;i++) {
        const a = i*Math.PI*2/(level-2)+cycle;
        thing(g,"asteroid",115*Math.cos(a),115*Math.sin(a),34+12*core/coreMax);
      }
      g.rotate(Math.PI / 2);
      if (!beast) g.drawImage(art[4], -145, -145, 290, 290);
      g.restore();
      if (sight>0 && !delivery) {
        line(g,x+42,ty,X-65,ty,"#91f9ff80",3);
        ring(g,X-22,ty,34,"#91f9ff",4);
      }
      if (core<=0) {
        ring(g,X,Y,94+10*Math.sin(5*t),"#fff6cb",6);
      } else {
      if (exposed() || !thing(g, "robotguard", X - 22, Y, 112)) oval(g, X - 22, Y, 43, 43, flash > 0 ? "white" : exposed() ? "#ffc94b" : "#331e4f");
      ring(g, X - 22, Y, 43, exposed() ? "#fff6cb" : "#ee5285");
      if (!exposed()) for (let j = -2; j <= 2; j++) line(g, X - 68, Y + j * 17, X + 16, Y + j * 17, "#9f87c6", 11);
      if (!locked) thing(g,"e-warn",502,Y,44);
      }
      slab(g, 132, 259, 456, 16, "#261e49");
      slab(g, 132, 259, (456 * core) / coreMax, 16, "#ff6477");
    }
    const ink = ["", "", "#49ebff", "#c997ff", "#ffc44b"][tier];
    if (wrong > 0) ring(g, x, y, 63 + 9 * Math.sin(t * 9), "#ff765d", Math.min(1, wrong));
    for (const b of bolts) {
      if (b.ring) ring(g, b.x, b.y, 24, "#ffca84");
      if (b.echo && b.dy === 0) line(g, b.x - 22, b.y, b.x, b.y, "#ffdc73", 16);
      if (b.wall) oval(g, b.x, b.y, 17, 7, "#ffac32");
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
        line(g, tailX, tailY, b.x, b.y, (ink || "#19caff") + "52", boost > 0 ? 21 : 13);
        line(g, tailX, tailY, b.x, b.y, ink || "#19caff", 9);
        line(g, tailX, tailY, b.x, b.y, "#faffff", 4);
      }
    }
    if ((trailFire > 0 || targetLane >= 0) && respawn <= 0) {
      g.save();
      for (let j = 3; j >= 1; j--) {
        const past = trail[(tail + 90 - j * 7) % 90];
        g.save();
        g.translate(past.x - 14 * j, past.y - 10 * j);
        g.scale(1 / view, 1);
        g.globalAlpha = (4 - j) * 0.19;
        const ghost = thing(g, "shipside", 0, 0, 118, { wide: true, rot: roll });
        g.rotate(Math.PI / 2 + roll);
        if (!ghost) g.drawImage(art[0], -51, -51, 102, 102);
        g.restore();
      }
      g.restore();
    }
    if (respawn <= 0) {
      for (let k = 1; k <= (wingTime > 0 ? 2 : escort); k++) {
        const p = trail[(tail + 90 - k * 19) % 90],
          X = p.x - 18 * k,
          Y = p.y + k * 27 * (k === 1 ? 1 : -1);
        if (thing(g, "shieldball", X, Y, 38)) continue;
        oval(g, X, Y, 13, 13, "#ff9b38");
        oval(g, X, Y, 7, 7, "#fff7bb");
      }
      g.save();
      g.translate(x, y);
      g.scale(1 / view, 1);
      g.rotate(Math.PI / 2 + roll);
      const craft = thing(g, "shipside", 0, 0, 1);
      if (tier > 1 && !craft)
        for (const side of [-1, 1]) {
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
          line(g, reach - 6, 23, reach - 6, boost > 0 ? 83 + 12 * Math.sin(t * 39) : 46, ink + "88", 12);
          line(g, reach - 6, 23, reach - 6, boost > 0 ? 67 : 42, "white", 4);
          if (tier >= 3) line(g, reach - 20, -13, reach - 20, 21, "white", 5);
          g.restore();
        }
      if (craft) {
        // the painted ship flies to the right; every step of its armament is a brighter flame and one more light on the wing
        g.rotate(-Math.PI / 2);
        for (let k = 0; k < tier; k++) line(g, -46, (k - (tier - 1) / 2) * 13, -64 - (boost > 0 ? 46 : 12) - 7 * Math.sin(t * 40 + k), (k - (tier - 1) / 2) * 13, (ink || "#52eeff") + "cc", 9);
        thing(g, "shipside", 0, 0, 124, { wide: true });
        g.rotate(Math.PI / 2);
      } else {
        oval(g, 0, 39, 8, 13 + Math.sin(t * 48) * 5, "#52eeff");
        g.drawImage(art[0], -55, -55, 110, 110);
      }
      if (immune > 0 || barrier) ring(g, 0, 0, 48, barrier ? "#61f8d7" : "#f8ffffaa");
      g.restore();
    }
    if (delivery) {
      for (let i = 0; i < delivery.options.length; i++) {
        const p = couriers[i],
          hint = +(showRoute(c, delivery) && delivery.options[i] === delivery.target);
        if (targetLane<0 && i===aligned()) {
          line(g,x+22,y,p.x-68,p.y,"#9effff66",4);
          thing(g,"e-rocket",p.x-89,p.y,38,{rot:0.76});
        }
        if (i === targetLane) {
          line(g, x, y, p.x, p.y, "#ffd63e77", 32);
          line(g, x, y, p.x, p.y, "#fff9ab", 7);
          ring(g, p.x, p.y, 78 + 7 * Math.sin(t * 26), "#ffe596");
        }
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
        g.restore();
        if (deflect > 0) ring(g, p.x, p.y, 74 - 65 * deflect, "#acffff", deflect * 21);
        ring(g, p.x, p.y, 55, hint ? "#ffcd57" : "#43e9d3");
        ring(g, p.x, p.y, 62 + 5 * Math.sin(6 * t), "#8bfff0aa", 0.75);
        c.item(g, delivery.options[i], delivery.mode, p.x, p.y, 96, { hl: hint, box: 114 });
      }
    }
    slab(g, 0, 171, 720, 69, "#0b0e26");
    label(g, distance >= END ? "◈" : "◆ " + (checkpoint / SPAN + 1) + "/" + sections, 102, 201, 25, "#a3ecff");
    slab(g, 197, 198, 310, 8, "#434461");
    slab(g, 197, 198, Math.max(3, (310 * distance) / END), 8, "#4de2d9");
    for (let i = 0; i < 3; i++) slab(g, 560 + i * 38, 193, 31, 17, i <= armor ? "#68e5ff" : "#3d3457");
    if (tier > 1) {
      label(g, "×" + Math.max(tier, spread ? 3 : 1), 524, 202, 24, ink);
      if (boost > 0) slab(g, 197, 218, (310 * boost) / 5.8, 10, ink, 5);
    }
    if (!delivery && (recovery > 0 || slow > 0))
      label(g, recovery > 0 ? "↺ " + saved + " · " + recovery.toFixed(1) : T.slotSlow, 350, 277, 29, "#ffdb72");
    if (bank && !delivery) {
      glass(g, 275, 790, 170, 77, "#0f214bf0", 24);
      label(g, gear[bank - 1] + "  " + slots[bank - 1], 360, 827, 27, "#ffeeba", 152);
    }
    if (respawn > 0 || victory) label(g, victory ? "★ ★ ★" : "↶", 360, 442, 46);
  }
  function pilot() {
    if (respawn > 0 || victory) return;
    let Y = centre(distance + 178);
    if (distance >= END) {
      Y = bossY() + Math.cos(cycle * 0.96) * 58;
    } else {
      for (let n = 0; n < sections; n++)
        if (Math.abs(gateX(n) - (distance + 148)) < 127)
          Y = centre(gateX(n)) + (gateY(n) > centre(gateX(n)) ? -106 : 106);
      const cell = cells.find((a) => a.x > 105 && a.x < 350);
      if (cell && Math.abs(cell.y - Y) < 75) Y = cell.y;
    }
    for (const b of bolts)
      if (b.bad && b.x > x && b.x < x + 106 && Math.abs(b.y - Y) < 41) Y += Y < centre(distance + x) ? 72 : -72;
    if (delivery) {
      if (approach > 2.2) {dashTo(delivery.options.indexOf(delivery.target));return;}
    }
    // Go around a ship that is about to be rammed. Wait for it to pass before lining up a courier.
    const threat = enemies.find((e) => e.hp > 0 && e.x > x - 45 && e.x < x + 210 && Math.abs(e.y - Y) < 66);
    if (threat) {
      const mid = centre(distance + x),
        room = half(distance + x) - 34,
        up = threat.y - 74,
        low = threat.y + 74;
      Y = low > mid + room || (up > mid - room && Math.abs(up - y) < Math.abs(low - y)) ? up : low;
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
    destroy: remove,
    dir(d: string) {
      if(targetLane>=0)return;
      control=0.22;
      steer(tx + (d === "right" ? 18 : d === "left" ? -18 : 0), ty + (d === "up" ? -18 : d === "down" ? 18 : 0));
    },
    update: tick,
    draw,
    solve: pilot,
    down(p: Pt) {
      if(targetLane>=0)return;
      control=0.22;
      if (distance === END && !delivery && p.x>490 && Math.abs(p.y-bossY())<151) {
        // Aim at the crossing, since the reactor travels farther than its
        // own radius while a volley is in flight. Still dodge the return fire.
        sight = 0.45;
        steer(150,bossY((549-x-26)/735+0.12));
        return;
      }
      if (!delivery && bank && p.y >= 785 && p.y <= 875 && Math.abs(p.x - 360) < 90) {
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
    act() {
      if(delivery) dashTo(aligned());
      else if(bank) equip();
      else {heat=0;trailFire=Math.max(trailFire,0.35);cue("servo",x);}
    },
    dbg: () => ({
      x,
      tx,
      ty,
      approach,
      end: END,
      centre: centre(distance + 150),
      gate: Math.floor(distance / SPAN) < sections ? gateX(Math.floor(distance / SPAN)) - distance : -1,
      gateY: gateY(Math.floor(distance / SPAN)),
      bossY: bossY(),
      bolts,
      y,
      checkpoint,
      beam,
      velocity,
      missile,
      recovery,
      locked,
      ringKills,
      cracks,
      called,
      distance,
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
