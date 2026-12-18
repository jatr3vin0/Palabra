import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided, cue } from "./coach";
import type { GameCtx, GameDef, Round, Pt } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { slab, line, oval, ring, retain, type G } from "./field";
export const aviones: GameDef = {
  id: "aviones",
  mechanic: "vertical-shooter-planes",
  name: { es: "Escuadrilla del Pacífico", en: "Pacific Squadron" },
  icon: "✈️",
  theme: "water",
  goal: 3,
  howto: {
    es: "Recoge suministros, esquiva con piruetas y aterriza sobre el verde.",
    en: "Collect supplies, loop over danger and land on green.",
  },
  make: (c) => guided(c, "aviones", () => crossing(c, true)),
};
type Plane = Pt & {
  time: number;
  id: number;
  slot: number;
  alive: boolean;
  fired: boolean;
};
type Dot = Pt & { vx: number; vy: number };
function text(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 27,
  col = "#fff8e5",
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
function plane(
  g: G,
  x: number,
  y: number,
  size: number,
  col: string,
  bank = 0,
) {
  g.save();
  g.translate(x, y);
  const wide = Math.max(1, g.canvas.width / g.canvas.height / 0.72);
  g.scale((size * (1 - 0.34 * Math.abs(bank))) / Math.sqrt(wide), size);
  g.rotate(0.19 * bank);
  oval(g, 3, 9, 78, 16, "#00275455");
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.beginPath();
    g.moveTo(5, -26);
    g.lineTo(79, 0);
    g.lineTo(75, 21);
    g.lineTo(6, 14);
    g.closePath();
    g.fillStyle = col;
    g.fill();
    g.strokeStyle = "#122a46";
    g.lineWidth = 3;
    g.stroke();
    line(g, 16, -16, 67, 3, "#ffffff99", 4);
    line(g, 20, -15, 20, 11, "#d54937", 7);
    line(g, 29, -12, 29, 11, "#253658", 4);
    line(g, 69, 1, 66, 16, "#f45639", 6);
    g.restore();
  }
  for (const i of [-1, 1]) {
    slab(g, i * 40 - 8, -24, 16, 55, "#263e55", 7);
    line(g, i * 40 - 17, -25, i * 40 + 17, -25, "#fff8", 6);
    oval(g, i * 59, 5, 7, 7, "#f8e6b5");
  }
  slab(g, -32, 37, 64, 16, col, 7);
  oval(g, 0, 0, 15, 59, col);
  oval(g, 0, -16, 10, 19, "#172e48");
  line(g, -6, -22, 6, -22, "#9edbf5", 5);
  g.restore();
}
export function crossing(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const flyers: Plane[] = [],
    shots: Dot[] = [],
    rain: Dot[] = [],
    counts: number[] = [];
  const groups = 7 + Math.floor(level / 4),
    finalTime = groups * 4.35 + 1,
    max = 43 + level * 3;
  let x = 360,
    y = 785,
    tx = x,
    ty = y,
    t = 0,
    loops = 2,
    spin = 0,
    immune = 0,
    escort = 0,
    fire = 0,
    formation = 0,
    clears = 0,
    sweep = -1,
    sweeps = 0,
    evades = 0,
    heavy = max,
    attack = 0,
    landing = 0,
    aligned = 0,
    kills = 0,
    hull = 3;
  const carrier = () => 360 + 171 * Math.sin(landing * 1.19);
  const big = () => 360 + 193 * Math.sin((t - finalTime) * 1.18);
  let mark: Round | undefined,
    gunOn = true,
    crewY = -1,
    crewX = 360,
    whistle = 0,
    lost = 0,
    launched = 0,
    rescueFx = 0,
    lossX = 0,
    lossY = 0,
    retry = false,
    crew = 0,
    tag: Pt | undefined,
    tagCall: Round | undefined,
    skip = false,
    site = -1,
    siteY = 0,
    siteCall = 0,
    warned = 0,
    deckHits = 0,
    tower: Round | undefined,
    deck: Round | undefined,
    precision = 0,
    streak = 0;
  const ready = () => t >= finalTime && (!radio || c.progress >= c.goal);
  function parachute(dt: number) {
    if (whistle > 0) {
      whistle = Math.max(0, whistle - dt);
      if (!whistle) {
        crewY = 226;
        crewX = 360;
      }
    }
    if (crewY < 0) return;
    crewY += dt * 122;
    crewX = 360 + Math.sin((crewY - 226) * 0.014) * (34 + level * 3);
    if (crewY > 920) {
      crewY = -1;
      return;
    }
    if (Math.hypot(x - crewX, y - crewY) < 56) {
      crew++;
      crewY = -1;
      rescueFx = 1.4;
      lossX = x;
      lossY = y;
      c.extraCoins += 6;
      immune = Math.max(immune, 3);
      c.fx.burst(x, y, "#4bf4d4", 30);
      c.fx.popup(x, y - 95, "+6  ✚", "#9effcf");
      c.sfx("good");
    }
  }
  const sites = [T.portSite, T.lightSite, T.baseSite];
  const flags: (Round | undefined)[] = [];
  const offset = (r: Round | undefined) =>
    r ? (r.options.indexOf(r.target) * 2 - 1) * 73 : 0;
  function bomb() {
    const chosen = Math.round((x - 120) / 240);
    if (
      site < 0 ||
      Math.abs(x - 120 - chosen * 240) > 77 ||
      Math.abs(y - 230 - siteY) > 76
    )
      return;
    if (chosen === siteCall) {
      skip = true;
      c.extraCoins += 3;
      c.sfx("good");
    } else c.sfx("bad");
    c.fx.burst(120 + 240 * chosen, siteY, "#ffdc7a", 17);
    site = -1;
  }
  function launch() {
    if (skip) {
      skip = false;
      formation++;
      counts.push(0);
      return;
    }
    if (radio && !drop && !retry) {
      cue(c, "Find the matching formation");
      mark = c.round(2);
    }
    flags[formation] = mark;

    if (formation % 3 === 2 && radio) {
      site = siteCall = (Math.floor(formation / 3) + level) % 3;
      siteY = 215;
    }
    counts.push(0);
    for (let i = 0; i < 5; i++)
      flyers.push({
        id: formation,
        slot: i,
        time: -i * 0.37,
        x: 360,
        y: 52,
        alive: true,
        fired: false,
      });
    formation++;
  }
  function steer(p: Pt) {
    tx = clamp(p.x, 44, 676);
    ty = clamp(p.y, 441, 842);
  }
  function loop() {
    if (!spin && loops && !landing && !c.over) {
      loops--;
      spin = 1.5;
      c.sfx("jump");
    }
  }
  function keys(e: KeyboardEvent) {
    if (c.over || landing || e.repeat || e.metaKey || e.ctrlKey || e.altKey)
      return;
    if (e.code === "KeyF") gunOn = !gunOn;
    else if (e.code === "KeyB") bomb();
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  if (typeof window !== "undefined")
    window.addEventListener("keydown", keys, true);
  function hurt() {
    if (immune || spin) return;
    immune = 1.75;
    c.fx.burst(x, y, "#ff9155", 14);
    if (escort) {
      escort--;
      tag = { x: clamp(x + (escort ? 79 : -79), 60, 660), y: y - 168 };
      tagCall = drop ?? tower ?? mark;
      if (tagCall) c.say(tagCall.target.es);
      return;
    }
    if (--hull === 0) {
      hull = 3;
      c.hurt(x, y);
    } else c.sfx("bad");
  }
  let drop: Round | undefined,
    next = 1.6,
    dy = 0;
  function supplies(dt: number) {
    if (!radio) return;
    if (!drop && t >= next && c.progress < c.goal) {
      cue(c, "Catch the named supply");
      mark = drop = c.round(2);
      retry = false;
      if (++launched % 2 === 1 && crewY < 0 && !whistle) {
        whistle = 1.65;
        c.sfx("flip");
      }
      dy = 218;
    }
    if (!drop) return;
    dy += dt * 155;
    if (dy > 960) {
      dy = 218;
      c.say(drop.target.es);
      cue(c, "Catch the named supply");
      return;
    }
    for (let i = 0; i < 2; i++) {
      if (Math.hypot(x - (180 + 360 * i), y - dy) > 60) continue;
      const w = drop.target,
        ok = drop.options[i] === w;
      c.answer(ok, x, y, w, true);
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
      if (ok) {
        loops++;
        c.fx.burst(x, y, "#80ffe4", 27);
        c.fx.popup(x, y - 97, "↻ +1  ♥ +", "#80ffe4");
        immune = Math.max(immune, 3);
        hull = 3;
        escort = Math.min(2, escort + 1);
      } else {
        retry = true;
        c.fx.burst(x, y, "#ff7151", 31);
        escort = Math.max(0, escort - 1);
      }
      drop = undefined;
      next = t + 1.75;
      return;
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    fire -= dt;
    attack -= dt;
    spin = Math.max(0, spin - dt);
    immune = Math.max(0, immune - dt);
    const u = +c.held("right") - +c.held("left"),
      v = +c.held("down") - +c.held("up");
    if (u || v) steer({ x: x + dt * 565 * u, y: y + dt * 565 * v });
    const f = Math.min(
      1,
      (dt * 790) / Math.max(0.01, Math.hypot(tx - x, ty - y)),
    );
    x += (tx - x) * f;
    y += (ty - y) * f;
    if (landing) {
      landing += dt;
      if (
        landing > 2 &&
        Math.abs(x - carrier()) < 81 &&
        Math.abs(y - 694) < 100
      )
        aligned += dt;
      else aligned = 0;
      if (aligned > 1.1) {
        if (deck && Math.sign(y - 694) !== Math.sign(offset(deck))) {
          aligned = 0;
          deckHits++;
          if (!--hull) {
            hull = 3;
            c.hurt(x, y);
          } else c.sfx("bad");
        } else {
          if (Math.abs(x - carrier()) < 24) {
            precision++;
            c.extraCoins += 5;
          }
          hull = 3;
          c.finish(true);
        }
      } else if (landing > 13) {
        c.hurt(x, y);
        landing = 0.01;
      }
      return;
    }
    rescueFx = Math.sign(rescueFx) * Math.max(0, Math.abs(rescueFx) - dt);
    if (radio && ready() && !tower) {
      drop = undefined;
      cue(c, "Target the matching turret");
      tower = c.round(2);
    }
    if (!ready()) supplies(dt);
    if (radio && warned < 2 && t >= 9 + warned * 14) {
      warned++;
      c.say(T.loopPlane);
    }
    if (site >= 0) {
      siteY += dt * 105;
      if (siteY >= 375 && siteY - dt * 105 < 375) c.say(sites[site]);
      if (siteY > 870) site = -1;
    }
    if (tag && tagCall && drop && tagCall !== drop) tagCall = drop;
    if (tag) {
      tag.y += dt * 68;
      if (tag.y > 877) tag = undefined;
      else if (Math.hypot(x - tag.x, y - tag.y) < 64) {
        escort = Math.min(2, escort + 1);
        c.fx.burst(x, y, "#ffdf6c", 21);
        tag = undefined;
        c.sfx("good");
      }
    }
    parachute(dt);
    if (c.over) return;
    if (formation < groups && t > formation * 4.35 + 1) launch();
    if (sweeps < 2 && sweep < 0 && t > 10 + sweeps * 14) sweep = 160;
    if (sweep >= 0) {
      const old = sweep;
      sweep += dt * 368;
      if (old < y && sweep >= y) {
        if (spin) evades++;
        else hurt();
      }
      if (sweep > 976) {
        sweep = -1;
        sweeps++;
      }
    }
    if (gunOn && fire <= 0 && !spin) {
      fire = 0.139;
      shots.push({ x, y: y - 38, vx: 0, vy: -894 });
      for (let j = 0; j < escort; j++)
        shots.push({ x: x + (j ? 79 : -79), y, vx: 0, vy: -880 });
    }
    for (const a of flyers) {
      a.time += dt;
      const q = a.time,
        b = (a.id + level) % 3;
      a.x =
        b === 0
          ? 360 + 249 * Math.sin(q * 1.1)
          : b === 1
            ? 123 + q * 102
            : 591 - q * 105;
      a.y = 99 + q * (186 + level * 3);
      if (a.y < 200) continue;
      if (!a.fired && a.y > 315 && a.slot % 2 === 0) {
        a.fired = true;
        const angle = Math.atan2(y - a.y, x - a.x);
        rain.push({
          x: a.x,
          y: a.y,
          vx: 190 * Math.cos(angle),
          vy: 190 * Math.sin(angle),
        });
      }
      if (Math.hypot(a.x - x, a.y - y) < 46 && !spin) hurt();
    }
    if (ready() && attack <= 0) {
      attack = 1.25 - level * 0.025;
      for (let j = -2; j <= 2; j++)
        rain.push({ x: big(), y: 356, vx: 86 * j, vy: 221 - Math.abs(j) * 18 });
    }
    for (const a of rain) {
      a.x += dt * a.vx;
      a.y += dt * a.vy;
      if (Math.hypot(a.x - x, a.y - y) < 28) {
        hurt();
        a.y = 1120;
      }
    }
    for (const s of shots) {
      s.y += dt * s.vy;
      if (crewY > 0 && Math.hypot(s.x - crewX, s.y - crewY) < 32) {
        lost++;
        rescueFx = -1.3;
        lossX = crewX;
        lossY = crewY;
        c.fx.burst(crewX, crewY, "#ff7141", 36);
        c.fx.popup(crewX, crewY + 46, "✚ ×", "#ff8464");
        crewY = -1;
        s.y = 0;
        c.sfx("bad");
        continue;
      }
      for (const a of flyers)
        if (a.alive && a.y >= 201 && Math.hypot(s.x - a.x, s.y - a.y) < 40) {
          a.alive = false;
          kills++;
          s.y = 0;
          c.fx.burst(a.x, a.y, "#ffc46e", 8);
          c.sfx("pop");
          if (++counts[a.id] === 5) {
            clears++;
            if (
              !flags[a.id] ||
              flags[a.id]?.target === flags[a.id]?.options[a.id % 2]
            )
              escort = Math.min(2, escort + 1);
            streak++;
            if (streak >= 2) hull = 3;
            c.extraCoins += 3;
            c.sfx("good");
          }
          break;
        }
      if (
        ready() &&
        (!radio || tower) &&
        Math.abs(s.y - 303) < 55 &&
        Math.abs(s.x - big() - offset(tower)) < (tower ? 56 : 109)
      ) {
        heavy--;
        if (
          radio &&
          (heavy === Math.floor((max * 2) / 3) || heavy === Math.floor(max / 3))
        ) {
          cue(c, "Target the matching turret");
          tower = c.round(2);
        }
        s.y = 0;
        c.fx.burst(big(), 304, "#fff6a5", 3);
        if (heavy <= 0) {
          landing = 0.01;
          if (radio) {
            cue(c, "Land on the matching side");
            deck = c.round(2);
          }
          rain.length = shots.length = flyers.length = 0;
          c.sfx("good");
          break;
        }
      }
    }
    retain(rain, (a) => a.y < 1000 && a.x > 0 && a.x < 720);
    retain(shots, (s) => s.y > 156);
    if (flyers.some((a) => a.alive && a.y >= 1040)) streak = 0;
    retain(flyers, (a) => a.alive && a.y < 1040);
  }
  function solve() {
    if (c.over) return;
    if (!gunOn) gunOn = true;
    if (landing) {
      steer({ x: carrier(), y: 694 + offset(deck) * 0.72 });
      return;
    }
    if (sweep > 0 && sweep < y && y - sweep < 312) loop();
    if (drop && dy > 451) {
      steer({ x: 180 + 360 * drop.options.indexOf(drop.target), y: 661 });
      return;
    }
    let dest = 360;
    if (ready())
      dest =
        360 + 193 * Math.sin((t - finalTime + 0.42) * 1.18) + offset(tower);
    else {
      const a = flyers.find((b) => b.time > -0.35 && b.y < 721);
      if (a) {
        const q = a.time + 0.31,
          b = (a.id + level) % 3;
        dest =
          b === 0
            ? 360 + 249 * Math.sin(q * 1.1)
            : b === 1
              ? 123 + q * 102
              : 591 - q * 105;
      }
    }
    for (const s of rain)
      if (s.y > y - 113 && s.y < y && Math.abs(s.x - dest) < 55)
        dest += dest > 360 ? -102 : 102;
    steer({ x: dest, y: 735 });
  }
  function draw(g: G) {
    const water = g.createLinearGradient(0, 0, 720, 1000);
    water.addColorStop(0, "#07417b");
    water.addColorStop(0.5, "#007e9c");
    water.addColorStop(1, "#023665");
    g.fillStyle = water;
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
    for (let i = 0; i < 53; i++) {
      const u = (i * 217) % 720,
        v = (t * 178 + i * 327) % 1020;
      line(g, u, v, u + 18, v - 3, "#b8fff448", 4);
    }
    for (let i = 0; i < 3; i++) {
      const u = 49 + i * 311,
        v = ((t * 129 + i * 679) % 1590) - 277;
      for (let j = 3; j > 0; j--)
        oval(
          g,
          u,
          v,
          131 + 9 * j + 3 * Math.sin(j + t * 2),
          198 + 10 * j,
          "#8affea24",
        );
      oval(g, u, v, 131, 198, "#71d8c9");
      oval(g, u, v, 108, 180, "#ffe4a0");
      oval(g, u, v, 94, 162, "#54a36c");
      for (let j = 0; j < 33; j++) {
        const a = u + 65 * Math.sin(j * 4) * Math.cos(j * 3),
          b = v + 130 * Math.cos(j * 3);
        oval(g, a + 3, b + 7, 19, 20, "#124745");
        oval(g, a, b, 18, 19, j % 3 ? "#27715b" : "#36a269");
        oval(g, a - 3, b - 5, 12, 10, j % 3 ? "#439c63" : "#89c75f");
      }
    }
    if (landing) {
      const u = carrier(),
        v = Math.min(694, landing * 362);
      slab(g, u - 119, v - 266, 238, 525, "#354763", 48);
      slab(g, u - 87, v - 241, 174, 480, "#778492", 22);
      for (const j of [-1, 1])
        line(g, u + j * 73, v - 210, u + j * 73, v + 211, "#ffdd86", 5);
      slab(g, u - 76, v - 110, 152, 202, "#59df91", 24);
      if (deck)
        deck.options.forEach((w, i) =>
          c.item(g, w, deck!.mode, u, v + (i ? 61 : -61), 78, {
            hl: +(c.hintOn && w === deck!.target),
          }),
        );
      ring(g, u, v, 54, "#fff", Math.min(1, aligned / 1.1));
      text(g, "⚑ " + Math.ceil(13 - landing), 360, 327, 37);
    }
    if (ready() && !landing) {
      plane(g, big(), 308, -1.52, "#a04749");
      if (tower)
        tower.options.forEach((w, i) =>
          c.item(g, w, tower!.mode, big() + (i ? 73 : -73), 305, 79, {
            hl: +(c.hintOn && w === tower!.target),
          }),
        );
      slab(g, 175, 207, (370 * heavy) / max, 13, "#ffc057", 6);
    }
    for (const a of flyers) if (a.y > 165) plane(g, a.x, a.y, -0.59, "#fa8354");
    for (const a of flyers) {
      const r = flags[a.id];
      if (r && a.slot === 0 && a.y > 231)
        c.item(g, r.options[a.id % 2], r.mode, a.x, a.y, 62);
    }
    if (tag && tagCall) {
      c.item(g, tagCall.target, tagCall.mode, tag.x, tag.y, 74);
      text(g, "+1 ✈", tag.x, tag.y - 54, 23);
    }
    if (whistle > 0) {
      slab(g, 258, 231, 204, 62, gunOn ? "#a33934" : "#166960", 14);
      text(
        g,
        (gunOn ? "Ⅱ  !  " : "✓  ") + "✚ " + whistle.toFixed(1),
        360,
        263,
        30,
      );
      line(g, 360, 298, 360, 405, "#fff5b2", 3);
    }
    if (crewY > 0) {
      const u = crewX,
        v = crewY;
      for (let j = -1; j <= 1; j++) {
        line(g, u + j * 42, v - 48, u + j * 9, v, "#fff4d7", 3);
        oval(
          g,
          u + j * 33,
          v - 53 + 9 * Math.abs(j),
          24,
          21,
          j ? "#ff9b48" : "#fff7dc",
        );
      }
      slab(g, u - 14, v - 7, 28, 41, "#21b8a0", 7);
      oval(g, u, v - 12, 14, 15, "#ffc487");
      line(g, u - 12, v - 15, u + 12, v - 15, "#162648", 8);
      text(g, "✚", u, v + 13, 22);
      ring(g, u, v, 39, gunOn ? "#ff7752" : "#56ffcb");
    }
    if (rescueFx)
      ring(
        g,
        lossX,
        lossY,
        40 + 90 * (1.4 - Math.abs(rescueFx)),
        rescueFx > 0 ? "#8effd7" : "#ff8c6d",
      );
    if (site >= 0) {
      for (let i = 0; i < 3; i++) {
        oval(g, 120 + i * 240, siteY, 91, 48, "#274234");
        text(g, sites[i], 120 + i * 240, siteY, 24);
      }
      ring(g, x, y - 230, 48, "#fff");
    }
    for (const a of rain) {
      oval(g, a.x, a.y, 12, 12, "#ff5c40");
      oval(g, a.x, a.y, 6, 6, "#fffc8c");
    }
    for (const s of shots) line(g, s.x, s.y, s.x, s.y + 26, "#faffb6", 7);
    if (sweep > 0) {
      line(g, 0, sweep, 720, sweep, "#ef4b5e", 18);
      line(g, 0, sweep, 720, sweep, "#ffebb4", 6);
      text(g, "↻", 360, sweep + 43, 54);
    }
    for (let j = 0; j < escort; j++)
      plane(g, x + (j ? 79 : -79), y + 43, 0.48, "#ffe479");
    if (drop && !landing)
      drop.options.forEach((w, i) => {
        const u = 180 + i * 360;
        oval(g, u, dy - 60, 60, 28, "#fceda6");
        for (const j of [-1, 1])
          line(g, u + j * 55, dy - 55, u, dy, "white", 3);
        c.item(g, w, drop!.mode, u, dy, 88, {
          hl: +(c.hintOn && w === drop!.target),
        });
      });
    const a = (spin * Math.PI * 2) / 1.5;
    g.save();
    g.translate(x, y - 68 * (1 - Math.cos(a)));
    g.scale(1, Math.cos(a));
    plane(g, 0, 0, 0.84, "#f9ffff", clamp((tx - x) / 150, -1, 1));
    g.restore();
    if (immune || spin) ring(g, x, y, 65, "#befff8");
    slab(g, 20, 155, 680, 51, "#112e4f", 18);
    text(g, formation + " / " + groups, 129, 181);
    text(g, "◆ " + clears, 347, 181);
    text(g, "♥ ".repeat(hull), 578, 181, 24, "#ff9481");
    if (!landing) {
      for (const i of [0, 1])
        slab(g, 15 + i * 529, 866, 159, 122, "#123553", 28);
      if (crewY > 0 || whistle)
        slab(g, 15, 866, 159, 122, gunOn ? "#ac4532" : "#116550", 28);
      text(g, gunOn ? "Ⅱ" : "▶", 94, 910, 34);
      text(g, gunOn ? "HOLD FIRE" : "FIRE", 94, 956, 22);
      text(g, site >= 0 ? "◎" : "✚ " + crew, 621, 922, 37);
      slab(g, 195, 866, 330, 122, "#123553", 32);
      text(g, "↻   " + loops, 360, 929, 46);
    }
  }
  onSurge(c, () => {
    rain.length = 0;
    escort = 2;
    immune = 3;
  });
  return {
    draw,
    update,
    solve,
    down(p: Pt) {
      if (!landing && p.y > 853) {
        if (p.x < 180) gunOn = !gunOn;
        else if (p.x > 540) bomb();
        else loop();
      } else steer({ x: p.x, y: p.y - 48 });
    },
    move(p: Pt) {
      if (c.ptr.down) steer({ x: p.x, y: p.y - 48 });
    },
    destroy() {
      if (typeof window !== "undefined")
        window.removeEventListener("keydown", keys, true);
    },
    act: loop,
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    dbg: () => ({
      t,
      x,
      y,
      heavy,
      deckHits,
      precision,
      gunOn,
      drop,
      dy,
      crewX,
      crewY,
      lost,
      whistle,
      tag,
      site,
      siteCall,
      siteY,
      deck,
      tower,
      retry,
      ready: ready(),
      crew,
      streak,
      formation,
      kills,
      clears,
      escort,
      spin,
      loops,
      sweep,
      evades,
      hull,
      landing,
      aligned,
    }),
  };
}
