import { across, more, stage } from "../stage";
import { art, fill, floor } from "./paint";
import { effect } from "./coach";
import { onSurge } from "./surge";
import { padStart } from "./padStart";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Dir, Round } from "../engine";
import { clamp, rowCard } from "../draw";
import { oval, ring, slab, line, retain, type G } from "./field";
export const zona: GameDef = {
  id: "zona",
  mechanic: "air-and-ground",
  theme: "water",
  icon: "🛩️",
  name: { es: "Zona celeste", en: "Azure Zone" },
  goal: 8,
  howto: {
    es: "Alinea la mira. Desactiva la torre indicada para evitar refuerzos.",
    en: "Listen. Tap the tower with that picture, or line up under it and press ◎.",
  },
  make: (c) => padStart(c, "zona", delta(c, true)),
};
type Relay = { x: number; m: number; off: boolean; verdict?: "✓" | "✕"; shot: number };
type Flyer = Pt & { vx: number; vy: number; hard: boolean; phase: number };
const length = 2400;
// Bank, channel, landmarks, blockade, channel radius and bend.
const routes = [
  ["meadow","river","treetop","housetop","tank",58,162],
  ["desert","earth","cactus","redrock","cannon",86,90],
  ["snow","water","snowpine","icerock","hoverer",45,200],
  ["clouds","sunset","balloons","hangglider","beeplane",116,70],
  ["water","river","warship","boulder","warship",135,36],
  ["roof","brick","housetop","treetop","robotguard",65,52],
  ["cave","lava","crystal","redrock","robot2",78,150],
  ["metal","asphalt","tank","cannon","mothship1",120,0],
  ["lava","earth","deadtree","boulder","bossalien",50,175],
  ["night","clouds","alien2a","crystal","alien3a",98,118],
] as const;
// Each route shifts the relay lanes independently of the scrolling river.
const paths = [
  [0, 0, 0],
  [28, -16, 8],
  [-18, 24, -12],
  [12, 32, -28],
  [35, 0, -35],
  [-24, -32, 24],
  [30, 20, 18],
  [-20, 32, 16],
  [28, -28, -30],
  [-24, -8, 32],
];
function say(g: G, t: string, x: number, y: number, size = 24, col = "#effff9") {
  g.font = "900 " + size + "px system-ui";
  g.fillStyle = col;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
function ship(g: G, x: number, y: number, color: string, dir = 1) {
  g.save();
  g.translate(x, y);
  g.scale(1, dir);
  for (let i = -1; i <= 1; i += 2) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(i * 4, -33);
    g.lineTo(i * 45, 20);
    g.lineTo(i * 11, 13);
    g.lineTo(i * 18, 31);
    g.lineTo(0, 24);
    g.fill();
    line(g, i * 25, 5, i * 25, 18, "#f9ee8c", 6);
  }
  oval(g, 0, 0, 12, 39, "#ebf6ff");
  oval(g, 0, -8, 8, 16, "#23426a");
  line(g, 0, 34, 0, 47, "#78f8ff", 7);
  g.restore();
}
export function delta(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    speed = 132;
  const [land, water, first, second, flagship, radius, bend] = routes[level - 1];
  const split = level === 2 || level === 4 || level >= 8;
  const wedge = level === 3 || level === 4 || level >= 6;
  let called = false, releasing = false, freeze = 0, kick = 0, repair = 0;
  const heard = new Map<string, number>();
  function cue(name: Parameters<GameCtx["sfx"]>[0], x: number, vol = 0.45) {
    const now = performance.now();
    if (now - (heard.get(name) ?? -Infinity) < 135) return;
    heard.set(name, now);
    c.sfx(name, { vol, pan: clamp((x - 360) / 400, -1, 1) });
  }
  const plane = { x: 360, y: 777 },
    dest = { x: 360, y: 777 };
  const relays: Relay[] = [],
    drones: Flyer[] = [],
    pulses: Pt[] = [],
    sparks: Flyer[] = [],
    ruins: Relay[] = [];
  let scroll = 0,
    time = 0,
    sector = 0,
    cool = 0,
    shoot = 0,
    shield = 1,
    blink = 0,
    away = 0,
    pass = 0,
    cleared = 0,
    score = 0,
    missed = 0,
    wave = 0,
    flash = 0,
    hx = 0,
    hy = 0,
    hidden = 0;
  const mapY = (m: number) => scroll - m + 180;
  const river = (m: number) => 360 + bend * Math.sin(m * 0.005 + sector) + bend * .56 * Math.sin(m * 0.002 + level);
  let signal: Round | undefined,
    askedAt = 0,
    nextSignal = 0,
    disrupt = 0;
  // The tower the player chose. One press (or a tap on the picture) commits: the ship lines up and the missile flies by itself.
  let lock: Relay | undefined,
    missile = 0;
  let guard = 0,
    cycle = 0,
    wings = 0,
    pending = false,
    hold = 0,
    bank = 0,
    salvo = 0,
    silent = false,
    bonus = false,
    clean = true,
    span = 0;
  const drift = () =>
    !signal && sector === 1 && Math.abs(plane.x - river(scroll - plane.y + 372)) < 65 ? 44 * Math.sin(scroll / 140) : 0;
  const quota = () => radio ? Math.ceil(((sector + 1) * c.goal) / 3) : 0;
  // Breaking the outer hull reveals one last live relay on the flagship.
  const approach = () => quota() - Number(sector === 2 && guard > 0);
  const armed = () => c.t - askedAt >= 1.2;
  let lastLane = -1,
    consecutive = 0;
  function scan() {
    const round = c.round(3, { speak: false });
    // A stationary aircraft cannot clear the sector. Keep the exact same
    // learning round, but move a third consecutive hit to another tower.
    const options = round.options.slice();
    if (!round.sides && consecutive >= 2 && options[lastLane] === round.target) {
      const alternate = (lastLane + 1 + Math.floor(Math.random() * 2)) % 3;
      [options[lastLane], options[alternate]] = [options[alternate], options[lastLane]];
    }
    signal = { ...round, options };
    // Dogfight, then question: nothing attacks while the player listens and looks.
    lock = undefined;
    missile = 0;
    drones.length = sparks.length = pulses.length = 0;
    pending = false;
    askedAt = c.t;
    flash = 0;
    c.setPrompt({ say: signal.target.es, es: signal.target.es });
    c.say(signal.target.es);
    const route = paths[(level - 1 + sector + cleared) % paths.length];
    relays.length = 0;
    for (let i = 0; i < 3; i++) {
      relays.push({ x: 142 + 218 * i + route[i], m: scroll - 128, off: false, shot: 2.1 + i * 0.32 });
    }
  }
  function code(a: Relay) {
    if (!signal) return;
    const ok = signal.options[relays.indexOf(a)] === signal.target;
    c.answer(ok, a.x, mapY(a.m), signal.target);
    c.fx.burst(a.x, mapY(a.m), ok ? "#7fffea" : "#ff5837", ok ? 39 + c.combo * 4 : 66);
    freeze = .06;
    kick = .24;
    if (ok) {
      const lane = relays.indexOf(a);
      consecutive = lane === lastLane ? consecutive + 1 : 1;
      lastLane = lane;
      cleared++;
      silent = true;
      score += 2;
      shield = 2;
      disrupt = 3.5;
      wings = Math.min(2, wings + 1);
      salvo = 2.8;
      if (++repair >= 3 && c.lives < ((c as GameCtx & { maxLives?: number }).maxLives ?? 3)) {
        repair = 0;
        c.lives++;
        cue("power", plane.x);
        effect(c, "guard", plane.x, plane.y);
      }
      if (c.progress >= c.goal) {
        dest.x = 360;
        cue("boombig", a.x, .8);
        for (const tower of relays) c.fx.burst(tower.x, mapY(tower.m), "#ffe471", 40);
      }
    } else {
      repair = 0;
      shield = 0;
      wings = 0;
      salvo = 0;
      disrupt = -1.9;
    }
    c.setPrompt({ say: "" });
    // Keep the answer legible through the blast. Neutral towers never get a checkmark.
    for (const tower of relays) {
      tower.off = true;
      if (signal.options[relays.indexOf(tower)] === signal.target) tower.verdict = "✓";
      else if (tower === a) tower.verdict = "✕";
    }
    blink = Math.max(blink, 1.2);
    signal = undefined;
    lock = undefined;
    if (c.progress < approach()) {
      nextSignal = c.t + 3.2;
      group(1.6);
    } else nextSignal = c.t + 1;
  }
  // A fire press can straddle the change from free flight to a call.
  // While the sight charges, let the first actual tower tap replace that
  // provisional aim. Never redirect a chosen tower or a shot in flight.
  let queuedFire = false;
  function commit(a: Relay, direct = false) {
    if (a.off || (lock && !(direct && queuedFire && !armed()))) return;
    queuedFire = !direct && !armed();
    lock = a;
    cue("tick", a.x);
  }
  function reset() {
    scroll = 0;
    guard = sector + 1 + Number(level >= 7 && sector === 2);
    cycle = span = missile = cool = 0;
    lock = undefined;
    called = releasing = false;
    pending = silent = bonus = false;
    salvo = hold = bank = 0;
    clean = true;
    nextSignal = c.t;
    signal = undefined;
    away = 0;
    pass = 0;
    wave = 0;
    shield = 1;
    blink = 2;
    cleared = 0;
    plane.x = dest.x = 360;
    plane.y = dest.y = 777;
    relays.length = drones.length = pulses.length = sparks.length = ruins.length = 0;
    for (let i = 0; i < 4; i++) {
      const t = 340 + i * 464;
      ruins.push({ x: river(t), m: t, off: false, shot: 0 });
    }
  }
  reset();
  function steer(p: Pt) {
    dest.x = clamp(p.x, 45, 675);
    dest.y = signal ? 777 : guard && scroll > 1930 ? 602 : clamp(p.y, 441, 927);
  }
  function nearest(x: number) {
    return relays.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  }
  function mark() {
    if (away || pass || c.over) return;
    if (signal) {
      commit(nearest(dest.x));
      return;
    }
    if (guard && scroll > 1930) {
      pending = true;
      dest.x = 360;
      dest.y = 602;
      if (cycle < 1.2 || cool > 0 || Math.abs(plane.x - 360) > 45 || Math.abs(plane.y - 602) > 40) return;
      pending = false;
    }
    if (cool > 0) {
      pending = true;
      return;
    }
    pending = false;
    cool = 0.52;
    flash = 0.35;
    hx = plane.x + drift();
    hy = plane.y - 192;
    cue("pop", hx, 0.65);
    // The reticle detonates a short-range shock wave between bridges.
    if (!guard || scroll <= 1930) {
      for (const a of drones)
        if (Math.hypot(a.x - hx, a.y - hy) < 138) {
          score++;
          c.fx.burst(a.x, a.y, "#ff943d", 25);
          a.y = 1500;
        }
    }
    if (guard && scroll > 1930 && cycle >= 1.2 && Math.hypot(hx - 360, hy - 410) < 86) {
      guard--;
      cycle = 0;
      freeze = .065;
      kick = .34;
      blink = 1;
      cue(guard ? "anvil" : "boombig", 360, 0.7);
      c.fx.burst(360, 410, "#ffe58d", guard ? 32 : 72);
      if (!guard) {
        cue("coins", 360);
        salvo = 3.6;
        nextSignal = c.t + .85;
        drones.length = sparks.length = 0;
        c.extraCoins += wings;
        for (let j = -1; j <= 1; j++) c.fx.burst(360 + j * 135, 410 + Math.abs(j) * 32, "#ff6739", 32);
      }
    }
    for (const a of ruins)
      if (!a.off && Math.hypot(a.x - hx, mapY(a.m) - hy) < 53) {
        a.off = true;
        hidden++;
        cue("power", a.x);
        c.lives = Math.min((c as GameCtx & { maxLives?: number }).maxLives ?? 3, c.lives + 1);
        c.extraCoins++;
        shield = 1;
        c.fx.burst(a.x, mapY(a.m), "#b9fffa", 16);
      }
  }
  // Bullets are absorbed by the shield ring. Ramming a plane or a pillar costs a heart at once.
  function hit(ram = false) {
    if ((level === 1 && c.t < 5) || away || pass || signal || blink > 0 || c.over) return;
    clean = false;
    freeze = .06;
    kick = .28;
    blink = 1.5;
    if (shield && (!ram || salvo > 0)) {
      shield--;
      effect(c, "guard", plane.x, plane.y);
      cue("glass", plane.x);
      c.fx.burst(plane.x, plane.y, "#91fff7", 13);
      return;
    }
    c.hurt(plane.x, plane.y);
    away = 0.85;
  }
  function group(rush = 1) {
    const dir = wave % 2 ? 1 : -1,
      n = 3 + Number(level >= 5) + Number(level >= 9);
    for (let j = 0; j < n; j++)
      drones.push({
        x: level === 5 ? 125 + 155 * j : level >= 7 && wave % 2 ? 90 + j * 133 : 360 - dir * (232 - j * 84),
        y: wedge ? 170 - 75 * Math.abs(j - Math.floor(n / 2)) : 144 - j * 58,
        vx: split && j % 2 ? -dir * 88 : dir * (40 + sector * 10),
        vy: (132 + sector * 20) * rush,
        hard: level >= 3 && j === 0 && wave % 3 === 1,
        phase: j * 1.1 + wave,
      });
    cue("jet", 360 - dir * 232);
    wave++;
  }
  function tick(dt: number) {
    if (c.over) return;
    if (freeze > 0) { freeze -= dt; return; }
    kick = Math.max(0, kick - dt);
    dt *= c.speed;
    time += dt;
    cool -= dt;
    shoot -= dt;
    blink -= dt;
    flash -= dt;
    salvo = Math.max(0, salvo - dt);
    if (pending && !away && !pass && cool <= 0 && !signal) mark();
    if (pass) {
      pass -= dt;
      if (pass <= 0) {
        pass = 0;
        sector++;
        if (sector === 3) c.finish(c.progress >= c.goal);
        else reset();
      }
      return;
    }
    if (away) {
      away -= dt;
      if (away <= 0) {
        away = 0;
        blink = 3;
        shield = 1;
        plane.x = dest.x = 360;
        plane.y = dest.y = 744;
        scroll = Math.max(0, scroll - 295);
        sparks.length = drones.length = 0;
      }
      return;
    }
    if (!c.cruising && !signal && c.progress < approach() && c.t >= nextSignal) {
      silent = false;
      scan();
    }
    if (guard && scroll > 1930) {
      cycle += dt;
      if (cycle === dt) {
        dest.y = 602;
        dest.x = 360;
      }
      if (!signal && level >= 5 && cycle >= 0.6 && cycle - dt < 0.6) {
        for (let j = -1; j <= 1; j += 2)
          sparks.push({ x: 360 + j * 78, y: 410, vx: j * 55, vy: 195, phase: 0, hard: false });
      }
      if (cycle >= 1.2 && !called && radio) {
        called = true;
        c.say(T.nowBomb);
      }
      if (cycle > 4.2) {
        cycle = 0;
        hit();
      }
    } else if (signal) {
      // Keep the bridge moving toward the reticle, then hold indefinitely.
      const travel = Math.min(dt * speed, Math.max(0, 585 - mapY(relays[0].m)));
      const advance = Math.min(travel, Math.max(0, 1880 - scroll));
      scroll += advance;
      for (const tower of relays) tower.m -= travel - advance;
    } else if (c.progress >= approach()) scroll += dt * speed;
    else scroll = Math.max(scroll, Math.min(1880, scroll + dt * speed));
    if (signal && lock) {
      dest.x = clamp(lock.x - drift(), 45, 675);
      if (missile) {
        missile += dt * 4;
        if (missile >= 1) {
          hx = lock.x;
          hy = mapY(lock.m);
          flash = 0.35;
          missile = 0;
          code(lock);
        }
      } else if (armed() && Math.abs(plane.x - clamp(lock.x - drift(), span + 42, 678 - span)) < 24) {
        missile = 0.01;
        cue("swoop", lock.x);
      }
    }
    span = sector === 2 ? clamp(Math.min((scroll - 450) / 3, (1600 - scroll) / 3), 0, 72) : 0;
    for (const a of ruins)
      if (!a.off && !a.shot && Math.abs(a.x - plane.x) < 125 && Math.abs(mapY(a.m) - plane.y + 192) < 132) {
        a.shot = 1;
      }
    const wall = mapY(740);
    if (!signal && Math.abs(wall - plane.y) < 40 && c.t >= nextSignal - .9) {
      if (Math.abs(plane.x - 360) < 109 && !bonus) {
        bonus = true;
        cue("coin", plane.x);
        score += 5;
        c.extraCoins++;
      } else if (level >= 3 && Math.abs(Math.abs(plane.x - 360) - 192) < 57) hit(true);
    }
    disrupt = Math.sign(disrupt) * Math.max(0, Math.abs(disrupt) - dt);

    if (scroll > length) {
      if (c.progress >= quota() && Math.abs(plane.x - 360) < 126) {
        if (clean) c.extraCoins += 2;
        pass = 1.6;
        cue("levelup", plane.x);
      } else {
        missed++;
        c.hurt(plane.x, plane.y);
        if (!c.over) reset();
      }
      return;
    }
    const dx = Number(c.held("right")) - Number(c.held("left")),
      dy = Number(c.held("down")) - Number(c.held("up"));
    hold = dx ? hold + dt : 0;
    if (dx && !lock && !signal && hold > 0.17) dest.x = clamp(plane.x + dx * 116, 45, 675);
    // Missing the flagship relay brings another wave. Keep steering free
    // until the relay is clear and the plane can line up for the exit.
    if (scroll > 1930 && ((pending && guard) || (!guard && !signal && c.progress >= quota()))) dest.x = 360;
    bank += (clamp((dest.x - plane.x) / 170, -1, 1) - bank) * Math.min(1, dt * 11);
    if (signal) dest.y = 777;
    else if (guard && scroll > 1930) dest.y = 602;
    else if (dy) dest.y = clamp(plane.y + dy * 67, 441, 927);
    plane.x += clamp(dest.x - plane.x, -dt * 575, dt * 575);
    // In the canyon a relay can sit just outside the safe flight corridor.
    // Line up at the reachable edge and let the guided missile cover the difference.
    plane.x = clamp(plane.x, span + 42, 678 - span);
    plane.y += clamp(dest.y - plane.y, -dt * 575, dt * 575);
    // Shielded blockade cores only respond to a bomb. Stop the gun stream
    // on approach so it cannot appear to fire straight through the core.
    if (signal || scroll > 1930) pulses.length = 0;
    else if (shoot <= 0) {
      cue(salvo ? "zapbig" : "zap", plane.x, 0.3);
      pulses.push({ x: plane.x, y: plane.y - 36 });
      for (let i = 0; i < wings; i++) pulses.push({ x: wingX(i), y: plane.y - 12 });
      shoot = salvo > 0 ? 0.106 : 0.17;
    }
    if (!signal && c.progress >= approach() && scroll > 72 + wave * 457 && scroll < 1910) group();
    for (const b of pulses) {
      b.y -= dt * 650;
      for (const a of drones)
        if (Math.abs(a.y - b.y) < 33 && Math.abs(a.x - b.x) < 33) {
          b.y = 0;
          if (!a.hard || salvo > 0) {
            score++;
            cue(a.hard ? "boombig" : "boom", a.x, 0.55);
            c.fx.burst(a.x, a.y, "#ff924c", 21);
            a.y = 1600;
          } else cue("metal", a.x);
          break;
        }
    }
    retain(pulses, (b) => b.y > 195);
    for (const a of drones) {
      // Convoys follow the channel, rooftop raiders reverse, orbital fighters spiral.
      if (level === 5) a.x += dt * 68 * Math.cos(time * 1.6 + wave);
      else if (level === 6) a.x += dt * a.vx * (a.y < 395 ? 1.8 : -2.2);
      else if (level === 10) a.x += dt * 235 * Math.cos(time * 2.7 + a.phase);
      else a.x += dt * (a.vx + (level === 1 ? 0 : 85) * Math.sin(time * 2.4 + a.phase));
      a.y += dt * a.vy;
      if (level >= 7 && a.y >= 310 && a.y - dt * a.vy < 310) {
        cue("whip", a.x, 0.35);
        sparks.push({ x: a.x, y: a.y, vx: (plane.x - a.x) * (level >= 9 ? .29 : 0), vy: 206, phase: 0, hard: false });
      }
      if (Math.hypot(plane.x - a.x, plane.y - a.y) < 51) {
        hit(true);
        a.y = 1500;
      }
    }
    retain(drones, (a) => a.y < 1050);
    for (const a of relays) {
      const y = mapY(a.m);
      if (!silent && !signal && !a.off && y > 227 && y < 742 && (a.shot -= dt) < 0) {
        const r = Math.atan2(plane.y - y, plane.x - a.x);
        sparks.push({ x: a.x, y, vx: Math.cos(r) * 179, vy: Math.sin(r) * 179, hard: false, phase: 0 });
        a.shot = 2.8;
      }
    }
    for (const s of sparks) {
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      if (Math.hypot(s.x - plane.x, s.y - plane.y) < 33) {
        s.y = 1200;
        hit();
      }
    }
    retain(sparks, (a) => a.y < 1030 && a.y > 176);
  }
  function pilot() {
    if (pass || away) return;
    let tx = 360,
      ty = 601;
    if (signal) {
      const tower = relays[signal.options.indexOf(signal.target)];
      tx = tower.x - drift();
      ty = 777;
      if (armed() && Math.hypot(tower.x - plane.x - drift(), mapY(tower.m) - plane.y + 192) < 56) mark();
    }
    if (guard && scroll > 1930) {
      steer({ x: 360, y: 601 });
      if (cycle >= 1.2) mark();
      return;
    }
    if (scroll > 2090) tx = 360;
    for (const a of [...sparks, ...drones]) {
      if (!a.hard && drones.includes(a)) continue;
      if (Math.abs(plane.y - a.y) < 136 && Math.abs(plane.x - a.x) < 87 && scroll < 2170) {
        tx = plane.x + (plane.x > 360 ? -142 : 142);
        ty = 740;
        break;
      }
    }
    steer({ x: tx, y: ty });
  }
  const terrain = [
    "#467958",
    "#756038",
    "#3a647b",
    "#724f72",
    "#815234",
    "#42665c",
    "#494676",
    "#41526d",
    "#733b46",
    "#263151",
  ];
  function wingX(i: number) {
    return clamp(plane.x + (i === 0 ? -1 : 1) * (80 + 9 * Math.cos(time * 4)) + bank * 25, 24, 696);
  }
  function draw(g: G) {
    g.save();
    if (kick > 0 && !signal) g.translate(kick * 16 * Math.sin(time * 69), kick * 13 * Math.cos(time * 61));
    g.fillStyle = terrain[(level - 1 + sector * 3) % terrain.length];
    g.fillRect(0, -200, 720, 1700);
    const painted = floor(g, land, stage.l - 20, stage.t - 20, stage.r - stage.l + 40, stage.b - stage.t + 40, { size: 360, oy: -scroll });
    for (let i = 0; !painted && i < more(160); i++) {
      const x = across(i * 227),
        y = (i * 101 + scroll) % 1400;
      oval(g, x, y, 18 + (i % 23), 23 + (i % 13), "#102e4233");
      oval(g, x - 3, y - 8, 15 + (i % 22), 18 + (i % 15), "#b0d56329");
    }
    for (let i = 0; i < 2; i++) {
      g.beginPath();
      for (let y = 100; y <= 1400; y += 16) g.lineTo(river(scroll - y + 180), y);
      g.strokeStyle = i ? "#218496" : ["#e4c984", "#c99a5c", "#ffffff", "#e8b47a", "#8f93b8"][Math.min(4, level - 1)];
      g.lineWidth = i ? radius * 2 : radius * 2 + 22;
      g.stroke();
    }
    if (painted) {
      g.save(); g.beginPath();
      for (let y = 100; y <= 1400; y += 16) g.lineTo(river(scroll - y + 180) - radius, y);
      for (let y = 1396; y >= 100; y -= 16) g.lineTo(river(scroll - y + 180) + radius, y);
      g.closePath(); g.clip();
      floor(g, water, stage.l - 20, 100, stage.r - stage.l + 40, stage.b - 80, { size: 300, oy: -scroll * 1.12 });
      g.restore();
      for (let i = 0; i < more(26); i++) {
        const x = across(i * 227), y = ((i * 211 + scroll) % 1400) - 130;
        if (Math.abs(x - river(scroll - y + 180)) > radius + 58) {
          const thing = i % 3 ? first : second;
          art(g, thing, x, y, i % 3 ? 108 : 128, { rot: thing === "treetop" || thing === "boulder" ? i : 0 });
        }
      }
    }
    for (const a of ruins) {
      const y = mapY(a.m);
      if (signal || (guard && scroll > 1930) || y < 260 || y > 860) continue;
      if (a.off) {
        say(g, "✓", a.x, y, 37);
        continue;
      }
      if (!a.shot || y < 150 || y > 1050) continue;
      ring(g, a.x, y, 38, "#aef2bb");
      line(g, a.x - 17, y, a.x + 17, y, "#abffae", 7);
      line(g, a.x, y - 17, a.x, y + 17, "#abffae", 7);
      for (let i = -1; i <= 1; i++) line(g, a.x + i * 21, y - 17, a.x + i * 21, y + 15, "#a5d9b577", 9);
    }
    // The bridge goes under every tower. Painting it per tower hid the central picture.
    for (const a of relays) line(g, river(a.m), mapY(a.m), a.x, mapY(a.m), "#c1af79", 32);
    if (span > 0) for (const x of [0, 720 - span]) slab(g, x, 220, span, 780, "#352d49");

    if (!guard && sector === 2 && scroll > 1930 && c.progress < c.goal)
      art(g, flagship, 360, mapY(relays[0].m), 415, { wide: true });
    if (guard && scroll > 1930) {
      const tint = cycle >= 1.2 ? "#6affd8" : "#ff9662", saucer = art(g, flagship, 360 + Math.cos(time * 4) * 8, 400, 270 + sector * 38, { wide: true });
      if (!saucer) for (const sign of [-1, 1]) {
        const x = 360 + sign * (105 + Math.cos(time * 4) * 20);
        slab(g, x - 49, 358, 98, 115, "#13162c", 22);
        slab(g, x - 37, 365, 74, 84, sector === 2 ? "#ad3862" : sector === 1 ? "#926052" : "#386d8f", 15);
        for (let k = 0; k < 3; k++) line(g, x - 23, 383 + k * 18, x + 23, 383 + k * 18, tint, 6);
        oval(g, x, 473, 19, 10 + Math.sin(time * 20) * 7, "#ffb639");
      }
      if (saucer) oval(g, 360, 410, 52, 52, "#282548cc"); else oval(g, 360, 410, 89, 79, "#282548");
      ring(g, 360, 410, 60, cycle >= 1.2 ? "#75ffae" : "#ff6c66");
      say(g, pending ? "◷" : cycle >= 1.2 ? "◎" : "×", 360, 410, 56, tint);
      for (let j = 0; j < guard; j++) slab(g, 360 - guard * 23 + j * 46, 309, 38, 17, tint, 6);
    }
    // The answer towers stand in the same lanes, so the pillars sink while a word is up.
    for (const x of signal ? [] : [168, 552]) {
      if (art(g, "boulder", x, mapY(740), 96, { rot: time * 2 })) continue;
      g.save();
      g.translate(x, mapY(740));
      g.rotate(time * 3);
      slab(g, -38, -38, 76, 76, "#0b1125");
      g.restore();
    }
    if (!signal && mapY(740) > 260)
      for (const d of [-1, 1]) line(g, 360, mapY(740) - 28, 360 + d * 30, mapY(740) + 5, "#8fffe7", 9);
    if (!signal && scroll > 1950) {
      const col = cleared >= 2 ? "#84ffdb" : "#ff9a76";
      g.fillStyle = "#14214a88";
      g.fillRect(235, 215, 250, 785);
      for (const x of [236, 484]) line(g, x, 215, x, 1000, col, 7);
      say(g, "↑", 360, 297, 30, col);
    }
    for (const b of pulses) {
      if (salvo) line(g, b.x, b.y, b.x, b.y + 39, "#ff8c2ca0", 16);
      line(g, b.x, b.y, b.x, b.y + 24, salvo ? "#ffffad" : "#baffec", 7);
    }
    for (const a of drones)
      if (a.hard) {
        if (art(g, "hoverer", a.x, a.y, 74)) continue;
        oval(g, a.x, a.y, 42, 25, "#293450");
        ring(g, a.x, a.y, 31, "#cfb8ff");
        line(g, a.x - 16, a.y, a.x + 16, a.y, "#fff", 7);
      } else if (!art(g, level === 5 ? "warship" : level >= 8 ? "alien1a" : "jetred", a.x, a.y, 92, { rot: level === 5 || level >= 8 ? 0 : Math.PI })) ship(g, a.x, a.y, "#f66657", -1);
    for (const a of sparks) {
      oval(g, a.x, a.y, 14, 14, "#ff7f3a");
      oval(g, a.x, a.y, 7, 7, "#fff7a5");
    }
    const centers = signal && relays.map(a => a.x);
    for (const a of relays) {
      const x = a.x,
        y = mapY(a.m);
      if (y < 135 || y > 1070) continue;
      if (!fill(g, a.off ? (a.verdict === "✓" ? "slab1" : a.verdict ? "blk6" : "slab3") : "slab2", x - 56, y - 56, 112, 112)) {
      slab(g, x - 54, y - 54, 108, 108, "#314252", 15);
      slab(
        g,
        x - 44,
        y - 44,
        88,
        88,
        a.off ? (a.verdict === "✓" ? "#24705f" : a.verdict ? "#ab2533" : "#314252") : "#cc7352",
        12,
      );
      }
      if (!a.off) {
        const angle = Math.atan2(plane.y - y, plane.x - x);
        line(g, x, y, x + Math.cos(angle) * 64, y + Math.sin(angle) * 64, "#ff815b", 9);
        oval(g, x, y, 28, 28, "#ffc76d");
        oval(g, x, y, 17, 17, "#6b3347");
        const i = relays.indexOf(a),
          w = signal?.options[i];
        if (signal && centers && w)
          c.item(g, w, w.emoji ? "w2p" : "w2e", x, y, 110, rowCard(centers, c.hintOn && signal.target === w));
        ring(g, x, y, 67, armed() ? "#88fff3" : "#ffcc6d", Math.min(1, (c.t - askedAt) / 1.2));
      } else if (a.verdict) say(g, a.verdict, x, y, 45);
    }
    if (signal && lock) {
      const t = missile,
        x = plane.x + drift() + (lock.x - plane.x - drift()) * t,
        y = plane.y - 40 + (mapY(lock.m) - plane.y + 40) * t;
      ring(g, lock.x, mapY(lock.m), 72, "#ffe763");
      if (t) {
        line(g, x, y, x, y + 46, "#ff9d3c", 16);
        oval(g, x, y, 13, 22, "#fff");
      }
    }
    if (flash > 0) {
      ring(g, hx, hy, 78 - flash * 162, "#fff08c");
      oval(g, hx, hy, 46, 46, "#ffd68055");
    }
    if (!away) {
      const x = plane.x + drift(),
        y = plane.y - 192;
      const ready = signal ? armed() && Math.abs(nearest(x).x - x) <= 72 : guard > 0 && scroll > 1930 && cycle >= 1.2;
      const col = ready ? "#ffe763" : "#f0ffff";
      if (!signal || Math.abs(mapY(relays[0].m) - y) > 124) {
        ring(g, x, y, 40, "#163141bb");
        ring(g, x, y, 36, col);
        for (const j of [-1, 1]) {
          line(g, x + j * 24, y, x + j * 51, y, col, 5);
          line(g, x, y + j * 24, x, y + j * 51, col, 5);
        }
      } else ring(g, nearest(x).x, mapY(relays[0].m), 72, col);
      fire ??= document.querySelector("#arcade-controls[data-game=zona] button[data-dir=up]");
      fire?.toggleAttribute("data-ready", ready && !lock);
      if (ready && !lock && signal) say(g, "◎", nearest(x).x, mapY(relays[0].m) + 95, 38, "#ffe763");
      for (let i = 0; i < wings; i++) {
        g.save();
        g.translate(wingX(i), plane.y + 39 + 6 * Math.sin(time * 6 + i));
        g.scale(0.7, 0.7);
        if (!art(g, "jetwhite", 0, 0, 104)) ship(g, 0, 0, "#fce262");
        g.restore();
      }
      if (shield || blink > 0) ring(g, plane.x, plane.y, 51, blink > 0 ? "#fff" : "#7fe6fb");
      g.save();
      g.translate(plane.x, plane.y);
      g.rotate(bank * 0.38);
      oval(g, 0, 43, 10, 17 + 7 * Math.sin(time * 25), salvo ? "#ffe16a" : "#47d9ff");
      if (!art(g, "jetblue", 0, 0, 122)) ship(g, 0, 0, "#44daeb");
      g.restore();
    }
    g.restore();
    slab(g, 0, 160, 720, 62, "#142740", 0);
    say(g, "◆ " + (sector + 1) + " / 3", 91, 191);
    say(g, "▣ " + c.progress + " / " + quota(), 281, 191, 26, c.progress >= quota() ? "#75ffe1" : "#ffe68a");
    slab(g, 393, 183, 287, 15, "#475679");
    slab(g, 393, 183, (287 * scroll) / length, 15, "#78ffdf");

    if (pass || away) {
      if (pass) {
        for (let j = -1; j <= 1; j += 2) {
          for (let i = 0; i < 7; i++) {
            const y = 255 + i * 109 + 80 * Math.sin(pass * 4);
            line(g, 360 + j * 180, y, 360 + j * 212, y + 38, "#afffeb", 10);
          }
        }
      }
      say(g, pass ? "✓" : "↻", 360, 455, 78, "#ffed86");
    }
  }
  // The real thumb button lights up when a press will launch.
  let fire: Element | null = null;
  onSurge(c, () => {
    shield = 2;
    disrupt = 6;
    salvo = 6;
    blink = 3;
  });
  return {
    draw,
    update: tick,
    solve: pilot,
    move(p: Pt) {
      if (c.ptr.down && !lock) steer(p);
    },
    down(p: Pt) {
      releasing = !signal && !(guard && scroll > 1930);
      const a = signal && relays.find((r) => Math.abs(r.x - p.x) < 80 && Math.abs(mapY(r.m) - p.y) < 130);
      if (a) commit(a, true);
      else if (!signal && guard && scroll > 1930 && Math.abs(p.x - 360) < 180 && Math.abs(p.y - 410) < 130) mark();
      else if (!lock) steer(p);
    },
    cancel() { releasing = false; },
    up() {
      if (releasing && !signal && !(guard && scroll > 1930)) mark();
      releasing = false;
    },
    act: mark,
    replay() {
      if (signal) c.say(signal.target.es);
    },
    dir(d: Dir) {
      if (d === "up") {
        mark();
        return;
      }
      if (signal && !lock && (d === "left" || d === "right")) {
        const direction = d === "left" ? -1 : 1;
        const next = relays.filter((a) => (a.x - dest.x) * direction > 32);
        dest.x = (direction > 0 ? next[0] : next[next.length - 1])?.x ?? nearest(dest.x).x;
        return;
      }
      steer({
        x: dest.x + (d === "left" ? -116 : d === "right" ? 116 : 0),
        y: plane.y + (d === "down" ? 62 : 0),
      });
    },
    dbg: () => ({
      plane,
      dest,
      sector,
      scroll,
      relays,
      cleared,
      hidden,
      drones,
      score,
      missed,
      shield,
      away,
      ruins,
      signal,
      armed: armed(),
      drift: drift(),
      guard,
      cycle,
      pass,
    }),
  };
}
