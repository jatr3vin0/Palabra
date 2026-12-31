import { plinth, token } from "./relief";
import { chosen, navigate } from "./listening";
import { stage } from "../stage";
import { art, post, scene } from "./paint";
import { onSurge } from "./surge";
import { effect, guided } from "./coach";
import { thumbs, axes } from "./thumbs";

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
type Gate = { x: number; y: number; base: number; r: number };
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
  const land = ["meadow", "lagoon", "sunset", "r14", "peaks", "snow", "ruins", "volcano", "night", "r39"][level - 1];
  const guardian = level === 10 ? "dragonviolet" : level === 5 ? "dragonblue" : "";
  const icy = level === 6 || level >= 9;
  const tide = level === 3 || level === 4 || level >= 7;
  const lift = level === 2 || level === 4 || level >= 5;
  const maxLives = c.lives;
  let feathers = 3, recoil = 0, arrival = 0, strike = 0, warning = -1;
  const region = Math.min(4, Math.floor((level - 1) / 2));
  const [sky, horizon, ridge, trim] = [
    ["#30297a", "#ffc889", "#745289", "#ffcd55"],
    ["#064453", "#8bf6dc", "#167171", "#deff78"],
    ["#14154b", "#a7d8ff", "#494b9d", "#7dffff"],
    ["#591638", "#ff8b42", "#852635", "#ffed97"],
    ["#0c0b39", "#ad69df", "#502a8c", "#72fcda"],
  ][region];
  let flock = 0,
    wake=-1,glideGate = -1,
    flash = 0,
    trailTime = 0,
    queued = false,
    savedAt = -1;
  const ringGate = (i: number) => !passages.has(i) && (i === 0 || i % 4 === 0 || (level >= 7 && i % 2 === 0));
  const draftGate = (i: number) => lift && !passages.has(i) && (i === 0 || i % 3 !== 1);
  const gust = (i: number) => level < 4 || i % 2 === 0 ? -1 : 1;
  const shutter = (i: number) => icy && !passages.has(i) && (i === 0 || i % 3 !== 0);
  const roost = (i: number) => (level === 7 || level >= 9) && ringGate(i) && i % 4 === 0;
  const fire = (i: number) => level >= 8 && !passages.has(i) && i % 4 !== 2;
  function join() {
    flock = Math.min(5, flock + 1);
    flash = 0.8;
    c.sfx("bird", { vol: 0.52, pitch: flock });
    c.fx.burst(X / axes(c).wide, y, trim, 22);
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
  for (let i = 0; i < c.goal; i++) passages.add(1 + Math.round((i * (total - 2)) / (c.goal - 1)));

  let approach = 0;
  const gap = 126;
  let dist = 405;
  for (let i = 0; i < total; i++) {
    const part = Math.floor(i / 12);
    const base = passages.has(i) ? 565 + 38 * Math.sin(i + level)
      : [550 + 70 * Math.sin(i), 610 - 39 * (i % 5), 534 + 86 * Math.cos(i * .68),
        560 + 98 * Math.sin(i * .62), 550 + (i % 4 < 2 ? -89 : 96),
        647 - 48 * (i % 5), 540 + 105 * Math.sin(i * 1.58),
        560 + (i % 4 < 2 ? 112 : -105), 554 + 118 * Math.cos(i * 1.17),
        558 + 123 * Math.sin(i * 1.24)][level - 1];
    gates.push({ x: dist, base, y: base, r: 164 - 4 * level - 6 * part });
    dist += 267 + Math.round(31 * Math.sin(i + level)) - part * 11;
  }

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
  const speed = () => (184 + z * 0.004) * c.calm;
  let call: Round | undefined,
    shield = false,
    saves = 0;
  let beat = -1,
    bonusGate = -1,
    wide = -1,
    brushed = -1,

    ringed = -1,
    perfectRow = true;
  const path: { z: number; y: number }[] = [];
  const rhythm = () => level >= 3 && passed >= 12 && passed < 24;
  const radius = (i: number) =>
    passages.has(i)
      ? gap + 88
      : gates[i].r +
        (fire(i) ? -10 * (1 + Math.sin(air * 3 * c.calm + i)) : shutter(i) ? 15 * Math.sin(air * 2.4 * c.calm + i) - 9 : 0) +
        (wide === i || bonusGate === i ? 19 : 0);
  // Crossing the last arch carries the entire flock home. No unscored flight after the last call.
  function landFlock() {
    arrival = 1.6;
    c.extraCoins += Math.floor(perfect / 3);
    c.fx.confetti(720);
    c.sfx("confetti", { vol: 0.5 });
    c.fx.burst(X / axes(c).wide, y, trim, 62);
  }
  function feather(gate: Gate, dx: number) {
    if (!radio) return;
    // Scoring occurs at the lip. For the rest of this arch we are already
    // past the checkpoint and must not request another word.
    if (!c.cruising && !call && passed >= home && passages.has(passed)) {
      call = c.round(3);
      approach = Math.max(0, dx - 8) / Math.max(3.4, 3.8 * c.speed);
      queued = false;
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
    if (target && ok) {glideGate = passed;wake=passed+3;}
    c.answer(ok, X / axes(c).wide, y);
    recoil = 0.06;
    c.fx.burst(X / axes(c).wide, y, ok ? "#ffd950" : "#ff4814", ok ? 33 + 3 * c.combo : 67);
    c.setPrompt({ say: "", sub: ok ? "⚡" : "↶" });
    call = undefined;
    if (ok) {
      if (feathers < 3 && c.combo === 4) {
        feathers++;
        if (c.lives < maxLives) c.lives++;
        c.sfx("sparkle", { vol: .52 });
        c.fx.burst(360, 185, "#baffef", 28);
      }
      if (guardian) {
        strike = .75;
        c.sfx("thunder", { vol: .4, pan: .65 });
      }
      // Bank each rescue. The flock launches from this arch after a crash.
      home = passed + 1;
      if (c.cruising) {
        let end = home;
        while (end < total && !passages.has(end)) end++;
        const span = end - 1 - passed;
        if (span > 0) {
          const extra = Math.max(0, c.playLeft * .8 * c.speed * (speed() + 13) - (gates[end-1].x - z));
          for (let j = home; j < total; j++) gates[j].x += extra * Math.min(1, (j-passed)/span);
        }
      }
      join();
      trailTime = 1.8;
      shield = true;
      bonusGate = passed + 1;
      if (c.progress >= c.goal) landFlock();
    } else {
      home = passed;
      feathers--;
      if (!feathers && !c.over) c.finish(false);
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
    if (c.over || arrival) return;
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

    recoil = .06;
    call = undefined;

    dead = 1.05;
    combo = 0;
    c.sfx("fall");
    c.hurt(X / axes(c).wide, y);
    c.fx.burst(X / axes(c).wide, y, "#fff5ba", 34);
  }
  function tick(dt: number) {
    if (recoil > 0) { recoil = Math.max(0, recoil - dt / c.speed); return; }
    if (arrival) {
      arrival = Math.max(0, arrival - dt);
      if (!arrival) c.finish(c.progress >= c.goal);
      return;
    }
    strike = Math.max(0, strike - dt);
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
    // On a retry, fly the approach again from the last safe arch.
    if (c.cruising && passages.has(passed) && passed === home && !call) {
      for (let j = passed; j < total; j++) gates[j].x += dt * speed();
    }
    air += dt;
    if (tide) for (let i = passed; i < Math.min(total, passed + 9); i++) {
      const a = gates[i];
      if (!passages.has(i)) a.y = a.base + 38 * Math.sin(air * 1.65 * c.calm + i);
    }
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
    // Fly through the intervening arches at a steady rate. Never move one
    // arch through its neighbours or drift past an unopened choice.
    z += dt * (call ? approach : speed());
    lock = Math.max(0, lock - dt);
    if (call && chosen(c)) {
      // A tapped picture is a flight path, even when the dove was falling
      // fast at the moment of contact. Bank into it before resuming gravity.
      const lane = call.options.indexOf(chosen(c)!);
      v = Math.max(-370, Math.min(370, (gates[passed].y + (lane - 1) * gap - y) * 6));
      y += v * dt;
    } else if (passed === glideGate && !call && gates[passed]) {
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
      if (dead || arrival) return;
      if (draftGate(passed) && dx > 90 && dx < 172) {
        if (gustAt !== passed) {
          c.sfx("wind", { vol: 0.44 });
          gustAt = passed;
        }
        v += dt * gust(passed) * (passed<wake?78:155) * c.calm;
      }
      if (!call && dx < 260 && warning !== passed) {
        warning = passed;
        if (fire(passed)) c.sfx("fire", { vol: .4, pan: .55 });
        else if (shutter(passed)) c.sfx("sleigh", { vol: .4 });
      }
      if (ringGate(passed) && Math.abs(dx) < 5 && Math.abs(y - a.y) < 22 && ringed !== passed) {
        ringed = passed;
        join();
        c.sfx("coins", { vol: 0.46 });
        if (roost(passed)) {
          shield = true;
          wide = passed + 1;
          c.sfx("power", { vol: .5 });
        }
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
        if (Math.abs(y - a.y) < 44) {
          combo++;
          if (combo % 5 === 0) shield = true;
          perfect++;
          c.sfx(combo % 5 ? "triangle" : "power", { vol: 0.4, pitch: combo % 5 });
        } else combo = 0;
        if (passed % 12 === 0 && passed < total) {
          if (perfectRow) c.extraCoins += 4;
          perfectRow = true;
          home = Math.max(home, passed);
          c.sfx("bell");
        }
      }
    }
  }
  function update(dt: number) {
    const n = Math.ceil(dt * c.speed * 125);
    for (let i = 0; i < n && !c.over; i++) tick((dt * c.speed) / n);
  }
  function solve() {
    if (dead || c.over || arrival) return;
    const a = gates[passed];
    const target = a ? a.y + (call ? (call.options.indexOf(call.target) - 1) * gap : 0) : 545;
    if (ready || (y > target + 27 && v >= 0)) flap();
  }
  navigate(c, () => { /* The physics substeps follow chosen(c). */ }, () => {
    queued = false;
    c.sfx("swoop", { vol: .42 });
  });
  function draw(g: G) {
    const grad = g.createLinearGradient(0, 0, 0, 1000);
    grad.addColorStop(0, passed >= 30 ? "#121328" : sky);
    grad.addColorStop(1, passed >= 30 ? "#7460ad" : horizon);
    g.fillStyle = grad;
    g.fillRect(0, 0, 720, 1000);
    const now = c.t;
    const painted = scene(g, land, 0, { scroll: -z * 0.3 });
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
    if (level > 1 && passed >= 30 && air % 2 < 0.14) {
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
    if (recoil) g.translate(5 * Math.sin(recoil * 95), 0);
    for (let i = Math.max(0, passed - 1); i < Math.min(total, passed + 9); i++) {
      const a = gates[i],
        x = X + a.x - z,
        col = (i + 1) % 12 === 0 ? "#ffcf67" : "#7ee0d5";
      if(i<wake && i+1<total){
        const next=gates[i+1];
        for(let k=1;k<8;k++)oval(g,x+(next.x-a.x)*k/8,a.y+(next.y-a.y)*k/8,5,5,"#fff6b3ce");
      }
      for (const j of [-1, 1]) {
        const v = a.y + j * radius(i);
        if(j===1 && i%3===0)token(g,48,x,v-48,69,0,.79);
        if (j === 1) {
          if (ringGate(i) && i !== ringed) {
            ring(g, x, a.y, 47 + 4 * Math.sin(now * 6), trim);
            ring(g, x, a.y, 42, "#fff2ba");
            if (roost(i)) art(g, "r-crow", x, a.y, 67, { rot: Math.sin(now * 3) * .22 });
            else companion(g, x, a.y, 0.87, now * 11);
            for (let k = 0; k < 3; k++)
              oval(g, x + 46 * Math.cos(now * 3 + k * 2.09), a.y + 46 * Math.sin(now * 3 + k * 2.09), 6, 6, "#fff");
          }
          if (draftGate(i)) {
            slab(g, x - 172, 237, 82, 659, "#b3fbea40");

            for (let k = 0; k < 4; k++)
              text(
                g,
                gust(i) > 0 ? "↓" : "↑",
                x - 130,
                260 + ((((k * 144 + air * gust(i) * 120) % 580) + 580) % 580),
                22,
              );
          }


        }
        if (post(g, region >= 2 ? "column" : "pipeup", x, v, region >= 2 ? 96 : 88, j === 1 ? 1000 - v : v - stage.t + 10, { down: j < 0, cap: region >= 2 ? 0.27 : 0.52 })) {
          plinth(g,x-49,v-(j===1?0:26),98,20,fire(i)?6:shutter(i)?4:region%2?2:5,6);
          if (fire(i)) art(g, "campfire", x, v + j * 38, 76 + 10 * Math.sin(air * 3 * c.calm + i), { rot: j < 0 ? Math.PI : 0 });
          else if (shutter(i)) art(g, "snowball", x, v + j * 36, 70, { rot: now });
          else if ((i + 1) % 12 === 0) ring(g, x, v + j * 40, 20, col);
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
    if (guardian) {
      const size = 120 + 76 * c.progress / c.goal;
      const u = Math.min(593, X + Math.max(106, gates[passed].x - z) + 250) + (1.6 - arrival) * (arrival ? 400 : 0);
      const h = 470 + 89 * Math.sin(now * 2);
      art(g, guardian, u, h, size, { rot: arrival ? now * 5 : .13 * Math.sin(now * 4), alpha: .95 });
      if (strike && !arrival) {
        for (let i = 0; i < 5; i++) {
          const t = Math.min(1, (1 - strike / .75) * 1.7 - i * .08);
          if (t > 0) art(g, "w-pluma", X + t * (u - X), y + (h - y) * t - 80 * Math.sin(Math.PI * t), 52, { rot: .8 });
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
    if (arrival) {
      const t = 1 - arrival / 1.6;
      art(g, "platgrass", 465, 740, 322, { wide: true });
      art(g, "e-finish", 465, 715, 185, { at: 1 });
      for (let i = 0; i < 9; i++) {
        const glide = Math.min(1, t * 2.5);
        companion(g, X + glide * (86 + 51 * i), y + glide * (337 - y + 42 * Math.abs(i - 4)), .9, now * 14 + i);
      }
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
    text(g, (arrival ? total : passed) + " / " + total, 117, 180, 24);
    for (let i = 0; i < 3; i++) art(g, "w-pluma", 287 + 64 * i, 181, 51, { alpha: i < feathers ? 1 : .19 });
    companion(g, 538, 181, 1.1, now * 10);
    text(g, "× " + flock, 603, 180, 26);
    if (rhythm()) slab(g, 282, 216, 156, 38, "#192f52cc", 16);
    if (rhythm()) {
      for (let i = 0; i < 4; i++) oval(g, 306 + i * 36, 235, 9, 9, beat % 4 === i ? trim : "#8a95a5");
    }
    if (ready || dead) {
      slab(g, 234, 754, 253, 81, "#1b284acc");
      if (dead) art(g, "e-rewind", 360, 794, 60);
      else {
        art(g, "e-handup", 334, 799 + 6 * Math.sin(now * 5), 61);
        text(g, "↑", 406, 794, 45);
      }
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
        !passages.has(passed) &&
        Math.hypot(p.x * axes(c).wide - X - gates[passed].x + z, p.y - gates[passed].y) < 66
      )
        glideGate = passed;
      else glideGate = -1;
      flap();
    },
    dbg: () => ({
      feathers,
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
