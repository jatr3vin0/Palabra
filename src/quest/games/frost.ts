import { frostBank, frostRoutes, frostScenery } from "./frostRoutes";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { axes, thumbs } from "./thumbs";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { glass, oval, runner, slab, ring, line, retain, type G } from "./field";
export const nieve: GameDef = {
  id: "nieve",
  mechanic: "snow-roll",
  name: { es: "Alud de palabras", en: "Word Avalanche" },
  icon: "❄️",
  theme: "night",
  goal: 3,
  howto: {
    es: "Lanza nieve. Empuja las bolas. El paquete indicado duplica tu fuerza.",
    en: "Throw snow. Push snowballs. The named package doubles your power.",
  },
  make: (c) => guided(c, "nieve", () => thumbs(c, "nieve", frost(c, true))),
};
type Ice = { left: number; right: number; y: number };
type Foe = {
  x: number;
  ice: Ice;
  dir: number;
  snow: number;
  max: number;
  thaw: number;
  gone: boolean;
  timer: number;
  hp?: number;
  angry?: boolean;
  mark?: boolean;
  attack?: number;
  leap?: number;
  lift?: number;
  forecast?: { heard: boolean; wait: number };
  covered?: number;
};
type Ball = Pt & {
  dx: number;
  dy: number;
  life: number;
  hits: number;
  marked?: boolean;
};
type Flake = Pt & { speed: number; life: number };
const floor = 843;
const drawText = (
  g: G,
  t: string,
  x: number,
  y: number,
  s = 25,
  col = "#f6fcff",
) => {
  g.font = "900 " + s + "px system-ui";
  g.fillStyle = col;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
};
export function frost(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const terrain = frostRoutes[Math.min(frostRoutes.length - 1, Math.max(0, level - 1))];
  const sceneArt = frostScenery(terrain, level);
  const hero = { x: 360, y: floor, vx: 0, vy: 0, dir: 1 };
  const ice: Ice[] = [],
    foes: Foe[] = [],
    snow: Flake[] = [],
    shots: Flake[] = [],
    rolls: Ball[] = [],
    loot: Pt[] = [];
  let round = 0,
    ground = 0,
    hold = 0,
    tap = 0,
    walking = 0,
    jump = 0,
    down = 0,
    firing = false,
    clock = 0,
    blink = 0,
    throwTime = 0,
    retry = 0,
    clear = 0,
    chain = 0,
    thaws = 0,
    launches = 0,
    shield = false,
    falls = 0;
  const stages = 5;
  let supply: Round | undefined,
    boost = 0,
    voice = 0,
    extra = false;
  const boxes: Pt[] = [];
  const colors = [T.powerRed, T.powerBlue, T.goldBell, T.pigmentGreen],
    weather = [T.windF, T.hailF, T.snowStorm];
  const potions: (Pt & { kind: number; ttl: number })[] = [];
  const durations = [0, 0, 0, 0],
    dyes = ["#ff6777", "#67afff", "#ffde42", "#63ec95"];
  const effects = ["»", "❄ ×2", "↔", "↑"];
  const keys = ["←", "→", "↓", "↑", "❄"];
  const noAction = () => {};
  function announce(text: string, done: () => void = noAction) {
    if (radio)
      (c.say as (word: string, played: () => void) => void)(text, done);
  }
  const edgeX = (b: Ice) => (b.left > 15 ? b.left + 36 : b.right - 36);
  let ride: Ball | undefined,
    gate = false,
    saves = 0,
    vault = 0,
    empty = 0,
    mount = 0,
    arm = 0,
    missed = false;
  let mountBall: Ball | undefined;
  const vaultX = () => ((round + level) % 2 ? 86 : 634);
  function stock(r: number) {
    if (!radio || c.progress >= c.goal) return;
    supply = c.round(2);
    missed = false;
    const bar = ice[r];
    boxes.length = 0;
    boxes.push(
      { x: bar.left + 85, y: bar.y - 36 },
      { x: bar.right - 85, y: bar.y - 36 },
    );
    arm = 1.1;
    voice = 2;
  }
  function grab() {
    if (!supply || arm > 0 || ride || ground <= 0) return;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (Math.abs(b.y - hero.y + 36) > 18 || Math.abs(hero.x - b.x) > 43)
        continue;
      const w = supply.target,
        ok = w === supply.options[i];
      c.answer(ok, b.x, b.y, w, true);
      c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
      if (ok) {
        boost = terrain.boost;
        durations[terrain.flask] = Math.max(durations[terrain.flask], terrain.reserve);
        blink = Math.max(2, blink);
        shield = true;
        c.fx.burst(b.x, b.y, "#fff25e", 49);
        c.fx.popup(b.x, b.y - 58, colors[terrain.flask] + "  +" + terrain.reserve + " s", dyes[terrain.flask]);
      } else {
        boost = 0;
        // Cover the repeat delay and the new crate's arming time.
        blink = Math.max(blink, 3.35);
        missed = true;
      }
      supply = undefined;
      voice = 1.9;
      break;
    }
  }
  function start() {
    hero.x = 360;
    hero.y = floor;
    hero.vx = hero.vy = 0;
    hero.dir = 1;
    blink = 3.65;
    ground = 0.12;
    hold = walking = jump = down = throwTime = 0;
    firing = false;
  }
  function setup() {
    round++;
    start();
    ice.length =
      foes.length =
      snow.length =
      shots.length =
      rolls.length =
      loot.length =
        0;
    for (let i = 0; i < 4; i++) {
      const bar = { ...frostBank(terrain, round, i), y: floor - i * 159 };
      ice.push(bar);
      const n =
        i === 0 ? 2 : i === 3 || i === (round % 2) + 1 || level >= 6 ? 2 : 1;
      for (let j = 0; j < n; j++) {
        const boss = i === 3 && !j && (round === stages || round === 3);
        foes.push({
          x:
            bar.left +
            (bar.right - bar.left) * (n === 1 ? 0.5 : j ? 0.83 : 0.17),
          ice: bar,
          dir: j ? -1 : 1,
          snow: 0,
          max: boss ? 6 : 3,
          hp: boss ? 3 : 1,
          attack: boss ? (level - 1 + (round === stages ? 1 : 0)) % 3 : 0,
          mark: i === 2 && !j,
          thaw: 0,
          gone: false,
          timer: 2 + i * 0.53 + j,
        });
      }
    }
    extra = false;
    boost = 0;
    supply = undefined;
    stock(3);
    ride = mountBall = undefined;
    potions.length = 0;
    vault = mount = empty = 0;
    gate = false;
    durations.fill(0);
    saves = 0;
  }
  setup();
  function damage() {
    if (blink > 0 || clear || retry || c.over) return;
    blink = 2;
    if (shield) {
      shield = false;
      c.sfx("bad");
      return;
    }
    c.hurt(hero.x, hero.y - 30);
    ride = mountBall = undefined;
    mount = 0;
    retry = 0.85;
  }
  function launch(a: Foe) {
    if ((a.hp ?? 1) > 1) {
      a.hp!--;
      a.timer = 1.55;
      a.forecast = undefined;
      a.angry = true;
      c.fx.burst(a.x, a.ice.y - 34, "#b2f4ff", 30);
      c.fx.popup(a.x, a.ice.y - 92, "❄ " + a.hp, "#ffdf72");
      a.snow = 0;
      a.dir *= -1;
      blink = 1.7;
      a.x = a.dir > 0 ? a.ice.left + 42 : a.ice.right - 42;
      c.sfx("jump");
      return;
    }
    a.gone = true;
    launches++;
    rolls.push({
      x: a.x,
      y: a.ice.y,
      dx: hero.dir * 504,
      dy: 0,
      life: 3.1,
      hits: 0,
      marked: a.mark,
    });
    mountBall = rolls[rolls.length - 1];
    mount = 0.35;
    if (!gate && rolls.length === 1) announce(T.gateF);
    loot.push({ x: a.x, y: a.ice.y - 36 });
    c.sfx("pop");
  }
  function fire() {
    if (clear || retry || throwTime > 0 || c.over) return;
    for (const a of foes)
      if (
        !a.gone &&
        a.snow >= a.max &&
        Math.abs(a.x - hero.x) < 83 &&
        Math.abs(a.ice.y - hero.y) < 55
      ) {
        launch(a);
        throwTime = 0.26;
        return;
      }
    snow.push({
      x: hero.x,
      y: hero.y - 32,
      speed: hero.dir * 540,
      life: durations[2] > 0 ? 0.98 : 0.55,
    });
    throwTime = 0.205;
    c.sfx("tick");
  }
  function roll(dt: number) {
    for (const b of rolls) {
      b.life -= dt;
      b.x += b.dx * dt;
      if (b.x < 28 || b.x > 692) {
        b.dx = -b.dx;
        b.x = clamp(b.x, 28, 692);
      }
      const before = b.y;
      b.dy += dt * 1520;
      b.y += dt * b.dy;
      for (const bar of ice)
        if (
          before <= bar.y &&
          b.y >= bar.y &&
          b.x >= bar.left &&
          b.x <= bar.right
        ) {
          if (b.dy > 200) falls++;
          b.dy = 0;
          b.y = bar.y;
        }
      for (const a of foes)
        if (
          !a.gone &&
          a.max <= 3 &&
          Math.abs(b.y - a.ice.y) < 53 &&
          Math.abs(b.x - a.x) < 59
        ) {
          a.gone = true;
          b.hits++;
          c.extraCoins += b.hits;
          if (b.hits === 2) announce(T.chargeTwo);
          if (b.hits === 3) announce(T.snowThree);
          const kind = b.marked ? 3 : (round + launches) % 4;
          potions.push({ x: a.x, y: a.ice.y - 32, kind, ttl: 6 });
          if (b.hits === 1) announce(colors[kind]);
          c.fx.popup(
            a.x,
            a.ice.y - 82,
            "×" + b.hits + "  ◆ +" + b.hits,
            dyes[kind],
          );
          chain = Math.max(chain, b.hits);
          loot.push({ x: clamp(a.x + 38, 24, 696), y: a.ice.y - 22 });
          c.fx.burst(a.x, a.ice.y - 33, "#cafbff", 14);
          c.sfx("good");
          if (b.hits >= 2) shield = true;
        }
    }
    retain(rolls, (b) => b.life > 0);
  }
  const livePotion = (p: { ttl: number }) => p.ttl > 0;
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    clock += dt;
    voice -= dt;
    arm -= dt;
    boost -= dt;
    blink -= dt;
    throwTime -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (round === stages) c.finish(true);
        else setup();
      }
      return;
    }
    if (retry) {
      retry -= dt;
      if (retry <= 0) {
        retry = 0;
        start();
      }
      return;
    }
    walking -= dt;
    for (let i = 0; i < 4; i++) durations[i] = Math.max(0, durations[i] - dt);
    for (const p of potions) {
      p.ttl -= dt;
      if (p.ttl > 0 && Math.hypot(p.x - hero.x, p.y - hero.y + 32) < 55) {
        p.ttl = 0;
        durations[p.kind] =
          durations[p.kind] > 0 ? Math.min(12, durations[p.kind] + 3) : 7;
        c.fx.burst(p.x, p.y, dyes[p.kind], 26);
        c.fx.popup(
          hero.x,
          hero.y - 86,
          colors[p.kind] + " " + effects[p.kind],
          dyes[p.kind],
        );
        c.sfx("good");
      }
    }
    retain(potions, livePotion);
    if (mount > 0 && mountBall && jump > 0 && !ride && mountBall.life > 0) {
      ride = mountBall;
      mount = jump = down = 0;
      c.sfx("pop");
    }
    mount -= dt;
    if (ride && (ride.life <= 0 || jump > 0 || down > 0)) {
      ground = 0.12;
      ride = undefined;
    }
    jump -= dt;
    ground -= dt;
    down -= dt;
    const d =
      Number(c.held("right")) - Number(c.held("left")) ||
      hold ||
      (walking > 0 ? tap : 0);
    if (d) hero.dir = d;
    hero.vx +=
      (d * (durations[0] > 0 ? 402 : 302) - hero.vx) *
      Math.min(1, dt * (d ? 13 : 8));
    hero.x = clamp(hero.x + hero.vx * dt, 24, 696);
    if (jump > 0 && (ground > 0 || (durations[3] > 0 && hero.y > 355))) {
      hero.vy = -765;
      ground = jump = 0;
      c.sfx("pop");
    }
    const old = hero.y;
    hero.vy += dt * 1510;
    hero.y += hero.vy * dt;
    if (hero.vy >= 0)
      for (const bar of ice)
        if (
          (down <= 0 || bar.y === floor) &&
          old <= bar.y &&
          hero.y >= bar.y &&
          hero.x >= bar.left &&
          hero.x <= bar.right
        ) {
          hero.vy = 0;
          hero.y = bar.y;
          ground = 0.11;
        }
    if (!ride && hero.vy >= 0 && down <= 0)
      ride = rolls.find(
        (b) =>
          Math.abs(hero.x - b.x) < 43 && old <= b.y - 66 && hero.y >= b.y - 78,
      );
    if (ride) {
      hero.x = ride.x;
      hero.y = ride.y - 74;
      hero.vy = 0;
      ground = 0.12;
      if (!gate && Math.abs(hero.x - 360) < 39) {
        gate = true;
        vault = 9;
        shield = true;
        boost = Math.max(6, boost);
        c.fx.burst(360, hero.y, "#ffdf78", 30);
        c.fx.popup(360, hero.y - 70, vaultX() < 360 ? "↙ ★" : "★ ↘", "#fff493");
        c.sfx("good");
      }
    }
    if (vault > 0) {
      vault -= dt;
      if (!ride && Math.abs(hero.x - vaultX()) < 63 && hero.y > floor - 92) {
        vault = 0;
        c.extraCoins += 5;
        c.sfx("good");
        c.fx.confetti(720);
        c.fx.popup(hero.x, hero.y - 96, "+5", "#ffdc62");
      }
    }
    grab();
    if (
      !supply &&
      voice <= 0 &&
      radio &&
      (missed || (!foes.length && round === stages && c.progress < c.goal))
    ) {
      stock(1);
      extra = true;
    }
    if (
      !supply &&
      !extra &&
      voice <= 0 &&
      c.goal - c.progress > stages - round
    ) {
      stock(1);
      extra = true;
    }
    if (firing) fire();
    for (const p of snow) {
      p.x += dt * p.speed;
      p.life -= dt;
      for (const a of foes)
        if (
          !a.gone &&
          !a.leap &&
          a.snow < a.max &&
          Math.abs(a.ice.y - 32 - p.y) < 40 &&
          Math.abs(p.x - a.x) < 40
        ) {
          p.life = 0;
          if (a.forecast) {
            a.forecast = undefined;
            a.timer = 1.3;
          }
          a.snow = Math.min(
            a.max,
            a.snow + (boost > 0 || durations[1] > 0 ? 2 : 1),
          );
          if (a.mark && radio && a.snow === a.max) {
            announce(T.behindF);
            voice = 2;
          }
          a.thaw =
            a.snow === a.max
              ? 5 - (a.max > 3 ? 3 - (a.hp ?? 3) : 0) * 0.8
              : 2.2;
          c.fx.burst(p.x, p.y, "#faffff", 4);
          break;
        }
    }
    retain(snow, (p) => p.life > 0);
    roll(dt);
    retain(foes, (a) => !a.gone);
    for (const a of foes) {
      if (a.covered) a.covered = Math.max(0, a.covered - dt);
      if (a.leap) {
        a.leap = Math.max(0, a.leap - dt);
        a.lift = Math.sin((Math.PI * a.leap) / 0.76) * 80;
        a.x = clamp(a.x + a.dir * dt * 255, a.ice.left + 34, a.ice.right - 34);
        if (Math.hypot(a.x - hero.x, a.ice.y - a.lift - hero.y) < 51) damage();
        if (!a.leap) {
          c.fx.burst(a.x, a.ice.y - 10, "#d8f6ff", 23);
          c.sfx("pop");
        }
        continue;
      }
      if (a.snow) {
        if (
          radio &&
          a.snow === a.max &&
          a.thaw > 1.3 &&
          a.thaw - dt <= 1.3 &&
          (voice <= 0 || a.mark || a.max > 3)
        ) {
          c.say(T.thaw);
          voice = 1.7;
        }
        a.thaw -= dt;
        if (a.thaw <= 0) {
          a.angry = true;
          a.snow--;
          a.thaw = 0.5;
          thaws++;
        }
      }
      if (a.snow >= a.max) continue;
      a.x +=
        dt *
        a.dir *
        (a.snow ? 22 : (a.angry ? 120 : 70) + level * 4 + round * 6);
      if (a.x > a.ice.right - 33) a.dir = -1;
      if (a.x < a.ice.left + 33) a.dir = 1;
      if (
        !a.snow &&
        Math.abs(hero.y - a.ice.y) < 51 &&
        Math.abs(hero.x - a.x) < 42
      )
        damage();
      if (a.max > 3 && !a.snow) {
        if (a.timer <= 1 + dt && !a.forecast && radio) {
          const call = { heard: false, wait: 0 };
          a.forecast = call;
          announce(weather[a.attack ?? 0], () => {
            call.heard = true;
          });
        }
        a.timer -= dt;
        // Keep moving during a busy radio. Never wait indefinitely for a missing clip.
        if (
          a.timer <= 0 &&
          a.forecast &&
          !a.forecast.heard &&
          a.forecast.wait < 1.6
        ) {
          a.forecast.wait += dt;
          a.timer = 0;
          continue;
        }
      }
      if (a.max > 3 && !a.snow && a.timer <= 0) {
        a.forecast = undefined;
        if (!a.attack) {
          a.dir = hero.x > a.x ? 1 : -1;
          a.leap = 0.76;
          c.sfx("jump");
        } else if (a.attack === 2) {
          if (foes.length < 10)
            foes.push({ ...a, hp: 1, max: 3, dir: -a.dir, angry: true });
          else
            for (const minion of foes)
              if (minion.max === 3 && !minion.snow) {
                minion.angry = true;
                minion.dir = hero.x < minion.x ? -1 : 1;
              }
          c.fx.burst(a.x, a.ice.y - 43, "#df86ff", 24);
        } else {
          const spread =
            level >= 7 && round === stages && (a.hp ?? 3) < 3 ? 2 : 1;
          for (let i = -spread; i <= spread; i++)
            shots.push({
              x: a.x,
              y: a.ice.y - 26,
              speed: (hero.x > a.x ? 101 : -101) + i * 93,
              life: 3,
            });
        }
        a.attack = ((a.attack ?? 0) + 1) % 3;
        a.timer = 2.9 - (round === stages ? 0.04 * (level - 1) : 0);
      }
    }
    for (const p of shots) {
      p.x += dt * p.speed;
      p.life -= dt;
      p.y += dt * 167;
      const cover = foes.find(
        (a) =>
          a.snow === a.max &&
          Math.hypot(p.x - a.x, p.y - a.ice.y + 33) < (a.mark ? 65 : 42),
      );
      if (cover) {
        p.life = 0;
        saves++;
        if (cover.mark || saves % 2 === 0) shield = true;
        if (cover.mark) {
          cover.covered = 0.32;
          cover.thaw = Math.min(5, cover.thaw + 0.65);
          c.fx.burst(cover.x, cover.ice.y - 33, "#7dfdd2", 19);
        }
        c.sfx("tick");
        continue;
      }
      if (Math.hypot(p.x - hero.x, p.y - hero.y + 32) < 31) {
        p.life = 0;
        damage();
      }
    }
    retain(shots, (p) => p.life > 0);
    for (const p of loot)
      if (Math.hypot(p.x - hero.x, p.y - hero.y + 34) < 50) {
        p.y = 0;
        if (chain >= 2 && c.extraCoins < stages) c.extraCoins++;
        c.sfx("good");
      }
    retain(loot, (p) => p.y > 0);
    if (!foes.length) {
      empty += dt;
      if (
        !radio ||
        (!missed && !supply && (round !== stages || c.progress >= c.goal))
      ) {
        if (vault <= 0 && (!rolls.length || gate || empty > 3.1))
          clear = level === 1 && round < stages ? 0.68 : 1.45;
      }
    }
  }
  function steer(d: Dir) {
    if (d === "up") jump = 0.22;
    else if (d === "down") {
      down = 0.23;
      ground = 0;
    } else {
      walking = 0.15;
      hero.dir = tap = d === "left" ? -1 : 1;
    }
  }
  function pilot() {
    if (retry || clear) return;
    let best = Infinity,
      t: Foe | undefined;
    for (const a of foes) {
      if (a.gone) continue;
      const score = Math.abs(hero.x - a.x) + 4 * a.ice.y - a.snow * 48;
      if (score < best) {
        best = score;
        t = a;
      }
    }
    if (!t && supply) {
      const b = boxes[supply.options.indexOf(supply.target)],
        top = b.y + 36;
      if (Math.abs(b.x - hero.x) > 14) steer(b.x < hero.x ? "left" : "right");
      else walking = 0;
      if (
        ground > 0 &&
        Math.abs(hero.y - top) > 40 &&
        (hero.y !== floor || top !== ice[1].y || Math.abs(b.x - hero.x) < 172)
      )
        steer(hero.y > top ? "up" : "down");
    }
    if (!t) return;
    const dx = t.x - hero.x,
      dy = t.ice.y - hero.y;

    if (supply) {
      const top = boxes[0].y + 36;
      const bx =
        (hero.y > top + 165
          ? 360
          : boxes[supply.options.indexOf(supply.target)].x) - hero.x;
      if (Math.abs(bx) > 18) steer(bx < 0 ? "left" : "right");
      else walking = 0;
      if (
        ground > 0 &&
        hero.y > top + 40 &&
        (hero.y !== floor || top !== ice[1].y || Math.abs(bx) < 172)
      )
        steer("up");
      if (ground > 0 && hero.y < top - 40 && Math.abs(bx) < 75) steer("down");
      if (Math.abs(dy) < 43 && Math.abs(dx) < 220) {
        hero.dir = dx < 0 ? -1 : 1;
        fire();
      }
      return;
    }
    if (ground > 0 && dy < -62) steer("up");
    if (ground > 0 && dy > 62) steer("down");
    if (Math.abs(dx) > 36) steer(dx < 0 ? "left" : "right");
    else walking = 0;
    if (Math.abs(dy) < 43 && Math.abs(dx) < 322) {
      hero.dir = dx < 0 ? -1 : 1;
      fire();
    }
  }
  // The arena stretches to the screen edges. Scale artwork around each
  // contact point so the character still stands on its physical platform.
  function anchor(g: G, x: number, y: number, aspect: number, size = 1) {
    g.save();
    g.translate(x, y);
    g.scale(size * aspect, size);
    g.translate(-x, -y);
  }
  function draw(g: G) {
    const wide = axes(c).wide;
    const aspect = wide > 1 ? Math.min(1, 1000 / 875 / wide) : 1;
    if (sceneArt) g.drawImage(sceneArt, 0, 0);
    else horizon(g, c);
    drawText(g, terrain.name, 360, 238, 23, terrain.glare);
    for (let i = 0; i < 110; i++)
      oval(
        g,
        (i * 273 + 12 * Math.sin(clock + i)) % 720,
        200 + ((i * 97 + clock * 48) % 669),
        2,
        2,
        "#cceaffaa",
      );
    for (const a of ice) {
      slab(g, a.left, a.y, a.right - a.left, 23, "#417ec3");
      for (let x = a.left + 19; x < a.right - 9; x += 53)
        line(g, x, a.y, x, a.y + 23 + Math.abs(Math.sin(x) * 22), "#639cdb", 9);
      slab(g, a.left, a.y - 6, a.right - a.left, 15, "#dafaff");
    }
    for (const b of ice)
      if (b.y !== floor) {
        const X = edgeX(b),
          sign = b.left > 15 ? -1 : 1;
        slab(g, X - 36, b.y - 1, 72, 26, "#233c67", 5);
        drawText(g, "borde", X, b.y + 11, 17);
        line(g, X + 34 * sign, b.y + 4, X + 43 * sign, b.y + 16, "#ffdf78", 4);
      }
    for (const p of potions) {
      if (aspect < 1) anchor(g, p.x, p.y, aspect, 1.15);
      const Y = p.y + Math.sin(clock * 6 + p.x) * 4;
      oval(g, p.x, Y, 23, 25, "#1b355d");
      oval(g, p.x, Y, 20, 22, "#d5fcff");
      oval(g, p.x, Y + 4, 17, 15, dyes[p.kind]);
      slab(g, p.x - 8, Y - 26, 16, 15, "#c0f3ff", 3);
      slab(g, p.x - 10, Y - 31, 20, 9, "#c77638", 3);
      oval(g, p.x - 9, Y - 6, 4, 6, "#ffffff");
      ring(g, p.x, Y, 29, dyes[p.kind], p.ttl / 6);
      drawText(
        g,
        colors[p.kind],
        clamp(p.x, 57, 663),
        Y - 46,
        18,
        dyes[p.kind],
      );
      if (aspect < 1) g.restore();
    }
    for (let i = 0; i < 4; i++)
      if (durations[i] > 0) {
        const X = 85 + i * 180;
        slab(g, X - 80, 219, 160, 32, "#18293f", 9);
        drawText(
          g,
          colors[i] + " " + effects[i] + " " + Math.ceil(durations[i]),
          X,
          235,
          19,
          dyes[i],
        );
      }
    if (!gate && rolls.length) {
      const y = (ride ?? mountBall ?? rolls[0]).y;
      if (aspect < 1) anchor(g, 360, y, aspect);
      slab(g, 312, y - 138, 96, 136, "#643d85", 24);
      slab(g, 322, y - 128, 76, 127, "#192344", 17);
      ring(g, 360, y - 74, 31, "#ffda6c");
      drawText(g, T.gateF, 360, Math.max(263, y - 114), 18, "#fff6a5");
      if (aspect < 1) g.restore();
      if (mount > 0 && mountBall)
        drawText(g, "↑", mountBall.x, mountBall.y - 93, 35, "#fff298");
    }
    if (vault > 0) {
      const x = vaultX();
      if (aspect < 1) anchor(g, x, floor, aspect);
      slab(g, x - 62, floor - 116, 124, 116, "#70476b", 21);
      slab(g, x - 51, floor - 103, 102, 103, "#191b46", 14);
      drawText(
        g,
        "★ +5",
        x,
        floor - 53 + Math.sin(clock * 6) * 6,
        28,
        "#ffdc6a",
      );
      ring(g, x, floor - 55, 43, "#ffd16b", vault / 9);
      if (aspect < 1) g.restore();
    }
    if (supply)
      for (let i = 0; i < supply.options.length; i++) {
        const b = boxes[i],
          w = supply.options[i];
        if (aspect < 1) anchor(g, b.x, b.y, aspect);
        slab(g, b.x - 40, b.y - 86, 80, 73, "#28578c");
        line(g, b.x, b.y - 12, b.x, b.y + 25, "#ffcf73", 4);
        c.item(g, w, supply.mode, b.x, b.y - 51, 68, {
          hl: +(c.hintOn && w === supply.target),
        });
        if (aspect < 1) g.restore();
      }
    if (boost > 0) drawText(g, "❄ ×2", 359, 258, 26, "#ffec8a");
    for (const p of loot) drawText(g, "✦", p.x, p.y, 27, "#ffde6d");
    let warning: Foe | undefined;
    for (const a of foes) {
      const x = a.x,
        y = a.ice.y - 33 - (a.lift ?? 0);
      if (aspect < 1) anchor(g, x, y + 33, aspect, 1.18);
      oval(g, x, y + 23, 30, 9, "#162243");
      if (a.max > 3) {
        // Three crystals reflect the remaining burials. Forecast colors follow the attack.
        const tint =
          a.attack === 2 ? "#ff8ab3" : a.attack === 1 ? "#93eaff" : "#a4ffc9";
        const reach = 38 + Math.sin(clock * 6) * 4;
        for (let side = -1; side <= 1; side += 2) {
          line(g, x + side * 18, y - 8, x + side * reach, y - 30, tint, 12);
          line(
            g,
            x + side * 21,
            y + 14,
            x + side * reach,
            y + 25,
            "#825ccc",
            14,
          );
        }
        oval(g, x, y, 34, 34, "#382269");
        oval(g, x, y - 4, 30, 27, "#8864e3");
        slab(g, x - 26, y - 14, 52, 21, "#171540", 8);
        for (let j = 0; j < 3; j++) {
          const X = x + (j - 1) * 14;
          line(g, X, y + 12, X, y + 24, j < (a.hp ?? 0) ? tint : "#352855", 8);
        }
        for (let side = -1; side <= 1; side += 2)
          line(g, x + side * 5, y - 2, x + side * 17, y - 7, tint, 5);
      } else if (a.mark) {
        oval(g, x, y, 30, 33, "#17294d");
        oval(g, x, y + 8, 22, 22, "#e7ffff");
        for (let side = -1; side <= 1; side += 2) {
          oval(g, x + side * 25, y + 3, 8, 17, "#2a4065");
          oval(g, x + side * 10, y - 11, 7, 8, "#fff");
          oval(g, x + side * 10 + 2 * a.dir, y - 10, 3, 4, "#152040");
          oval(g, x + side * 12, y + 27, 11, 5, "#ffad42");
        }
        oval(g, x, y - 1, 9, 5, "#ffad42");
      } else {
        oval(g, x, y, 29, 30, "#8d324c");
        oval(g, x, y - 4, 27, 24, a.angry ? "#ff7a2e" : "#ef6554");
        for (let k = -1; k <= 1; k += 2) {
          oval(g, x + 11 * k, y - 4, 10, 11, "#fff");
          oval(g, x + 11 * k + 4 * a.dir, y - 4, 4, 5, "#282141");
          if (a.angry)
            line(g, x + k * 5, y - 11, x + k * 20, y - 18, "#5e2132", 5);
        }
      }
      if (a.snow && a.thaw > 1.3)
        drawText(g, a.snow === a.max ? "congelado" : "lento", x, y + 46, 17);
      if (a.max > 3 && !a.snow && a.forecast) {
        warning = a;
        ring(g, x, y, 38 + Math.sin(clock * 16) * 4, "#ffbb63");
      } else if (a.max > 3 && (a.thaw >= 1.3 || a.snow < a.max))
        drawText(g, "♛ " + a.hp, x, y - 44, 32, "#ffda61");
      if (a.snow) {
        if (radio && a.thaw < 1.3 && a.snow === a.max)
          drawText(g, T.thaw, clamp(x, 90, 630), y - 60, 21, "#ffc580");
        oval(
          g,
          x,
          y + 22 - (a.snow / a.max) * 22,
          34,
          10 + (23 * a.snow) / a.max,
          "#dcf7ff",
        );
        ring(
          g,
          x,
          y,
          37,
          a.thaw < 1.25 ? "#ffa05d" : "#9be4ff",
          a.snow === a.max ? a.thaw / 5 : a.snow / a.max,
        );
        if (a.snow === a.max) {
          if (a.thaw <= 1.3) {
            const extent = 1 - a.thaw / 1.3;
            line(g, x - 10, y - 32, x + 7, y - 10, "#315784", 4);
            line(g, x + 7, y - 10, x - 8, y + 12 * extent, "#315784", 4);
            line(
              g,
              x - 8,
              y + 12 * extent,
              x + 9,
              y + 31 * extent,
              "#315784",
              4,
            );
          } else drawText(g, "↔", x, y, 33, "#315784");
        }
      }
      if (a.mark && a.snow === a.max && a.thaw >= 1.3) {
        oval(g, x, y - 43, 16, 20, "#152040");
        oval(g, x, y - 40, 12, 14, "#fff");
        oval(g, x - 5, y - 46, 2, 3, "#15172e");
        oval(g, x + 5, y - 46, 2, 3, "#15172e");
        oval(g, x, y - 41, 5, 3, "#ffac37");
      }
      if (a.mark && a.snow === a.max) {
        oval(g, x, y, 64, 64, a.covered ? "#82ffcd7a" : "#7fffe220");
        ring(g, x, y, 64, "#7fffe2");
        if (a.covered) ring(g, x, y, 64 + 80 * a.covered, "#fff");
        drawText(g, T.behindF, clamp(x, 117, 603), y - 85, 19, "#8affe0");
      }
      if (aspect < 1) g.restore();
    }
    for (const a of rolls) {
      if (aspect < 1) anchor(g, a.x, a.y, aspect);
      oval(g, a.x, a.y - 37, 39, 39, "#bfe2ff");
      oval(g, a.x, a.y - 43, 33, 31, "white");
      line(
        g,
        a.x,
        a.y - 37,
        a.x + 26 * Math.cos(clock * 15),
        a.y - 37 + 26 * Math.sin(clock * 15),
        "#75c2f4",
        9,
      );
      if (aspect < 1) g.restore();
    }
    for (const p of snow) oval(g, p.x, p.y, 13 * aspect, 13, "#fff");
    for (const p of shots) {
      line(g, p.x, p.y, p.x - p.speed * 0.13, p.y - 22, "#ff654677", 13);
      oval(g, p.x, p.y, 14 * aspect, 14, "#ff7235");
      oval(g, p.x - 2, p.y - 2, 8 * aspect, 8, "#fff7b2");
    }
    if (!retry) {
      if (aspect < 1) anchor(g, hero.x, hero.y, aspect, 1.22);
      g.save();
      g.translate(hero.x, hero.y);
      g.scale(0.83 * hero.dir, 0.83);
      runner(g, 0, 0, Math.abs(hero.vx) > 40 ? clock : 0, "#eeaf3f");
      slab(g, -21, -62, 46, 11, "#f84858");
      g.restore();
      if (shield || blink > 0)
        ring(g, hero.x, hero.y - 36, 43, shield ? "#ffc853" : "#bafeff99");
      if (aspect < 1) g.restore();
    }
    slab(g, 0, 160, 720, 54, "#14213d", 0);
    drawText(g, "❄ " + round + " / " + stages, 110, 187);
    drawText(g, "◉ " + foes.length, 352, 187);
    drawText(g, "✦ × " + chain, 599, 187);
    if (warning) {
      const u = warning.attack ?? 0;
      slab(g, 233, 158, 254, 55, "#501d48", 12);
      drawText(g, weather[u], 360, 181, 25, "#ffe484");
      line(
        g,
        257,
        202,
        257 + 206 * Math.max(0, warning.timer),
        202,
        "#ffb479",
        5,
      );
    }
    for (let i = 0; i < 5; i++) {
      glass(
        g,
        7 + i * 142,
        886,
        134,
        108,
        i === 4 ? "#ceefff" : i === 3 ? "#337a98" : "#384777",
      );
      drawText(
        g,
        keys[i],
        74 + i * 142,
        935,
        47,
        i === 4 ? "#183661" : "white",
      );
    }
    if (clear || retry) {
      slab(g, 134, 400, 452, 78, "#1b2141");
      drawText(g, clear ? "PASS CLEAR" : "TRY AGAIN", 360, 439, 31);
    }
  }
  onSurge(c, () => {
    shield = true;
    boost = 12;
    blink = 3;
  });
  return {
    draw,
    update,
    solve: pilot,
    hint() {
      if (supply) c.say(supply.target.es);
    },
    dir: steer,
    act: fire,
    frostKit: () => ({ shield, strength: Math.max(boost, durations[1]), flight: durations[3] }),
    down(p: Pt) {
      if (p.y < 880) {
        hero.dir = p.x > hero.x ? 1 : -1;
        fire();
        firing = true;
        return;
      }
      const i = Math.min(4, Math.floor(p.x / 142));
      if (i === 4) {
        fire();
        firing = true;
      } else {
        steer((["left", "right", "down", "up"] as Dir[])[i]);
        if (i < 2) hold = tap;
      }
    },
    up() {
      hold = 0;
      firing = false;
    },
    dbg: () => ({
      potions,
      durations,
      riding: !!ride,
      gate,
      vault,
      mount,
      shots,
      saves,
      hero,
      foes,
      ice,
      snow,
      rolls,
      thaws,
      round,
      launches,
      chain,
      falls,
      shield,
      supply,
      boxes,
      boost,
    }),
  };
}
