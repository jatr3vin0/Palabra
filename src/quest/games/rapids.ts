import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { line, oval, ring, slab, runner, type G } from "./field";
export const piedras: GameDef = {
  id: "piedras",
  mechanic: "ordered-stepping",
  name: { es: "Las Piedras del Pantano", en: "Swamp Stepping Stones" },
  icon: "🪨",
  theme: "water",
  goal: 8,
  howto: {
    es: "Apunta, mantén y suelta. Las piedras nombradas guardan tu avance.",
    en: "Aim, hold and release. Named stones save your progress.",
  },
  make: (c) => guided(c, "piedras", () => rapids(c, true)),
};
type Rock = { n: number; lane: number; h: number; base: number; amp: number; bank: boolean };
function label(g: G, t: string, x: number, y: number, size = 27, col = "#fff9e1") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
const air = 0.67;
export function rapids(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const remove = controls(c, "piedras", ["↥"]);
  let read = 0,
    lane = 1;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const end = 30,
    rows: Rock[][] = [];
  let height = 0;
  for (let n = 0; n <= end; n++) {
    const bank = n % 10 === 0;
    if (n) height += n % 4 === 1 ? 148 : 169 + Math.floor((40 * (1 + Math.sin(n * 11 + level))) / 2);
    rows.push(
      (bank ? [0] : [0, 1, 2]).map((lane) => ({
        n,
        lane,
        h: height,
        bank,
        base: bank ? 360 : 146 + 214 * lane,
        amp: bank ? 0 : 24 + level * 2 + (n % 3) * 5,
      })),
    );
  }
  let rock = rows[0][0],
    t = 0,
    x = 360,
    h = 0,
    view = 0,
    aim = 360,
    power = 148,
    charging = false,
    flight = 0,
    ox = 0,
    oh = 0,
    tx = 0,
    th = 0,
    age = 0,
    wet = 0,
    home = 0,
    jumps = 0,
    landed = 0;
  let call: Round | undefined,
    beacon = 0,
    checkpoint = rock,
    grip = 0,
    weak = -1;
  let gust = 0,
    poison = 0,
    streak = 0,
    shield = false,
    soft = 0,
    frog = false;
  const wind = () => (rock.n > 1 ? Math.sin(rock.n + t * 0.8) * 42 : 0);
  const tilt = (a: Rock) => !a.bank && (a.n + level) % 5 === 2;
  const bug = () => rock.n % 10 === 8 && !call;
  const mirror = (u: number) => (poison > 0 ? 720 - u : u);
  function station(a: Rock) {
    if (!radio) return;
    if (a.bank) {
      checkpoint = a;
      home = a.n;
    }
    if (call && a.n === beacon) {
      const ok = call.target === call.options[a.lane];
      c.answer(ok, x, 788);
      call = undefined;
      if (ok) {
        grip = 8;
        checkpoint = a;
        home = a.n;
      } else {
        weak = a.n;
        rock = checkpoint;
        view = h = rock.h;
        x = aim = px(rock, t);
        c.fx.burst(x, 785, "#da493c", 24);
      }
    }
    if (
      !call &&
      !c.over &&
      rock.n < end &&
      rock.n % 10 !== 9 &&
      c.progress < Math.floor(((1 + Math.floor(rock.n / 10)) * c.goal) / 3)
    ) {
      beacon = rock.n + 1;
      call = c.round(3);
      read = 3.2;
    }
  }
  station(rock);
  const px = (a: Rock, time: number) =>
    a.base + a.amp * Math.sin(a.n * 1.82 + level + time * (a.lane === 1 ? 1.4 : -1.18));
  const fragile = (a: Rock) => !a.bank && a.n % 3 === 0 && a.lane === (a.n / 3 + level) % 2;
  const life = () => (grip > 0 ? 3 : 0) + (weak === rock.n || fragile(rock) ? 1.9 : normal());
  const normal = () => Math.max(2.8, 5.5 - level * 0.17 - rock.n * 0.036);
  const radius = (a: Rock) => (a.bank ? 290 : 87 - level * 2);
  const dy = (a: Rock) => (a.bank ? 62 : 49 - level * 0.8);
  const guide = () => clamp(aim, 28, 692);
  function down(p: Pt) {
    if (c.over || wet || flight || read > 0) return;
    charging = true;
    aim = mirror(p.x);
    power = 56;
  }
  function launch() {
    if (wet || flight || c.over || read > 0) return;
    charging = false;
    flight = 0.001;
    ox = x;
    oh = h;
    gust = wind();
    tx = guide() + gust;
    th = h + power;
    if (bug() && Math.abs(tx - 360) < 54 && power > 120) {
      tx = 360;
      th = rows[rock.n + 2][0].h;
      c.extraCoins += 2;
      c.sfx("good");
    }
    if (!call && rock.n % 5 === 3 && Math.abs(tx - 360) < 72) {
      if (tx < 360) {
        th += 106;
        tx = px(rows[rock.n + 1][0], t + air);
      } else poison = 3.2;
    }
    jumps++;
    c.sfx("jump");
  }
  function splash() {
    streak = 0;
    if (shield) {
      shield = false;
      flight = 0;
      h = rock.h;
      x = aim = px(rock, t);
      charging = false;
      age = 0;
      return;
    }
    wet = 1.18;
    charging = false;
    c.fx.burst(x, 803 - h + view, "#bcfaff", 18);
    c.hurt(x, 803 - h + view);
  }
  function land() {
    for (let n = rock.n + 1; n <= end; n++)
      for (const a of rows[n]) {
        if (call && n !== beacon) continue;
        if (((x - px(a, t)) / radius(a)) ** 2 + ((h - a.h) / dy(a)) ** 2 > 1) continue;
        soft = Math.abs(h - a.h) < 18 ? 1.1 : 0;
        if (soft && Math.abs(x - px(a, t)) < 35) {
          c.extraCoins += Math.min(4, ++streak);
          if (streak % 4 === 0) shield = true;
        } else streak = 0;
        if (frog && a.lane === 0) {
          c.extraCoins++;
          shield = true;
        }
        frog = a.n % 10 === 5;
        rock = a;

        age = 0;
        landed++;
        h = a.h;
        x = a.bank ? x : px(a, t);
        aim = x;
        power = 165;
        station(a);
        if (a.bank) {
          home = n;
          c.sfx("good");
        } else c.sfx("pop");
        if (n === end) c.finish(c.progress >= c.goal);
        return;
      }
    splash();
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    if (read > 0) {
      read = reading(c, read - dt);
      view += (h - view) * Math.min(1, dt * 8);
      return;
    }
    t += dt;
    grip -= dt;
    poison -= dt;
    soft -= dt;
    if (wet) {
      wet = Math.max(0, wet - dt);
      if (!wet) {
        rock = radio ? checkpoint : rows[home][0];
        view = h = rock.h;
        x = aim = px(rock, t);
        age = 0;
        power = 148;
        if (call) beacon = rock.n + 1;
      }
      return;
    }
    if (flight) {
      flight = Math.min(1, flight + dt / air);
      x = ox + (tx - ox) * flight;
      h = oh + (th - oh) * flight;
      if (flight === 1) {
        flight = 0;
        land();
      }
    } else {
      if (!rock.bank) {
        age += dt * (frog ? 1.65 : soft > 0 ? 0.55 : 1);
        x = px(rock, t) + (tilt(rock) ? (rock.lane ? 1 : -1) * Math.min(114, age ** 2 * 17) : 0);
        if (tilt(rock) && age > 2.28 && rock !== checkpoint) splash();
        else if (rock !== checkpoint && age > life()) splash();
      }
      if (charging) power = 56 + ((power - 56 + dt * 237) % 313);
      else {
        aim = clamp(aim + dt * (poison > 0 ? -350 : 350) * (+c.held("right") - +c.held("left")), 30, 690);
        power = clamp(power + dt * 190 * (+c.held("up") - +c.held("down")), 55, 368);
      }
    }
    view += Math.min(1, dt * 7) * (h - view);
  }
  function jump() {
    if (wet || flight || read || rock.n >= end || c.over) return;
    const row = rows[rock.n + 1],
      a = row[lane] ?? row[0];
    aim = px(a, t + air) - wind();
    power = a.h - h;
    launch();
  }
  function solve() {
    if (wet || flight || read || c.over) return;
    lane = call ? call.options.indexOf(call.target) : 0;
    jump();
  }
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i >= 0) {
      if (!flight && !wet) {
        lane = i;
        jump();
      }
    }
  });
  function draw(g: G) {
    g.fillStyle = "#0d637c";
    g.fillRect(0, 0, 720, 1000);
    for (let i = 0; i < 74; i++) {
      const u = ((i * 141 + t * (30 + (i % 4) * 28)) % 800) - 50,
        v = ((i * 97 + view) % 1060) - 32;
      line(g, u, v, u + 23 + (i % 5) * 7, v, "#56cbd046", 4);
    }
    for (const pair of rows)
      for (const a of pair) {
        const v = 803 - a.h + view;
        if (v < 120 || v > 1090) continue;
        const u = px(a, t),
          r = radius(a);
        if (a.bank) {
          slab(g, 25, v - 61, 670, 138, "#376254", 40);
          slab(g, 25, v - 68, 670, 122, "#7bb969", 40);
          label(g, a.n === end ? "⚑" : a.n ? "◆ " + a.n : "↑", 95, v, 29);
        } else {
          oval(g, u, v + 23, r + 16, 50, "#56d6d8");
          oval(g, u, v + 12, r, 51, "#354964");
          oval(g, u, v, r, 48, "#97b4aa");
          oval(g, u - 9, v - 10, r * 0.8, 30, "#c3d4bd");
          if (tilt(a)) {
            line(g, u - 56, v - 9, u + 56, v - 9 + (rock === a ? age * 10 : 2), "#f7ffff", 5);
            label(g, "resbala", u, v + 24, 19, "#195973");
          }
          if (fragile(a)) {
            line(g, u - 28, v - 37, u + 6, v - 5, "#894936", 8);
            line(g, u + 6, v - 5, u - 8, v + 11, "#894936", 8);
            line(g, u - 8, v + 11, u + 27, v + 39, "#894936", 8);
            label(
              g,
              a === rock ? [T.chargeThree, T.chargeTwo, T.chargeOne][Math.min(2, Math.floor(age / 0.63))] : "!",
              u + 28,
              v,
              21,
              "#ac3b24",
            );
          }
          if (call && a.n === beacon) {
            const w = call.options[a.lane];
            c.item(g, w, call.mode, u, v, 85, { box: 103, hl: +(c.hintOn && w === call.target) });
          }
          if (a === checkpoint) label(g, "⚑", u - 49, v - 32, 32, "#ffce68");
          if (a === rock && a !== checkpoint && !flight)
            ring(g, u, v, 55, life() - age < 1.7 ? "#ff674e" : "#ffda65", 1 - age / life());
        }
      }
    const v = 803 - h + view;
    if (!flight && !wet) {
      const u = charging ? guide() + wind() : px(rows[rock.n + 1]?.[lane] ?? rows[rock.n + 1]?.[0] ?? rock, t + air);
      if (!call && frog) label(g, "🍃", px(rows[rock.n + 1][0], t), v - 160, 30);
      if (bug()) label(g, "🪰 " + T.dragonR, 360, v - 171, 23);
      if (!call && rock.n % 5 === 3) {
        label(g, "🟢 sube", 318, v - 86, 18);
        label(g, "🟣 veneno", 417, v - 86, 18);
      }
      for (let j = 0; j < 4; j++) line(g, 66 + j * 11, 860, 66 + j * 11 + wind(), 769, "#a9e082", 5);
      for (let i = 1; i <= 9; i++) oval(g, x + ((u - x) * i) / 10, v - (power * i) / 10, 5, 5, "#fff8cc");
      ring(g, u, v - power, 24, "#ffec67");
      line(g, u - 15, v - power, u + 15, v - power, "#fff", 4);
      line(g, u, v - power - 15, u, v - power + 15, "#fff", 4);
    }
    if (!wet) {
      oval(g, x, v, 22, 10, "#11354688");
      runner(g, x, v - 94 * Math.sin(Math.PI * flight), t);
    }
    slab(g, 19, 153, 682, 58, "#112f46", 16);
    label(g, "⚑  " + rock.n + " / " + end, 145, 182);
    label(g, "◆ " + home, 556, 182);

    label(
      g,
      poison > 0 ? "veneno" : (wind() > 0 ? "viento →" : "← viento") + " ×" + streak + (shield ? " ◈" : ""),
      360,
      182,
      21,
    );
    if (wet) label(g, "↶  ◆ " + home, 360, 867, 37);
  }
  onSurge(c, () => {
    poison = 0;
    weak = -1;
    grip = 12;
  });
  return {
    draw,
    update,
    solve,
    down,
    move(p: Pt) {
      if (charging) aim = mirror(p.x);
    },
    up(p: Pt) {
      if (charging) {
        aim = mirror(p.x);
        launch();
      }
    },
    destroy: remove,
    dir(d: Dir) {
      if (flight || wet) return;
      if (d === "left" || d === "right") lane = clamp(lane + (d === "right" ? 1 : -1), 0, 2);
      else jump();
    },
    act: jump,
    dbg: () => ({
      rock,
      beacon,
      weak,
      x,
      h,
      aim,
      power,
      home,
      jumps,
      landed,
      wet,
      flight,
      ox,
      oh,
      age,
      t,
      read,
      lane,
      marked: !!call,
    }),
  };
}
