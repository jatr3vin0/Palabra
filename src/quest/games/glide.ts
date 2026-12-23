import { navigate } from "./listening";
import { onSurge } from "./surge";
import { guided } from "./coach";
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
    dist += 267 + Math.round(31 * Math.sin(i + level)) - part * 11;
  }
  const finish = dist;
  let y = 565,
    v = 0,
    z = 0,
    ready = true,
    dead = 0,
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
  let friend = -1,
    beat = -1,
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
      : gates[i].r + (i % 4 === 1 ? 10 * Math.sin(air * 2.4 + i) : 0) + (wide === i || bonusGate === i ? 19 : 0);
  const medal = () => (passed >= 30 ? T.powerGold : passed >= 20 ? T.silverG : passed >= 10 ? T.bronzeG : "");
  function feather(gate: Gate, dx: number) {
    if (!radio) return;
    if (!call && passages.has(passed) && !cleared.has(passed)) {
      call = c.round(3);
      approach = Math.max(0, dx - 8) / 3.4;
    }
    if (!call || dx > 8) return;
    const lane = y < gate.y - gap / 2 ? 0 : y > gate.y + gap / 2 ? 2 : 1;
    const ok = call.options[lane] === call.target;
    c.answer(ok, X, y);
    c.fx.burst(X, y, ok ? "#ffd950" : "#ff4814", ok ? 33 + 3 * c.combo : 67);
    c.setPrompt({ say: "", sub: ok ? "⚡" : "↶" });
    call = undefined;
    if (ok) {
      cleared.add(passed);
      shield = true;
      bonusGate = passed + 1;
      friend = passed + 5;
    } else {
      shield = false;
      combo = 0;
      dead = 1.05;

      path.length = 0;
    }
  }
  function flap() {
    if (dead || c.over || lock > 0) return;
    if (rhythm() && Math.abs(air / 0.6 - Math.round(air / 0.6)) < 0.17) {
      wide = passed;
      c.fx.popup(X, y - 33, "+19", "#fc7");
    }
    ready = false;
    v = -352;
    lock = 0.105;
    flaps++;
    c.sfx("flip");
  }
  function crash() {
    if (shield) {
      shield = false;
      saves++;
      v = 0;
      y = gates[passed]?.y ?? 540;
      c.fx.burst(X, y, "#9cfcff", 14);
      return;
    }
    perfectRow = false;
    path.length = 0;
    friend = wide = bonusGate = -1;
    best = Math.max(best, passed);
    if (radio && medal()) c.say(medal());
    call = undefined;

    dead = 1.05;
    combo = 0;
    c.fx.burst(X, y, "#fff5ba", 15);
    c.hurt(X, y);
  }
  function tick(dt: number) {
    if (dead) {
      dead = Math.max(0, dead - dt);
      if (!dead) {
        passed = home;
        z = home ? gates[home - 1].x + 91 : 0;
        ready = true;
        v = lock = 0;
        y = gates[home].y + 22;
      }
      return;
    }
    if (ready) return;
    air += dt;
    if (!path.length || z - path[path.length - 1].z > 6) path.push({ z, y });
    if (path.length > 55) path.shift();
    if (rhythm() && Math.floor(air / 0.6) !== beat) {
      beat = Math.floor(air / 0.6);
      c.sfx("tick");
    }
    z += dt * (call ? approach : speed());
    lock = Math.max(0, lock - dt);
    y += dt * v + dt * dt * 510;
    v += 1020 * dt;
    if (y < 194 || y > 939) {
      crash();
      return;
    }
    const a = gates[passed];
    if (a) {
      const dx = a.x - z;
      feather(a, dx);
      if (dead) return;
      if (passed % 5 === 3 && dx > 90 && dx < 172) v += dt * (passed % 2 ? 155 : -155);
      if (passed % 4 === 0 && dx < 255 && announced !== passed && !call) {
        announced = passed;
        if (radio) c.say(T.centerG);
      }
      if (passed % 4 === 0 && Math.abs(dx) < 5 && Math.abs(y - a.y) < 22 && ringed !== passed) {
        ringed = passed;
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
          c.sfx("tick");
        } else combo = 0;
        if (passed % 12 === 0 && passed < total) {
          if (perfectRow) c.extraCoins += 4;
          perfectRow = true;
          home = passed;
          c.sfx("good");
        }
      }
    }
    if (z >= finish) {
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
    grad.addColorStop(0, ["#344288", "#5b3276", "#1e234f"][Math.floor(passed / 10) % 2 ? 2 : 0]);
    grad.addColorStop(1, ["#ffb480", "#ff877c", "#469dba"][Math.floor(passed / 10) % 2 ? 2 : 0]);
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 1000);
    oval(g, 508, 373, 113, 113, "#ffe0a2");
    for (let i = 0; i < 13; i++) {
      const x = 903 - ((z * 0.19 + i * 391) % 1120),
        v = 297 + i * 57;
      oval(g, x, v, 140, 29, "#fff4");
      oval(g, x - 39, v - 27, 57, 42, "#fff3");
    }
    for (let i = 0; i < 7; i++) {
      const x = 918 - ((z * 0.39 + 183 * i) % 1230);
      oval(g, x, 992, 195, 247 + 113 * Math.cos(i * 4), "#33356470");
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
          if (i % 4 === 0) ring(g, x, a.y, 29, "#ffdc45");
          if (i % 5 === 3) {
            slab(g, x - 172, 237, 82, 659, "#b3fbea40");
            text(g, i % 2 ? "baja" : "sube", x - 131, 390, 20);
            for (let k = 0; k < 4; k++)
              text(g, "🪶", x - 130, 260 + ((((k * 144 + air * (i % 2 ? 120 : -120)) % 580) + 580) % 580), 22);
          }

          if (Math.floor(passed / 10) % 2) ring(g, x, v, 39, "#edfb7f");
        }
        slab(g, x - 31, j === 1 ? v : 127, 62, j === 1 ? 992 - v : v - 127, "#304466", 9);
        line(g, x - 15, j === 1 ? v + 19 : 156, x - 15, j === 1 ? 949 : v - 19, "#537698", 10);
        slab(g, x - 39, j === 1 ? v : v - 24, 78, 24, col, 10);
        oval(g, x, v + j * 43, 9, 9, col);
      }
    }
    if (call)
      call.options.forEach((w, i) => {
        const a = gates[passed];
        c.item(g, w, w.emoji ? "w2p" : "w2e", X + a.x - z, a.y + (i - 1) * gap, 97, {
          hl: +(c.hintOn && w === call!.target),
        });
      });
    if (friend >= passed && path.length) {
      const q = path.find((a) => a.z > z - 247) ?? path[0];
      oval(g, 56, q.y, 24, 16, "#fff9");
      oval(g, 67, q.y - 7, 7, 7, "#99f");
    }
    if (shield) ring(g, X, y, 42, "#a1feff");
    if (finish - z < 600) {
      const u = X + finish - z;
      oval(g, u, 644, 83, 25, "#b67547");
      line(g, u, 634, u, 455, "#fff9d8", 6);
      text(g, "⚑", u + 20, 454, 57);
    }
    g.fillStyle = "#273857";
    g.fillRect(0, 963, 720 * view, 37);
    for (let i = 0; i < 10; i++) oval(g, 799 - ((i * 91 + z) % 910), 971, 60, 19, "#4a7588");
    if (!dead) {
      g.save();
      g.translate(X, y);
      g.rotate(Math.max(-0.42, Math.min(0.73, v / 751)));
      line(g, -12, 3, -41, -7, "#8bc8ee", 12);
      oval(g, 0, 0, 27, 19, "#f7feff");
      oval(g, 19, -8, 14, 15, "#fff");
      line(g, 31, -6, 42, -4, "#ffb039", 7);
      oval(g, 22, -12, 4, 4, "#1c355a");
      g.rotate(0.9 * Math.sin(air * 19));
      oval(g, -13, -7, 19, 11, "#82baf7");
      g.restore();
    }
    g.restore();
    slab(g, 20, 152, 680, 57, "#192f52", 18);
    text(g, passed + " / " + total, 117, 180, 24);
    text(g, "⚑ " + home, 355, 180, 24);
    text(g, "× " + combo, 584, 180, 24);
    text(
      g,
      (Math.floor(passed / 10) % 2 ? T.nightG : T.dayG) +
        "  " +
        medal() +
        "  ★ " +
        best +
        (rhythm() ? "  🥁 " + ((beat % 4) + 1) : ""),
      360,
      235,
      22,
    );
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
    down(_: Pt) {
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
