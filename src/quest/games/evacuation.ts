import type { GameCtx, Pt } from "../engine";
import { T } from "../spoken";
import { clamp, txt } from "../draw";
import { line, slab, oval, runner, ring } from "./field";

type G = CanvasRenderingContext2D;
const commands = [
  T.templeHurry,
  T.wardJump,
  T.cmDuck,
  T.nowBomb,
  T.cmShoot,
  T.avLeft,
  T.avRight,
];
const actions = ["→", "↑", "↓", "●", "◎", "←", "→"];
const names = [
  "Puente roto",
  "Avalancha",
  "Avión de rescate",
  "Ascensor",
  "Rápidos",
  "Tejados",
  "Último tren",
  "Mina de hielo",
  "Vuelo nocturno",
  "Éxodo",
];
// The last stretch mixes the earlier motor skills. Targets, not a word menu, take aim input.
const scripts = [
  [0, 1, 2],
  [6, 5, 1, 6],
  [4, 4, 2, 4],
  [3, 2, 3, 3],
  [5, 6, 5, 1, 6],
  [1, 0, 1, 2, 1],
  [2, 4, 1, 2, 0],
  [5, 3, 6, 3, 5, 1],
  [4, 6, 4, 5, 4, 4],
  [0, 1, 2, 3, 4, 5, 6, 1, 3],
];
const theme = [
  "#734328",
  "#6cb1d1",
  "#456b82",
  "#3b3645",
  "#2482a4",
  "#844638",
  "#363854",
  "#44758c",
  "#413572",
  "#602c4a",
];
const white = { size: 24, color: "#fff", stroke: "#122138", sw: 5 };
const large = { ...white, size: 32, color: "#ffed93" };
export function evacuation(c: GameCtx, course: number) {
  const route = scripts[course],
    period = 2.14 - 0.047 * course;
  let step = 0,
    clock = 0,
    run = 0,
    air = 0,
    duck = 0,
    flash = 0,
    misses = 0,
    chain = 0,
    latched = false,
    ready = false,
    passed = false,
    brakes = 0,
    shots = 0;
  let markX = 0,
    markY = 0,
    feedback = 0,
    started = false,
    blast = 0;
  function cue() {
    const cmd = route[step];
    if (cmd === 3 && clock < period * 0.51) return;
    if (!ready) {
      c.say(commands[cmd]);
      ready = true;
      c.sfx("tick");
    }
  }
  function action(cmd: number) {
    if (!started || passed || latched) return;
    if (cmd === 1 && air <= 0) {
      air = 0.86;
      c.sfx("jump");
    }
    if (cmd === 2) duck = 0.64;
    if (cmd === 3 && route[step] === 3 && ready && clock / period >= 0.53) {
      brakes = 1;
      c.sfx("flip");
    }
  }
  function tap(p: Pt) {
    if (!started || passed || latched) return;
    const k = route[step];
    if (k === 4) {
      if (Math.hypot(p.x - markX, p.y - markY) < 79) {
        shots = 1;
        blast = 0.4;
        c.fx.burst(markX, markY, "#ffb345", 48);
        c.sfx("pop");
      }
      return;
    }
    if (k === 5 || k === 6 || k === 0) {
      run = p.x < 360 ? -1 : 1;
      return;
    }
    action(k === 3 ? 3 : p.y > 652 ? 2 : 1);
  }
  function start() {
    started = true;
    cue();
  }
  function update(dt: number, axis: number, bot: boolean) {
    if (passed) return true;
    clock += dt;
    air = Math.max(0, air - dt);
    duck -= dt;
    blast -= dt;
    flash -= dt;
    feedback -= dt;
    let f = clock / period;
    const cmd = route[step];
    markX = 365 + 139 * Math.sin(step * 3.7 + clock * 1.65);
    markY = 470 + 68 * Math.cos(clock * 2.1 + step);
    cue();
    if (bot && f > 0.61 && f < 0.69) {
      if (cmd === 0 || cmd > 4) axis = cmd === 5 ? -1 : 1;
      if (cmd === 1 || cmd === 2 || cmd === 3) action(cmd);
    }
    if (bot && f > 0.52 && f < 0.9 && (cmd === 0 || cmd > 4))
      axis = cmd === 5 ? -1 : 1;
    if (axis) run = clamp(run + dt * axis * 4.4, -1, 1);
    if (c.held("down") && cmd === 2) duck = 0.24;
    if (!latched && f >= 0.885) {
      latched = true;
      const ok =
        cmd === 1
          ? air > 0.08 && air < 0.785
          : cmd === 2
            ? duck > 0
            : cmd === 3
              ? brakes > 0
              : cmd === 4
                ? shots > 0
                : cmd === 5
                  ? run < -0.65
                  : run > 0.65;
      if (ok) {
        chain++;
        c.extraCoins++;
        flash = 0.35;
        c.fx.burst(360 + run * 151, 736, "#76ffd6", 22);
        c.sfx("good");
      } else {
        chain = 0;
        misses++;
        feedback = 0.65;
        c.hurt(360 + run * 151, 728);
        c.fx.burst(360 + run * 151, 704, "#ff5437", 68);
      }
    }
    if (f >= 1) {
      // Missing a beat costs a heart and repeats that obstacle. No passive wins.
      if (chain > 0) step++;
      if (step === route.length) {
        passed = true;
        c.fx.confetti(720);
        return true;
      }
      ready = latched = false;
      clock = run = air = duck = brakes = shots = 0;
      cue();
    }
    return false;
  }
  function draw(g: G) {
    const p = clock / period,
      k = route[step],
      t = c.t,
      x = 360 + run * 151,
      y = 735 - 153 * Math.sin((air * Math.PI) / 0.86);
    slab(g, 18, 195, 684, 84, "#0c243d", 23);
    txt(
      g,
      names[course] + "    " + (step + 1) + " / " + route.length,
      360,
      227,
      large,
    );
    slab(g, 50, 255, 620, 9, "#101626", 3);
    slab(g, 50, 255, (620 * (step + p)) / route.length, 9, "#53efce", 3);
    const vertical = course === 3 || course === 7 || k === 3;
    if (vertical) {
      for (let j = 0; j < 2; j++) {
        const a = 115 + 490 * j;
        line(g, a, 298, a, 885, "#1d2638", 22);
        line(g, a, 298, a, 885, "#ba8948", 5);
        for (let r = 0; r < 7; r++)
          slab(
            g,
            a - 21,
            314 + ((r * 90 + clock * 270) % 600),
            42,
            18,
            "#d7b769",
            4,
          );
        if (k === 3)
          ring(
            g,
            a,
            661,
            31,
            brakes ? "#50ffd3" : ready ? "#ffbd49" : "#72879e",
          );
      }
    } else {
      for (let j = 0; j < 11; j++) {
        const a = j * 91 - ((clock * 290) % 91);
        if (course === 4) {
          oval(g, a, 788 + 22 * Math.sin(t * 4 + j), 85, 46, "#219ec3");
          continue;
        }
        const h =
          (course === 0 || course === 5) && a < 160
            ? Math.min(160, 160 - a)
            : 0;
        slab(g, a, 739 + h, 88, course === 6 ? 185 : 68, theme[course], 8);
        line(g, a + 4, 743 + h, a + 85, 743 + h, "#edc483", 6);
        if (course === 6) slab(g, a + 11, 783, 62, 62, "#a6d6eb", 6);
      }
    }
    if (course === 1 || course === 7)
      for (let j = 0; j < 37; j++)
        oval(
          g,
          (j * 213 + clock * 246) % 720,
          299 + ((31 * j + clock * 153) % 563),
          4 + (j % 7),
          5,
          "#e8fcff",
        );
    if (course === 2 || course === 8 || k === 4) {
      g.save();
      g.translate(265, 615 + 8 * Math.sin(t * 5));
      oval(g, 0, 0, 162, 33, "#e0ebfb");
      oval(g, 0, 7, 159, 25, theme[course]);
      for (let i = 0; i < 6; i++) oval(g, -76 + i * 22, -9, 7, 8, "#142b44");
      for (let i = 0; i < 2; i++) {
        line(g, -70 + i * 132, 20, -70 + i * 132, 46, "#26334b", 8);
        oval(g, -70 + i * 132, 46, 17, 16, "#141c2c");
      }
      line(
        g,
        151,
        -45 * Math.sin(t * 27),
        151,
        45 * Math.sin(t * 27),
        "#ffab57",
        9,
      );
      oval(g, 88, -13, 45, 17, "#8cfffa");
      for (let j = -1; j < 2; j += 2) {
        line(g, -12, j * 11, -91, j * 85, "#a9c3df", 31);
        line(g, -112, 0, -152, -52, "#f28a46", 21);
      }
      g.restore();
      txt(
        g,
        T.cmFuel + " " + Math.floor((100 * step) / route.length) + "%",
        244,
        813,
        white,
      );
    }
    if (k === 4 && !shots) {
      line(g, markX, markY, 251, 620, "#ff6a5166", 6);
      ring(g, markX, markY, 52 + Math.sin(t * 7) * 6, "#ffcf4c");
      slab(g, markX - 31, markY - 24, 62, 46, "#ae3049", 14);
      line(g, markX - 48, markY - 34, markX + 48, markY - 34, "#ffe8be", 5);
      oval(g, markX, markY, 14, 12, "#fff");
    }
    if (blast > 0) ring(g, markX, markY, 130 - blast * 210, "#ffea94");
    if (k === 1 || k === 2) {
      const a = 360 + 390 * (1 - p / 0.885);
      const top = k === 1 ? 683 : 619;
      slab(g, a - 32, top, 64, 52, "#ba4220", 8);
      line(g, a - 22, top + 38, a + 21, top + 11, "#ffd770", 11);
    } else if (k === 0 || k > 4) {
      const dir = k === 5 ? -1 : 1;
      const snow = course === 1 || course === 7,
        river = course === 4;
      for (let j = 0; j < 15; j++) {
        const a = 360 - dir * (408 - p * 437 + j * 18);
        const b = 728 - j * 10 + Math.sin(t * 6 + j * 2) * 16;
        oval(g, a, b, 51, 51, snow ? "#93b7d5" : river ? "#146fa6" : "#753c38");
        oval(
          g,
          a - 6,
          b - 13,
          43,
          39,
          snow ? "#e7f8ff" : river ? "#43c3e7" : "#ef732e",
        );
        oval(g, a - 12, b - 28, 24, 10, snow || river ? "#fff" : "#ffcd58");
        const spark = (t * 1.55 + j * 0.29) % 1;
        oval(
          g,
          a + dir * spark * 117,
          b - spark * 111,
          6,
          9,
          snow || river ? "#fcfaff" : "#ffd35b",
        );
      }
    }
    if (vertical || course === 1 || course === 4) {
      slab(g, x - 85, 739, 170, 26, "#362d43", 12);
      if (course === 1 || course === 4) {
        line(
          g,
          x - 93,
          750,
          x + 94,
          750,
          course === 4 ? "#b67942" : "#bb3042",
          18,
        );
        line(g, x + 85, 750, x + 110, 722, "#eab764", 14);
        for (let j = -1; j <= 1; j += 2)
          line(g, x + j * 41, 752, x + j * 41, 770, "#243047", 9);
        line(g, x - 83, 770, x + 94, 770, "#ebfaff", 5);
      }
      line(g, x - 90, 742, x + 85, 742, "#ffc272", 6);
    }
    g.save();
    g.translate(x, y);
    if (duck > 0) g.scale(1, 0.49);
    runner(g, 0, 0, t, "#ffae4d");
    g.restore();
    if (flash > 0 || feedback > 0)
      ring(g, x, y - 41, 69, flash > 0 ? "#82ffe2" : "#ff5236");
    txt(
      g,
      feedback > 0
        ? T.jumpAgain
        : ready
          ? commands[k] + "   " + actions[k]
          : "⋯",
      360,
      342,
      large,
    );
    slab(g, 120, 379, 480, 10, "#11253b", 5);
    slab(
      g,
      120,
      379,
      480 * Math.min(1, p / 0.885),
      10,
      ready ? "#ffdb76" : "#a2b1ba",
      5,
    );
    txt(
      g,
      k === 4
        ? "Tap drone"
        : k === 3
          ? "Tap to brake"
          : k === 2
            ? "↓  ·  Tap low"
            : k === 1
              ? "↑  ·  Jump"
              : k === 5
                ? "←"
                : "→",
      360,
      855,
      white,
    );
  }
  return {
    start,
    update,
    draw,
    action,
    tap,
    hint: () => {
      if (ready && !passed) c.say(commands[route[step]]);
    },
    target: () =>
      route[step] === 4 && clock > 0.2 && !shots
        ? { x: markX, y: markY }
        : undefined,
    stats: () => ({
      step,
      clock,
      period,
      run,
      air,
      duck,
      brakes,
      shots,
      misses,
      passed,
      command: route[step],
      markX,
      markY,
      ready,
    }),
  };
}
