import { stage } from "../stage";
import { art, fill, floor } from "./paint";
import { navigate, reading } from "./listening";
import { controls } from "./padStart";
import { onSurge } from "./surge";
import { guided } from "./coach";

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
  make: (c) => guided(c, "piedras", () => rapids(c)),
};
function label(g: G, t: string, x: number, y: number, size = 27, col = "#fff9e1") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(t, x, y);
}
// Each crossing starts with a precision jump. A named stone releases a
// steerable surge through two rows of rapids. The far side is a checkpoint.
export function rapids(c: GameCtx) {
  c.manualEnd = true;
  const remove = controls(c, "piedras", ["↥"]);
  const zone = Math.min(4, Math.floor((c.level - 1) / 2)),
    finish = c.goal * 3;
  const color = ["#0b6980", "#1f6958", "#294477", "#773758", "#251849"][zone];
  const foam = ["#59e4ee", "#abef93", "#b3d7ff", "#ffd092", "#c6acff"][zone];
  let rock = 0,
    lane = 1,
    x = 360,
    startX = 360,
    flight = 0,
    wet = 0,
    t = 0,
    view = 0,
    ride = 0,
    chain = 0,
    shield = false,
    boost = 0,
    splashX = 360;
  let call: Round | undefined;
  const step = 163; // keep the far thorns below the progress strip
  let paddleAt = 0;
  const point = (row: number, k: number) => {
    const phase = (zone === 1 ? k * 2 : row * 1.7) + c.level;
    const sweep = zone >= 3 ? Math.sin(row + t) * 16 : 0;
    return (
      140 + k * 220 + sweep + (row % 3 === 1 ? 20 : 24 + zone * 5) * Math.sin(phase + t * (k === 1 ? -1.14 : 1.05))
    );
  };
  const duration = () => 3.35 - 0.038 * c.level - (0.43 * rock) / finish;
  const pearl = (r: number) => (c.level + Math.floor(r / 3) + (r % 3 === 2 ? 1 : zone >= 2 ? 2 : 1)) % 3;
  const danger = (r: number) =>
    // Spikes on every crossing. Three gold stones in a row earn the bubble that absorbs one hit.
    r % 3 === 2 || (zone >= 2 && r % 3 === 0) ? (pearl(r) + 1 + (r % 2)) % 3 : -1;
  function ask() {
    lane = 1;
    call = c.round(3);
    reading(c, 0);
  }
  ask();
  function steer(k: number) {
    const next = clamp(k, 0, 2);
    if (next !== lane && performance.now() >= paddleAt) {
      paddleAt = performance.now() + 145;
      c.sfx(ride ? "tick" : "stepstone", { vol: 0.43, pan: (next - 1) * 0.55 });
    }
    lane = next;
  }
  function jump() {
    if (c.over || wet || flight) return;
    if (ride) {
      if (boost) return;
      boost = 0.7;
      c.sfx("flip");
      return;
    }
    if (!call) return;
    startX = x;
    flight = 0.001;
    c.sfx("jump");
  }
  navigate(c, (word) => {
    if (!call || flight || wet) return;
    const k = call.options.indexOf(word);
    if (k >= 0) {
      lane = k;
      jump();
    }
  });
  function nearest(p: Pt, row: number) {
    let best = 0;
    for (let i = 1; i < 3; i++) if (Math.abs(p.x - point(row, i)) < Math.abs(p.x - point(row, best))) best = i;
    return best;
  }
  function collect(row: number) {
    const k = pearl(row);
    if (Math.abs(x - point(row, k)) < 83) {
      chain++;
      c.extraCoins += 1 + Math.min(3, chain);
      if (chain >= 3 && !shield) {
        shield = true;
        c.sfx("field", { vol: 0.55 });
      }
      c.sfx("coin", { vol: 0.58, pitch: Math.min(7, chain), pan: (x - 360) / 480 });
      c.fx.burst(x, 756, "#fff290", 16 + Math.min(chain, 8) * 2);
    } else if (danger(row) >= 0 && Math.abs(x - point(row, danger(row))) < 70 && boost <= 0) {
      chain = 0;
      if (!shield) c.hurt(x, 756);
      else c.sfx("popbig");
      c.fx.burst(x, 756, shield ? foam : "#ff8051", 30);
      shield = false;
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    t += dt;
    if (ride && boost > 0 && boost <= dt) c.sfx("landwood", { vol: 0.45 });
    boost = Math.max(0, boost - dt);
    if (wet) {
      wet = Math.max(0, wet - dt);
      view = rock + wet / 1.25;
      if (!wet) {
        c.sfx("pop", { vol: 0.42 });
        x = startX;
        ask();
      }
      return;
    }
    if (flight) {
      flight = Math.min(1, flight + dt / 0.66);
      x = startX + (point(rock + 1, lane) - startX) * flight;
      view = rock + flight;
      if (flight === 1 && call) {
        flight = 0;
        const ok = call.options[lane] === call.target;
        c.answer(ok, x, 756);
        call = undefined;
        c.setPrompt({ say: "", sub: ok ? "←   ◆   →" : "↶" });
        if (!ok) {
          chain = 0;
          shield = false;
          wet = 1.25;
          splashX = x;
          c.fx.burst(x, 756, "#ff7154", 40);
        } else {
          ride = 0.001;
          boost = 0;
          c.sfx("landwood", { vol: 0.55 });
          c.fx.burst(x, 756, foam, 34);
        }
      }
      return;
    }
    if (ride) {
      const old = ride;
      ride = Math.min(1, ride + dt / duration());
      const row = rock + (ride < 0.4 ? 2 : 3);
      const pull =
        zone === 4 && boost <= 0 && Math.abs(x - point(row, (pearl(row) + 3 - (1 + (row % 2))) % 3)) < 72 ? 410 : 660;
      x += clamp(point(row, lane) - x, -dt * pull, dt * pull);
      view = rock + 1 + Math.min(2, ride * 2.55);
      if (old < 0.3922 && ride >= 0.3922) collect(rock + 2);
      if (old < 0.7844 && ride >= 0.7844) collect(rock + 3);
      if (c.over) return;
      if (ride === 1) {
        rock += 3;
        ride = 0;
        view = rock;
        startX = x;
        if (rock >= finish) {
          c.sfx("wave", { vol: 0.52 });
          for (let i = 0; i < 5; i++) c.fx.burst(100 + 130 * i, 420 + (i % 2) * 120, "#ffdf76", 32);

          c.finish(c.progress >= c.goal);
        } else {
          c.sfx(zone === 1 ? "land" : "landstone", { vol: 0.48 });
          ask();
        }
      }
    }
  }
  function draw(g: G) {
    const v = 765;
    const now = c.t;
    g.fillStyle = color;
    g.fillRect(0, 0, 720, 1000);
    const drift = view * step + now * 34, wide = stage.r - stage.l + 60;
    const painted = floor(g, zone === 1 ? "water" : "river", stage.l - 30, stage.t - 30, wide, stage.b - stage.t + 60, { size: 420, oy: drift, mood: zone });
    for (let i = 0; i < (painted ? 30 : 76); i++) {
      const u = (i * 173) % 730,
        y = 210 + ((i * 91 + view * step + now * (40 + (i % 5) * 12)) % 810);
      line(g, u, y, u + 3, y + 14 + (i % 5) * 6, foam + "4a", 4);
    }
    // The banks: painted land with rocks, reeds and bushes that travel with the river.
    const land = ["meadow", "meadow", "snow", "sunset", "night"][zone], grow = [["reeds", "bush", "rock"], ["reeds", "deadtree", "mushroom"], ["snowpine", "icerock", "rock"], ["bush", "rock", "reeds"], ["mushroom", "rock", "deadtree"]][zone];
    const shore = painted && [stage.l - 30, 700].every((u, side) => floor(g, land, u, stage.t - 30, side ? stage.r + 30 - 700 : 20 - u, stage.b - stage.t + 60, { size: 420, oy: view * step }));
    if (shore) for (let side = 0; side < 2; side++) for (let j = -1; j < 9; j++) {
      const n = Math.floor(view * step / 118) - j, y = 118 * j + ((view * step) % 118), out = side ? stage.r - 700 : 20 - stage.l;
      art(g, "rock", side ? 706 : 14, y + 62, 46 + ((n * 7 + side * 3) & 7) * 3, { flip: !!(n & 1) });
      for (let u = 0; u * 84 < out; u++) { const pick = Math.abs(n * 5 + side * 7 + u * 3); art(g, grow[pick % 3], side ? 712 + u * 84 : 8 - u * 84, y + (pick % 4) * 16, 84 + (pick % 5) * 9, { flip: !!(pick & 1), at: 0.8 }); }
    }
    for (let j = 0; j < (shore ? 0 : 25); j++)
      for (let side = 0; side < 2; side++) {
        const y = 190 + j * 35 + Math.sin(now * 2 + j) * 8;
        // Sideways the banks go on as land to the edge of the screen.
        for (let u = 62, k = 1; u < 62 + (side ? stage.r - 720 : -stage.l); u += 62, k++) {
          oval(g, side ? 720 + u : -u, y + 13 * (k % 2), 44, 36, k % 2 ? "#17413f" : "#123145");
          oval(g, side ? 720 + u : -u, y + 13 * (k % 2) - 7, 31, 19, zone === 2 ? "#a9c9da" : k % 2 ? "#3c7a69" : "#448c78");
        }
        oval(g, side * 720, y, 33 + 14 * Math.sin(j * 23 + view), 36, "#123145");
        oval(g, side * 720, y - 6, 28, 20, zone === 2 ? "#c9edff" : "#448c78");
      }
    for (let row = rock + 3; row > rock; row--) {
      const y = v + (view - row) * step;
      if (y > 935) continue;
      for (let k = 0; k < 3; k++) {
        const u = point(row, k);
        if (row === rock + 1) {
          if (!call) continue;
          oval(g, u, y + 17, 96, 51, foam);
          if (!fill(g, zone === 1 ? "lilypad" : "stepstone", u - 104, y - 62, 208, 134)) {
            oval(g, u, y + 10, 87, 52, "#263952");
            oval(g, u, y, 85, 50, "#91b2b5");
            oval(g, u, y - 8, 75, 40, "#e0e7ce");
          }
          const w = call.options[k];
          if (lane === k) ring(g, u, y, 71 + 3 * Math.sin(now * 7), "#ffe888");
          c.item(g, w, call.mode, u, y, 102, { box: 124, hl: +(c.hintOn && w === call.target) });
        } else if (y < v) {
          if (k === pearl(row)) {
            ring(g, u, y, 34 + 4 * Math.sin(now * 5), "#ffc133");
            if (!art(g, "coin", u, y, 56)) oval(g, u, y, 23, 23, "#ffbe30");
          } else if (k === danger(row)) {
            if (!art(g, "thorns", u, y - 8, 112)) oval(g, u, y, 40, 24, "#8d2244");
          } else if (zone === 4) {
            for (let j = 1; j <= 3; j++) ring(g, u, y, 11 * j + 6 * Math.sin(now * 5 + j), "#c8aaff72", 0.72);
          } else oval(g, u, y, 33, 9, foam + "60");
        }
      }
    }
    if (rock + 3 === finish && ride) {
      const y = v + (view - finish) * step - 80;
      for (let j = 0; j < 20; j++)
        line(g, j * 38, y - 65, j * 38, y + 10 * Math.sin(now * 9 + j), j % 2 ? foam : "#f3fcff", 36);
      if (!art(g, "e-finish", 360, y - 20, 120)) label(g, "⚑", 360, y - 20, 62, "#183253");
    }
    if (!ride && !wet) {
      const y = v + (view - rock) * step;
      oval(g, startX, y + 12, 87, 37, "#21425c");
      if (!fill(g, zone === 1 ? "lilypad" : "stepstone", startX - 108, y - 58, 216, 130)) oval(g, startX, y, 89, 33, "#8ccda0");
      if (!flight)
        for (let i = 1; i < 6; i++)
          oval(g, x + ((point(rock + 1, lane) - x) * i) / 10, v - (step * i) / 10, 5, 5, "#ffe888");
    }
    if (ride && !art(g, "raft", x, v + 40, 172, { rot: Math.sin(now * 5) * 0.08 })) {
      for (let i = 0; i < 14; i++) {
        const y = v + Math.sin(now * 8 + i) * 13 + Math.abs(i - 7) * 5;
        oval(g, x + (i - 7) * 18, y + 27, 30, 39, foam);
        oval(g, x + (i - 7) * 18, y, 24, 14, "#e5ffff");
      }
    }
    if (ride) {
      if (shield) ring(g, x, v - 49, 62, "#97ffdf");
      for (const d of [-1, 1])
        for (const j of [-1, 1]) line(g, x + d * 92, v - 44 + j * 16, x + d * 111, v - 44, "#fff", 7);
    }
    if (!wet) runner(g, x, v - 108 * Math.sin(Math.PI * flight) - 50 * Math.sin((Math.PI * boost) / 0.7), 0, "#18bbb6", { vy: flight ? (flight - 0.5) * 900 : 0 });
    else for (let i = 1; i <= 4; i++) ring(g, splashX, v, 15 * i + 60 * (1.25 - wet), foam);
    const edge = 989 - (90 * rock) / finish;
    for (let i = 0; i < 20; i++) oval(g, i * 39, edge + Math.sin(now * 6 + i) * 15, 42, 54, foam);
    slab(g, 30, 157, 660, 52, "#102841", 18);
    label(g, "⚑ " + c.progress + " / " + c.goal, 135, 183);
    for (let i = 0; i < 5; i++) oval(g, 275 + 42 * i, 184, 12, 12, i < chain ? "#ffd058" : "#365774");
    label(g, ride ? "←  ◆  →" : shield ? "◈" : "↥", 581, 183, 34, foam);
  }
  onSurge(c, () => {
    shield = true;
    boost = 0.7;
    c.fx.burst(x, 765, foam, 30);
  });
  return {
    draw,
    update,
    destroy: remove,
    solve() {
      if (call && !flight) {
        lane = call.options.indexOf(call.target);
        jump();
      } else if (ride) lane = pearl(rock + (ride < 0.4 ? 2 : 3));
    },
    down(p: Pt) {
      if (ride) steer(nearest(p, rock + (ride < 0.4 ? 2 : 3)));
      else if (!flight && call) {
        steer(nearest(p, rock + 1));
        jump();
      }
    },
    dir(d: Dir) {
      if (flight || wet) return;
      if (d === "left" || d === "right") steer(lane + (d === "left" ? -1 : 1));
      else jump();
    },
    act: jump,
    dbg: () => ({ rock, wet, flight, ride, lane, pearl: pearl(rock + (ride < 0.4 ? 2 : 3)), marked: !!call }),
  };
}
