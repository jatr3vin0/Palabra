import { onSurge } from "./surge";
import { padStart } from "./padStart";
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
  const river = (m: number) => 360 + 162 * Math.sin(m * 0.005 + sector) + 95 * Math.sin(m * 0.002 + level);
  let signal: Round | undefined,
    askedAt = 0,
    nextSignal = 0,
    disrupt = 0;
  // The tower the player chose. One press (or a tap on the picture) commits: the ship lines up and the missile flies by itself.
  let lock: Relay | undefined,
    missile = 0;
  let guard = 0,
    cycle = 0,
    escort = false,
    silent = false,
    bonus = false,
    clean = true,
    span = 0;
  const drift = () =>
    sector === 1 && Math.abs(plane.x - river(scroll - plane.y + 372)) < 65 ? 44 * Math.sin(scroll / 140) : 0;
  const quota = () => Math.ceil(((sector + 1) * c.goal) / 3);
  const armed = () => c.t - askedAt >= 1.2;
  let lastLane = -1, consecutive = 0;
  function scan() {
    const round = c.round(3, { speak: false });
    // A stationary aircraft cannot clear the sector. Keep the exact same
    // learning round, but move a third consecutive hit to another tower.
    const options = round.options.slice();
    if (consecutive >= 2 && options[lastLane] === round.target) {
      const alternate = (lastLane + 1 + Math.floor(Math.random() * 2)) % 3;
      [options[lastLane], options[alternate]] = [options[alternate], options[lastLane]];
    }
    signal = { ...round, options };
    // Dogfight, then question: nothing attacks while the player listens and looks.
    lock = undefined;
    missile = 0;
    drones.length = sparks.length = pulses.length = 0;
    askedAt = c.t;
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
    if (ok) {
      const lane = relays.indexOf(a);
      consecutive = lane === lastLane ? consecutive + 1 : 1;
      lastLane = lane;
      cleared++;
      silent = true;
      score += 2;
      shield = 2;
      disrupt = 3.5;
      escort = cleared >= 2;
    } else {
      shield = 0;
      disrupt = -1.9;
    }
    c.setPrompt({ say: "", sub: ok ? "⚡" : "✕" });
    // Keep the answer legible through the blast. Neutral towers never get a checkmark.
    for (const tower of relays) {
      tower.off = true;
      if (signal.options[relays.indexOf(tower)] === signal.target) tower.verdict = "✓";
      else if (tower === a) tower.verdict = "✕";
    }
    blink = Math.max(blink, 1.2);
    signal = undefined;
    lock = undefined;
    if (c.progress < quota()) {
      nextSignal = c.t + 3.2;
      group(1.6);
    } else nextSignal = c.t + 1;
  }
  function commit(a: Relay) {
    if (lock || a.off) return;
    lock = a;
    c.sfx("tick");
  }
  function reset() {
    scroll = 0;
    guard = sector === 2 ? 3 : 0;
    cycle = span = 0;
    escort = silent = bonus = false;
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
  function mark() {
    if (away || pass || c.over) return;
    if (signal) {
      const x = plane.x + drift(),
        near = relays.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
      if (Math.abs(near.x - x) <= 72) commit(near);
      return;
    }
    if (cool > 0) return;
    cool = 0.52;
    flash = 0.35;
    hx = plane.x + drift();
    hy = plane.y - 192;
    c.sfx("pop");
    if (guard && scroll > 1930 && cycle >= 1.2 && Math.hypot(hx - 360, hy - 410) < 86) {
      guard--;
      blink = 1;
      c.sfx("good");
      c.fx.burst(360, 410, "#ffe58d", 18);
    }
    for (const a of ruins)
      if (!a.off && Math.hypot(a.x - hx, mapY(a.m) - hy) < 53) {
        a.off = true;
        hidden++;
        c.lives = Math.min((c as GameCtx & { maxLives?: number }).maxLives ?? 3, c.lives + 1);
        c.extraCoins++;
        shield = 1;
        c.fx.burst(a.x, mapY(a.m), "#b9fffa", 16);
      }
  }
  function hit() {
    if (away || pass || signal || blink > 0 || c.over) return;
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
  function group(rush = 1) {
    const dir = wave % 2 ? 1 : -1,
      n = 3 + Number(level >= 5);
    for (let j = 0; j < n; j++)
      drones.push({
        x: 360 - dir * (232 - j * 84),
        y: 144 - j * 58,
        vx: dir * (40 + sector * 10),
        vy: (132 + sector * 20) * rush,
        hard: j === 0 && wave % 3 === 1,
        phase: j * 1.1 + wave,
      });
    wave++;
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    time += dt;
    cool -= dt;
    shoot -= dt;
    blink -= dt;
    flash -= dt;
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
    if (!signal && c.progress < quota() && c.t >= nextSignal) {
      silent = false;
      scan();
    }
    if (guard && scroll > 1930) {
      cycle += dt;
      if (cycle >= 1.2 && cycle - dt < 1.2 && radio) c.say(T.nowBomb);
      if (cycle > 4.2) {
        cycle = 0;
        hit();
      }
    } else if (signal) {
      // The squadron keeps attacking during the approach. Hover in range
      // until the player releases a bomb, even if the route is nearly over.
      const travel = Math.min(dt * speed, Math.max(0, 585 - mapY(relays[0].m)));
      const advance = Math.min(travel, Math.max(0, 1880 - scroll));
      scroll += advance;
      for (const tower of relays) tower.m -= travel - advance;
    } else if (c.progress >= quota()) scroll += dt * speed;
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
      } else if (armed() && Math.abs(plane.x + drift() - lock.x) < 24) {
        missile = 0.01;
        c.sfx("pop");
      }
    }
    span = sector === 2 ? clamp(Math.min((scroll - 450) / 3, (1600 - scroll) / 3), 0, 72) : 0;
    for (const a of ruins)
      if (!a.off && !a.shot && Math.abs(a.x - plane.x) < 125 && Math.abs(mapY(a.m) - plane.y + 192) < 132) {
        a.shot = 1;
      }
    const wall = mapY(740);
    if (Math.abs(wall - plane.y) < 40) {
      if (Math.abs(plane.x - 360) < 109 && !bonus) {
        bonus = true;
        score += 5;
        c.extraCoins++;
      } else if (Math.abs(Math.abs(plane.x - 360) - 192) < 57) hit();
    }
    disrupt = Math.sign(disrupt) * Math.max(0, Math.abs(disrupt) - dt);

    if (scroll > length) {
      if (c.progress >= quota() && Math.abs(plane.x - 360) < 126) {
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
    if (dx && !lock) dest.x = clamp(plane.x + dx * 67, 45, 675);
    if (signal) dest.y = 777;
    else if (guard && scroll > 1930) dest.y = 602;
    else if (dy) dest.y = clamp(plane.y + dy * 67, 441, 927);
    plane.x += clamp(dest.x - plane.x, -dt * 575, dt * 575);
    plane.x = clamp(plane.x, span + 42, 678 - span);
    plane.y += clamp(dest.y - plane.y, -dt * 575, dt * 575);
    if (shoot <= 0 && !signal) {
      pulses.push({ x: plane.x, y: plane.y - 36 });
      shoot = 0.154;
    }
    if (!signal && c.progress >= quota() && scroll > 72 + wave * 457 && scroll < 1910) group();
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
      a.x += dt * (a.vx + 85 * Math.sin(time * 2.4 + a.phase));
      a.y += dt * a.vy;
      if (Math.hypot(plane.x - a.x, plane.y - a.y) < 51) {
        hit();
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
  function draw(g: G) {
    g.fillStyle = terrain[(level - 1 + sector * 3) % terrain.length];
    g.fillRect(0, -200, 720, 1700);
    for (let i = 0; i < 160; i++) {
      const x = (i * 227) % 720,
        y = (i * 101 + scroll) % 1400;
      oval(g, x, y, 18 + (i % 23), 23 + (i % 13), "#102e4233");
      oval(g, x - 3, y - 8, 15 + (i % 22), 18 + (i % 15), "#b0d56329");
    }
    for (let i = 0; i < 2; i++) {
      g.beginPath();
      for (let y = 100; y <= 1400; y += 16) g.lineTo(river(scroll - y + 180), y);
      g.strokeStyle = i ? "#218496" : "#e4c984";
      g.lineWidth = i ? 102 : 124;
      g.stroke();
    }
    for (const a of ruins) {
      const y = mapY(a.m);
      if (a.off) {
        say(g, "🏛️", a.x, y, 37);
        continue;
      }
      if (!a.shot || y < 150 || y > 1050) continue;
      say(g, T.belowD, a.x, y - 37, 18);
      for (let i = -1; i <= 1; i++) line(g, a.x + i * 21, y - 17, a.x + i * 21, y + 15, "#a5d9b577", 9);
    }
    // The bridge goes under every tower. Painting it per tower hid the central picture.
    for (const a of relays) line(g, river(a.m), mapY(a.m), a.x, mapY(a.m), "#c1af79", 32);
    if (span > 0) for (const x of [0, 720 - span]) slab(g, x, 220, span, 780, "#352d49");
    if (sector === 2 && scroll > 275 && scroll < 1600) say(g, scroll < 1290 ? T.narrowD : T.wideD, 360, 326);
    if (guard && scroll > 1930) {
      oval(g, 360, 410, 172, 79, "#282548");
      ring(g, 360, 410, 60, cycle >= 1.2 ? "#75ffae" : "#ff6c66");
      say(g, (cycle >= 1.2 ? T.nowBomb : "×") + " " + guard, 360, 411);
    }
    for (const x of [168, 552]) {
      g.save();
      g.translate(x, mapY(740));
      g.rotate(time * 3);
      slab(g, -38, -38, 76, 76, "#0b1125");
      g.restore();
    }
    say(g, T.betweenD, 360, mapY(740));
    if (scroll > 1950) {
      const col = cleared >= 2 ? "#84ffdb" : "#ff9a76";
      g.fillStyle = "#14214a88";
      g.fillRect(235, 215, 250, 785);
      for (const x of [236, 484]) line(g, x, 215, x, 1000, col, 7);
      say(g, "↑", 360, 297, 30, col);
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
    for (const a of relays) {
      const x = a.x,
        y = mapY(a.m);
      if (y < 135 || y > 1070) continue;
      slab(g, x - 54, y - 54, 108, 108, "#314252", 15);
      slab(g, x - 44, y - 44, 88, 88, a.off ? (a.verdict === "✓" ? "#24705f" : a.verdict ? "#ab2533" : "#314252") : "#cc7352", 12);
      if (!a.off) {
        const angle = Math.atan2(plane.y - y, plane.x - x);
        line(g, x, y, x + Math.cos(angle) * 64, y + Math.sin(angle) * 64, "#ff815b", 9);
        oval(g, x, y, 28, 28, "#ffc76d");
        oval(g, x, y, 17, 17, "#6b3347");
        const i = relays.indexOf(a),
          w = signal?.options[i];
        if (signal && w)
          c.item(g, w, w.emoji ? "w2p" : "w2e", x, y, w.emoji ? 91 : 72, { hl: +(c.hintOn && signal.target === w) });
        ring(g, x, y, 57, armed() ? "#88fff3" : "#ffcc6d", Math.min(1, (c.t - askedAt) / 1.2));
      } else if (a.verdict) say(g, a.verdict, x, y, 45);
    }
    if (signal && lock) {
      const t = missile,
        x = plane.x + drift(),
        y = plane.y - 40 + (mapY(lock.m) - plane.y + 40) * t;
      ring(g, lock.x, mapY(lock.m), 66, "#ffe763");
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
      const ready = armed() && relays.some((a) => !a.off && Math.hypot(a.x - x, mapY(a.m) - y) <= 72);
      const col = ready ? "#ffe763" : "#f0ffff";
      ring(g, x, y, 40, "#163141bb");
      ring(g, x, y, 36, col);
      for (const j of [-1, 1]) {
        line(g, x + j * 24, y, x + j * 51, y, col, 5);
        line(g, x, y + j * 24, x, y + j * 51, col, 5);
      }
      fire?.toggleAttribute("data-ready", ready && !lock);
      if (ready && !lock) say(g, "◎", x, y + 78, 40, "#ffe763");
      if (drift()) say(g, drift() > 0 ? T.escapeRight : T.escapeLeft, x, y + 61, 20);
      if (escort) ship(g, plane.x + (plane.x > 360 ? -71 : 71), plane.y + 25, "#fce262");
      if (shield || blink > 0) ring(g, plane.x, plane.y, 51, blink > 0 ? "#fff" : "#7fe6fb");
      ship(g, plane.x, plane.y, "#44daeb");
    }
    slab(g, 0, 160, 720, 62, "#142740", 0);
    say(g, "◆ " + (sector + 1) + " / 3", 91, 191);
    say(g, "▣ " + c.progress + " / " + quota(), 281, 191, 26, c.progress >= quota() ? "#75ffe1" : "#ffe68a");
    slab(g, 393, 183, 287, 15, "#475679");
    slab(g, 393, 183, (287 * scroll) / length, 15, "#78ffdf");

    if (disrupt) say(g, disrupt > 0 ? "⚡" : "✕", 360, 264, 26, disrupt > 0 ? "#afffdb" : "#ffcb93");
    if (pass || away) {
      slab(g, 104, 420, 512, 84, "#1b2640");
      say(g, pass ? "✓" : "↻", 360, 462, 32);
    }
  }
  // The real thumb button lights up when a press will launch.
  const fire = document.querySelector("#arcade-controls button[data-dir=up]");
  onSurge(c, () => {
    shield = 2;
    disrupt = 6;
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
      const a = signal && relays.find((r) => Math.abs(r.x - p.x) < 80 && Math.abs(mapY(r.m) - p.y) < 130);
      if (a) commit(a);
      else if (!lock) steer(p);
    },
    up() {
      if (!signal) mark();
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
      steer({
        x: plane.x + (d === "left" ? -62 : d === "right" ? 62 : 0),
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
