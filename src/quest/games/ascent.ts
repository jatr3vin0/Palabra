import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { actor, line, oval, slab, ring, runner, type G } from "./field";
export const escalada: GameDef = {
  id: "escalada",
  mechanic: "doodle-climb",
  name: { es: "Sube la Colina", en: "Climb the Hill" },
  icon: "⛰️",
  theme: "desert",
  goal: 3,
  howto: {
    es: "Rebota hasta la cima. La herramienta nombrada te impulsa.",
    en: "Bounce to the summit. Land on named tools to soar higher.",
  },
  make: (c) => guided(c, "escalada", () => ascent(c, true)),
};
type Pad = {
  n: number;
  x: number;
  h: number;
  w: number;
  amp: number;
  crack: boolean;
  spring: boolean;
  gone: boolean;
};
const gravity = 1740,
  leap = 930,
  summit = 45;
function txt(
  g: G,
  s: string,
  x: number,
  y: number,
  size = 25,
  col = "#fff9e2",
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(s, x, y);
}
export function ascent(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const rows: Pad[][] = [];
  let last = 360,
    height = 0;
  for (let n = 0; n <= summit; n++) {
    const stop = n % 15 === 0,
      split = n % 15 === 5 || n % 15 === 12;
    if (n) height += 154 + ((level * 7 + n * 31) % 49);
    const x = stop
      ? 360
      : clamp(
          last + (n % 2 ? 1 : -1) * (150 + ((n * 71 + level * 23) % 160)),
          120,
          600,
        );
    const a: Pad = {
      n,
      h: height,
      x,
      w: stop ? 605 : 205 - level * 5,
      amp: !stop && n % 3 === 1 ? 62 : 0,
      crack: !stop && n % 6 === 2,
      spring: n % 15 === 8,
      gone: false,
    };
    if (split)
      rows.push([170, 550].map((x) => ({ ...a, x, amp: 0, crack: false })));
    else {
      const pair = [a];
      if (a.crack) {
        a.crack = false;
        pair.push({
          ...a,
          x: x > 360 ? 110 : 610,
          crack: true,
          amp: 0,
          spring: false,
          w: 123,
        });
      }
      if (pair.length === 1 && n % 5 === 4 && !stop && Math.abs(x - 360) > 115)
        pair.push({ ...a, x: 720 - x, w: 136, amp: 0, crack: true });
      rows.push(pair);
    }
    last = x;
  }
  let x = 360,
    h = 0,
    v = leap,
    cam = 0,
    t = 0,
    aim = 360,
    home = 0,
    top = 0,
    bounces = 0,
    drops = 0,
    death = 0,
    phase = 0,
    fragments = 0,
    boosts = 0,
    ready = true;
  let armor = false,
    perfect = 0,
    bandCall = 0,
    wraps = 0,
    wrapRow = -1,
    paidRoutes = 0;
  const wells = [7, 22, 37],
    bats = [10, 25, 40],
    sides = [-1, 1],
    numbers: readonly string[] = [
      T.hundredA,
      T.twoHundredA,
      T.threeHundredA,
      T.fourMaze,
    ],
    places = ["hierba", T.skyA, T.spaceA],
    gear = new Set<number>(),
    glows = [{ hl: 0 }, { hl: 1 }];
  let tier = 0,
    drift = 0,
    engine = 0,
    thrust = 0,
    flights = 0,
    flightStart = 0,
    flightRow = 0,
    haloHeight = 0,
    haloBase = 0,
    haloSide = 0,
    haloLive = false,
    haloFlash = 0,
    halos = 0,
    savedHaloX = 0,
    portal = 0,
    edge = 0,
    heldSide = 0,
    danger = 0,
    zone = -1,
    bandTime = 0,
    metres = 0,
    nets = 0,
    netFlash = 0,
    retry = false,
    turned = false,
    shieldHits = 0,
    stomps = 0;
  const rate = () => 1.45 + 0.44 * tier + 0.035 * level;
  const pos = (p: Pad, at: number) =>
    p.x + p.amp * Math.sin(drift + (at - t) * rate() + p.n);
  // A large jump can cross more than one cue in the same frame.
  const calls: string[] = [];
  let radioWait = 0;
  const haloX = () =>
    haloBase +
    (12 + level * 3) *
      Math.sin((t - flightStart) * (1.6 + 0.16 * level) + flightRow);
  function cue(line: string) {
    if (radio && !calls.includes(line)) calls.push(line);
  }
  function broadcast(dt: number) {
    radioWait = Math.max(0, radioWait - dt);
    if (!radioWait && calls.length) {
      c.say(calls.shift()!);
      radioWait = 1.2;
    }
  }
  const screen = (a: number) => 851 - a + cam;
  function steer(p: Pt) {
    if (!death && !c.over) {
      ready = false;
      const side = p.x <= 38 ? -1 : p.x >= 682 ? 1 : 0;
      if (side && side === heldSide) return;
      heldSide = side;
      aim = side < 0 ? -92 : side > 0 ? 812 : p.x;
      if (retry && Math.abs(aim - x) > 32) turned = true;
    }
  }
  function lose() {
    perfect = 0;
    death = 1.24;
    heldSide = 0;
    thrust = 0;
    haloLive = false;
    haloFlash = 0;
    gust = 0;
    portal = 0;
    zone = -1;
    // A fall cancels transient hazards, but earned altitude calls must
    // still play after respawn because the tier will not trigger twice.
    for (let i = calls.length - 1; i >= 0; i--)
      if (!numbers.includes(calls[i]) && !places.includes(calls[i]))
        calls.splice(i, 1);
    c.hurt(x, Math.min(900, screen(h)));
    c.fx.burst(x, Math.min(900, screen(h)), "#ffd67b", 16);
  }
  let kit: Round | undefined,
    next = 0,
    gust = 0;
  // Assign a split by the number of words earned, independent of the last landing.
  function gate() {
    if (!radio || c.progress >= c.goal) return summit;
    for (let b = 0; b < 3; b++) {
      if (c.progress < Math.floor(((b + 1) * c.goal) / 3))
        return b * 15 + (c.progress === Math.floor((b * c.goal) / 3) ? 5 : 12);
    }
    return summit;
  }
  function callTool() {
    next = gate();
    if (next === summit || kit || h < rows[next - 3][0].h) return;
    kit = c.round(2);
    radioWait = 1.8;
  }
  function tool(a: Pad) {
    if (!kit || a.n !== next) return false;
    const w = kit.target,
      ok = kit.options[rows[next].indexOf(a)] === w;
    if (retry && (!ok || !turned)) {
      c.fx.popup(x, screen(h) - 36, kit.target.es, "#ffcd73");
      return false;
    }
    c.answer(ok, x, screen(h), w);
    if (!ok) {
      gust = 1.1;
      retry = true;
      turned = false;
      c.fx.burst(x, screen(h), "#ff5243", 32);
      return false;
    }
    retry = false;
    gust = 0;
    kit = undefined;
    c.fx.burst(x, screen(h), "#91ffff", 41);
    c.fx.popup(x, screen(h) - 50, "↑↑ + ◈", "#d4ffff");
    return true;
  }
  function milestone(n: number) {
    while (tier < 4 && n >= 10 * (tier + 1)) {
      cue(numbers[tier++]);
      metres = 2;
    }
    const band = Math.min(2, Math.floor(n / 15)) * 15;
    if (band > bandCall) {
      bandCall = band;
      bandTime = 2.25;
      cue(places[band / 15]);
    }
  }
  function launch(a: Pad) {
    gear.add(a.n);
    flights++;
    engine = a.n < 15 ? 1 : 2;
    thrust = engine === 1 ? 1.8 : 1.55;
    // Brake for the summit so both the crest and the landing stay in view.
    const ceiling = rows[summit][0].h - h + 365;
    v = engine === 1 ? 1320 : Math.min(1780, Math.sqrt(2 * gravity * ceiling));
    flightRow = a.n;
    flightStart = t;
    haloHeight =
      h + (v * v) / (2 * (engine === 1 ? gravity - 400 : gravity)) - 80;
    haloSide = (level + Math.floor(a.n / 15)) % 2 ? 1 : -1;
    haloBase = 360 + haloSide * (142 + ((level * 31 + a.n * 11) % 107));
    haloLive = true;
    haloFlash = 0;
    // Announce the launch ahead of sightseeing cues. The coach protects
    // any active vocabulary recording.
    if (radio) {
      c.say(engine === 1 ? T.hatA : T.rocketName);
      radioWait = 1.3;
    }
    c.fx.burst(x, screen(h), engine === 1 ? "#83fff9" : "#ffdc5a", 45);
  }
  function bounce(a: Pad) {
    if (a.crack) {
      a.gone = true;
      fragments++;
      c.fx.burst(x, screen(h), "#ffa977", 11);
      return;
    }
    haloLive = false;
    if (a.n > top && Math.abs(x - pos(a, t)) < 32) {
      if (++perfect % 4 === 0) armor = true;
    } else perfect = 0;
    milestone(a.n);
    bounces++;
    if (a.n < top) drops++;
    h = a.h;
    top = Math.max(top, a.n);
    if (a.n === summit && gate() === summit) {
      c.finish(true);
      return;
    }
    const kitBoost = tool(a);
    const lift = a.n % 15 === 13 && !gear.has(a.n);
    const trampoline = a.n % 15 === 6;
    const boost = kitBoost || lift || a.spring || trampoline;
    v = trampoline ? 1350 : a.spring ? 1170 : kitBoost ? 1090 : leap;
    if (retry && a.n === next) v = 722;
    if (lift) launch(a);
    if (boost) {
      phase = Math.max(phase, kitBoost ? 3.6 : lift ? 2.4 : 1.5);
      boosts++;
      c.sfx("jump");
    } else c.sfx("pop");
    home = Math.max(home, Math.min(30, Math.floor(a.n / 15) * 15));
  }
  function enemy(n: number) {
    return 360 + 285 * Math.sin(t * 1.65 + n);
  }
  const sleeping = new Set<number>(),
    warned = new Set<number>();
  let pulse = 0;
  function cast() {
    if (death || c.over || pulse || ready) return;
    pulse = 1.9;
    c.sfx("flip");
  }
  function tick(dt: number) {
    t += dt;
    drift += dt * rate();
    portal = Math.max(0, portal - dt);
    bandTime = Math.max(0, bandTime - dt);
    metres = Math.max(0, metres - dt);
    thrust = Math.max(0, thrust - dt);
    haloFlash = Math.max(0, haloFlash - dt);
    danger = Math.max(0, danger - dt);
    netFlash = Math.max(0, netFlash - dt);
    if (death) {
      death = Math.max(0, death - dt);
      if (!death) {
        for (const pair of rows)
          for (const a of pair) if (a.n >= home) a.gone = false;
        cam = h = rows[home][0].h;
        aim = x = 360;
        v = leap;
        phase = 0;
        ready = true;
        if (kit) {
          c.say(kit.target.es);
          radioWait = 1.7;
        }
      }
      return;
    }
    if (ready) return;
    callTool();
    broadcast(dt);
    pulse = Math.max(0, pulse - dt);
    phase = Math.max(0, phase - dt);
    const key = Number(c.held("right")) - Number(c.held("left"));
    if (key) {
      aim = x + key * dt * 635;
      turned = true;
    }
    x += clamp(aim - x, -830 * dt, 830 * dt);
    if (x < 0 || x > 720) {
      x = (x + 720) % 720;
      edge = aim < 0 ? -1 : 1;
      aim = clamp(aim - edge * 720, 0, 720);
      portal = 1.2;
      c.fx.burst(x, screen(h), "#84eeff", 18);
      wraps++;
      if (top > wrapRow) {
        wrapRow = top;
        if (++paidRoutes % 3 === 0) {
          c.extraCoins++;
          c.fx.popup(x, screen(h) - 40, "+1", "#ffe482");
        }
      }
      if (wraps <= 2) cue(edge < 0 ? T.escapeLeft : T.escapeRight);
    }
    for (const n of wells) {
      const dx = 360 - x,
        r = Math.hypot(dx, rows[n][0].h - h);
      if (
        n <= next &&
        h >= rows[n][0].h - 545 &&
        h < rows[n][0].h + 168 &&
        zone !== n
      ) {
        zone = n;
        if (radio) {
          c.say(T.awayA);
          radioWait = 1.15;
        }
      }
      if (r < 268) {
        danger = 0.5;
      }
      if (r < 174) {
        // Move the steering anchor too so gravity keeps acting between thumb events.
        const pull = Math.sign(dx) * dt * (174 - r) * 1.85;
        x += pull;
        if (aim >= 0 && aim <= 720) aim = clamp(aim + pull, 0, 720);
        if (!phase && r < 21) {
          if (armor) {
            armor = false;
            shieldHits++;
            phase = 2;
          } else {
            lose();
            return;
          }
        }
      }
    }
    if (gust > 0) {
      gust -= dt;
      const wind = dt * (x < 360 ? 1 : -1) * 77;
      x = clamp(x + wind, 16, 704);
      if (aim >= 0 && aim <= 720) aim = clamp(aim + wind, 16, 704);
      if (gust <= 0 && kit) {
        c.say(kit.target.es);
        radioWait = 1.7;
      }
    }
    const before = h;
    h += v * dt - (gravity * dt * dt) / 2;
    v -= gravity * dt;
    if (thrust > 0 && engine === 1 && v > 0) v += dt * 400;
    cam = Math.max(cam, h - 371);
    if (haloLive) {
      const u = haloX();
      if (Math.hypot(x - u, h - haloHeight) < 66) {
        savedHaloX = u;
        haloLive = false;
        haloFlash = 0.68;
        halos++;
        armor = true;
        c.extraCoins += 2;
        c.fx.burst(x, screen(h) - 36, "#ffda4a", 55);
        c.fx.popup(x, screen(h) - 112, "+2  ·  ◈", "#fff18f");
        c.sfx("win");
      } else if (v < 0 && h < haloHeight - 70) haloLive = false;
    }
    // Catch only a missed retry. Never issue a grade, shield or altitude for a rebound.
    if (retry && kit && v < 0) {
      const net = rows[next][0].h - 55;
      if (before >= net && h <= net && x >= 170 && x <= 550) {
        h = net;
        v = 862;
        nets++;
        netFlash = 0.42;
        c.sfx("jump");
        c.fx.burst(x, screen(h), "#61e1ff", 12);
        return;
      }
    }
    for (let n = 0; n <= summit; n++) {
      const pair = rows[n],
        y = pair[0].h;
      if (n % 15 === 10 && !sleeping.has(n)) {
        if (h > y - 255 && !warned.has(n)) {
          warned.add(n);
          cue(T.batA);
        }
        const range = Math.hypot(h - y - 156, x - enemy(n));
        if (pulse > 1.47 && range < (1.9 - pulse) * 810 + 40) {
          sleeping.add(n);
          c.fx.burst(enemy(n), screen(y) - 119, "#b2fcff", 15);
          c.sfx("good");
        } else if (v < 0 && h > y + 156 && range < 57) {
          armor = true;
          stomps++;
          c.fx.burst(x, screen(h), "#ffdb4a", 29);
          c.fx.popup(x, screen(h) - 35, "+ ◈", "#ffe782");
          sleeping.add(n);
          v = leap;
          c.sfx("good");
          return;
        } else if (!phase && range < 58) {
          if (armor) {
            armor = false;
            shieldHits++;
            phase = 2;
            continue;
          }
          lose();
          return;
        }
      }
      // A boosted leap can skip the entire landing surface. Let the
      // player catch visible gear in flight without bypassing a word gate.
      if (
        n % 15 === 13 &&
        n <= next &&
        !gear.has(n) &&
        v > 0 &&
        before < y &&
        h >= y &&
        Math.abs(x - pos(pair[0], t)) < 53
      ) {
        launch(pair[0]);
        phase = Math.max(phase, 2.4);
        boosts++;
        c.sfx("jump");
        return;
      }
      if (n > next || v >= 0 || before < y || h > y) continue;
      for (const a of pair)
        if (!a.gone && Math.abs(x - pos(a, t)) <= a.w * 0.5 + 13) {
          bounce(a);
          return;
        }
    }
    if (screen(h) > 1050) lose();
  }
  function update(dt: number) {
    const count = Math.ceil(c.speed * dt * 100);
    for (let i = 0; i < count && !c.over; i++) tick((dt * c.speed) / count);
  }
  function solve() {
    if (death || c.over) return;
    for (const i of bats)
      if (
        !sleeping.has(i) &&
        Math.hypot(h - rows[i][0].h - 156, x - enemy(i)) < 235
      )
        cast();
    const peak = h + Math.max(0, v) ** 2 / (2 * gravity);
    for (let n = gate(); n >= 0; n--) {
      const pair = rows[n],
        y = pair[0].h;
      if (y > peak) continue;
      const time =
        (v + Math.sqrt(Math.max(0, v * v + 2 * gravity * (h - y)))) / gravity;
      if (time <= 0) continue;
      const a =
        kit && n === next
          ? pair[kit.options.indexOf(kit.target)]
          : pair.find((p) => !p.gone);
      if (!a) continue;
      const dest = pos(a, t + time);
      steer({ x: dest, y: 913 });
      return;
    }
  }
  function accessory(
    g: G,
    u: number,
    y: number,
    kind: number,
    active: boolean,
  ) {
    if (kind === 1) {
      oval(g, u, y, 27, 18, "#156783");
      oval(g, u, y - 5, 23, 14, "#51e9d2");
      line(g, u - 29, y + 5, u + 29, y + 5, "#ffdb79", 7);
      line(g, u, y - 18, u, y - 28, "#a8f6ff", 4);
      const a = t * (active ? 39 : 11),
        b = 33 * Math.cos(a),
        d = 6 * Math.sin(a);
      line(g, u - b, y - 29 - d, u + b, y - 29 + d, "#fff19a", 7);
      oval(g, u, y - 29, 5, 5, "#ff7660");
    } else {
      for (const i of sides) {
        const px = u + 18 * i;
        if (active) {
          const length = 44 + 9 * Math.sin(t * 45 + i);
          line(g, px, y + 18, px, y + length + 16, "#f5742c", 12);
          line(g, px, y + 19, px, y + length, "#ffeb93", 6);
        }
        oval(g, px, y, 10, 24, "#cc3937");
        oval(g, px, y - 1, 9, 16, "#e0faff");
        line(g, px - 8, y + 13, px + 8, y + 13, "#224777", 5);
      }
      if (!active) slab(g, u - 11, y - 9, 22, 22, "#3665ac", 5);
    }
  }
  const skies = ["#286b98", "#76508b", "#131e51"];
  function draw(g: G) {
    const band = bandCall / 15;
    g.fillStyle = skies[band];
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    if (band === 2) {
      g.fillStyle = "#12134885";
      g.fillRect(0, 215, 720, 785);
      for (let i = 1; i < 85; i++)
        oval(g, (i * 359) % 717, (i * 247 + cam * 0.22) % 990, 2, 2, "#f9f3ff");
      oval(g, 551, 425, 102, 102, "#6450a2");
      oval(g, 537, 409, 83, 84, "#a883d0");
      g.save();
      g.translate(551, 425);
      g.rotate(-0.36);
      g.beginPath();
      g.ellipse(0, 0, 153, 23, 0, 0, Math.PI * 1.1);
      g.strokeStyle = "#e9caed";
      g.lineWidth = 14;
      g.stroke();
      g.restore();
    } else
      for (let i = 0; i < 13; i++) {
        const u = ((i * 127 + 14 * t) % 930) - 95,
          y = ((i * 187 + cam * 0.28) % 1160) - 34;
        oval(g, u, y, 102, 22, "#fff4");
        oval(g, u + 14, y - 19, 47, 28, "#fff3");
      }
    if (!band)
      for (let i = 0; i < 8; i++) {
        const u = i * 117 - 47,
          y = 595 + Math.sin(i * 5 + cam * 0.0006) * 119;
        g.beginPath();
        g.moveTo(u - 183, 1000);
        g.lineTo(u, y);
        g.lineTo(u + 180, 1000);
        g.fillStyle = i % 2 ? "#283c6a6b" : "#28587288";
        g.fill();
      }
    if (retry && kit) {
      const y = screen(rows[next][0].h) + 55;
      const ink = netFlash ? "#fff5a4" : "#70f2ff";
      line(g, 170, y - 22, 170, y + 9, ink, 5);
      line(g, 550, y - 22, 550, y + 9, ink, 5);
      line(g, 170, y, 550, y, ink, 4);
      for (let i = 170; i < 550; i += 19) {
        line(g, i, y, i + 19, y + 12, ink, 2);
        line(g, i + 19, y, i, y + 12, ink, 2);
      }
    }
    for (const pair of rows)
      for (const a of pair) {
        const u = pos(a, t),
          y = screen(a.h);
        if (y < 110 || y > 1220 || a.gone) continue;
        if (kit && a.n > next) continue;
        slab(g, u - a.w / 2, y, a.w, 34, "#25405b", 17);
        slab(
          g,
          u - a.w / 2,
          y,
          a.w,
          21,
          a.crack ? "#c87d49" : a.amp ? "#8eddff" : "#63efb1",
          12,
        );
        if (a.crack) txt(g, "roto", u, y - 15, 19);
        if (a.n % 15 === 7 && a === pair[0]) {
          const alert = danger > 0 && zone === a.n;
          ring(g, 360, y, 174, alert ? "#ff6f8e88" : "#9f94ec55");
          for (let i = 0; i < 21; i++) {
            const r = 155 - ((i * 13 + t * 96) % 129),
              ang = i * 2.4 + t * 4;
            oval(
              g,
              360 + r * Math.cos(ang),
              y + r * Math.sin(ang),
              5,
              4,
              i % 2 ? "#c586ff" : "#90e2fc",
            );
          }
          oval(g, 360, y, 25, 25, "#0f0924");
          ring(
            g,
            360,
            y,
            36 + 8 * Math.sin(6 * t),
            alert ? "#ff6558" : "#e48ffe",
          );
          slab(g, 294, y - 87, 132, 34, "#241238", 13);
          txt(g, T.awayA, 360, y - 70, 22);
        }
        if (a.n % 15 === 13 && !a.crack && !gear.has(a.n)) {
          accessory(g, u, y - 26, a.n < 15 ? 1 : 2, false);
          txt(g, a.n < 15 ? T.hatA : T.rocketName, u, y - 90, 22);
        }
        if (a.spring || (a.n % 15 === 6 && !a.crack)) {
          if (!a.spring) {
            for (const side of sides)
              line(g, u + 42 * side, y, u + 54 * side, y - 19, "#e29244", 6);
            line(g, u - 54, y - 19, u + 54, y - 19, "#ffec7d", 8);
          }
          txt(g, a.spring ? "salta" : T.flyA, u, y - 49, 21);
        }
        if (a.crack)
          for (let i = -1; i <= 1; i++)
            line(g, u + 38 * i, y, u + 38 * i - 10, y + 23, "#743e38", 5);
        if (kit && a.n === next) {
          const w = kit.options[pair.indexOf(a)];
          ring(
            g,
            u,
            y - 55,
            57 + Math.sin(5 * t) * 3,
            retry && w === kit.target ? "#6bfff1" : "#ffe293",
          );
          c.item(
            g,
            w,
            kit.mode,
            u,
            y - 57,
            92,
            glows[+(c.hintOn && w === kit.target)],
          );
        }
        if (a.amp) txt(g, "↔", u, y + 10, 25, "#1d4059");
        if (a.spring)
          for (let i = 0; i < 3; i++)
            slab(g, u - 35, y - 10 - i * 10, 70, 8, "#ffdb55");
        if (a.n % 15 === 0) txt(g, "⚑", u + 230, y - 27, 52);
        if (a.n % 15 === 10 && a === pair[0] && !sleeping.has(a.n)) {
          const ex = enemy(a.n),
            ey = y - 119;
          for (const i of sides) {
            const tip = ey - 21 + Math.sin(t * 17) * 21;
            g.beginPath();
            g.moveTo(ex + i * 14, ey);
            g.quadraticCurveTo(ex + i * 50, tip - 15, ex + i * 71, tip);
            g.lineTo(ex + i * 51, ey + 12);
            g.lineTo(ex + i * 44, ey + 5);
            g.lineTo(ex + i * 28, ey + 21);
            g.fillStyle = "#67234b";
            g.fill();
            line(g, ex + i * 15, ey - 14, ex + i * 26, ey - 31, "#c4485a", 9);
          }
          oval(g, ex, ey, 37, 26, "#902d52");
          oval(g, ex, ey - 6, 34, 23, "#ff6073");
          for (const j of sides) oval(g, ex + j * 12, ey - 7, 6, 9, "#fff6ca");
        }
      }
    for (const i of sides) {
      const u = 360 + i * 344;
      slab(g, u - 16, 363, 32, 324, portal ? "#67edf576" : "#59a9c559", 15);
      for (let k = 0; k < 3; k++) {
        const y = 448 + k * 73;
        line(g, u - 7 * i, y - 11, u + 5 * i, y, "#d2ffff", 4);
        line(g, u - 7 * i, y + 11, u + 5 * i, y, "#d2ffff", 4);
      }
    }
    slab(g, 13, 229, 694, 43, "#102c4ad9", 14);
    txt(
      g,
      (metres > 0 ? numbers[tier - 1] : places[band]) + " · " + top * 10 + " m",
      360,
      251,
      22,
    );
    if (home === 0 || portal) {
      txt(
        g,
        "← izquierda",
        102,
        251,
        21,
        portal && edge < 0 ? "#71fff1" : "#fff",
      );
      txt(
        g,
        "derecha →",
        618,
        251,
        21,
        portal && edge > 0 ? "#71fff1" : "#fff",
      );
    }
    if (bandTime > 0) {
      slab(g, 230, 280, 260, 43, "#182246db", 12);
      txt(g, places[band], 360, 301, 25);
    }
    if (portal)
      ring(
        g,
        edge < 0 ? 705 : 15,
        screen(h),
        86 * (1.2 - portal) + 26,
        "#80ffff",
      );
    if (haloLive || haloFlash > 0) {
      const u = haloLive ? haloX() : savedHaloX,
        y = screen(haloHeight) - 37;
      actor(g, u);
      if (haloLive) {
        const coin = engine === 1 ? "#91fff0" : "#ffdd50";
        ring(g, u, y, 58, "#492541");
        ring(g, u, y, 53, coin);
        for (let i = 0; i < 12; i++) {
          const a = t * 2 + (i * Math.PI) / 6;
          oval(g, u + 56 * Math.cos(a), y + 56 * Math.sin(a), 4, 4, "#fff8cd");
        }
        const w = 7 + 14 * Math.abs(Math.cos(t * 6));
        oval(g, u, y, w + 3, 27, "#c6781c");
        oval(g, u, y - 2, w, 24, "#ffdf41");
        oval(g, u - 3, y - 8, w * 0.42, 11, "#fff7be");
      } else {
        const burst = 1 - haloFlash / 0.68;
        ring(g, u, y, 57 + burst * 105, "#ffe556", 1 - burst);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6,
            r = 67 + burst * 175;
          line(
            g,
            u + Math.cos(a) * r,
            y + Math.sin(a) * r,
            u + Math.cos(a) * (r + 25),
            y + Math.sin(a) * (r + 25),
            "#fff391",
            6,
          );
        }
      }
      g.restore();
      // The upper third may already be showing the word reward.
      const signX = clamp(u, 136, 584),
        signY = clamp(screen(h) + 125, 650, 888);
      const ink = haloLive ? "#8fffee" : "#ffdc57";
      slab(g, signX - 112, signY - 26, 224, 52, "#0a1835f5", 17);
      txt(
        g,
        haloLive ? (haloSide < 0 ? T.escapeLeft : T.escapeRight) : "+2   ◈",
        signX,
        signY,
        27,
        ink,
      );
      if (haloLive) {
        const a = signX + 94 * haloSide;
        for (const k of sides)
          line(g, a - 11 * haloSide, signY + 12 * k, a, signY, ink, 5);
        for (let j = 0; j < 4; j++) {
          const q = (t * 1.7 + j / 4) % 1;
          oval(g, u, signY - 35 - q * 145, 6 - q * 4, 6 - q * 4, ink);
        }
      }
    }
    if (armor) ring(g, x, screen(h) - 37, 46, "#fc6");
    if (pulse > 1.47)
      ring(g, x, screen(h) - 37, (1.9 - pulse) * 810 + 40, "#c6fbff");
    if (gust > 0) txt(g, x < 360 ? "→ → →" : "← ← ←", 360, 303, 36);
    if (!death) {
      if (thrust > 0 && engine === 2) accessory(g, x, screen(h) - 28, 2, true);
      if (phase > 0)
        ring(g, x, screen(h) - 37, 53, "#75feff", Math.min(1, phase / 3.6));
      runner(g, x, screen(h), t, phase ? "#ffdd53" : "#19bab1");
      if (thrust > 0 && engine === 1) accessory(g, x, screen(h) - 71, 1, true);
    }
    slab(g, 28, 159, 664, 54, "#142e4b", 22);
    txt(g, "⚑ " + home, 115, 185);
    txt(g, "▲ " + top + " / " + summit, 364, 185);
    txt(g, "↟ " + boosts, 595, 185);
    if (ready || death) {
      slab(g, 156, 481, 408, 90, "#153252");
      txt(g, ready ? "←   Drag to climb   →" : "↶  ⚑ " + home, 360, 527, 29);
      if (ready && !home) {
        slab(g, 232, 586, 256, 40, "#392832", 12);
        txt(g, "roto · breaks", 360, 606, 23, "#ffc397");
      }
    }
  }
  onSurge(c, () => {
    phase = 4;
    pulse = 0;
    gust = 0;
    armor = true;
  });
  return {
    draw,
    update,
    solve,
    down(p: Pt) {
      steer(p);
      cast();
    },
    act: cast,
    up() {
      heldSide = 0;
    },
    hint() {
      c.hintOn = c.assisted = true;
      if (kit) c.say(kit.target.es);
    },
    move(p: Pt) {
      if (c.ptr.down) steer(p);
    },
    dir(d: Dir) {
      if (d === "left" || d === "right")
        steer({ x: x + (d === "left" ? -91 : 91), y: 900 });
    },
    dbg: () => ({
      rows,
      nets,
      aim,
      rate: rate(),
      tier,
      drift,
      wraps,
      edge,
      portal,
      engine,
      thrust,
      flights,
      flightRow,
      haloX: haloX(),
      haloHeight,
      haloSide,
      haloLive,
      halos,
      haloFlash,
      zone,
      danger,
      armor,
      phase,
      stomps,
      shieldHits,
      gust,
      retry,
      turned,
      next,
      word: kit?.target.es,
      choice: kit?.options.indexOf(kit.target),
      gapText: Math.max(0, summit - top) + " ledges left",
      x,
      h,
      v,
      top,
      cam,
      home,
      bounces,
      drops,
      death,
      boosts,
      fragments,
      cleared: sleeping.size,
      ready,
    }),
  };
}
