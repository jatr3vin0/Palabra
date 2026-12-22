import { deltaLandscape, deltaRoute, routeNumber } from "./deltaRoutes";
import { onSurge } from "./surge";
import { onInterrupt } from "./interrupt";
import { guided } from "./coach";
import { thumbs } from "./thumbs";
import { mobile } from "./screen";
import { T } from "../spoken";
import type { GameCtx, GameDef, Pt, Dir, Round } from "../engine";
import { clamp } from "../draw";
import { oval, ring, slab, line, retain, type G } from "./field";
export const zona: GameDef = {
  id: "zona",
  mechanic: "air-and-ground",
  theme: "water",
  icon: "🛩️",
  name: { es: "Zona celeste", en: "Azure Zone" },
  goal: 3,
  howto: {
    es: "Alinea la mira. Desactiva la torre indicada para evitar refuerzos.",
    en: "Align the sight. Disable the named tower to stop reinforcements.",
  },
  make: (c) => guided(c, "zona", () => thumbs(c, "zona", delta(c, true))),
};
type Relay = { x: number; m: number; off: boolean; shot: number };
type Flyer = Pt & { vx: number; vy: number; hard: boolean; phase: number };
const length = 2400;
function say(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 24,
  col = "#effff9",
) {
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
  const route = deltaRoute(level), routeId = routeNumber(level), scenery = deltaLandscape(level), touch = mobile();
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
  const river = (m: number) =>
    360 + route.channel[0] * Math.sin(m * route.channel[2] + sector) +
    route.channel[1] * Math.sin(m * .0019 + level * 1.7);
  const gap = () => 360 + route.gap[0] + route.gap[1] * Math.sin(time * (1.05 + routeId * .065) + sector);
  const bombRadius = () => bonus && (routeId === 1 || routeId === 6 || routeId === 9) ? 91 : 72;
  const orderTiles: HTMLCanvasElement[] = [];
  let painted: Round | undefined, paintedHint = false;
  let signal: Round | undefined,
    pair = 0,
    cancel = false,
    skipped = 0,
    disrupt = 0;
  const labels = [T.bridgeD, T.towerD, T.tankExc, T.domeD];
  let guard = 0,
    cycle = 0,
    escort = false,
    silent = false,
    bonus = false,
    clean = true,
    precision = 0,
    span = 0;
  let rewind = 0,
    wing = -1,
    call = 0,
    canyon = 0,
    firing = false,
    steering = false,
    streak = 0;
  const orderGoal = () => sector + 1 + Math.min(sector + 1, c.goal - 3);
  const priority = () => (sector + level - 1) % 4;
  // The second formation repeats the first pair's types for the wingman.
  const type = (i: number) => (priority() + (i % 2) * (1 + (level % 3))) % 4;
  function retryOrder(wrong: boolean) {
    rewind = 1.2;
    clean = false;
    if (wrong) {
      shield = 0;
      disrupt = -1.9;
      signal = undefined;
    }
    c.fx.burst(plane.x, plane.y, "#ff735e", 26);
    sparks.length = drones.length = 0;
  }
  const drift = () =>
    sector === 1 && !(bonus && (routeId === 3 || routeId === 7)) &&
      Math.abs(plane.x - river(scroll - plane.y + 372)) < 65
      ? (37 + routeId * 1.8) * Math.sin(scroll / 140)
      : 0;
  function scan(n: number) {
    pair = n;
    const goal = orderGoal() - (n === 0 && sector < c.goal - 3 ? 1 : 0);
    signal = radio && c.progress < goal ? c.round(2) : undefined;
  }
  function paintOrder(order: Round) {
    if (typeof document === "undefined" || (painted === order && paintedHint === c.hintOn)) return;
    painted = order;
    paintedHint = c.hintOn;
    for (let i = 0; i < order.options.length; i++) {
      let tile = orderTiles[i];
      if (!tile) {
        tile = document.createElement("canvas");
        tile.width = tile.height = 184;
        orderTiles[i] = tile;
      }
      const g = tile.getContext("2d");
      if (!g) continue;
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.clearRect(0, 0, 92, 92);
      const word = order.options[i];
      c.item(g, word, order.mode, 46, 46, 79, { hl: +(paintedHint && word === order.target) });
    }
  }
  function code(a: Relay) {
    if (!signal) return;
    const i = relays.indexOf(a) - pair;
    if (!signal.options[i]) return;
    const w = signal.target,
      ok = signal.options[i] === w;
    c.answer(ok, a.x, mapY(a.m), undefined, true);
    c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
    if (ok) {
      wing = type(relays.indexOf(a));
      cancel = true;
      silent = true;
      score += 2;
      shield = 2;
      disrupt = 3.5;
    } else {
      retryOrder(true);
    }
    signal = undefined;
  }
  function reset() {
    scroll = 0;
    rewind = canyon = streak = 0;
    call = 1.9;
    wing = -1;
    guard = sector === 2 ? 3 : 0;
    cycle = span = 0;
    escort = silent = bonus = false;
    clean = true;
    precision = 0;
    cancel = false;
    scan(0);
    away = 0;
    pass = 0;
    wave = 0;
    shield = 1;
    blink = 2;
    cleared = 0;
    plane.x = dest.x = 360;
    plane.y = dest.y = 777;
    relays.length =
      drones.length =
      pulses.length =
      sparks.length =
      ruins.length =
        0;
    for (let i = 0; i < 4; i++) {
      const m = 130 + i * 464, slot = (i + sector * 2) % 4;
      const x = sector === 1 ? 720 - route.ground[slot] : route.ground[slot];
      relays.push({ x, m, off: false, shot: 2.1 });
      const t = m + 210;
      ruins.push({ x: river(t), m: t, off: false, shot: 0 });
    }
  }
  reset();
  function steer(p: Pt) {
    dest.x = clamp(p.x, 45, 675);
    dest.y = clamp(p.y, 441, 927);
  }
  function mark() {
    if (rewind || away || pass || cool > 0 || c.over) return;
    cool = bonus && (routeId === 4 || routeId >= 6 && routeId !== 7) ? .34 : .52;
    flash = 0.35;
    hx = plane.x + drift();
    hy = plane.y - 192;
    c.sfx("pop");
    if (
      guard &&
      scroll > 1930 &&
      cycle >= 1.2 &&
      Math.hypot(hx - 360, hy - 410) < 86
    ) {
      guard--;
      blink = 1;
      c.sfx("good");
      c.fx.burst(360, 410, "#ffe58d", 18);
    }
    for (const a of relays)
      if (!a.off && Math.hypot(a.x - hx, mapY(a.m) - hy) <= bombRadius()) {
        const index = relays.indexOf(a);
        if (signal) {
          if (index < pair || index >= pair + 2) return;
          code(a);
          if (rewind || c.over) return;
        }
        a.off = true;
        cleared++;
        const points = type(index) === priority() ? 2 : 1;
        score += points;
        c.fx.popup(
          a.x,
          mapY(a.m) - 58,
          "+" + points,
          points === 2 ? "#ffdf68" : "#fff",
        );
        if (Math.hypot(a.x - hx, mapY(a.m) - hy) < 24) {
          precision++;
          if (precision >= 2) shield = Math.max(1, shield);
        }
        if (cleared >= 2 && silent) escort = true;
        if (cleared === 2) shield = Math.max(1, shield);
        sparks.length = 0;
        c.fx.burst(a.x, mapY(a.m), "#fff692", 19);
        c.sfx("good");
      }
    for (const a of ruins)
      if (!a.off && Math.hypot(a.x - hx, mapY(a.m) - hy) < 53) {
        a.off = true;
        hidden++;
        c.lives = Math.min(
          (c as GameCtx & { maxLives?: number }).maxLives ?? 3,
          c.lives + 1,
        );
        c.extraCoins++;
        shield = Math.max(1, shield);
        c.fx.burst(a.x, mapY(a.m), "#b9fffa", 16);
      }
  }
  function hit() {
    if (away || pass || blink > 0 || c.over) return;
    clean = false;
    blink = 2.6;
    if (shield) {
      shield--;
      c.fx.burst(plane.x, plane.y, "#91fff7", 13);
      return;
    }
    c.hurt(plane.x, plane.y);
    away = 0.85;
  }
  function group() {
    if (cancel) {
      cancel = false;
      skipped++;
      wave++;
      return;
    }
    const dir = wave % 2 ? 1 : -1,
      n = 3 + Number(level >= 5);
    for (let j = 0; j < n; j++)
      drones.push({
        x: 360 - dir * (232 - j * 84),
        y: 144 - j * 58,
        vx: dir * (route.air[0] + sector * 10),
        vy: route.air[2] + sector * 20,
        hard: j === 0 && wave % 3 === 1,
        phase: j * 1.1 + wave,
      });
    wave++;
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (signal) paintOrder(signal);
    time += dt;
    cool -= dt;
    shoot -= dt;
    blink -= dt;
    flash -= dt;
    streak -= dt;
    if (rewind) {
      rewind -= dt;
      if (rewind <= 0) {
        rewind = 0;
        scroll = Math.max(0, relays[pair].m - 65);
        plane.x = dest.x = 360;
        plane.y = dest.y = 680;
        // Relaunch the replacement ship with its normal hull. A skipped
        // station alone never grants armor or changes the active word.
        blink = 3;
        if (!signal) {
          shield = 1;
          scan(pair);
        } else c.say(signal.target.es);
      }
      return;
    }
    if (call > 0 && (call -= dt) <= 0 && radio) c.say(labels[priority()]);
    if (pass) {
      pass -= dt;
      if (pass <= 0) {
        pass = 0;
        sector++;
        if (sector === 3) c.finish(true);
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
        plane.x = 360;
        plane.y = 744;
        if (!c.ptr.down) {
          dest.x = 360;
          dest.y = 744;
        }
        scroll = Math.max(0, scroll - 295);
        sparks.length = drones.length = 0;
      }
      return;
    }
    if (guard && scroll > 1930) {
      cycle += dt;
      if (cycle >= 1.2 && cycle - dt < 1.2 && radio) c.say(T.nowBomb);
      if (cycle > 4.2) {
        cycle = 0;
        hit();
      }
    } else scroll += dt * speed;
    if (sector === 2) {
      if (!canyon && scroll >= 239) {
        canyon = 1;
        if (radio) c.say(T.narrowD);
      }
      if (canyon === 1 && scroll >= 1110) {
        canyon = 2;
        if (radio) c.say(T.wideD);
      }
      span = clamp(
        Math.min((scroll - 480) / 3, (1610 - scroll) / 3),
        0,
        72 + level * 2,
      );
    }
    for (const a of ruins)
      if (
        !a.off &&
        !a.shot &&
        Math.abs(a.x - plane.x) < 125 &&
        Math.abs(mapY(a.m) - plane.y + 192) < 132
      ) {
        a.shot = 1;
        if (radio) c.say(T.belowD);
      }
    const wall = mapY(740);
    if (Math.abs(wall - plane.y) < 40) {
      const fromGap = Math.abs(plane.x - gap());
      if (fromGap < route.gap[2] && !bonus) {
        bonus = true;
        score += 5;
        c.extraCoins++;
        if (routeId === 0 || routeId === 3 || routeId === 5 || routeId === 8 || routeId === 9)
          shield = Math.max(shield, routeId === 9 ? 2 : 1);
        c.fx.burst(plane.x, plane.y, "#ffeda7", 33);
        c.fx.popup(plane.x, plane.y - 48, route.gift, "#fff5be");
        if (radio) c.say(T.betweenD);
      } else if (Math.abs(fromGap - 158) < 49) hit();
    }
    disrupt = Math.sign(disrupt) * Math.max(0, Math.abs(disrupt) - dt);
    if (
      signal &&
      (mapY(relays[pair + 1].m) > 778 || (guard && scroll > 1930))
    ) {
      retryOrder(false);
      return;
    }
    if (!pair && !signal && scroll > 1040) scan(2);
    if (scroll > length) {
      if (
        (!radio || c.progress >= orderGoal()) &&
        cleared >= 2 &&
        Math.abs(plane.x - 360) < 126
      ) {
        if (clean) c.extraCoins += 2;
        pass = 1.6;
        c.sfx("good");
      } else {
        missed++;
        c.hurt(plane.x, plane.y);
        if (!c.over) reset();
      }
      return;
    }
    const dx = Number(c.held("right")) - Number(c.held("left")),
      dy = Number(c.held("down")) - Number(c.held("up"));
    if (dx) dest.x = clamp(plane.x + dx * 67, 45, 675);
    if (dy) dest.y = clamp(plane.y + dy * 67, 441, 927);
    plane.x += clamp(dest.x - plane.x, -dt * 575, dt * 575);
    plane.x = clamp(plane.x, span + 42, 678 - span);
    plane.y += clamp(dest.y - plane.y, -dt * 575, dt * 575);
    if (shoot <= 0) {
      if (bonus && (routeId === 2 || routeId === 5 || routeId === 7 || routeId === 9)) {
        pulses.push({ x: plane.x - 18, y: plane.y - 31 }, { x: plane.x + 18, y: plane.y - 31 });
      } else pulses.push({ x: plane.x, y: plane.y - 36 });
      shoot = 0.154;
    }
    if (scroll > 72 + wave * 457 && scroll < 1910) group();
    for (const b of pulses) {
      b.y -= dt * 650;
      for (const a of drones)
        if (Math.abs(a.y - b.y) < 33 && Math.abs(a.x - b.x) < 33) {
          b.y = 0;
          if (!a.hard) {
            score++;
            c.fx.burst(a.x, a.y, "#fde1a4", 9);
            a.y = 1600;
          }
          break;
        }
    }
    retain(pulses, (b) => b.y > 195);
    for (const a of drones) {
      a.x += dt * (a.vx + route.air[1] * Math.sin(time * 2.4 + a.phase));
      a.y += dt * a.vy;
      if (Math.hypot(plane.x - a.x, plane.y - a.y) < 51) {
        hit();
        a.y = 1500;
      }
    }
    retain(drones, (a) => a.y < 1050);
    for (const a of relays) {
      const y = mapY(a.m);
      if (
        escort &&
        !a.off &&
        !signal &&
        y > 295 &&
        y < 526 &&
        type(relays.indexOf(a)) === wing
      ) {
        a.off = true;
        cleared++;
        streak = 0.36;
        hx = a.x;
        hy = y;
        score += wing === priority() ? 2 : 1;
        c.fx.burst(a.x, y, "#ffe382", 22);
      }
      if (!silent && !a.off && y > 227 && y < 742 && (a.shot -= dt) < 0) {
        const r = Math.atan2(plane.y - y, plane.x - a.x);
        sparks.push({
          x: a.x,
          y,
          vx: Math.cos(r) * 179,
          vy: Math.sin(r) * 179,
          hard: false,
          phase: 0,
        });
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
    if (rewind || pass || away) return;
    let tx = 360,
      ty = 601;
    for (const a of relays) {
      const y = mapY(a.m);
      if (a.off || y > 486) continue;
      const i = relays.indexOf(a) - pair;
      if (signal && signal.options[i] && signal.options[i] !== signal.target)
        continue;
      tx = a.x - drift();
      if (Math.hypot(a.x - plane.x - drift(), y - plane.y + 192) < 58) mark();
      break;
    }
    if (guard && scroll > 1930) {
      steer({ x: 360, y: 601 });
      if (cycle >= 1.2) mark();
      return;
    }
    if (scroll > 2090) tx = 360;
    if (!signal && Math.abs(mapY(740) - plane.y) < 132) {
      steer({ x: gap(), y: 606 });
      return;
    }
    for (const a of [...sparks, ...drones]) {
      if (!a.hard && drones.includes(a)) continue;
      if (
        Math.abs(plane.y - a.y) < 136 &&
        Math.abs(plane.x - a.x) < 87 &&
        scroll < 2170
      ) {
        tx = plane.x + (plane.x > 360 ? -142 : 142);
        ty = 740;
        break;
      }
    }
    steer({ x: tx, y: ty });
  }
  function draw(g: G) {
    scenery(g, scroll);
    for (let i = 0; i < 2; i++) {
      g.beginPath();
      for (let y = 100; y <= 1070; y += 16)
        g.lineTo(river(scroll - y + 180), y);
      g.strokeStyle = i ? route.ink[4] : route.ink[3];
      g.lineWidth = i ? 102 : 124;
      g.stroke();
    }
    for (const a of ruins) {
      const y = mapY(a.m);
      if (a.off) {
        for (let i = -1; i <= 1; i++)
          slab(g, a.x + i * 18 - 5, y - 14, 10, 32, "#faea9d");
        slab(g, a.x - 31, y - 21, 62, 9, "#ffe181");
        slab(g, a.x - 31, y + 16, 62, 9, "#d69350");
        continue;
      }
      if (!a.shot || y < 150 || y > 1050) continue;
      say(g, T.belowD, a.x, y - 37, 18);
      for (let i = -1; i <= 1; i++)
        line(g, a.x + i * 21, y - 17, a.x + i * 21, y + 15, "#a5d9b577", 9);
    }
    for (const a of relays) {
      const x = a.x,
        y = mapY(a.m);
      if (y < 135 || y > 1070) continue;
      line(g, river(a.m), y, x, y, "#c1af79", 32);
      slab(g, x - 54, y - 54, 108, 108, "#314252", 15);
      slab(g, x - 44, y - 44, 88, 88, a.off ? "#24705f" : "#cc7352", 12);
      if (!a.off) {
        const kind = type(relays.indexOf(a));
        if (kind === 0) {
          for (const k of [-1, 1]) {
            line(g, x - 66, y + k * 21, x + 66, y + k * 21, "#ffcc77", 7);
            slab(g, x + k * 60 - 6, y - 35, 12, 70, "#ffd487");
          }
        } else if (kind === 1) {
          line(g, x - 47, y + 42, x, y - 65, "#fee2a0", 9);
          line(g, x + 47, y + 42, x, y - 65, "#fee2a0", 9);
          oval(g, x, y - 64, 10, 10, "#ff5539");
        } else if (kind === 2) {
          for (const k of [-1, 1]) {
            slab(g, x + k * 49 - 11, y - 43, 22, 86, "#282f3a");
            for (let j = -2; j <= 2; j++)
              slab(g, x + k * 49 - 8, y + j * 15, 16, 6, "#97ae78");
          }
        } else {
          oval(g, x, y, 60, 48, "#65c1cf");
          oval(g, x - 19, y - 27, 19, 8, "#cefcff");
        }
        say(g, labels[kind], x, y - 88, 22);
        const angle = Math.atan2(plane.y - y, plane.x - x);
        line(
          g,
          x,
          y,
          x + Math.cos(angle) * 64,
          y + Math.sin(angle) * 64,
          "#ff815b",
          9,
        );
        oval(g, x, y, 28, 28, "#ffc76d");
        oval(g, x, y, 17, 17, "#6b3347");
        const i = relays.indexOf(a) - pair,
          w = signal?.options[i];
        if (signal && w) {
          const tile = orderTiles[i];
          if (tile && painted === signal && paintedHint === c.hintOn)
            g.drawImage(tile, x - 46, y - 46, 92, 92);
          else c.item(g, w, signal.mode, x, y, 79, { hl: +(c.hintOn && signal.target === w) });
        }
        ring(g, x, y, 53 + 5 * Math.cos(time * 4), "#ffcc6d");
      } else say(g, "✓", x, y, 45);
    }
    if (span > 0)
      for (const x of [0, 720 - span]) slab(g, x, 220, span, 780, "#352d49");
    if (sector === 2 && canyon && scroll < 1610) {
      const inset = canyon === 1 ? 72 + level * 2 : 12;
      for (const x of [inset, 720 - inset])
        for (let j = 0; j < 8; j++) {
          const y = 272 + j * 89 + (scroll % 49);
          line(g, x, y, x, y + 41, canyon === 1 ? "#ffb158" : "#86ffe6", 6);
        }
      slab(g, 265, 264, 190, 42, "#182f44");
      say(g, canyon === 1 ? T.narrowD : T.wideD, 360, 285);
    }
    if (guard && scroll > 1930) {
      oval(g, 360, 410, 172, 79, "#282548");
      ring(g, 360, 410, 60, cycle >= 1.2 ? "#75ffae" : "#ff6c66");
      say(g, (cycle >= 1.2 ? T.nowBomb : "×") + " " + guard, 360, 411);
    }
    for (let side = -1; side <= 1; side += 2) {
      g.save();
      g.translate(gap() + side * 158, mapY(740));
      g.rotate(time * 3);
      slab(g, -38, -38, 76, 76, "#0b1125");
      g.restore();
    }
    say(g, T.betweenD, gap(), mapY(740));
    if (!guard && scroll > 1950) {
      const col = cleared >= 2 ? "#84ffdb" : "#ff9a76";
      g.fillStyle = "#14214a88";
      g.fillRect(235, 215, 250, 785);
      for (const x of [236, 484]) line(g, x, 215, x, 1000, col, 7);
      say(g, cleared >= 2 ? "↑ EXIT ↑" : "↺ 2 REQUIRED", 360, 297, 30, col);
    }
    for (const b of pulses) line(g, b.x, b.y, b.x, b.y + 22, "#baffec", 8);
    for (const a of drones)
      if (a.hard) {
        oval(g, a.x, a.y, 42, 25, "#293450");
        ring(g, a.x, a.y, 31, "#cfb8ff");
        line(g, a.x - 16, a.y, a.x + 16, a.y, "#fff", 7);
      } else ship(g, a.x, a.y, "#f66657", -1);
    for (const a of sparks) {
      oval(g, a.x, a.y, 14, 14, "#ff7f3a");
      oval(g, a.x, a.y, 7, 7, "#fff7a5");
    }
    if (streak > 0)
      line(
        g,
        plane.x + (plane.x > 360 ? -71 : 71),
        plane.y,
        hx,
        hy,
        "#ffde72",
        9,
      );
    if (flash > 0) {
      ring(g, hx, hy, 78 - flash * 162, "#fff08c");
      oval(g, hx, hy, 46, 46, "#ffd68055");
    }
    if (!away) {
      const x = plane.x + drift(),
        y = plane.y - 192;
      const ready = relays.some(
        (a) => !a.off && Math.hypot(a.x - x, mapY(a.m) - y) <= bombRadius(),
      );
      const col = ready ? "#ffe763" : "#f0ffff";
      ring(g, x, y, 40, "#163141bb");
      ring(g, x, y, 36, col);
      for (const j of [-1, 1]) {
        line(g, x + j * 24, y, x + j * 51, y, col, 5);
        line(g, x, y + j * 24, x, y + j * 51, col, 5);
      }
      if (ready) say(g, c.ptr.down ? "RELEASE" : "TAP · SPACE", x, y - 68, 21);
      if (drift())
        say(g, drift() > 0 ? T.escapeRight : T.escapeLeft, x, y + 61, 20);
      if (escort)
        ship(g, plane.x + (plane.x > 360 ? -71 : 71), plane.y + 25, "#fce262");
      if (shield || blink > 0)
        ring(g, plane.x, plane.y, 51, blink > 0 ? "#fff" : "#7fe6fb");
      ship(g, plane.x, plane.y, "#44daeb");
    }
    slab(g, 0, 160, 720, 62, "#142740", 0);
    say(g, "◆ " + (sector + 1) + " / 3", 91, 191);
    say(
      g,
      "▣ " + cleared + " / 2",
      281,
      191,
      26,
      cleared >= 2 ? "#75ffe1" : "#ffe68a",
    );
    slab(g, 393, 183, 287, 15, "#475679");
    slab(g, 393, 183, (287 * scroll) / length, 15, "#78ffdf");
    say(g, labels[priority()] + " ×2    " + score, 564, 232, 18);
    if (scroll < 210) say(g, route.name, 151, 233, 20);
    if (!touch) {
      slab(g, 552, 875, 156, 102, cool > 0 ? "#172a4399" : "#112653cc");
      ring(g, 630, 926, 36, "#ffdb72");
      line(g, 606, 926, 654, 926, "#ffdb72", 4);
      line(g, 630, 902, 630, 950, "#ffdb72", 4);
    }
    if (rewind)
      say(g, "↺  " + (signal?.target.es ?? "RE-ENTRY"), 360, 410, 32, "#fff");
    if (disrupt)
      say(
        g,
        disrupt > 0 ? "WAVE CANCELLED" : "SHIELD OFFLINE",
        360,
        264,
        26,
        disrupt > 0 ? "#afffdb" : "#ffcb93",
      );
    if (pass || away) {
      slab(g, 104, 420, 512, 84, "#1b2640");
      say(g, pass ? "SECTOR CLEAR" : "RE-ENTRY", 360, 462, 32);
    }
  }
  onSurge(c, () => {
    shield = 2;
    disrupt = 6;
    blink = 3;
  });
  const detach = onInterrupt(() => {
    firing = steering = false;
    steer(plane);
  });
  return {
    draw,
    update: tick,
    destroy: detach,
    hint() {
      if (signal) c.say(signal.target.es);
      else if (guard && scroll > 1930) c.say(cycle >= 1.2 ? T.nowBomb : T.closeC);
      else c.say(T.betweenD);
    },
    solve: pilot,
    move(p: Pt) {
      if (steering && c.ptr.down) steer(p);
    },
    down(p: Pt) {
      firing = p.x >= 552 && p.y >= 875;
      steering = !firing;
      if (firing) mark();
      else steer(p);
    },
    up() {
      if (steering) mark();
      firing = steering = false;
    },
    act: mark,
    dir(d: Dir) {
      steer({
        x: plane.x + (d === "left" ? -62 : d === "right" ? 62 : 0),
        y: plane.y + (d === "up" ? -62 : d === "down" ? 62 : 0),
      });
    },
    dbg: () => ({
      route: route.name,
      lane: gap(),
      bombRadius: bombRadius(),
      plane,
      rewind,
      escort,
      wing,
      guard,
      canyon,
      span,
      flash,
      silent,
      cycle,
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
      skipped,
      pair,
    }),
  };
}
