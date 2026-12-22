import { onInterrupt } from "./interrupt";
import { prismLedge, prismRoutes, prismScenery } from "./prismRoutes";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { thumbs } from "./thumbs";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { glass, slab, oval, line, runner, ring, retain, type G } from "./field";
export const arcoiris: GameDef = {
  id: "arcoiris",
  mechanic: "bridge-climb",
  name: { es: "Puentes de luz", en: "Bridges of Light" },
  theme: "water",
  icon: "🌈",
  goal: 3,
  howto: {
    es: "Sube por los arcos. La gema indicada detiene la inundación.",
    en: "Climb arcs and jump. The named gem pauses the flood.",
  },
  make: (c) =>
    guided(c, "arcoiris", () => thumbs(c, "arcoiris", prism(c, true))),
};
type Island = { left: number; right: number; h: number };
type Arc = {
  x: number;
  h: number;
  span: number;
  life: number;
  sink: number;
  ink: number;
  paid?: boolean;
};
type Crab = {
  x: number;
  bar: Island;
  d: number;
  dead: boolean;
  guard: boolean;
};
const colors = [
  "#fd5378",
  "#ff9946",
  "#ffe873",
  "#47dbab",
  "#3cb0ff",
  "#7476ef",
  "#bd8dff",
];
function surface(a: Arc, x: number) {
  const f = (x - a.x) / a.span;
  return f < 0 || f > 1 ? -Infinity : a.h + Math.sin(Math.PI * f) * 108;
}
function text(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 26,
  color = "#fff",
) {
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
export function prism(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    tiers = 6 + Number(level >= 4) + Number(level >= 8),
    peaks = 4;
  const route = prismRoutes[Math.min(prismRoutes.length - 1, Math.max(0, level - 1))];
  const scenery = prismScenery(route, level);
  const hero = { x: 360, h: 0, v: 0, face: 1 };
  const land: Island[] = [],
    arcs: Arc[] = [],
    crabs: Crab[] = [];
  let arc: Arc | undefined,
    stone = -1,
    peak = 0,
    high = 0,
    time = 0,
    camera = 0,
    sea = 0,
    held = 0,
    tap = 0,
    step = 0,
    cool = 0,
    jump = 0,
    blink = 0,
    retry = 0,
    clear = 0,
    broken = 0,
    casts = 0,
    stomp = 0;
  const y = (h: number) => 756 + camera - h;
  let cache: Round | undefined,
    shelf = 0,
    frost = 0,
    warned = false,
    boosts = 0;
  const gemX = (i: number) => {
    const b = land[shelf];
    return (b.left + b.right) / 2 + (i ? 1 : -1) * (shelf ? 87 : 145);
  };
  const words = [
      T.powerRed,
      T.orangeP,
      T.goldBell,
      T.pigmentGreen,
      T.powerBlue,
      T.indigoP,
      T.violetP,
    ],
    names = [T.insectP, T.combatP, T.monsterP, T.toyP];
  let order = 0,
    streak = 0,
    lastCast = -10,
    dwell = 0,
    hazard = 0,
    rockX = 0,
    rockH = 0,
    secret = false,
    bonus = 0,
    shortcut = false,
    flawless = true;
  // A tap fixes a physical destination, never the answer. Walking there is interruptible.
  let aimed = -1,
    approachDoor = false,
    caveX = -1;
  function cancelRoute() {
    aimed = caveX = -1;
    approachDoor = false;
  }
  function resetInput() {
    cancelRoute();
    held = tap = step = jump = 0;
  }
  let door = false,
    treasure = 0,
    roomColor = 0,
    doorTime = 0,
    missed = false;
  const entrance = () => land[2].left + 56;
  const jewel = (i: number) => 180 + 180 * i;
  function cave() {
    if (secret || !door || stone !== 2 || bonus || retry || clear) return;
    resetInput();
    secret = true;
    bonus = 7;
    treasure = 0;
    roomColor = peak % 3;
    hero.x = 58;
    if (radio) c.say(words[roomColor]);
    c.sfx("flip");
  }
  function explore(dt: number) {
    bonus -= dt;
    const d =
      +c.held("right") - +c.held("left") || held || (step > 0 ? tap : 0);
    if (d) caveX = -1;
    const speed = dt * 326;
    hero.x = clamp(
      hero.x + (caveX >= 0 ? clamp(caveX - hero.x, -speed, speed) : speed * d),
      39,
      681,
    );
    if (Math.abs(hero.x - caveX) < 1) caveX = -1;
    if (Math.abs(hero.x - jewel(roomColor)) < 38) {
      c.fx.burst(hero.x, 558, colors[roomColor], 22);
      treasure++;
      c.extraCoins += treasure;
      c.fx.popup(hero.x, 522, "+" + treasure, colors[roomColor]);
      c.sfx("good");
      roomColor = (roomColor + 1) % 3;
      if (treasure === 3) {
        bonus = 0;
        c.fx.burst(hero.x, 548, "#ffe184", 52);
      } else if (radio) c.say(words[roomColor]);
    }
    if (bonus <= 0) {
      bonus = 0;
      const retainedFrost = frost,
        previousSea = sea;
      const pendingInk = jewelDrop.ink,
        queuedInk = nextInk;
      spawn();
      jewelDrop.ink = pendingInk;
      nextInk = queuedInk;
      // Leaving the waterfall must not raise the tide or shorten a freeze.
      sea = Math.min(previousSea, sea);
      frost = Math.max(retainedFrost, treasure === 3 ? 8 : 2);
      hazard = 4;
      rockH = 0;
      if (treasure === 3) {
        shortcut = true;
        c.sfx("win");
      }
      if (radio && cache) c.say(cache.target.es);
      c.fx.popup(
        hero.x,
        y(hero.h) - 96,
        "+" + (treasure * (treasure + 1)) / 2,
        "#ffdf65",
      );
    }
  }
  const weak = (a: Crab) => a.x + (Math.floor(time) % 2 ? 1 : -1) * 22;
  function gems(i: number) {
    if (!radio || c.progress >= c.goal) return;
    shelf = i;
    cache = c.round(2);
  }
  function claim(i: number) {
    if (!cache || !cache.options[i]) return;
    const x = gemX(i),
      v = y(land[shelf].h + 102);
    const w = cache.target,
      ok = w === cache.options[i];
    c.answer(ok, x, v, undefined, true);
    c.setPrompt({ es: w.es, en: w.en, emoji: w.emoji, say: w.es });
    if (ok) {
      frost = route.frost;
      sea -= route.release;
      boosts++;
      c.fx.burst(x, v, "#a6ffff", 55);
      c.fx.popup(x, v - 64, "HIELO " + route.frost + " s", "#b8ffff");
    } else {
      // Debounce the miss without blocking a deliberate retry. Leave time
      // to reach either crystal before the tide can debit another life.
      cool = 0.32;
      sea = Math.min(sea + 48, hero.h - 65);
      missed = true;
      flawless = false;
      cache = c.round(2);
      blink = 2;
      return;
    }
    missed = false;
    cache = undefined;
  }
  // A color jewel is a physical bonus. Picture gems alone award lesson
  // credit. Keep one pending jewel so simultaneous arches cannot skip hues.
  const jewelDrop = { ink: -1, x: 0, h: 0, v: 0, age: 0, bounces: 0 };
  let points = 0,
    glory = 0,
    announce = 0,
    lastCall = -1,
    lastAt = -10,
    nextInk = 0;
  function nameColor(ink: number) {
    if (!radio || cache) return;
    announce = 0;
    if (ink === lastCall && time - lastAt < 3) return;
    lastCall = ink;
    lastAt = time;
    c.say(words[ink]);
  }
  function releaseJewel(a: Arc) {
    if (a.ink !== order % 7 || jewelDrop.ink >= 0) {
      points += 25;
      c.fx.popup(
        clamp(a.x + a.span / 2, 48, 672),
        y(a.h) - 92,
        "+25",
        colors[a.ink],
      );
      return;
    }
    const m = jewelDrop;
    m.ink = a.ink;
    m.x = clamp(a.x + a.span / 2, 52, 668);
    m.h = a.h + 118;
    m.v = 120;
    m.age = m.bounces = 0;
    c.fx.burst(m.x, y(m.h), colors[m.ink], 24);
    c.sfx("flip");
    nameColor(m.ink);
  }
  function fallJewel(dt: number) {
    glory -= dt;
    if (announce > 0 && !cache) {
      announce -= dt;
      if (announce <= 0) nameColor(order % 7);
    }
    const m = jewelDrop;
    if (m.ink < 0) return;
    m.age += dt;
    const old = m.h;
    m.v -= 850 * dt;
    m.h += m.v * dt;
    if (m.v < 0)
      for (let i = land.length - 1; i >= 0; i--) {
        const b = land[i],
          surface = b.h + 38;
        if (m.x < b.left || m.x > b.right || old < surface || m.h > surface)
          continue;
        m.h = surface;
        if (m.bounces < 2) {
          m.v = -0.46 * m.v;
          m.bounces++;
        } else m.v = 0;
        break;
      }
    if (m.h < sea || m.age >= 6 || m.h < camera - 162) {
      c.fx.burst(m.x, y(m.h), colors[m.ink], 14);
      c.fx.popup(
        clamp(m.x, 80, 640),
        clamp(y(m.h), 340, 755),
        "↻  " + words[m.ink],
        colors[m.ink],
      );
      nextInk = m.ink;
      m.ink = -1;
      announce = 0.4;
      return;
    }
    if (
      m.age < 0.18 ||
      Math.abs(hero.x - m.x) > 41 ||
      Math.abs(hero.h + 44 - m.h) > 61
    )
      return;
    const hue = m.ink;
    m.ink = -1;
    order++;
    const rainbow = order % 7 === 0,
      coins = rainbow ? 11 : 1;
    c.extraCoins += coins;
    points += rainbow ? 1000 : 100;
    frost = Math.max(frost, rainbow ? 6 : 1.25);
    if (rainbow) {
      glory = 1.8;
      sea -= 128;
      shortcut = true;
      for (let i = 0; i < 7; i++)
        c.fx.burst(90 + 90 * i, 430 + 55 * Math.sin(i), colors[i], 18);
    }
    c.fx.burst(m.x, y(m.h), colors[hue], rainbow ? 52 : 30);
    c.fx.popup(m.x, y(m.h) - 74, words[hue] + "  +" + coins, colors[hue]);
    c.sfx(rainbow ? "win" : "good");
    if (cache) announce = 0.48;
    else nameColor(order % 7);
  }
  function drawJewel(g: G) {
    const m = jewelDrop;
    for (let i = 0; i < 7; i++) {
      const x = 252 + i * 36;
      oval(g, x, 264, 13, 13, "#071732");
      oval(
        g,
        x,
        264,
        10,
        10,
        i < order % 7 || glory > 0 ? colors[i] : "#3a4865",
      );
      if (i === order % 7)
        ring(g, x, 264, 12 + Math.sin(time * 7) * 2, colors[i]);
    }
    if (points) text(g, "+" + points, 105, 259, 21, "#ffeb8b");
    if (glory > 0) {
      for (let i = 0; i < 7; i++) {
        g.strokeStyle = colors[i];
        g.lineWidth = 8;
        g.beginPath();
        g.arc(360, 571, 219 + i * 8, Math.PI, 2 * Math.PI);
        g.stroke();
      }
      text(g, "7 / 7    +11", 360, 447, 39, "#fff8b5");
    }
    if (m.ink < 0) return;
    const u = m.x,
      v = y(m.h);
    g.save();
    g.translate(u, v);
    const r = 31 + 4 * Math.sin(time * 8);
    ring(g, 0, 0, r, colors[m.ink]);
    g.rotate(0.15 * Math.sin(time * 4));
    g.fillStyle = colors[m.ink];
    g.beginPath();
    g.moveTo(-26, -7);
    g.lineTo(-14, -23);
    g.lineTo(14, -23);
    g.lineTo(26, -7);
    g.lineTo(0, 27);
    g.closePath();
    g.fill();
    g.fillStyle = "#ffffffa0";
    g.beginPath();
    g.moveTo(-24, -7);
    g.lineTo(-13, -21);
    g.lineTo(1, -21);
    g.lineTo(-8, -7);
    g.lineTo(0, 24);
    g.fill();
    g.fillStyle = "#17094c6b";
    g.beginPath();
    g.moveTo(24, -7);
    g.lineTo(8, -7);
    g.lineTo(0, 24);
    g.fill();
    line(g, -24, -7, 24, -7, "#fff9d9", 2);
    g.restore();
    text(g, words[m.ink], u, v - 49, 20, colors[m.ink]);
  }

  function spawn() {
    resetInput();
    lastCall = -1;
    jewelDrop.ink = -1;
    nextInk = order % 7;
    announce = 1;
    const b = land[high];
    hero.x = (b.left + b.right) / 2;
    hero.h = b.h;
    hero.v = 0;
    hero.face = hero.x > 360 ? -1 : 1;
    camera = b.h;
    sea = b.h - 190;
    blink = 2.5;
    arc = undefined;
    stone = high;
    arcs.length = 0;
    held = step = tap = jump = cool = 0;
  }
  function setup() {
    high = 0;
    peak++;
    hazard = 4;
    secret = shortcut = door = missed = false;
    doorTime = bonus = 0;
    flawless = true;
    dwell = 0;
    if (radio) c.say(names[peak - 1]);
    land.length = crabs.length = 0;
    let h = 0;
    for (let i = 0; i <= tiers; i++) {
      const bar = { ...prismLedge(route, peak, i), h };
      land.push(bar);
      if (i && (i === 2 || (i + peak) % 3 !== 0 || i === tiers))
        crabs.push({
          bar,
          x: bar.left + 48,
          d: 1,
          dead: false,
          guard: i === tiers,
        });
      h += route.rise + ((i * 3 + level + peak) % 5) * 5;
    }
    frost = 0;
    warned = false;
    cache = undefined;
    spawn();
    gems(0);
  }
  setup();
  function inSight(face: number) {
    if (!cache || shelf !== stone) return -1;
    // When both crystals lie ahead the near one blocks the far one.
    const first = face > 0 ? 0 : 1;
    for (let n = 0; n < 2; n++) {
      const i = n ? 1 - first : first,
        dx = (gemX(i) - hero.x) * face;
      if (dx > 0) return dx > 42 && dx < 221 ? i : -1;
    }
    return -1;
  }
  function aim(i: number) {
    if (
      !cache ||
      stone !== shelf ||
      clear ||
      retry ||
      bonus ||
      cool > 0 ||
      c.over
    )
      return;
    resetInput();
    aimed = i;
    hero.face = gemX(i) > hero.x ? 1 : -1;
    if (inSight(hero.face) === i) cast();
  }
  function cast(collect = true) {
    cancelRoute();
    if (bonus) return;
    if (
      retry ||
      clear ||
      cool > 0 ||
      (stone < 0 && (!arc || arc.sink || hero.h < arc.h + 70)) ||
      c.over
    )
      return;
    const shot = collect ? inSight(hero.face) : -1;
    if (shot >= 0) {
      claim(shot);
      if (missed) return;
    }
    const span = hero.face * (frost > 0 ? route.span : 282);
    for (const a of arcs) if (a.h === hero.h && !a.sink) a.sink = 1;
    blink = Math.max(blink, 0.44);
    streak = time - lastCast < 1.75 ? streak + 1 : 1;
    lastCast = time;
    if (streak > 2 && radio) c.say(streak > 4 ? T.fasterP : T.flyFast);
    arc = {
      ink: nextInk++ % 7,
      x: hero.x,
      h: hero.h,
      span,
      life: 5.7,
      sink: 0,
    };
    arcs.push(arc);
    stone = -1;
    casts++;
    cool = 0.34;
    c.sfx("pop");
  }
  function input(d: Dir) {
    cancelRoute();
    if (d === "up") jump = 0.22;
    else if (d === "down") {
      if (door && !secret && stone === 2) {
        resetInput();
        approachDoor = true;
        return;
      }
      for (const a of arcs) if (!a.sink) a.sink = 1;
    } else {
      hero.face = tap = d === "left" ? -1 : 1;
      step = 0.16;
    }
  }
  function hurt() {
    flawless = false;
    if (retry || clear || c.over) return;
    c.hurt(hero.x, y(hero.h) - 33);
    resetInput();
    retry = 0.8;
  }
  function tick(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    time += dt;
    blink -= dt;
    cool -= dt;
    step -= dt;
    jump -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (peak === peaks) c.finish(true);
        else setup();
      }
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        spawn();
      }
      return;
    }
    if (bonus > 0) {
      explore(dt);
      return;
    }
    if (door && !secret) {
      doorTime += dt;
      if (aimed < 0 && stone === 2 && Math.abs(hero.x - entrance()) < 44) {
        cave();
        return;
      }
    }
    frost -= dt;
    dwell += dt;
    hazard -= dt;
    if (radio && hazard <= 1 && hazard + dt > 1 && !cache) c.say(T.blCaution);
    if (hazard < 0) {
      hazard = 5;
      rockX = peak === 2 ? 15 : hero.x;
      rockH = hero.h + (peak === 2 ? 35 : 460);
    }
    if (rockH && hazard > 3) {
      if (peak === 2) rockX += dt * 365;
      else rockH -= dt * (peak === 4 ? 245 : 315);
      if (peak === 3) rockX += Math.sin(time * 7) * dt * 199;
      if (Math.hypot(hero.x - rockX, hero.h + 32 - rockH) < 33 && blink <= 0) {
        rockH = 0;
        if (frost > 0) frost = 0;
        else if (streak > 1) {
          streak = 0;
          blink = 1;
        } else hurt();
        return;
      }
    }
    if (radio && hero.h - sea < 110 && !warned) {
      warned = true;
      c.say(T.prismFlood);
    }
    if (hero.h - sea > 190) warned = false;
    if (frost <= 0 && !(missed && blink > 0.8))
      sea +=
        dt *
        (52 + route.tide +
          level * 2.3 +
          peak * 4 +
          Math.min(38, Math.max(0, dwell - 3) * 7));
    for (const a of arcs) {
      a.life -= dt;
      if (a.life <= 0 && !a.sink) a.sink = 1;
      if (a.sink) {
        if (!a.paid) {
          a.paid = true;
          if (a.life > 0) releaseJewel(a);
          if (
            a.life > 0 &&
            !door &&
            Math.abs(a.h - land[2].h) < 55 &&
            Math.min(
              Math.abs(a.x - entrance()),
              Math.abs(a.x + a.span - entrance()),
            ) < 152
          ) {
            door = true;
            doorTime = 0;
            c.fx.burst(entrance(), y(land[2].h) - 58, "#9ef9ff", 30);
            c.sfx("flip");
          }
        }
        a.sink += dt * 1050;
        a.h -= a.sink * dt;
      }
    }
    retain(arcs, (a) => a.h > camera - 400);
    let d =
      Number(c.held("right")) - Number(c.held("left")) ||
      held ||
      (step > 0 ? tap : 0);
    if (
      d ||
      (approachDoor && stone !== 2) ||
      (aimed >= 0 && (!cache || stone !== shelf))
    )
      cancelRoute();
    if (approachDoor) d = Math.sign(entrance() - hero.x);
    if (aimed >= 0) {
      const middle = (land[shelf].left + land[shelf].right) / 2;
      hero.face = gemX(aimed) > hero.x ? 1 : -1;
      if (inSight(hero.face) === aimed) cast();
      else d = Math.sign(middle - hero.x);
    }
    if (d) hero.face = d;
    if (jump > 0 && (stone >= 0 || (arc && !arc.sink))) {
      hero.v = shortcut ? 805 : 664;
      shortcut = false;
      arc = undefined;
      stone = -1;
      jump = 0;
      c.sfx("tick");
    }
    const old = hero.h;
    hero.x = clamp(hero.x + d * 261 * dt, 25, 695);
    if (arc) {
      const h = surface(arc, hero.x);
      if (!arc.sink && Number.isFinite(h)) hero.h = h;
      else arc = undefined;
    }
    if (!arc) {
      hero.v -= 1450 * dt;
      hero.h += dt * hero.v;
      stone = -1;
      if (hero.v <= 0) {
        for (const a of arcs) {
          const h = surface(a, hero.x);
          if (!a.sink && old >= h - 5 && hero.h <= h) {
            hero.h = h;
            hero.v = 0;
            arc = a;
          }
        }
        for (let i = 0; i < land.length; i++) {
          const b = land[i];
          if (
            hero.x >= b.left &&
            hero.x <= b.right &&
            old >= b.h &&
            hero.h <= b.h
          ) {
            hero.h = b.h;
            hero.v = 0;
            stone = i;
            arc = undefined;
            if (i > high) {
              high = i;
              if (i === 1 && !cache && radio) c.say(T.crabM);
              dwell = 0;
              blink = Math.max(blink, 1.22);
              if (cache && shelf < i) {
                shelf = i;
                c.say(cache.target.es);
              } else if (i === 3 && peak <= c.goal - peaks) gems(i);
              c.sfx("good");
            }
          }
        }
      }
    }
    fallJewel(dt);
    camera += clamp(hero.h - camera, -500 * dt, 500 * dt);
    for (const a of crabs) {
      if (a.dead) continue;
      a.x += a.d * dt * (a.guard ? 132 : 84);
      if (a.x > a.bar.right - 32) a.d = -1;
      if (a.x < a.bar.left + 32) a.d = 1;
      for (const b of arcs)
        if (
          (b.sink || !a.guard) &&
          Math.abs(surface(b, a.guard ? weak(a) : a.x) - a.bar.h - 28) <
            (a.guard ? 49 : 36)
        ) {
          a.dead = true;
          broken++;
          if (a.bar === land[2]) {
            shortcut = true;
            c.fx.popup(a.x, y(a.bar.h), "↑↑", "#fff");
          }
          c.fx.burst(a.x, y(a.bar.h) - 28, "#ffe99b", 14);
          break;
        }
      if (!a.dead && Math.abs(hero.x - a.x) < 42) {
        if (
          (hero.v < 0 || old > hero.h) &&
          old >= a.bar.h &&
          hero.h <= a.bar.h + 27
        ) {
          hero.v = 315;
          stone = -1;
          arc = undefined;
          if (!a.guard) a.dead = true;
          else blink = 1.2;
          stomp++;
          c.sfx("pop");
        } else if (
          blink <= 0 &&
          hero.v === 0 &&
          Math.abs(hero.h - a.bar.h) < 24
        ) {
          if (frost > 0) {
            frost = 0;
            blink = 1.5;
            c.fx.burst(hero.x, y(hero.h), "#b0fcff", 16);
            continue;
          }
          hurt();
          return;
        }
      }
    }
    if (hero.h < sea - 14 || hero.h < land[high].h - 390) {
      hurt();
      return;
    }
    if (high === tiers && !crabs.some((a) => a.guard && !a.dead)) {
      // A collapsing bridge may defeat the guard before the gem run ends.
      // Keep the outstanding word on this island, including after a miss.
      if (cache) return;
      if (radio && peak === peaks && c.progress < c.goal) {
        gems(tiers);
        return;
      }
      if (flawless) c.extraCoins += 2;
      clear = 1.45;
      c.sfx("good");
    }
  }
  function pilot() {
    if (clear || retry) return;
    if (bonus > 0) {
      input(hero.x < jewel(roomColor) ? "right" : "left");
      return;
    }
    const target = land[Math.min(tiers, high + 1)];
    const middle = (target.left + target.right) / 2;
    if (stone >= 0) {
      if (cache && stone === shelf) {
        if (aimed < 0) aim(cache.options.indexOf(cache.target));
        return;
      }
      const next = land[Math.min(tiers, stone + 1)];
      const guard = crabs.find((a) => !a.dead && a.bar === land[stone]);
      if (stone === tiers && guard) {
        hero.face = weak(guard) > hero.x ? 1 : -1;
        cast();
        return;
      }
      const center = (next.left + next.right) / 2;
      hero.face = center >= hero.x ? 1 : -1;
      tap = step = 0;
      cast();
      return;
    }
    if (arc) {
      if (high === tiers) {
        input("down");
        step = 0;
        return;
      }
      if ((middle - arc.x) * Math.sign(arc.span) < -120) {
        input("down");
        step = 0;
        return;
      }
      const f = (hero.x - arc.x) / arc.span;
      if (f > 0.32) {
        input("up");
        if (Math.abs(middle - hero.x) < 55) {
          step = 0;
          return;
        }
      }
      input(arc.span > 0 ? "right" : "left");
    } else if (Math.abs(middle - hero.x) > 28)
      input(middle > hero.x ? "right" : "left");
    else step = 0;
  }
  function draw(g: G) {
    g.fillStyle = ["#152e59", "#452b55", "#183f51", "#413668"][peak - 1];
    g.fillRect(0, 0, 720, 1000);
    if (scenery) g.drawImage(scenery, 0, 0);
    else horizon(g, c);
    oval(g, 565, 315, 82, 82, "#ffce8a");
    for (let i = 0; i < 18; i++) {
      const x = (i * 277) % 720,
        v = 158 + ((i * 137 + camera * 0.26) % 770);
      oval(g, x, v, 79, 16, "#a6e5ff36");
      oval(g, x + 17, v - 8, 38, 23, "#9de5ff26");
    }
    for (let i = 0; i < land.length; i++) {
      const a = land[i],
        v = y(a.h),
        w = a.right - a.left;
      if (v < 80 || v > 940) continue;
      for (let j = 0; j < 6; j++)
        oval(
          g,
          a.left + (w * (j + 0.5)) / 6,
          v + 23,
          w / 10,
          25 + ((j * 27) % 34),
          "#433965",
        );
      slab(g, a.left, v, w, 31, "#826088", 13);
      slab(g, a.left, v - 5, w, 16, "#63ddb8", 8);
      text(g, "◆ " + i, a.left + 48, v + 16, 18);
      if (i === 2 && !secret) {
        const u = entrance();
        slab(g, u - 47, v - 125, 94, 125, "#112d52", 33);
        if (door) slab(g, u - 37, v - 112, 74, 110, "#2db9ad", 26);
        for (let j = -3; j <= 3; j++) {
          const x =
            u +
            j * 12 +
            (door ? Math.sign(j) * Math.min(36, doorTime * 80) : 0);
          if (j === 0 && door) continue;
          line(g, x, v - 170, x, v - 4, "#78daff99", 10);
          line(
            g,
            x,
            v - 170 + ((time * 205 + (j + 3) * 19) % 130),
            x,
            v - 138 + ((time * 205 + (j + 3) * 19) % 130),
            "#ccf9ff",
            4,
          );
        }
        text(g, door ? "↓" : "secreto", u, v - 47, door ? 41 : 21, "#fff6ca");
      }
      if (i === tiers) {
        line(g, a.left + w / 2, v, a.left + w / 2, v - 85, "#fff");
        slab(g, a.left + w / 2, v - 85, 74, 44, "#ffa549");
      }
    }
    if (cache)
      for (let i = 0; i < cache.options.length; i++) {
        const x = gemX(i),
          v = y(land[shelf].h + 102),
          w = cache.options[i];
        g.save();
        if (aimed === i || (aimed < 0 && inSight(hero.face) === i)) {
          const color = aimed === i ? "#ffe279" : "#b1f7ff";
          ring(g, x, v, 51 + 3 * Math.sin(7 * time), color);
          if (aimed === i)
            for (let k = 1; k < 7; k++) {
              const t = (k + ((time * 4) % 1)) / 7;
              oval(
                g,
                hero.x + (x - hero.x) * t,
                y(hero.h) - 40 - 62 * t,
                4,
                4,
                color,
              );
            }
        }
        g.translate(x, v);
        g.rotate(Math.PI / 4);
        slab(g, -35, -35, 70, 70, "#327abf", 10);
        g.restore();
        c.item(g, w, cache.mode, x, v, 68, {
          hl: +(c.hintOn && w === cache.target),
        });
      }
    for (const a of arcs) {
      if (a.sink && a.h < camera - 160) continue;
      g.save();
      if (a.life < 1.5) g.globalAlpha = 0.65 + 0.28 * Math.cos(time * 18);
      for (let j = 0; j < 6; j++) {
        g.beginPath();
        for (let i = 0; i <= 30; i++) {
          const x = a.x + (a.span * i) / 30;
          g.lineTo(x, y(a.h + 108 * Math.sin((i * Math.PI) / 30)) + j * 5);
        }
        g.strokeStyle = colors[(j + a.ink) % 7];
        g.lineWidth = 6;
        g.stroke();
      }
      g.restore();
    }
    for (const a of crabs)
      if (!a.dead) {
        const x = a.x,
          v = y(a.bar.h) - 26;
        oval(g, x, v, 29, 21, a.guard ? "#ec9959" : "#de4e77");
        for (const k of [-1, 1]) {
          line(
            g,
            x + 15 * k,
            v + 7,
            x + 31 * k,
            v + 17 + 5 * Math.sin(time * 12),
            "#ff9565",
          );
          oval(g, x + 12 * k, v - 15, 10, 11, "#fff");
          oval(g, x + 12 * k + a.d * 3, v - 14, 5, 6, "#132239");
        }
        if (a.guard) {
          ring(g, weak(a), v, 17, "#fff");
          text(g, Math.floor(time) % 2 ? "cabeza" : "cola", x, v - 46, 22);
        } else if (a.bar === land[2]) text(g, T.crabM, x, v - 46, 19);
      }
    if (!retry) {
      g.save();
      g.translate(hero.x, y(hero.h));
      g.scale(hero.face * 0.84, 0.84);
      runner(
        g,
        0,
        0,
        step > 0 || held || aimed >= 0 || approachDoor ? time : 0,
        "#ffe090",
      );
      g.restore();
      if (blink > 0) ring(g, hero.x, y(hero.h) - 38, 43, "#fef4a987");
    }
    if (hazard <= 1 || (hazard > 3 && rockH)) {
      const u = hazard <= 1 ? clamp(hero.x, 83, 637) : rockX,
        v = hazard <= 1 ? 330 : y(rockH);
      if (hazard <= 1) slab(g, u - 79, v - 35, 158, 70, "#882941", 18);
      else {
        if (peak === 1)
          for (const j of [-1, 1])
            oval(
              g,
              u + j * 17,
              v - 14 + Math.sin(time * 30) * 4,
              13,
              10,
              "#c1f9ff",
            );
        if (peak === 2) line(g, u - 64, v, u, v, "#ed6a2f", 17);
        if (peak === 4)
          for (const j of [-1, 1])
            oval(g, u + j * 15, v - 16, 11, 11, "#bf7856");
        oval(
          g,
          u,
          v,
          23,
          21,
          peak === 1
            ? "#ffcb52"
            : peak === 2
              ? "#ff8a36"
              : peak === 3
                ? "#eee7fe"
                : "#d59765",
        );
        oval(
          g,
          u,
          v,
          peak === 3 ? 12 : 7,
          9,
          peak === 2 ? "#fff296" : "#372846",
        );
      }
      text(
        g,
        ["abeja", "fuego", "ojo", "oso"][peak - 1],
        u,
        v - (hazard <= 1 ? 0 : 38),
        22,
      );
    }
    text(
      g,
      names[peak - 1] + "  ·  ◆ " + words[order % 7] + "  ×" + streak,
      360,
      231,
      21,
      colors[order % 7],
    );
    for (const a of arcs)
      if (!a.sink) text(g, words[a.ink], a.x + a.span * 0.5, y(a.h) - 125, 20);
    text(g, route.name, 360, 259, 20, route.glow);
    drawJewel(g);
    if (frost > 0) text(g, "❄ " + Math.ceil(frost), 620, 255, 28, "#8dfffc");
    else if (radio && warned) text(g, T.prismFlood, 360, 298, 25, "#ffde74");
    const tide = Math.min(886, y(sea));
    g.fillStyle = "#158dcddd";
    g.fillRect(0, tide, 720, 1000 - tide);
    for (let x = 0; x <= 740; x += 38)
      oval(g, x, tide + 4 * Math.sin(time * 5 + x), 22, 9, "#82e7ff");
    slab(g, 0, 162, 720, 52, "#112744", 0);
    text(g, "▲ " + peak + " / " + peaks, 103, 189);
    text(g, high + " / " + tiers, 354, 189);
    text(
      g,
      "≈ " + Math.max(0, Math.floor((hero.h - sea) / 10)) + " m",
      596,
      189,
      24,
      hero.h - sea < 120 ? "#ff9770" : "#a1fffc",
    );
    if (bonus > 0) {
      slab(g, 0, 226, 720, 640, "#0f1939", 28);
      for (let j = 0; j < 9; j++) {
        const x = 40 + 80 * j;
        slab(g, x - 35, 235, 70, 555, "#192d51", 26);
        line(g, x, 323, x, 716, "#2b7393", 14);
        oval(g, x, 380 + ((time * 223 + j * 76) % 310), 6, 31, "#78dfee");
      }
      slab(g, 12, 654, 696, 117, "#285a77", 21);
      line(g, 26, 655, 692, 655, "#a7ffe0", 10);
      text(g, "SECRETO   " + Math.ceil(bonus) + " s", 360, 320, 32);
      slab(g, 160, 363, 400, 64, "#12203b", 18);
      text(
        g,
        words[roomColor] + "  ·  " + treasure + "/3",
        360,
        395,
        34,
        colors[roomColor],
      );
      for (let i = 0; i < 3; i++) {
        const x = jewel(i),
          v = 554 + 7 * Math.sin(time * 4 + i);
        g.save();
        if (Math.abs(caveX - x) < 38)
          ring(g, x, v, 45 + 3 * Math.sin(time * 8), "#fffad7");
        g.translate(x, v);
        g.rotate(Math.PI / 4);
        slab(g, -27, -27, 54, 54, colors[i], 8);
        slab(g, -21, -21, 26, 14, "#ffffff99", 4);
        g.restore();
        text(g, words[i], x, 486, 22);
      }
      if (caveX >= 0) ring(g, caveX, 631, 14, "#fff5be");
      runner(g, hero.x, 652, time, "#ffe37e");
    }
    const keys = ["←", "→", "↓", "↑", "🌈"];
    for (let i = 0; i < 5; i++) {
      glass(
        g,
        7 + 142 * i,
        885,
        135,
        108,
        i === 4 && stone >= 0 ? "#ddae62" : i === 3 ? "#227779" : "#294670",
      );
      text(g, keys[i], 74 + i * 142, 936, 48);
    }
    if (clear || retry) {
      slab(g, 120, 390, 480, 85, "#14203b");
      text(
        g,
        clear ? (order >= 7 ? "🌈  SUMMIT  🌈" : "SUMMIT") : "TRY AGAIN",
        360,
        432,
        30,
      );
    }
  }
  onSurge(c, () => {
    sea -= 125;
    frost = 8;
  });
  return {
    destroy: onInterrupt(resetInput),
    update: tick,
    draw,
    solve: pilot,
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    act: () => cast(),
    prismKit: () => ({ freeze: Math.max(0, frost), streak, spring: treasure === 3 || shortcut }),
    dir: input,
    down(p: Pt) {
      if (p.y < 875 && bonus > 0) {
        resetInput();
        caveX = clamp(p.x, 39, 681);
        return;
      }
      if (
        p.y < 875 &&
        door &&
        !secret &&
        stone === 2 &&
        !(
          cache &&
          shelf === stone &&
          Math.abs(p.x - gemX(0)) <= 76 &&
          Math.abs(p.y - y(land[shelf].h + 102)) <= 55
        ) &&
        Math.abs(p.x - entrance()) < 60 &&
        Math.abs(p.y - y(land[2].h) + 60) < 80
      ) {
        input("down");
        return;
      }
      if (p.y < 875) {
        if (
          cache &&
          shelf === stone &&
          Math.abs(p.y - y(land[shelf].h + 102)) <= 134
        ) {
          for (let i = 0; i < 2; i++)
            if (Math.abs(p.x - gemX(i)) <= 76) {
              aim(i);
              return;
            }
        }
        hero.face = p.x > hero.x ? 1 : -1;
        cast(false);
        return;
      }
      const i = Math.min(4, Math.floor(p.x / 142));
      if (i === 4) cast();
      else {
        input((["left", "right", "down", "up"] as Dir[])[i]);
        if (i < 2) held = tap;
      }
    },
    up() {
      held = 0;
    },
    dbg: () => ({
      aimed,
      caveX,
      approachDoor,
      secret,
      bonus,
      door,
      roomColor,
      treasure,
      jewelDrop,
      points,
      glory,
      order,
      shortcut,
      hero,
      land,
      arcs,
      crabs,
      arc,
      high,
      peak,
      stone,
      casts,
      stomp,
      broken,
      sea,
      camera,
      boosts,
      cache,
      frost,
      route: route.name,
      shelf,
    }),
  };
}
