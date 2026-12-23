import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { T } from "../spoken";
import { clamp } from "../draw";
import { oval, runner, slab, ring, line, retain, type G } from "./field";
export const nieve: GameDef = {
  id: "nieve",
  mechanic: "snow-roll",
  name: { es: "Alud de palabras", en: "Word Avalanche" },
  icon: "❄️",
  theme: "night",
  goal: 8,
  howto: {
    es: "Lanza nieve. Empuja las bolas. El paquete indicado duplica tu fuerza.",
    en: "Throw snow. Push snowballs. The named package doubles your power.",
  },
  make: (c) => guided(c, "nieve", () => frost(c, true)),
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
};
type Ball = Pt & { dx: number; dy: number; life: number; hits: number; marked?: boolean };
type Flake = Pt & { speed: number; life: number };
const floor = 843;
const drawText = (g: G, t: string, x: number, y: number, s = 25, col = "#f6fcff") => {
  g.font = "900 " + s + "px system-ui";
  g.fillStyle = col;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
};
export function frost(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "nieve", ["↑", "↓"]);
  let read = 0;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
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
    shelf = 0;
  const boxes: Pt[] = [];
  const colors = [T.powerRed, T.powerBlue, T.goldBell, T.pigmentGreen],
    weather = [T.windF, T.hailF, T.snowStorm];
  let potion: (Pt & { kind: number; ttl: number }) | undefined,
    power = -1,
    duration = 0,
    ride: Ball | undefined,
    gate = false,
    saves = 0;
  const quota = () => Math.floor((round * c.goal) / stages);
  function stock(r: number) {
    if (!radio || supply || c.progress >= quota()) return;
    supply = c.round(3);
    read = 3.2;
    firing = false;
    shelf = r;
    const bar = ice[r];
    boxes.length = 0;
    for (const x of [bar.left + 78, (bar.left + bar.right) / 2, bar.right - 78]) boxes.push({ x, y: bar.y - 36 });
    voice = 2;
  }
  function grab() {
    if (!supply || ground <= 0) return;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (Math.abs(b.y - hero.y + 36) > 18 || Math.abs(hero.x - b.x) > 43) continue;
      const w = supply.target,
        ok = w === supply.options[i];
      c.answer(ok, b.x, b.y);
      if (ok) {
        boost = 10;
        blink = Math.max(2, blink);
        shield = true;
        c.fx.burst(b.x, b.y, "#fff25e", 15);
      } else boost = 0;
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
    ice.length = foes.length = snow.length = shots.length = rolls.length = loot.length = 0;
    for (let i = 0; i < 4; i++) {
      const edge = (i + round + level) % 2,
        cut = i ? 112 + ((3 * i + level + round) % 4) * 34 : 0;
      const bar = { left: 15 + (edge ? cut : 0), right: 705 - (edge ? 0 : cut), y: floor - i * 159 };
      ice.push(bar);
      const n = i === 0 ? 2 : i === 3 || i === (round % 2) + 1 || level >= 6 ? 2 : 1;
      for (let j = 0; j < n; j++) {
        const boss = i === 3 && !j && (round === stages || round === 3);
        foes.push({
          x: bar.left + (bar.right - bar.left) * (n === 1 ? 0.5 : j ? 0.83 : 0.17),
          ice: bar,
          dir: j ? -1 : 1,
          snow: 0,
          max: boss ? 6 : 3,
          hp: boss ? 3 : 1,
          attack: 0,
          mark: i === 2 && !j,
          thaw: 0,
          gone: false,
          timer: 2 + i * 0.53 + j,
        });
      }
    }
    shelf = 0;
    boost = 0;
    supply = undefined;
    stock(1);
    ride = potion = undefined;
    gate = false;
    duration = 0;
    power = -1;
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
    retry = 0.85;
  }
  function launch(a: Foe) {
    if ((a.hp ?? 1) > 1) {
      a.hp!--;
      a.snow = 0;
      a.dir *= -1;
      blink = 1.7;
      a.x = a.dir > 0 ? a.ice.left + 42 : a.ice.right - 42;
      c.sfx("jump");
      return;
    }
    a.gone = true;
    launches++;
    rolls.push({ x: a.x, y: a.ice.y, dx: hero.dir * 504, dy: 0, life: 3.1, hits: 0, marked: a.mark });
    loot.push({ x: a.x, y: a.ice.y - 36 });
    c.sfx("pop");
  }
  function fire() {
    if (read || clear || retry || c.over) return;
    if (supply) {
      grab();
      return;
    }
    if (throwTime > 0) return;
    for (const a of foes)
      if (!a.gone && a.snow >= a.max && Math.abs(a.x - hero.x) < 83 && Math.abs(a.ice.y - hero.y) < 55) {
        launch(a);
        throwTime = 0.26;
        return;
      }
    snow.push({ x: hero.x, y: hero.y - 32, speed: hero.dir * 540, life: power === 2 ? 0.98 : 0.55 });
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
        if (before <= bar.y && b.y >= bar.y && b.x >= bar.left && b.x <= bar.right) {
          if (b.dy > 200) falls++;
          b.dy = 0;
          b.y = bar.y;
        }
      for (const a of foes)
        if (!a.gone && a.max <= 3 && Math.abs(b.y - a.ice.y) < 53 && Math.abs(b.x - a.x) < 59) {
          a.gone = true;
          b.hits++;
          c.extraCoins += b.hits;
          if (b.hits >= 2 && radio) c.say(b.hits >= 3 ? T.snowThree : T.chargeTwo);
          if (b.hits >= 1) {
            potion = { x: a.x, y: a.ice.y - 32, kind: b.marked ? 3 : (round + launches) % 4, ttl: 6 };
            if (radio) c.say(colors[potion.kind]);
          }
          chain = Math.max(chain, b.hits);
          loot.push({ x: a.x, y: a.ice.y - 30 });
          c.fx.burst(a.x, a.ice.y - 33, "#cafbff", 14);
          c.sfx("good");
          if (b.hits >= 2) shield = true;
        }
    }
    retain(rolls, (b) => b.life > 0);
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      return;
    }
    clock += dt;
    voice -= dt;
    boost -= dt;
    blink -= dt;
    throwTime -= dt;
    if (clear) {
      clear -= dt;
      if (clear <= 0) {
        clear = 0;
        if (round === stages) c.finish(c.progress >= c.goal);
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
    if ((duration -= dt) <= 0) power = -1;
    if (potion) {
      potion.ttl -= dt;
      if (Math.hypot(potion.x - hero.x, potion.y - hero.y + 32) < 55) {
        duration = 7;
        power = potion.kind;
        potion = undefined;
        c.sfx("good");
      } else if (potion.ttl <= 0) potion = undefined;
    }
    if (ride && (ride.life <= 0 || jump > 0 || down > 0)) {
      ground = 0.12;
      ride = undefined;
    }
    jump -= dt;
    ground -= dt;
    down -= dt;
    const d = Number(c.held("right")) - Number(c.held("left")) || hold || (walking > 0 ? tap : 0);
    if (d) hero.dir = d;
    hero.vx += (d * (power === 0 ? 402 : 302) - hero.vx) * Math.min(1, dt * (d ? 13 : 8));
    hero.x = clamp(hero.x + hero.vx * dt, 24, 696);
    if (jump > 0 && (ground > 0 || (power === 3 && hero.y > 355))) {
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
      ride = rolls.find((b) => Math.abs(hero.x - b.x) < 43 && old <= b.y - 66 && hero.y >= b.y - 78);
    if (ride) {
      hero.x = ride.x;
      hero.y = ride.y - 74;
      hero.vy = 0;
      ground = 0.12;
      if (!gate && Math.abs(hero.x - 360) < 39) {
        gate = true;
        c.extraCoins += 5;
        shield = true;
        boost = 6;
        c.fx.popup(360, hero.y - 80, "🚪 +5", "#fff");
        if (radio) c.say(T.gateF);
      }
    }
    if (!supply && voice <= 0 && c.progress < quota()) {
      stock(shelf === 1 ? 2 : 1);
      if (supply) return;
    }
    if (firing) fire();
    for (const p of snow) {
      p.x += dt * p.speed;
      p.life -= dt;
      for (const a of foes)
        if (!a.gone && a.snow < a.max && Math.abs(a.ice.y - 32 - p.y) < 40 && Math.abs(p.x - a.x) < 40) {
          p.life = 0;
          a.snow = Math.min(a.max, a.snow + (boost > 0 || power === 1 ? 2 : 1));
          a.thaw = a.snow === a.max ? 5 - (3 - (a.hp ?? 3)) * 0.8 : 2.2;
          c.fx.burst(p.x, p.y, "#faffff", 4);
          break;
        }
    }
    retain(snow, (p) => p.life > 0);
    roll(dt);
    retain(foes, (a) => !a.gone);
    for (const a of foes) {
      if (a.snow) {
        if (radio && a.snow === a.max && a.thaw > 1.3 && a.thaw - dt <= 1.3 && voice <= 0) {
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
      a.x += dt * a.dir * (a.snow ? 22 : (a.angry ? 120 : 70) + level * 4 + round * 6);
      if (a.x > a.ice.right - 33) a.dir = -1;
      if (a.x < a.ice.left + 33) a.dir = 1;
      if (!a.snow && Math.abs(hero.y - a.ice.y) < 51 && Math.abs(hero.x - a.x) < 42) damage();
      if (a.max > 3 && a.timer > 1 && a.timer - dt <= 1 && !a.snow && radio) c.say(weather[a.attack ?? 0]);
      if (a.max > 3 && !a.snow && (a.timer -= dt) <= 0) {
        if (!a.attack) {
          a.dir = hero.x > a.x ? 1 : -1;
          a.x = clamp(a.x + a.dir * 110, a.ice.left + 40, a.ice.right - 40);
        } else if (a.attack === 2 && foes.length < 8) foes.push({ ...a, hp: 1, max: 3, dir: -a.dir });
        else shots.push({ x: a.x, y: a.ice.y - 26, speed: hero.x > a.x ? 161 : -161, life: 3 });
        a.attack = ((a.attack ?? 0) + 1) % 3;
        a.timer = 2.9;
      }
    }
    for (const p of shots) {
      p.x += dt * p.speed;
      p.life -= dt;
      p.y += dt * 167;
      if (foes.some((a) => a.snow === a.max && Math.hypot(p.x - a.x, p.y - a.ice.y + 33) < 42)) {
        p.life = 0;
        if (++saves % 2 === 0) shield = true;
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
    if (!foes.length && (!radio || c.progress >= quota())) clear = 1.45;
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
  function plan(i: number) {
    if (read || retry || clear) return;
    if (supply) {
      const bx = boxes[i],
        dy = bx.y + 36 - hero.y,
        dx = (Math.abs(dy) > 50 ? 360 : bx.x) - hero.x;
      return {
        dx: Math.abs(dx - hero.vx * 0.09) > 13 ? Math.sign(dx - hero.vx * 0.09) : 0,
        dy: ground > 0 && Math.abs(dy) > 50 ? Math.sign(dy) : 0,
        fire: ground > 0 && Math.abs(dx) < 39 && Math.abs(dy) < 17,
      };
    }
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
    if (!t) return;
    const dx = t.x - hero.x,
      dy = t.ice.y - hero.y;
    const fire = Math.abs(dy) < 43 && Math.abs(dx) < 322 && throwTime <= 0;
    return {
      // Throw from range. Close for the kick only when the foe is frozen.
      dx: Math.abs(dx) > (t.snow >= t.max || Math.abs(dy) > 43 ? 36 : 136) || fire ? (dx < 0 ? -1 : 1) : 0,
      dy: ground > 0 && Math.abs(dy) > 62 ? Math.sign(dy) : 0,
      fire,
    };
  }
  navigate(c, (word) => {
    const i = supply?.options.indexOf(word) ?? -1;
    if (i >= 0) travelTo(i);
  });
  function pilot() {
    travelTo(supply ? supply.options.indexOf(supply.target) : 0);
  }
  function travelTo(goal: number) {
    const p = plan(goal);
    walking = 0;
    if (p?.dx) steer(p.dx < 0 ? "left" : "right");
    if (p?.dy) steer(p.dy < 0 ? "up" : "down");
    if (p?.fire) fire();
  }
  function draw(g: G) {
    g.fillStyle = "#162544";
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < 11; i++) {
      const x = (i * 149) % 720;
      g.fillStyle = i % 2 ? "#203b62" : "#274872";
      g.beginPath();
      g.moveTo(x - 230, 870);
      g.lineTo(x, 220 + i * 45);
      g.lineTo(x + 192, 870);
      g.fill();
    }
    for (let i = 0; i < 110; i++)
      oval(g, (i * 273 + 12 * Math.sin(clock + i)) % 720, 200 + ((i * 97 + clock * 48) % 669), 2, 2, "#cceaffaa");
    for (const a of ice) {
      slab(g, a.left, a.y, a.right - a.left, 23, "#417ec3");
      for (let x = a.left + 19; x < a.right - 9; x += 53)
        line(g, x, a.y, x, a.y + 23 + Math.abs(Math.sin(x) * 22), "#639cdb", 9);
      slab(g, a.left, a.y - 6, a.right - a.left, 15, "#dafaff");
    }
    if (potion) drawText(g, "🧪", potion.x, potion.y, 34);
    if (power >= 0) drawText(g, colors[power] + " " + Math.ceil(duration), 128, 255, 28);
    if (!gate && rolls.length) drawText(g, "🚪", 360, rolls[0].y - 79, 32);
    if (supply)
      for (let i = 0; i < supply.options.length; i++) {
        const b = boxes[i],
          w = supply.options[i];
        slab(g, b.x - 40, b.y - 86, 80, 73, "#28578c");
        line(g, b.x, b.y - 12, b.x, b.y + 25, "#ffcf73", 4);
        c.item(g, w, supply.mode, b.x, b.y - 51, 72, { box: 92, hl: +(c.hintOn && w === supply.target) });
      }
    if (boost > 0) drawText(g, "❄ ×2", 359, 258, 26, "#ffec8a");
    for (const p of loot) drawText(g, "✦", p.x, p.y, 41, "#ffde6d");
    for (const a of foes) {
      const x = a.x,
        y = a.ice.y - 33;
      oval(g, x, y + 23, 30, 9, "#162243");
      oval(g, x, y, 29, 30, a.max > 3 ? "#a473f6" : "#ef6554");
      for (const k of [-1, 1]) {
        oval(g, x + 11 * k, y - 4, 10, 11, "#fff");
        oval(g, x + 11 * k + 4 * a.dir, y - 4, 4, 5, "#282141");
      }
      if (a.mark) drawText(g, "🐧", x, y - 45, 23);
      if (a.max > 3)
        drawText(g, a.timer < 1 ? weather[a.attack ?? 0] : "♛ " + a.hp, clamp(x, 130, 590), y - 44, 32, "#ffda61");
      if (a.snow) {
        if (radio && a.thaw < 1.3 && a.snow === a.max) drawText(g, "!", x, y - 60, 32, "#ffc580");
        oval(g, x, y + 22 - (a.snow / a.max) * 22, 34, 10 + (23 * a.snow) / a.max, "#dcf7ff");
        ring(g, x, y, 37, a.thaw < 1.25 ? "#ffa05d" : "#9be4ff", a.snow === a.max ? a.thaw / 5 : a.snow / a.max);
        if (a.snow === a.max) drawText(g, "↔", x, y, 33, "#315784");
      }
    }
    for (const a of rolls) {
      oval(g, a.x, a.y - 37, 39, 39, "#bfe2ff");
      oval(g, a.x, a.y - 43, 33, 31, "white");
      line(g, a.x, a.y - 37, a.x + 26 * Math.cos(clock * 15), a.y - 37 + 26 * Math.sin(clock * 15), "#75c2f4", 9);
    }
    for (const p of snow) oval(g, p.x, p.y, 13, 13, "#fff");
    for (const p of shots) oval(g, p.x, p.y, 14, 14, "#ff9864");
    if (!retry) {
      g.save();
      g.translate(hero.x, hero.y);
      g.scale(0.83 * hero.dir, 0.83);
      runner(g, 0, 0, Math.abs(hero.vx) > 40 ? clock : 0, "#eeaf3f");
      slab(g, -21, -62, 46, 11, "#f84858");
      g.restore();
      if (shield || blink > 0) ring(g, hero.x, hero.y - 36, 43, shield ? "#ffc853" : "#bafeff99");
    }
    slab(g, 0, 160, 720, 54, "#14213d", 0);
    drawText(g, "❄ " + round + " / " + stages, 110, 187);
    drawText(g, "◉ " + foes.length, 352, 187);
    drawText(g, "✦ × " + chain, 599, 187);
    if (clear || retry) {
      slab(g, 134, 400, 452, 78, "#1b2141");
      drawText(g, clear ? "✦ ✓ ✦" : "↶", 360, 439, 31);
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
    dir: steer,
    plan,
    act: fire,
    down(p: Pt) {
      if (p.y < 880) {
        hero.dir = p.x > hero.x ? 1 : -1;
        fire();
        firing = true;
        return;
      }
      fire();
      firing = true;
    },
    up() {
      hold = 0;
      firing = false;
    },
    destroy: remove,
    dbg: () => ({
      read,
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
