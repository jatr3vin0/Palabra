import { plinth, token } from "./relief";
import { across, first, more, stage } from "../stage";
import { art, fill, floor, scene } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { slab, oval, line, runner, ring, retain, type G } from "./field";
export const arcoiris: GameDef = {
  id: "arcoiris",
  mechanic: "bridge-climb",
  name: { es: "Puentes de luz", en: "Bridges of Light" },
  theme: "water",
  icon: "🌈",
  goal: 8,
  howto: {
    es: "Sube por los arcos. La gema indicada detiene la inundación.",
    en: "Climb arcs and jump. The named gem pauses the flood.",
  },
  make: (c) => guided(c, "arcoiris", () => prism(c, true)),
};
type Island = { left: number; right: number; h: number };
type Arc = { x: number; h: number; span: number; life: number; sink: number; ink: number; paid?: boolean };
type Crab = { x: number; bar: Island; d: number; dead: boolean; guard: boolean; kind: string; lift: number };
const colors = ["#fd5378", "#ff9946", "#ffe873", "#47dbab", "#3cb0ff", "#7476ef", "#bd8dff"];
function surface(a: Arc, x: number) {
  const f = (x - a.x) / a.span;
  return f < 0 || f > 1 ? -Infinity : a.h + Math.sin(Math.PI * f) * 108;
}
function text(g: G, t: string, x: number, y: number, size = 26, color = "#fff") {
  g.fillStyle = color;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "900 " + size + "px system-ui";
  g.fillText(t, x, y);
}
const routes = [
  [0, -1, 1, -1, 0, 1, -1, 1, 0],
  [0, 1, 0, -1, 1, -1, 0, 1, -1],
  [0, -1, 1, 0, -1, 1, 0, -1, 1],
  [0, 1, -1, 1, -1, 0, 1, -1, 0],
];
export function prism(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "arcoiris", ["⤒", "↓"]);
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1,
    tiers = 6 + Number(level >= 4) + Number(level >= 8),
    peaks = 4;
  const zone = Math.floor((level - 1) / 2);
  const sky = ["#152e59", "#452b55", "#183f51", "#413668", "#71314d"];
  const [landscape, platform, patrol, guardian] = [
    ["lagoon", "platgrass", "crab", "horned1"],
    ["jungle", "platwood", "frogleap", "horned2"],
    ["sunset", "platstone", "wasp1", "horned3"],
    ["ruins", "platgrass", "frogleap", "owlred1"],
    ["peaks", "platcloud", "owlred2", "dragonblue"],
    ["snow", "platsnow", "bat", "dragonblue"],
    ["mine", "platbrass", "turtle", "horned3"],
    ["volcano", "platlava", "wasp1", "dragonred"],
    ["night", "platsteel", "bat", "owlred1"],
    ["palace", "platcloud", "dragonblue", "dragonviolet"],
  ][level - 1];
  const finalPeak = () => level === 10 && peak === peaks;
  const startingLives = c.lives;
  const health = c as GameCtx & { hud?: () => { shield: number; revive: number }; pushHud?: () => void };
  function protection() {
    const armor = health.hud?.();
    return c.lives + (armor?.shield ?? 0) + (armor?.revive ?? 0);
  }
  let integrity = 3, impact = 0, grace = 0, windup = 0;
  let ride = 0,
    originX = 0,
    originH = 0,
    destination = 0,
    landing = 0,
    trail = 0,
    charged = false;
  let climb = -1,
    nextRide = false;
  const hero = { x: 360, h: 0, v: 0, face: 1 };
  const land: Island[] = [],
    arcs: Arc[] = [],
    crabs: Crab[] = [];
  let arc: Arc | undefined,
    stone = -1,
    peak = 0,
    // Respawn keeps the best checkpoint. A fall changes which jump is reachable.
    footing = 0,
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
  let shift = 0, lastGem = -1, sameGem = 0;
  const lane = (i: number) => (i + shift) % 3;
  const gemX = (i: number) => {
    const b = land[shelf];
    return (b.left + b.right) / 2 + (i - 1) * (shelf ? 123 : 159);
  };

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
  const weak = (a: Crab) => a.x + (Math.floor(time) % 2 ? 1 : -1) * 22;
  const quota = () => Math.floor((c.goal * peak) / peaks);
  const soundAt = new Map<string, number>();
  function cue(key: Parameters<GameCtx["sfx"]>[0], x = hero.x, vol = 0.46, pitch = 0) {
    const now = performance.now();
    if (now - (soundAt.get(key) ?? -Infinity) < 145) return;
    soundAt.set(key, now);
    c.sfx(key, { pan: clamp((x - 360) / 500, -1, 1), vol, pitch });
  }
  const landingSound = () => {
    const k = platform === "platsnow" ? 2 : platform === "platcloud" ? 4 : platform === "platgrass" ? 0 : 3;
    cue(k < 2 ? "stepgrass" : k === 2 ? "stepsnow" : k === 3 ? "landstone" : "soft");
  };
  function gems(i: number) {
    if (c.cruising || !radio || cache || c.progress >= quota()) return;
    shelf = i;
    read = 3.8;
    climb = -1;
    jump = step = tap = 0;
    cache = c.round(3);
    // Rotate the whole rack. Keep the supplied words and their order intact.
    shift = !cache.sides && sameGem >= 2 && cache.options.indexOf(cache.target) === lastGem
      ? 1 + Math.floor(Math.random() * 2) : 0;

  }
  function cross() {
    if (ride || stone < 0 || stone === tiers) return;
    destination = stone + 1;
    const ledge = land[destination];
    landing = (ledge.left + ledge.right) / 2;
    if (Math.abs(landing - hero.x) < 105) landing += hero.x > landing ? -101 : 101;
    originX = hero.x;
    originH = hero.h;
    ride = 0.001;
    arc = undefined;
    hero.face = Math.sign(landing - originX) || 1;
    blink = 1.9;
    cue("flip", landing, 0.53);
  }
  function claim(i: number) {
    if (!cache || !cache.options[i]) return;
    const x = gemX(i),
      v = y(land[shelf].h + (stage.wide ? 146 : 219));
    const w = cache.target,
      ok = w === cache.options[(i + 3 - shift) % 3];
    const lives = protection();
    c.answer(ok, x, v);
    if (ok) {
      sameGem = lastGem === i ? sameGem + 1 : 1;
      lastGem = i;
      if (c.combo % 3 === 0 && integrity < 3) {
        integrity++;
        if (c.lives < startingLives) {
          c.lives++;
          health.pushHud?.();
        }
        c.fx.burst(276 + integrity * 42, 189, "#92faff", 16);
      }
      frost = 6;
      charged = true;
      cross();
      sea -= 65;
      boosts++;
      c.fx.burst(x, v, "#a6ffff", 15);
    } else {
      flawless = false;
      // Armor protects the climber. The prism only cracks on a paid mistake.
      if (protection() < lives && --integrity === 0 && !c.over) {
        c.fx.burst(360, 190, "#95faff", 38);
        c.finish(false);
      }
      sea = hero.h - 160;
      charged = false;
      blink = 2.4;
      c.fx.burst(x, v, "#ff7334", 28);
    }
    cache = undefined;
  }
  function spawn() {
    const b = land[high];
    grace = windup = rockH = 0;
    climb = -1;
    nextRide = false;
    ride = trail = 0;
    charged = false;
    hero.x = (b.left + b.right) / 2;
    hero.h = b.h;
    hero.v = 0;
    hero.face = hero.x > 360 ? -1 : 1;
    camera = b.h;
    sea = b.h - 190;
    blink = 2.5;
    arc = undefined;
    footing = stone = high;
    arcs.length = 0;
    held = step = tap = jump = cool = 0;
  }
  function setup() {
    high = 0;
    peak++;
    rockH = 0;
    hazard = level === 1 ? Infinity : level >= 5 ? 1.8 : 4;
    secret = shortcut = false;
    flawless = true;
    dwell = 0;

    land.length = crabs.length = 0;
    const plan = routes[(level + peak) % routes.length];
    let h = 0;
    for (let i = 0; i <= tiers; i++) {
      const side = plan[i],
        w = 330 - ((level + peak + i) % 3) * 22;
      const x = 360 + side * 159;
      const bar = { left: i ? x - w / 2 : 45, right: i ? x + w / 2 : 675, h };
      land.push(bar);
      if (i && (i === 1 || i === 2 || (i + peak) % 3 !== 0 || i === tiers)) {
        const kind = i === tiers ? guardian : level === 4 && i % 2 === 0 ? "wasp1"
          : level === 9 ? ["bat", "turtle", "frogleap", "wasp1"][i % 4]
          : level === 10 && i % 2 === 0 ? "dragonred" : patrol;
        crabs.push({ bar, x: bar.left + 48, d: 1, dead: false, guard: i === tiers, kind, lift: 0 });
      }
      h += 194 + ((i * 3 + level + peak) % 5) * 6;
    }
    frost = 0;
    warned = false;
    cache = undefined;
    spawn();
    gems(0);
  }
  setup();
  function cast() {
    if (
      ride ||
      read ||
      retry ||
      clear ||
      cool > 0 ||
      (stone < 0 && (!arc || arc.sink || hero.h < arc.h + 70)) ||
      c.over
    )
      return;
    if (cache) {
      if (stone !== shelf) return;
      const i = cache.options.findIndex((_, j) => Math.abs(gemX(j) - hero.x) < 53);
      if (i < 0) {
        const nearest = clamp(1 + Math.round((hero.x - gemX(1)) / (shelf ? 123 : 159)), 0, 2);
        tap = Math.sign(gemX(nearest) - hero.x);
        step = 0.16;
        return;
      }
      if (i >= 0) {
        claim(i);
        cool = 0.23;
        tap = step = 0;
      }
      return;
    }
    if (charged && stone >= 0 && stone < tiers) {
      charged = false;
      cross();
      return;
    }
    const span = hero.face * (frost > 0 ? 336 : 282);
    for (const a of arcs) if (a.h === hero.h && !a.sink) a.sink = 1;
    blink = Math.max(blink, 0.44);
    streak = time - lastCast < 1.75 ? streak + 1 : 1;
    lastCast = time;

    arc = { ink: casts % 7, x: hero.x, h: hero.h, span, life: 5.7, sink: 0 };
    arcs.push(arc);
    stone = -1;
    casts++;
    cool = 0.34;
    cue("pop", hero.x, 0.55, arc.ink);
  }
  function input(d: Dir) {
    if (read || ride) return;
    if (cache && (d === "up" || d === "down")) {
      cast();
      return;
    }
    if (d === "up") jump = 0.22;
    else if (d === "down") {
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
    retry = 0.8;
  }
  function shatter(a: Crab) {
    a.dead = true;
    broken++;
    impact = 0.06;
    cue(a.guard ? "boom" : a.kind === "turtle" ? "glass" : "popbig", a.x, a.guard ? 0.8 : 0.46);
    c.fx.burst(a.x, y(a.bar.h + a.lift) - 28, colors[stone % 7] ?? "#ffe99b", a.guard ? 44 : 23);
  }
  function tick(dt: number) {
    if (c.over) return;
    if (impact > 0) { impact -= dt; return; }
    dt *= c.speed;
    grace -= dt;
    // A perched creature shows its motion even while the tide is held.
    for (const a of crabs) {
      const beat = c.t * c.calm * 3 + a.bar.h;
      a.lift = a.guard || a.kind === "crab" || a.kind === "turtle" ? 0 :
        a.kind === "frogleap" ? 44 * Math.max(0, Math.sin(beat)) : 19 + 13 * Math.sin(beat);
    }
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    time += dt;
    blink -= dt;
    cool -= dt;
    step -= dt;
    jump -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (peak === peaks) c.finish(c.progress >= c.goal);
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
    if (ride) {
      ride = Math.min(1, ride + dt / 1.04);
      const u = ride * ride * (3 - 2 * ride);
      hero.x = originX + (landing - originX) * u;
      hero.h = originH + (land[destination].h - originH) * u + Math.sin(Math.PI * u) * 103;
      camera = originH + (land[destination].h - originH) * u;
      if (ride === 1) {
        ride = 0;
        trail = 0.82;
        footing = stone = destination;
        high = Math.max(high, stone);
        dwell = 0;
        hero.v = 0;
        step = tap = 0;
        landingSound();
        for (const a of crabs)
          if (!a.dead && a.bar === land[stone] && (!a.guard || (finalPeak() && c.progress >= c.goal))) shatter(a);
      }
      return;
    }
    if (nextRide) {
      nextRide = false;
      if (charged && stone >= 0 && stone < tiers && !(finalPeak() && stone === tiers - 1 && c.progress < c.goal)) {
        charged = false;
        cross();
        return;
      }
    }
    trail = Math.max(0, trail - dt);
    if (!cache) {
      frost -= dt;
      dwell += dt;
      if (!windup) hazard -= dt;
      if (hazard <= 3) rockH = 0;
      windup = Math.max(0, windup - dt);
      if (hazard < 0) {
        windup = Math.max(0.9, c.speed * 0.8);
        hazard = 5;
        cue(peak === 2 ? "wave" : "fall", hero.x, 0.48);
        rockX = peak === 2 ? (zone >= 3 ? 705 : 15) : hero.x;
        rockH = hero.h + (peak === 2 ? 35 : 460);
      }
      if (rockH && hazard > 3 && !windup) {
        if (peak === 2) rockX += dt * (zone >= 3 ? -365 : 365);
        else rockH -= dt * (peak === 4 ? 245 : 315);
        if (peak === 3 || (zone >= 2 && peak === 1)) rockX += Math.sin(time * 7) * dt * 199;
        if (Math.hypot(hero.x - rockX, hero.h + 32 - rockH) < 33 && blink <= 0) {
          rockH = 0;
          if (frost > 0) { frost = 0; cue("glass"); }
          else if (streak > 1) {
            streak = 0;
            cue("guard");
            blink = 1;
          } else hurt();
          return;
        }
      }
    }
    if (bonus > 0) {
      bonus -= dt;
      hero.x = clamp(hero.x + dt * 315 * (+c.held("right") - +c.held("left") || held || tap), 25, 695);
      if (Math.abs(hero.x - 360) < 54) {
        cue("coins");
        c.extraCoins += 6;
        bonus = 0;
        frost = 6;
      }
      if (bonus <= 0) {
        spawn();
        frost = 5;
      }
      return;
    }
    if (!cache && radio && hero.h - sea < 110 && !warned) {
      warned = true;
      c.say(T.prismFlood);
    }
    if (hero.h - sea > 190) warned = false;
    // The tide rises between calls. Listening is safe even during a replay.
    if (!cache && frost <= 0) sea += dt * (52 + level * 2.3 + peak * 4 + Math.min(38, Math.max(0, dwell - 3) * 7));
    for (const a of arcs) {
      a.life -= dt*(frost>0?.55:1);
      if (a.life <= 0 && !a.sink) a.sink = 1;
      if (a.sink) {
        if (!a.paid) {
          a.paid = true;
          cue("swish", a.x);
          if (a.life > 0 && a.ink === order % 7) {
            cue("glock", a.x, 0.5, order % 7);
            order++;
            c.extraCoins++;
            frost = Math.max(1.25, frost);

            if (order === 7) c.extraCoins += 10;
          }
          if (a.life > 0 && !secret && Math.abs(a.h - land[2].h) < 55 && Math.abs(a.x + a.span - land[2].left) < 162) {
            cue("magic");
            secret = true;
            bonus = 4;
            hero.x = 90;
          }
        }
        a.sink += dt * 1050;
        a.h -= a.sink * dt;
      }
    }
    retain(arcs, (a) => a.h > camera - 400);
    if (
      stone >= 0 &&
      !cache &&
      !read &&
      cool <= 0 &&
      c.progress < quota() &&
      stone >= (finalPeak() && c.progress === c.goal - 1 ? tiers - 1 :
        Math.floor(
          ((c.progress - Math.floor(((peak - 1) * c.goal) / peaks)) * tiers) /
            (quota() - Math.floor(((peak - 1) * c.goal) / peaks)),
        ))
    ) {
      gems(stone);
      if (cache) return;
    }
    if (climb >= 0) {
      if (cache || footing >= climb || c.held("left") || c.held("right")) climb = -1;
      else {
        const ledge = land[climb];
        const delta = (ledge.left + ledge.right) / 2 - hero.x;
        if (arc && !arc.sink) {
          tap = Math.sign(arc.span);
          step = 0.08;
          if ((hero.x - arc.x) / arc.span > 0.34) jump = 0.18;
        } else if (stone < 0) {
          tap = Math.abs(delta) > 15 ? Math.sign(delta) : 0;
          step = 0.08;
        } else if (cool <= 0) {
          hero.face = delta < 0 ? -1 : 1;
          cast();
        }
      }
    }
    const d = Number(c.held("right")) - Number(c.held("left")) || held || (step > 0 ? tap : 0);
    if (d) hero.face = d;
    if (stone >= 0 || (arc && !arc.sink)) grace = c.speed * 0.11;
    if (!cache && jump > 0 && grace > 0) {
      grace = 0;
      hero.v = shortcut ? 805 : 664;
      shortcut = false;
      arc = undefined;
      stone = -1;
      jump = 0;
      cue("jump");
    }
    const old = hero.h;
    hero.x = cache
      ? clamp(hero.x + d * 261 * dt, land[shelf].left, land[shelf].right)
      : clamp(hero.x + d * 261 * dt, 25, 695);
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
          if (hero.x >= b.left && hero.x <= b.right && old >= b.h && hero.h <= b.h) {
            if (hero.v < -100) landingSound();
            hero.h = b.h;
            hero.v = 0;
            footing = stone = i;
            arc = undefined;
            if (i > high) {
              high = i;
              dwell = 0;
              blink = Math.max(blink, 1.22);

              cue("bell", hero.x, 0.41, i);
            }
          }
        }
      }
    }
    camera += clamp(hero.h - camera, -500 * dt, 500 * dt);
    for (const a of crabs) {
      if (a.dead || cache) continue;
      const dash = a.kind === "wasp1" || a.kind === "bat" || a.kind === "dragonred";
      a.x += a.d * dt * (a.guard ? 132 : dash ? 114 + 74 * Math.sin(time * 5) : a.kind === "turtle" ? 42 : 84);
      if (a.x > a.bar.right - 32) a.d = -1;
      if (a.x < a.bar.left + 32) a.d = 1;
      for (const b of arcs)
        if (
          (b.sink || !a.guard) &&
          Math.abs(surface(b, a.guard ? weak(a) : a.x) - a.bar.h - 28) < (a.guard ? 49 : 36)
        ) {
          shatter(a);
          if (a.bar === land[2]) {
            shortcut = true;
            c.fx.popup(a.x, y(a.bar.h), "↑↑", "#fff");
          }

          break;
        }
      if (!a.dead && Math.abs(hero.x - a.x) < 42) {
        if ((hero.v < 0 || old > hero.h) && old >= a.bar.h + a.lift && hero.h <= a.bar.h + a.lift + 27) {
          hero.v = 315;
          stone = -1;
          arc = undefined;
          if (!a.guard) shatter(a);
          else blink = 1.2;
          stomp++;
          cue("boing");
        } else if (blink <= 0 && hero.v === 0 && Math.abs(hero.h - a.bar.h - a.lift) < 24) {
          if (frost > 0) {
            frost = 0;
            blink = 1.5;
            cue("glass");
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
    if ((!radio || c.progress >= quota()) && high === tiers && !crabs.some((a) => a.guard && !a.dead)) {
      if (flawless) c.extraCoins += 2;
      clear = 1.45;
      cue("confetti");
      for (let i = 0; i < 7; i++) c.fx.burst(100 + i * 85, 335 + (i % 2) * 165, colors[i], 15);

    }
  }
  function plan(index: number) {
    if (ride || read || clear || retry) return;
    if (bonus > 0) return { dx: Math.sign(360 - hero.x) };
    const target = land[Math.min(tiers, footing + 1)];
    const middle = (target.left + target.right) / 2;
    if (stone >= 0) {
      if (cache) {
        const dx = gemX(index) - hero.x;
        return Math.abs(dx) < 30 ? { cast: true } : { dx: Math.sign(dx) };
      }
      const next = land[Math.min(tiers, stone + 1)],
        guard = crabs.find((a) => !a.dead && a.bar === land[stone]);
      const x = stone === tiers && guard ? weak(guard) : (next.left + next.right) / 2;
      const face = x >= hero.x ? 1 : -1;
      if (cool > 0) return;
      return hero.face === face ? { cast: true } : { dx: face };
    }
    if (arc) {
      if (footing === tiers || (middle - arc.x) * Math.sign(arc.span) < -120) return { dy: 1 };
      const up = (hero.x - arc.x) / arc.span > 0.32;
      return { dy: up ? -1 : 0, dx: up && Math.abs(middle - hero.x) < 55 ? 0 : Math.sign(arc.span) };
    }
    if (Math.abs(middle - hero.x) > 28) return { dx: Math.sign(middle - hero.x) };
  }
  navigate(
    c,
    (word) => {
      const i = cache?.options.indexOf(word) ?? -1;
      if (i >= 0) travelTo(lane(i));
    },
    () => {
      read = reading(c, 0);
      step = held = tap = 0;
    },
  );
  function pilot() {
    travelTo(cache ? lane(cache.options.indexOf(cache.target)) : 0);
  }
  function travelTo(goal: number) {
    const p = plan(goal);
    step = 0;
    if (p?.dx) input(p.dx < 0 ? "left" : "right");
    if (p?.dy) input(p.dy < 0 ? "up" : "down");
    if (p?.cast) cast();
  }
  function draw(g: G) {
    g.fillStyle = sky[(zone + peak - 1) % sky.length];
    g.fillRect(0, 0, 720, 1000);
    const painted = scene(g, landscape, 0, { rise: clamp(camera / land[tiers].h, 0, 1) });
    g.save();
    g.beginPath();
    g.rect(stage.l, 214, stage.r - stage.l, 590);
    g.clip();
    if (impact > 0 && !cache) g.translate(5 * Math.sin(c.t * 85), 3);
    if (!painted) oval(g, 565 - 94 * zone, 315, 82, 82, "#ffce8a");
    if (zone >= 2 && !painted) oval(g, 542 - 94 * zone, 293, 68, 68, "#492c66");
    for (let i = 0; !painted && i < more(18); i++) {
      const x = across(i * 277),
        v = 158 + ((i * 137 + camera * 0.26) % 770);
      oval(g, x, v, 79, 16, "#a6e5ff36");
      oval(g, x + 17, v - 8, 38, 23, "#9de5ff26");
    }
    for (let i = 0; i < land.length; i++) {
      const a = land[i],
        v = y(a.h),
        w = a.right - a.left;
      if (v < 80 || v > 940) continue;
      plinth(g,a.left,v+29,w,24,frost>0?5:4,14);
      if (!fill(g, platform, a.left, v - 7, w, 55)) {
      for (let j = 0; j < 6; j++)
        oval(g, a.left + (w * (j + 0.5)) / 6, v + 23, w / 10, 25 + ((j * 27) % 34), "#433965");
      slab(g, a.left, v, w, 31, "#826088", 13);
      slab(g, a.left, v - 5, w, 16, "#63ddb8", 8);
      }
      if (i === (ride ? destination + 1 : footing + 1) && !cache) {
        const mid = (a.left + a.right) / 2;
        text(g, "⇧", mid, v - 37 + 8 * Math.sin(time * 6), 48, "#fff48a");
      }
      if (i === 2 && !secret && !cache) art(g, "gemyellow", a.left + 51, v + 13, 27);
      if (i === tiers) {
        if (!art(g, "e-finish", a.left + w / 2, v + 4, 104, { at: 1 })) {
        line(g, a.left + w / 2, v, a.left + w / 2, v - 85, "#fff");
        slab(g, a.left + w / 2, v - 85, 74, 44, "#ffa549");
        }
      }
    }
    if (ride || trail) {
      g.save();
      g.globalAlpha = ride ? 1 : trail / 0.82;
      if (ride) {
        const v = y(land[destination].h);
        ring(g, landing, v, 34 + 12 * Math.sin(ride * Math.PI), "#fef7a5");
        token(g,43,landing,v-14,54,ride*3,1-ride)||art(g, "gemyellow", landing, v - 14, 44, { alpha: 1 - ride });
      }
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        g.lineWidth = 7;
        g.strokeStyle = colors[k];
        for (let n = 0; n <= 32; n++) {
          const u = n / 32;
          g.lineTo(
            originX + (landing - originX) * u,
            y(originH + (land[destination].h - originH) * u + 103 * Math.sin(Math.PI * u)) + k * 6,
          );
        }
        g.stroke();
      }
      g.restore();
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
          v = y(a.bar.h) - 26 - a.lift;
        const size = a.guard ? finalPeak() ? 135 : 91 : 65;
        if (v + 24 - size < 214 || (cache && a.bar === land[shelf])) continue;
        const pic = art(g, a.kind, x, v + 24, size, { at: 1, flip: a.d < 0 });
        if (!pic) oval(g, x, v, 29, 21, a.guard ? "#ec9959" : "#de4e77");
        if (!pic) for (const k of [-1, 1]) {
          line(g, x + 15 * k, v + 7, x + 31 * k, v + 17 + 5 * Math.sin(time * 12), "#ff9565");
          oval(g, x + 12 * k, v - 15, 10, 11, "#fff");
          oval(g, x + 12 * k + a.d * 3, v - 14, 5, 6, "#132239");
        }
        if (a.guard) {
          ring(g, weak(a), v, 17, "#fff");
          text(g, "↓", weak(a), v - 49, 36, "#fff185");
        }
      }
    if (!retry) {
      g.save();
      g.translate(hero.x, y(hero.h));
      const zoom = stage.wide ? .84 : 1.32;
      g.scale(hero.face * zoom, zoom);
      runner(g, 0, 0, step > 0 || held ? time : 0, "#ffe090", { vy: -hero.v });
      g.restore();
      if (blink > 0) ring(g, hero.x, y(hero.h) - 54*zoom, 60*zoom, "#fef4a987");
    }
    if (!cache && rockH && hazard > 3) {
      const v = y(rockH);
      if (windup) ring(g, rockX, Math.max(257, v), 39 + 7 * Math.sin(time * 6), "#ffb661");
      art(g, level === 6 ? "icerock" : level === 8 || level === 10 ? "e-comet" :
        peak === 2 ? "bolt" : "rock", rockX, Math.max(257, v), 58);
    }
    if (bonus > 0) {
      slab(g, 0, 280, 720, 510, "#152141");
      text(g, String(Math.ceil(bonus)), 360, 360);
      art(g, "gemblue", 360, 590, 65);
      runner(g, hero.x, 630, time, "#4af");
    }
    if (frost > 0) slab(g, 0, 214, (720 * frost) / 8, 9, "#66e6ff", 0);
    else if (warned) text(g, "≈ ↑", 360, 256, 37, "#ffde74");
    g.restore();
    const tide = Math.min(886, y(sea));
    if (!floor(g, "river", stage.l - 20, tide, stage.r - stage.l + 40, stage.b + 20 - tide, { size: 300, ox: time * 26, oy: tide })) {
    g.fillStyle = "#158dcddd";
    g.fillRect(0, tide, 720, 1000 - tide);
    }
    for (let x = first(38); x <= stage.r + 20; x += 38) oval(g, x, tide + 4 * Math.sin(time * 5 + x), 22, 9, "#82e7ff");
    if (cache)
      for (let i = 0; i < cache.options.length; i++) {
        const x = gemX(i),
          v = y(land[shelf].h + (stage.wide ? 146 : 219)),
          w = cache.options[(i + 3 - shift) % 3];
        g.save();
        g.translate(x, v);
        g.rotate(Math.PI / 4);
        if (!art(g, "blk5", 0, 0, 92)) slab(g, -35, -35, 70, 70, "#327abf", 10);
        g.restore();
        c.item(g, w, cache.mode, x, v, 96, { box: 102, hl: +(c.hintOn && w === cache.target) });
      }
    slab(g, 0, 162, 720, 52, "#112744", 0);
    text(g, "▲ " + peak + " / " + peaks, 103, 189);
    for (let j = 0; j < 3; j++) token(g,41,318+j*42,189,37,time*.6,j<integrity?1:.2)||art(g, "gemblue", 318 + j * 42, 189, 34, { alpha: j < integrity ? 1 : 0.2 });
    text(
      g,
      "≈ " + Math.max(0, Math.floor((hero.h - sea) / 10)) + " m",
      596,
      189,
      24,
      hero.h - sea < 120 ? "#ff9770" : "#a1fffc",
    );
    if (clear || retry) {
      slab(g, 120, 390, 480, 85, "#14203b");
      text(g, clear ? "✓" : "↶", 360, 432, 30);
    }
  }
  onSurge(c, () => {
    sea -= 125;
    frost = 8;
  });
  return {
    update: tick,
    draw,
    solve: pilot,
    plan,
    act: cast,
    dir(d: Dir) {
      climb = -1;
      input(d);
    },
    down(p: Pt) {
      if (ride && charged && destination < tiers && p.y < y(hero.h) - 40) {
        nextRide = true;
        c.sfx("tick");
        return;
      }
      if (ride || cache) return;
      if (p.y < 875 && stone >= 0 && stone < tiers) {
        const next = land[stone + 1];
        if (Math.abs(y(next.h) - p.y) < 86 && p.x >= next.left - 15 && p.x <= next.right + 15) {
          hero.face = p.x < hero.x ? -1 : 1;
          if (charged) {
            cast();
            return;
          }
          climb = stone + 1;
          const mid = (next.left + next.right) / 2;
          hero.face = mid < hero.x ? -1 : 1;
          cast();
          return;
        }
      }
      if (stone === tiers) {
        const boss = crabs.find(a => a.guard && !a.dead);
        if (boss && Math.abs(p.x - boss.x) < 85 && Math.abs(p.y - y(boss.bar.h) + 50) < 95) {
          hero.face = weak(boss) < hero.x ? -1 : 1;
          cast();
          input("down");
          return;
        }
      }
      if (stone === tiers && arcs.some((a) => !a.sink)) {
        input("down");
        return;
      }
      if (p.y < 875) {
        hero.face = p.x > hero.x ? 1 : -1;
        cast();
        return;
      }
      cast();
    },
    up() {
      held = 0;
    },
    destroy: remove,
    dbg: () => ({
      read,
      hero,
      land,
      arcs,
      crabs,
      arc,
      high,
      footing,
      peak,
      stone,
      casts,
      stomp,
      broken,
      sea,
      camera,
      boosts,
      shift,
      cache,
      frost,
      shelf,
    }),
  };
}
