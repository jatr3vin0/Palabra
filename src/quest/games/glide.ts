import { chosen, navigate } from "./listening";
import { stage } from "../stage";
import { art, post, scene } from "./paint";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import { thumbs, axes } from "./thumbs";
import { T } from "../spoken";
let best = 0;
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { slab, line, oval, ring, type G } from "./field";
export const vuelo: GameDef = {
  id: "vuelo",
  mechanic: "flappy",
  name: { es: "Vuelo del Ángel", en: "Angel Flight" },
  icon: "🕊️",
  goal: 8,
  theme: "sunset",
  howto: {
    es: "Toca para subir. La pluma nombrada te protege de un choque.",
    en: "Tap to rise. The named feather protects you from one crash.",
  },
  make: (c) => guided(c, "vuelo", () => thumbs(c, "vuelo", glide(c, true))),
};
const X = 166,
  total = 36;
type Gate = { x: number; y: number; r: number };
function text(g: G, t: string, x: number, y: number, size = 28, col = "#fff3ce") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
export function glide(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const gates: Gate[] = [];
  const region = Math.min(4, Math.floor((level - 1) / 2));
  const [sky, horizon, ridge, trim] = [
    ["#30297a", "#ffc889", "#745289", "#ffcd55"],
    ["#064453", "#8bf6dc", "#167171", "#deff78"],
    ["#14154b", "#a7d8ff", "#494b9d", "#7dffff"],
    ["#591638", "#ff8b42", "#852635", "#ffed97"],
    ["#0c0b39", "#ad69df", "#502a8c", "#72fcda"],
  ][region];
  let flock = 0,
    glideGate = -1,
    flash = 0,
    trailTime = 0,
    queued = false,
    savedAt = -1;
  const ringGate = (i: number) => !passages.has(i) && (i % 4 === 0 || i % 6 === region);
  const draftGate = (i: number) => i % 5 === 3 || (region === 1 && i % 6 === 2) || (region >= 3 && i % 7 === 2);
  function join() {
    flock = Math.min(5, flock + 1);
    flash = 0.8;
    c.sfx("bird", { vol: 0.52, pitch: flock });
    c.fx.burst(X, y, trim, 22);
  }
  function companion(g: G, u: number, h: number, scale: number, t: number) {
    g.save();
    g.translate(u, h);
    g.scale(scale, scale);
    if (art(g, Math.sin(t) > 0 ? "dove1" : "dove2", 0, 0, 52)) { g.restore(); return; }
    oval(g, 0, 0, 21, 12, "#fff8db");
    line(g, 16, -3, 29, -1, "#ffb139", 6);
    oval(g, 10, -4, 3, 3, ridge);
    const up = 16 * Math.sin(t);
    line(g, 1, 0, -14, up, trim, 10);
    line(g, -14, up, -29, up - 7, "#fff", 7);
    g.restore();
  }
  // Space the feather passages across the whole course. A blown approach
  // must be reflown, while regular pillars remain purely physical hazards.
  const passages = new Set<number>();
  for (let i = 0; i < c.goal; i++) passages.add(Math.floor((i * total) / c.goal) + 1);
  const cleared = new Set<number>();
  let approach = 0;
  const gap = 126;
  let dist = 405;
  for (let i = 0; i < total; i++) {
    const part = Math.floor(i / 12);
    gates.push({
      x: dist,
      y: passages.has(i)
        ? 560 + 68 * Math.sin(i + level)
        : 559 + 112 * Math.sin(i * 0.91 + level) + 51 * Math.cos(1.62 * i + level),
      r: 145 - 2.8 * level - 6 * part,
    });
    if (!passages.has(i) && i > 1) {
      if (region === 1) gates[i].y = 540 + 122 * Math.cos(i * 0.59);
      if (region === 2) gates[i].y = 548 + (i % 4 < 2 ? -92 : 95);
      if (region === 3) gates[i].y = 546 + 125 * Math.sin(i * 1.58);
      if (region === 4) gates[i].y = 559 + 123 * Math.cos(i * 1.17);
    }
    dist += 267 + Math.round(31 * Math.sin(i + level)) - part * 11;
  }
  const finish = dist;
  let y = 565,
    v = 0,
    z = 0,
    ready = true,
    dead = 0,
    returning = 0,
    passed = 0,
    home = 0,
    flaps = 0,
    lock = 0,
    perfect = 0,
    combo = 0,
    air = 0;
  const speed = () => 184 + z * 0.004;
  let call: Round | undefined,
    shield = false,
    saves = 0;
  let beat = -1,
    bonusGate = -1,
    wide = -1,
    brushed = -1,
    announced = -1,
    ringed = -1,
    perfectRow = true;
  const path: { z: number; y: number }[] = [];
  const rhythm = () => passed >= 12 && passed < 24;
  const radius = (i: number) =>
    passages.has(i)
      ? gap + 88
      : gates[i].r +
        (i % 4 === 1 || region === 2 ? 10 * Math.sin(air * 2.4 + i) : 0) +
        (wide === i || bonusGate === i ? 19 : 0);
  const medal = () => (passed >= 30 ? T.powerGold : passed >= 20 ? T.silverG : passed >= 10 ? T.bronzeG : "");
  function feather(gate: Gate, dx: number) {
    if (!radio) return;
    if (!call && passages.has(passed) && !cleared.has(passed)) {
      call = c.round(3);
      approach = Math.max(0, dx - 8) / 3.4;
    }
    if (!call || dx > 8) return;
    // A tap at the lip of a passage still needs time to climb or dive.
    // Hold only the horizontal approach until the chosen lane is reached.
    const target = chosen(c);
    const index = target ? call.options.indexOf(target) : -1;
    if (index >= 0 && Math.abs(y - gate.y - (index - 1) * gap) >= gap / 2) {
      z = gate.x - 8;
      return;
    }
    const lane = y < gate.y - gap / 2 ? 0 : y > gate.y + gap / 2 ? 2 : 1;
    const ok = call.options[lane] === call.target;
    c.answer(ok, X, y);
    c.fx.burst(X, y, ok ? "#ffd950" : "#ff4814", ok ? 33 + 3 * c.combo : 67);
    c.setPrompt({ say: "", sub: ok ? "⚡" : "↶" });
    call = undefined;
    if (ok) {
      cleared.add(passed);
      join();
      trailTime = 1.8;
      shield = true;
      bonusGate = passed + 1;
    } else {
      perfectRow = false;
      shield = false;
      flock = Math.max(0, flock - 2);
      glideGate = -1;
      combo = 0;
      dead = 1.05;

      path.length = 0;
    }
  }
  let lastWing = -Infinity, gustAt = -1;
  function flap() {
    if (c.over) return;
    if (dead || lock > 0) {
      queued = true;
      return;
    }
    if (rhythm() && Math.abs(air / 0.6 - Math.round(air / 0.6)) < 0.17) {
      wide = passed;
      c.fx.popup(X, y - 33, "+19", "#fc7");
    }
    ready = false;
    v = -352;
    lock = 0.105;
    flaps++;
    if (performance.now() - lastWing > 130) {
      lastWing = performance.now();
      c.sfx("flip", { vol: 0.38, pitch: (flaps % 3) - 1 });
    }
  }
  function crash() {
    if (shield || (!call && flock >= 2 && savedAt !== passed)) {
      if (!shield) {
        flock -= 2;
        savedAt = passed;
      }
      flash = 0.55;
      shield = false;
      saves++;
      v = 0;
      y = gates[passed]?.y ?? 540;
      effect(c, "guard", X, y);
      c.sfx("guard");
      return;
    }
    glideGate = -1;
    queued = false;
    perfectRow = false;
    path.length = 0;
    wide = bonusGate = -1;
    best = Math.max(best, passed);
    if (radio && medal()) c.say(medal());
    call = undefined;

    dead = 1.05;
    combo = 0;
    c.sfx("fall");
    c.hurt(X, y);
    c.fx.burst(X, y, "#fff5ba", 34);
  }
  function tick(dt: number) {
    returning = Math.max(0, returning - dt);
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) {
        returning = 0.4;
        passed = home;
        z = home ? gates[home - 1].x + 91 : 0;
        ready = true;
        v = lock = 0;
        y = gates[home].y + 22;
        if (queued) {
          queued = false;
          glideGate = home;
          flap();
        }
      }
      return;
    }
    if (ready) return;
    air += dt;
    flash = Math.max(0, flash - dt);
    trailTime = Math.max(0, trailTime - dt);
    if (queued && lock <= 0) {
      queued = false;
      flap();
    }
    if (!path.length || z - path[path.length - 1].z > 6) path.push({ z, y });
    if (path.length > 55) path.shift();
    if (rhythm() && Math.floor(air / 0.6) !== beat) {
      beat = Math.floor(air / 0.6);
      c.sfx("tick", { vol: 0.38, pitch: beat % 4 === 0 ? 3 : 0 });
    }
    z += dt * (call ? approach : speed());
    lock = Math.max(0, lock - dt);
    if (passed === glideGate && !call && gates[passed]) {
      // An aimed launch catches the thermal until the first arch clears.
      v += (Math.max(-235, Math.min(235, (gates[passed].y - y) * 6)) - v) * Math.min(1, dt * 12);
      y += v * dt;
    } else {
      y += dt * v + dt * dt * 510;
      v += 1020 * dt;
    }
    if (y < 194 || y > 939) {
      crash();
      return;
    }
    const a = gates[passed];
    if (a) {
      const dx = a.x - z;
      feather(a, dx);
      if (dead) return;
      if (draftGate(passed) && dx > 90 && dx < 172) {
        if (gustAt !== passed) {
          c.sfx("wind", { vol: 0.44 });
          gustAt = passed;
        }
        v += dt * (passed % 2 ? 155 : -155);
      }
      if (ringGate(passed) && dx < 255 && announced !== passed && !call) {
        announced = passed;
        if (radio) c.say(T.centerG);
      }
      if (ringGate(passed) && Math.abs(dx) < 5 && Math.abs(y - a.y) < 22 && ringed !== passed) {
        ringed = passed;
        join();
        c.sfx("coins", { vol: 0.46 });
        c.extraCoins += 2;
        c.fx.popup(X, y - 39, "+2", "#ffe083");
      }
      if (Math.abs(dx) < 55 && Math.abs(a.y - y) > radius(passed) - 21) {
        if (passed % 7 === 4 && brushed !== passed && Math.abs(a.y - y) < radius(passed) + 15) {
          brushed = passed;
          y = a.y;
          v = 0;
          c.sfx("pop");
          return;
        }
        crash();
        return;
      }
      if (dx < -55) {
        passed++;
        best = Math.max(best, passed);
        if (radio && passed % 10 === 0) c.say(passed % 20 === 0 ? T.dayG : T.nightG);
        if (Math.abs(y - a.y) < 44) {
          combo++;
          if (combo % 5 === 0) shield = true;
          perfect++;
          c.sfx(combo % 5 ? "triangle" : "power", { vol: 0.4, pitch: combo % 5 });
        } else combo = 0;
        if (passed % 12 === 0 && passed < total) {
          if (perfectRow) c.extraCoins += 4;
          perfectRow = true;
          home = passed;
          c.sfx("bell");
        }
      }
    }
    if (z >= finish) {
      if (c.progress >= c.goal) {
        c.fx.confetti(720);
        c.sfx("confetti", { vol: 0.5 });
        c.fx.burst(X, y, trim, 62);
      }
      c.extraCoins += Math.floor(perfect / 3);
      c.finish(c.progress >= c.goal);
    }
  }
  function update(dt: number) {
    const n = Math.ceil(dt * c.speed * 125);
    for (let i = 0; i < n && !c.over; i++) tick((dt * c.speed) / n);
  }
  function solve() {
    if (dead || c.over) return;
    const a = gates[passed];
    const target = a ? a.y + (call ? (call.options.indexOf(call.target) - 1) * gap : 0) : 545;
    if (ready || (y > target + 27 && v >= 0)) flap();
  }
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    if (gates[passed] && y > gates[passed].y + (i - 1) * gap + 27 && v >= 0) flap();
  });
  function draw(g: G) {
    const grad = g.createLinearGradient(0, 0, 0, 1000);
    grad.addColorStop(0, passed >= 30 ? "#121328" : sky);
    grad.addColorStop(1, passed >= 30 ? "#7460ad" : horizon);
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 1000);
    const now = c.t, late = passed >= 30;
    const painted = scene(g, late ? "night" : ["meadow", "sunset", "peaks", "ruins", "night"][region], late || region === 2 ? 0 : region, { scroll: -z * 0.3 });
    if (!painted) for (let i = 4; i > 0; i--) oval(g, 508, 373, 111 + 16 * i, 111 + 16 * i, "#ffe0a218");
    if (!painted) oval(g, 508, 373, 111, 111, trim);
    if (!painted && (region === 4 || passed >= 30)) oval(g, 476, 345, 99, 99, "#241446");
    if (region >= 2 || passed >= 30)
      for (let i = 0; i < 52; i++) {
        const u = 760 - ((i * 117 + now * 86 + z * 0.35) % 840),
          v = 201 + ((i * 69 + now * (region === 3 ? -44 : 33) + 8400) % 718);
        if (passed >= 30) line(g, u, v, u - 15, v + 24, "#d5faff99", 3);
        else oval(g, u, v, 2 + (i % 4), 3 + (i % 4), trim + "9e");
      }
    if (passed >= 30 && air % 2 < 0.14) {
      for (let j = 0; j < 4; j++)
        line(
          g,
          631 - 34 * j + (j % 2) * 47,
          170 + j * 76,
          597 - 34 * j + ((j + 1) % 2) * 47,
          246 + j * 76,
          "#fffac1",
          9,
        );
    }
    for (let i = 0; i < 13; i++) {
      const x = 903 - ((z * 0.19 + now * 16 + i * 391) % 1120),
        v = 297 + i * 57;
      if (painted) { if (i < 5) art(g, "cloudy", x, v * 0.8, 90, { alpha: 0.6 }); continue; } // clouds belong in the sky, not on the hills
      oval(g, x, v, 140, 29, "#fff4");
      oval(g, x - 39, v - 27, 57, 42, "#fff3");
    }
    for (let i = 0; !painted && i < 7; i++) {
      const x = 918 - ((z * 0.39 + 183 * i) % 1230);
      oval(g, x, 992, 195, 247 + 113 * Math.cos(i * 4), ridge + "99");
    }
    const view = axes(c).wide;
    g.save();
    g.scale(1 / view, 1);
    for (let i = Math.max(0, passed - 1); i < Math.min(total, passed + 6); i++) {
      const a = gates[i],
        x = X + a.x - z,
        col = (i + 1) % 12 === 0 ? "#ffcf67" : "#7ee0d5";
      for (const j of [-1, 1]) {
        const v = a.y + j * radius(i);
        if (j === 1) {
          if (ringGate(i) && i !== ringed) {
            ring(g, x, a.y, 47 + 4 * Math.sin(now * 6), trim);
            ring(g, x, a.y, 42, "#fff2ba");
            companion(g, x, a.y, 0.87, now * 11);
            for (let k = 0; k < 3; k++)
              oval(g, x + 46 * Math.cos(now * 3 + k * 2.09), a.y + 46 * Math.sin(now * 3 + k * 2.09), 6, 6, "#fff");
          }
          if (draftGate(i)) {
            slab(g, x - 172, 237, 82, 659, "#b3fbea40");

            for (let k = 0; k < 4; k++)
              text(
                g,
                i % 2 ? "↓" : "↑",
                x - 130,
                260 + ((((k * 144 + air * (i % 2 ? 120 : -120)) % 580) + 580) % 580),
                22,
              );
          }

          if (Math.floor(passed / 10) % 2) ring(g, x, v, 39, "#edfb7f");
        }
        if (post(g, region >= 2 ? "column" : "pipeup", x, v, region >= 2 ? 96 : 88, j === 1 ? 1000 - v : v - stage.t + 10, { down: j < 0, cap: region >= 2 ? 0.27 : 0.52 })) {
          if ((i + 1) % 12 === 0) ring(g, x, v + j * 40, 20, col);
          continue;
        }
        slab(g, x - 31, j === 1 ? v : 127, 62, j === 1 ? 992 - v : v - 127, "#304466", 9);
        line(g, x - 15, j === 1 ? v + 19 : 156, x - 15, j === 1 ? 949 : v - 19, "#537698", 10);
        slab(g, x - 39, j === 1 ? v : v - 24, 78, 24, col, 10);
        oval(g, x, v + j * 43, 9, 9, col);
        line(g, x + 20, v + j * 24, x + 20, v + j * 96, ridge, 14);
        slab(g, x - 33, j > 0 ? v + 4 : v - 18, 66, 6, "#fff9", 3);
        if (region === 1 || region === 3) {
          for (let k = 0; k < 3; k++) oval(g, x + 23 - k * 9, v + j * (50 + 21 * k), 23 - k * 3, 11, trim + "c0");
        }
        if (region === 2 || region === 4)
          for (let k = -1; k <= 1; k++) {
            line(g, x + k * 23, v + j * 9, x + k * 33, v + j * 37, trim, 7);
            line(g, x + k * 33, v + j * 37, x + k * 23, v + j * 63, trim, 7);
          }
      }
    }
    if (ready) {
      for (let i = 1; i <= 8; i++) {
        const t = i / 9;
        oval(
          g,
          X + t * (gates[passed].x - z),
          y + (gates[passed].y - y) * t - 36 * Math.sin(t * Math.PI),
          3 + 3 * Math.sin(i + now * 6),
          5,
          "#fff9b7",
        );
      }
    }
    if (!dead)
      for (let i = 0; i < flock; i++) {
        const u = X - 49 - (i % 3) * 33;
        const a = path.find((a) => a.z >= z - (X - u))?.y ?? y;
        companion(g, u, a + (i % 2 ? -1 : 1) * (29 + i * 9) + 9 * Math.sin(now * 4 + i), 0.72, now * 14 + i);
      }
    if (flash > 0) ring(g, X, y, 37 + (0.8 - flash) * 122, trim, flash);
    if (trailTime > 0)
      for (let k = 0; k < 11; k++)
        oval(g, X - ((k * 19 + now * 118) % 170), y + 18 * Math.cos(k * 1.3 + now), 5, 5, trim);
    if (shield) ring(g, X, y, 42, "#a1feff");
    if (finish - z < 600) {
      const u = X + finish - z;
      for (let j = 0; j < 4; j++) ring(g, u, 550, 124 + j * 39 + 21 * Math.sin(now * 5), trim);
      for (let i = 0; i < 8; i++) companion(g, u + 79 * Math.sin(i + now), 500 + i * 22, 0.94, now * 14 + i);
      if (!art(g, "platgrass", u, 660, 240, { wide: true })) oval(g, u, 644, 83, 25, "#b67547");
      if (!art(g, "e-finish", u, 636, 170, { at: 1 })) text(g, "⚑", u + 20, 454, 57);
    }
    if (!painted) {
    g.fillStyle = "#273857";
    g.fillRect(0, 963, 720 * view, 37);
    for (let i = 0; i < 10; i++) oval(g, 799 - ((i * 91 + z) % 910), 971, 60, 19, "#4a7588");
    }
    if (!dead) {
      g.save();
      g.translate(X, y);
      g.rotate(Math.max(-0.42, Math.min(0.73, v / 751)));
      if (!art(g, Math.sin(air * 19) > 0 ? "dove1" : "dove2", 0, 0, 78)) { oval(g, 0, 0, 27, 19, "#f7feff"); oval(g, 19, -8, 14, 15, "#fff"); }
      g.restore();
    }
    if (call)
      call.options.forEach((w, i) => {
        const a = gates[passed];
        c.item(g, w, w.emoji ? "w2p" : "w2e", X + Math.max(106, a.x - z), a.y + (i - 1) * gap, 97, {
          box: 159, hl: +(c.hintOn && w === call!.target),
        });
      });
    g.restore();
    // Fade the flight field through cloud before the camera returns to the flag.
    if (dead || returning) {
      g.save();
      g.globalAlpha = dead ? Math.max(0, 1 - dead / 0.55) : returning / 0.4;
      g.fillStyle = sky;
      g.fillRect(stage.l, stage.t, stage.r - stage.l, stage.b - stage.t);
      g.restore();
    }
    slab(g, 20, 152, 680, 57, "#192f52", 18);
    text(g, passed + " / " + total, 117, 180, 24);
    text(g, "⚑ " + home, 355, 180, 24);
    companion(g, 538, 181, 1.1, now * 10);
    text(g, "× " + flock, 603, 180, 26);
    if (rhythm()) slab(g, 282, 216, 156, 38, "#192f52cc", 16);
    if (rhythm()) {
      for (let i = 0; i < 4; i++) oval(g, 306 + i * 36, 235, 9, 9, beat % 4 === i ? trim : "#8a95a5");
    }
    if (ready || dead) {
      slab(g, 234, 754, 253, 81, "#1b284acc");
      text(g, dead ? "↶  ⚑ " + home : "☝   ↑", 360, 796, 32);
    }
  }
  onSurge(c, () => {
    wide = passed;
    bonusGate = passed + 1;
    shield = true;
  });
  return {
    draw,
    update,
    solve,
    act: flap,
    dir(d: Dir) {
      if (d === "up") flap();
    },
    down(p: Pt) {
      if (ready) glideGate = passed;
      else if (
        !call &&
        gates[passed] &&
        ringGate(passed) &&
        Math.hypot(p.x * axes(c).wide - X - gates[passed].x + z, p.y - gates[passed].y) < 66
      )
        glideGate = passed;
      else glideGate = -1;
      flap();
    },
    dbg: () => ({
      targetY: gates[passed]?.y ?? 545,
      feather: !!call,
      gap,
      y,
      v,
      z,
      shield,
      saves,
      ready,
      passed,
      home,
      dead,
      flaps,
      perfect,
      combo,
      air,
    }),
  };
}
