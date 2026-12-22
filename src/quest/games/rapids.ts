import { onBoardInterrupt } from "./interrupt";
import { horizon } from "./horizons";
import { onSurge } from "./surge";
import { guided } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { glass, line, oval, ring, slab, runner, type G } from "./field";
export const piedras: GameDef = {
  id: "piedras",
  mechanic: "ordered-stepping",
  name: { es: "Las Piedras del Pantano", en: "Swamp Stepping Stones" },
  icon: "🪨",
  theme: "water",
  goal: 3,
  howto: {
    es: "Apunta, mantén y suelta. Las piedras nombradas guardan tu avance.",
    en: "Aim, hold and release. Named stones save your progress.",
  },
  make: (c) => guided(c, "piedras", () => rapids(c, true)),
};
type Rock = {
  n: number;
  lane: number;
  h: number;
  base: number;
  amp: number;
  bank: boolean;
};
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 27,
  col = "#fff9e1",
) {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
const air = 0.67;
export function rapids(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const end = 30,
    rows: Rock[][] = [];
  let height = 0;
  for (let n = 0; n <= end; n++) {
    const bank = n % 10 === 0;
    if (n)
      height +=
        n % 4 === 1
          ? 148
          : 169 + Math.floor((40 * (1 + Math.sin(n * 11 + level))) / 2);
    rows.push(
      (bank ? [0] : [0, 1]).map((lane) => ({
        n,
        lane,
        h: height,
        bank,
        base: bank ? 360 : lane ? 511 : 209,
        amp: bank ? 0 : 49 + level * 3 + (n % 3) * 8,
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
  let breeze = 0,
    forecasted = false,
    drift = 0;
  const direction = () => ((rock.n + level) % 2 ? 1 : -1);
  const forecast = () => rock.n > 1 && breeze < 0.82;
  const wind = () =>
    rock.n < 2
      ? 0
      : direction() *
        (9 +
          Math.min(1, Math.max(0, (breeze - 0.82) * 3.6)) *
            Math.max(0, Math.min(1, (2.4 - breeze) * 2.1)) *
            (37 + level * 1.3));
  function reeds(g: G) {
    const dir = direction(),
      force = wind();
    for (let j = 0; j < 6; j++) {
      const a = dir > 0 ? 39 + j * 12 : 681 - j * 12;
      const bend =
        force + (forecast() ? dir * 16 : 0) + 4 * Math.sin(t * 7 + j);
      const tip = 761 + Math.abs(bend) * 0.3 + (j % 3) * 8;
      line(g, a, 873, a + bend * 0.2, 815, "#78a751", 5);
      line(g, a + bend * 0.2, 815, a + bend, tip, "#a9df6f", 4);
      line(g, a + bend, tip, a + bend * 1.23, tip - 15, "#ffd986", 8);
    }
    if (rock.n <= 1) return;
    slab(g, 245, 829, 230, 52, forecast() ? "#784622" : "#153751");
    label(
      g,
      (dir > 0 ? "Viento →" : "← Viento") +
        (forecast() ? " " + (0.82 - breeze).toFixed(1) : ""),
      360,
      855,
      23,
      "#fff6b1",
    );
    if (!forecast() && Math.abs(force) > 24) {
      for (let j = 0; j < 7; j++) {
        const u = ((t * 464 + j * 147) % 820) - 50,
          v = 312 + j * 61;
        line(
          g,
          dir > 0 ? u : 720 - u,
          v,
          (dir > 0 ? u : 720 - u) + force,
          v - 4,
          "#defaffaa",
          4,
        );
      }
    }
  }
  const tilt = (a: Rock) => !a.bank && a.n % 5 === 2;
  const bug = () => rock.n % 10 === 8 && !call;
  const mirror = (u: number) => (poison > 0 ? 720 - u : u);
  function station(a: Rock) {
    if (!radio) return;
    if (a.bank) {
      checkpoint = a;
      home = a.n;
    }
    if (
      !call &&
      a.n > beacon &&
      a.n % 10 >= 2 &&
      a.n % 10 <= 7 &&
      c.progress < Math.floor(((1 + Math.floor(a.n / 10)) * c.goal) / 3)
    ) {
      beacon = a.n + 2;
      call = c.round(2);
    }
  }
  const px = (a: Rock, time: number) =>
    a.base +
    a.amp * Math.sin(a.n * 1.82 + level + time * (a.lane ? 1.4 : -1.18));
  const fragile = (a: Rock) =>
    !a.bank && a.n % 3 === 0 && a.lane === (a.n / 3 + level) % 2;
  const life = () =>
    (grip > 0 ? 3 : 0) + (weak === rock.n || fragile(rock) ? 1.9 : normal());
  const normal = () => Math.max(2.8, 5.5 - level * 0.17 - rock.n * 0.036);
  const radius = (a: Rock) => (a.bank ? 290 : 87 - level * 2);
  const dy = (a: Rock) => (a.bank ? 62 : 49 - level * 0.8);
  const guide = () => clamp(aim, Math.max(28, x - 470), Math.min(692, x + 470));
  function down(p: Pt) {
    if (c.over || wet || flight) return;
    charging = true;
    aim = mirror(p.x);
    power = 56;
  }
  function launch() {
    if (wet || flight || c.over) return;
    charging = false;
    flight = 0.001;
    ox = x;
    oh = h;
    gust = wind();
    drift = 0;
    tx = guide() + gust;
    th = h + power;
    if (bug() && Math.abs(tx - 360) < 54 && power > 120) {
      tx = 360;
      th = rows[rock.n + 2][0].h;
      c.extraCoins += 2;
      c.sfx("good");
    }
    if (rock.n % 5 === 3 && !bug() && Math.abs(tx - 360) < 72) {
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
        if (((x - px(a, t)) / radius(a)) ** 2 + ((h - a.h) / dy(a)) ** 2 > 1)
          continue;
        if (call && n >= beacon) {
          const w = call.target;
          const ok = n === beacon && call.options[a.lane] === w;
          if (n === beacon) c.answer(ok, x, 788, w, true);
          c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
          if (!ok) {
            // Bounce to the takeoff stone. A jump over the order is ungraded.
            if (n === beacon) call = c.round(2);
            else c.say(w.es);
            weak = rock.n;
            age = streak = breeze = 0;
            forecasted = false;
            h = rock.h;
            x = aim = px(rock, t);
            power = 148;
            c.fx.burst(x, 803, "#ff775b", 21);
            c.sfx("bad");
            return;
          }
          grip = 8;
          checkpoint = a;
          home = n;
          call = undefined;
          c.sfx("good");
        }
        if (radio && n === end && c.progress < c.goal) {
          rock = rows[end - 2][0];
          h = rock.h;
          x = aim = px(rock, t);
          age = breeze = 0;
          beacon = end - 1;
          call = c.round(2);
          return;
        }
        soft = Math.abs(h - a.h) < 18 ? 1.1 : 0;
        if (soft && Math.abs(x - px(a, t)) < 35) {
          c.extraCoins += Math.min(4, ++streak);
          if (streak % 4 === 0) shield = true;
          if (radio && streak > 1) c.say(T.jumpAgain);
        } else streak = 0;
        if (frog && a.lane === 0) {
          c.extraCoins++;
          shield = true;
        }
        frog = a.n % 10 === 5;
        rock = a;
        if (radio && frog) c.say(T.leafR);
        if (radio && bug()) c.say(T.dragonR);
        age = breeze = 0;
        forecasted = false;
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
        if (n === end) c.finish(true);
        return;
      }
    splash();
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    grip -= dt;
    poison -= dt;
    soft -= dt;
    if (wet) {
      wet = Math.max(0, wet - dt);
      if (!wet) {
        rock = radio ? checkpoint : rows[home][0];
        frog = rock.n % 10 === 5;
        breeze = 0;
        forecasted = false;
        view = h = rock.h;
        x = aim = px(rock, t);
        age = 0;
        power = 148;
      }
      return;
    }
    if (flight) {
      flight = Math.min(1, flight + dt / air);
      drift = gust * flight * flight;
      x = ox + (tx - gust - ox) * flight + drift;
      h = oh + (th - oh) * flight;
      if (flight === 1) {
        flight = 0;
        land();
      }
    } else {
      breeze += dt;
      if (breeze > 3) {
        breeze -= 3;
        forecasted = false;
      }
      if (forecast() && !forecasted) {
        forecasted = true;
        if (radio && !call) c.say(direction() > 0 ? T.windRightH : T.windLeftH);
      }
      if (!rock.bank) {
        age += dt * (frog ? 1.65 : soft > 0 ? 0.55 : 1);
        x =
          px(rock, t) +
          (tilt(rock)
            ? (rock.lane ? 1 : -1) * Math.min(114, age ** 2 * 17)
            : 0);
        if (tilt(rock) && age > 2.28 && rock !== checkpoint) splash();
        else if (rock !== checkpoint && age > life()) splash();
      }
      if (charging) power = 56 + ((power - 56 + dt * 237) % 313);
      else {
        aim = clamp(
          aim +
            dt *
              (poison > 0 ? -350 : 350) *
              (+c.held("right") - +c.held("left")),
          30,
          690,
        );
        power = clamp(
          power + dt * 190 * (+c.held("up") - +c.held("down")),
          55,
          368,
        );
      }
    }
    view += Math.min(1, dt * 7) * (h - view);
  }
  function solve() {
    if (wet || flight || c.over || rock.n >= end) return;
    const pair = rows[rock.n + 1];
    let a = pair[rock.lane] ?? pair[0];
    if (fragile(a)) a = pair[1 - a.lane];
    if (call && a.n === beacon) a = pair[call.options.indexOf(call.target)];
    if (!charging) {
      down({ x: px(a, t + air), y: 938 });
      return;
    }
    aim = (a.bank ? 360 : px(a, t + air)) - wind();
    if (power >= a.h - h - 17) launch();
  }
  function draw(g: G) {
    g.fillStyle = "#0d637c";
    g.fillRect(0, 0, 720, 1000);
    horizon(g, c);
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
            line(
              g,
              u - 56,
              v - 9,
              u + 56,
              v - 9 + (rock === a ? age * 10 : 2),
              "#f7ffff",
              5,
            );
            label(g, "resbala", u, v + 24, 19, "#195973");
          }
          if (fragile(a)) {
            line(g, u - 28, v - 37, u + 6, v - 5, "#894936", 8);
            const f = a === rock ? clamp(age / 1.9, 0, 1) : 0;
            if (f > 0) {
              const split = Math.min(1, f * 2);
              line(
                g,
                u + 6,
                v - 5,
                u + 6 - 14 * split,
                v - 5 + 16 * split,
                "#894936",
                8,
              );
              line(
                g,
                u + 6,
                v - 5,
                u + 6 + 41 * f,
                v - 5 - 27 * f,
                "#894936",
                4,
              );
              if (f > 0.5) {
                const spread = 2 * f - 1;
                line(
                  g,
                  u - 8,
                  v + 11,
                  u - 8 + 35 * spread,
                  v + 11 + 28 * spread,
                  "#894936",
                  8,
                );
                line(
                  g,
                  u - 8,
                  v + 11,
                  u - 8 - 47 * spread,
                  v + 11 + 12 * spread,
                  "#894936",
                  5,
                );
              }
            }
            label(
              g,
              a === rock
                ? [T.chargeThree, T.chargeTwo, T.chargeOne][
                    Math.min(2, Math.floor(age / 0.63))
                  ]
                : "!",
              u + 28,
              v,
              21,
              "#ac3b24",
            );
          }
          if (call && a.n === beacon) {
            const w = call.options[a.lane];
            c.item(g, w, call.mode, u, v, 85, {
              hl: +(c.hintOn && w === call.target),
            });
          }
          if (a === checkpoint) label(g, "⚑", u - 49, v - 32, 32, "#ffce68");
          if (a === rock && a !== checkpoint && !flight)
            ring(
              g,
              u,
              v,
              55,
              life() - age < 1.7 ? "#ff674e" : "#ffda65",
              1 - age / life(),
            );
        }
      }
    const v = 803 - h + view;
    if (!flight && !wet) {
      const u = guide() + wind();
      if (frog) {
        const b = v - 14 - Math.max(0, 1 - age * 2) * 58;
        oval(g, x + 38, b, 24, 15, "#468637");
        for (const j of [-1, 1]) {
          oval(g, x + 38 + 10 * j, b - 12, 8, 9, "#eaffbc");
          oval(g, x + 38 + 10 * j, b - 13, 4, 5, "#133643");
        }
        line(g, x + 29, b + 5, x + 47, b + 5, "#264427", 3);
        label(g, "🍃", px(rows[rock.n + 1][0], t), v - 160, 30);
      }
      if (bug()) {
        const b = v - 128 + Math.sin(t * 4) * 7;
        for (const j of [-1, 1])
          oval(
            g,
            360 + 17 * j,
            b,
            18,
            6 + Math.abs(Math.sin(t * 23)) * 6,
            "#abfff9",
          );
        oval(g, 360, b + 7, 6, 21, "#186ea4");
        oval(g, 360, b - 9, 10, 10, "#fee16c");
        label(g, T.dragonR, 360, v - 171, 23);
      }
      if (rock.n % 5 === 3) {
        label(g, "🟢 sube", 318, v - 86, 18);
        label(g, "🟣 veneno", 417, v - 86, 18);
      }
      reeds(g);
      for (let i = 1; i <= 9; i++)
        oval(
          g,
          x + ((guide() - x) * i) / 10 + wind() * (i / 10) ** 2,
          v - (power * i) / 10,
          5,
          5,
          "#fff8cc",
        );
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
    glass(g, 16, 893, 688, 92, "#113449", 18);
    slab(g, 41, 930, (power / 370) * 635, 17, "#5ce7d7", 7);
    const need = rows[rock.n + 1]?.[0].h - h;
    if (!flight && need > 0) {
      const bar = 41 + (need / 370) * 635;
      slab(g, bar - 30, 924, 60, 27, "#8ed844a8");
      label(g, "justo", bar, 910, 17);
    }
    label(
      g,
      poison > 0
        ? "veneno"
        : (wind() > 0 ? "viento →" : "← viento") +
            " ×" +
            streak +
            (shield ? " ◈" : ""),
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
    destroy: onBoardInterrupt(c, () => { charging = false; }),
    up(p: Pt) {
      if (charging) {
        aim = mirror(p.x);
        launch();
      }
    },
    dir(d: Dir) {
      if (!flight && !wet) {
        if (d === "right" || d === "left")
          aim = clamp(
            aim + (poison > 0 ? -1 : 1) * (d === "right" ? 34 : -34),
            30,
            690,
          );
        else power = clamp(power + (d === "up" ? 17 : -17), 55, 368);
      }
    },
    hint() {
      c.hintOn = true;
      c.assisted = true;
    },
    act: launch,
    dbg: () => ({
      call,
      streak,
      soft,
      shield,
      charging,
      tx,
      th,
      wind: wind(),
      forecast: forecast(),
      gust,
      breeze,
      drift,
      poison,
      frog,
      gapText: Math.max(0, end - rock.n) + " stones left",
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
    }),
  };
}
