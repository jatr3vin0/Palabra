import { navigate } from "./listening";
import { padStart } from "./padStart";
import { onSurge } from "./surge";

import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { slab, oval, line, ring, type G } from "./field";
export const carriles: GameDef = {
  id: "carriles",
  mechanic: "lane-runner",
  name: { es: "Corre por el Carril", en: "Lane Runner" },
  icon: "🏃",
  theme: "cave",
  goal: 8,
  howto: {
    es: "Salta, deslízate y gira hacia la señal nombrada.",
    en: "Jump, slide and turn toward the named sign.",
  },
  make: (c) => padStart(c, "carriles", ravine(c, true)),
};
type Obstacle = { kind: "log" | "branch" | "pit" | "gap" | "turn" | "coin"; z: number; lane: number };
const span = 125;
function label(g: G, t: string, x: number, y: number, size = 28, col = "#fff4cc") {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
function poly(g: G, color: string, ...v: number[]) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(v[0], v[1]);
  for (let i = 2; i < v.length; i += 2) g.lineTo(v[i], v[i + 1]);
  g.closePath();
  g.fill();
}
export function ravine(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const track: Obstacle[] = [];
  const stages = radio ? c.goal : 6;
  let finish = 0;
  function section(j: number) {
    const routes = ["JB","BJ","PJ","BP","GP","BG","JG","GB","PG","JP"];
    const route = routes[(level - 1 + j * 3) % routes.length];
    const type: Record<string, Obstacle["kind"]> = { J:"log", B:"branch", P:"pit", G:"gap" };
    const side = (j + level) % 2 ? -1 : 1;
    const kinds: Obstacle["kind"][] = [type[route[0]], type[route[1]], "gap", "coin", "pit", "gap", "turn"];
    for (const i of [0, 1, 3, 5, 6])
      track.push({
        kind: kinds[i],
        z: 248 + track.length * span,
        lane: i === 6 ? side : i === 5 ? 0 : i === 3 ? -side : i < 2 ? 0 : side,
      });
  }
  for (let j = 0; j < stages; j++) section(j);
  finish = track[track.length - 1].z + 220;
  let z = 0,
    lane = 0,
    aim = 0,
    jump = 0,
    slide = 0,
    next = 0,
    coins = 0,
    armor = 0,
    turns = 0,
    vaults = 0,
    ducks = 0,
    stun = 0,
    impact = 0,
    pressure = 0,
    bend = 0,
    start: Pt | undefined;
  let call: Round | undefined;
  const zones = [T.jungleR, T.templeR, T.riverR],
    trail = "CAMINO";
  let letters = 0,
    magnet = 0,
    near = 0,
    turbo = 0,
    revive = false,
    warned = -1,
    last = -100,
    clean = true,
    holdTime = 0;
  const band = () => Math.min(2, Math.floor(turns * 3 / stages));
  function route() {
    if (!radio || call || c.progress >= c.goal) return;
    const fork = track[turns * 5 + 4];
    if (!fork || fork.z - z > 480) return;
    call = c.round(3, { speak:false });
    c.setPrompt({ say:call.target.es, es:call.target.es });
    c.say(call.target.es);
    fork.lane = call.options.indexOf(call.target) - 1;
  }
  const speed = () => 91 + z * 0.006 + level * 1.2;
  function input(d: Dir) {
    if (c.over || stun) return;
    if (d === "left" || d === "right") {
      if (next % 5 === 3 && turns > 0 && z - last < 18) {
        pressure = Math.min(0.98, pressure + 0.4);
        stun = 0.13;
        return;
      }
      last = z;
      aim = clamp(aim + (d === "left" ? -1 : 1), -1, 1);
      c.sfx("tick");
    } else if (!jump && !slide) {
      if (d === "up") {
        jump = 0.86;
        c.sfx("jump");
      } else {
        slide = 0.82;
        c.sfx("flip");
      }
    }
  }
  const lift = () => 137 * Math.sin((jump * Math.PI) / 0.86);
  function check(a: Obstacle) {
    let ok = true;
    const aligned = Math.abs(lane - a.lane) < 0.42;
    if (a.kind === "coin") {
      if (aligned || magnet > 0) {
        coins += 3;
        if (turns === 1 || turns === 4) revive = true;
        c.sfx("pop");
        c.fx.burst(360 + lane * 211, 760, "#ffe369", 13);
        if (coins % 9 === 0) armor = 1;
      }
      return;
    }
    if (a.kind === "turn") {
      ok = aligned;
      if (call) {
        const w = call.target;
        const x = 360 + lane * 210;
        c.answer(ok, x, 699, w);
        c.sfx(ok ? "jump" : "flip");
        const sparks = ok ? 30 + Math.min(10, c.combo) * 4 : 53;
        for (const side of [-1, 1])
          c.fx.burst(x + side * 64, 683, ok ? "#65ffe8" : "#ff713c", sparks);
        if (!ok && !c.over) {
          // A broken gate diverts the runner to another stretch of trail.
          section(track.length / 5);
          finish = track[track.length - 1].z + 220;
        }
        c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
        if (ok) { pressure = 0; armor = 1; }
        call = undefined;
      }
      bend = a.lane;
      turns++;
      if (clean && ok) {
        coins += 2;

      }
      clean = true;
      if (turns % 2 === 0 && turns < stages && radio) c.say(zones[band()]);
    } else if (a.kind === "gap") ok = aligned;
    else if (a.kind === "branch") {
      ok = slide > 0.04;
      if (ok) ducks++;
    } else {
      ok = lift() > 49;
      if (ok) vaults++;
    }
    if (ok) {
      if (++letters === trail.length) {
        magnet = 7;
        letters = 0;
        c.sfx("good");
      }
      if (
        (a.kind === "branch" && slide < 0.24) ||
        ((a.kind === "log" || a.kind === "pit") && lift() < 95) ||
        (a.kind === "gap" && Math.abs(a.lane - lane) > 0.12)
      ) {
        near++;
        if (radio) c.say(T.almostR);
        if (near === 3) {
          near = 0;
          turbo = 3.5;
          armor = 1;
        }
      }
    }
    if (!ok) {
      clean = false;
      letters = 0;
      stun = 0.64;
      impact = 1.3;
      if (a.kind === "turn") {
        armor = 0;
        return; // The word already charged the collision.
      }
      pressure += 0.65;
      if (radio) c.say(T.closeR);
      if (pressure < 1) {
        jump = slide = 0;
        return;
      }
      if (pressure >= 1) {
        pressure = 0.42;
        if (revive) {
          revive = false;
          pressure = 0;
          c.fx.popup(360, 610, "sigue", "#fff");
          return;
        }
        c.fx.burst(360, 812, "#7eefff", 18);
      }
      jump = slide = 0;
      if (armor) {
        armor = 0;
        c.sfx("bad");
      } else c.hurt(360 + lane * 211, 784);
    }
  }
  function update(dt: number) {
    if (c.over) return;
    dt *= c.speed;
    const steering = Number(c.held("right")) - Number(c.held("left"));
    holdTime = steering ? holdTime + dt : 0;
    if (holdTime >= .34) {
      input(steering > 0 ? "right" : "left");
      holdTime = 0;
    }
    if (!stun && !jump && !slide) {
      if (c.held("up")) input("up");
      else if (c.held("down")) input("down");
    }
    turbo -= dt;
    magnet -= dt;
    const event = track[next];
    if (!call && event && event.z - z < 117 && warned !== next && turns < 2 && radio) {
      warned = next;
      if (event.kind === "branch") c.say(T.canopyLow);
      else if (event.kind === "pit" || event.kind === "log") c.say(T.canopyJump);
    }
    impact = Math.max(0, impact - dt);
    if (stun) {
      stun = Math.max(0, stun - dt);
      return;
    }
    pressure = Math.max(0, pressure - dt * 0.053);
    bend *= Math.exp(-dt * 1.8);
    const rate = next % 5 === 3 && turns ? 3 : band() === 2 ? 4.4 : 5.7;
    lane += clamp(aim - lane, -dt * rate, dt * rate);
    z += dt * speed() * (turbo > 0 ? 1.14 : 1);
    route();
    jump = Math.max(0, jump - dt);
    slide = Math.max(0, slide - dt);
    const a = track[next];
    if (a?.kind === "turn" && call && z >= a.z && Math.abs(aim - lane) > 0.3) {
      z = a.z;
      return;
    }
    if (a && z >= a.z) {
      next++;
      check(a);
    }
    if (z >= finish) {
      c.extraCoins += coins;
      c.finish(c.progress >= c.goal);
    }
  }
  function solve() {
    if (c.over || stun) return;
    const a = track[next];
    if (!a) return;
    const sec = (a.z - z) / speed();
    if (a.kind === "coin" || a.kind === "gap" || a.kind === "turn") {
      if (aim !== a.lane) input(a.lane > aim ? "right" : "left");
    } else if (sec < 0.49 && !jump && !slide) input(a.kind === "branch" ? "down" : "up");
  }
  function scale(d: number) {
    return 1 / (1 + d / 121);
  }
  function center(d: number) {
    return 360 + (130 * Math.sin((z + d) / 270) + bend * 239) * (1 - scale(d));
  }
  const Y = (d: number) => 221 + 587 * scale(d);
  navigate(c, (word) => {
    const i = call?.options.indexOf(word) ?? -1;
    if (i < 0) return;
    const a = track[next];
    if (!a) return;
    if (a.kind === "turn") aim = i - 1;
    else if (a.kind === "gap" || a.kind === "coin") aim = a.lane;
    else if ((a.z - z) / speed() < 0.4 && !jump && !slide) input(a.kind === "branch" ? "down" : "up");
  });
  function draw(g: G) {
    const sky = g.createLinearGradient(0, 155, 0, 850);
    sky.addColorStop(0, "#674181");
    sky.addColorStop(0.43, "#ffae73");
    sky.addColorStop(1, "#532b41");
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    oval(g, 465, 288, 84, 84, "#ffe9a3");
    for (let i = -1; i < 9; i++) {
      const x = i * 120 + 64 * Math.sin(z * 0.002 + i),
        y = 261 + 71 * Math.cos(i * 2);
      poly(g, i % 2 ? "#603d57" : "#a65353", x - 140, 750, x - 50, y, x + 46, y, x + 144, 750);
    }
    for (let i = 25; i >= 0; i--) {
      const d = i * 24 - (z % 24),
        k = scale(d),
        kk = scale(d + 24),
        u = center(d),
        a = center(d + 24),
        v = Y(d),
        b = Y(d + 24);
      poly(
        g,
        (i + Math.floor(z / 24)) % 2 ? "#9b6048" : "#a56951",
        a - 320 * kk,
        b,
        a + 320 * kk,
        b,
        u + 320 * k,
        v,
        u - 320 * k,
        v,
      );
      for (const j of [-1, 1]) {
        line(g, u + j * 318 * k, v, a + j * 318 * kk, b, "#ffc578", 10 * k);
        if ((i + Math.floor(z / 24)) % 2) line(g, u + j * 106 * k, v, a + j * 106 * kk, b, "#e79563", 5 * k);
        if ((i + Math.floor(z / 24)) % 4 === 0) {
          const x = u + j * 354 * k;
          line(g, x, v, x, v - 143 * k, "#45273a", 29 * k);
          oval(g, x, v - 156 * k, 58 * k, 68 * k, "#33645b");
        }
      }
    }
    for (let i = Math.min(track.length - 1, next + 3); i >= next; i--) {
      const a = track[i],
        d = a.z - z,
        k = scale(d),
        v = Y(d),
        u = center(d);
      g.save();
      g.translate(u, v);
      g.scale(k, k);
      if (a.kind !== "turn" && a.kind !== "coin") {
        const cx = a.kind === "gap" ? a.lane * 211 : 0;
        for (let k = 0; k < 3; k++) oval(g, cx, -33 - k * 22 - (a.kind === "pit" ? 68 : 0), 12, 12, "#ffe475");
      }
      if (i % 5 === 2 && [1, 4].includes(Math.floor(i / 5))) label(g, "🗿", a.lane * 211, -201, 32);
      if (a.kind === "gap") {
        for (let j = -1; j <= 1; j++)
          if (j !== a.lane) {
            slab(g, j * 211 - 97, -156, 194, 156, "#5a3340", 12);
            slab(g, j * 211 - 91, -149, 182, 112, "#bc5045", 8);
            label(g, band() === 1 ? "🔥" : "×", j * 211, -88, 83);
          }
      } else if (a.kind === "coin") {
        for (let j = 0; j < 3; j++) {
          oval(g, a.lane * 211, -42 - j * 50, 25, 25, "#ffcd44");
          ring(g, a.lane * 211, -42 - j * 50, 17, "#e98a27");
        }
      } else if (a.kind === "turn") {
        for (let j = 0; j < 3; j++) {
          const x = (j - 1) * 211;
          slab(g, x - 99, -242, 198, 235, "#273751", 14);
        }
      } else if (a.kind === "branch") {
        for (const j of [-1, 1]) line(g, j * 304, 0, j * 304, -266, "#643534", 32);
        slab(g, -326, -252, 652, 171, "#365947", 23);
        for (const j of [-1, 0, 1]) label(g, "↓", j * 211, -158, 94);
      } else {
        if (band() === 1) for (let j = -1; j <= 1; j++) oval(g, j * 210, -52, 48, 48, "#706477");
        slab(g, -314, -66, 628, 66, a.kind === "pit" ? "#171229" : "#75412e", 18);
        for (const j of [-1, 0, 1]) label(g, "↑", j * 211, -42, 72);
      }
      g.restore();
    }
    // Every door carries its own picture from the moment the word is called: large above the far doors, then riding down onto them.
    if (call) {
      const d = track[turns * 5 + 4].z - z,
        k = scale(d),
        near = clamp((k - 0.36) / 0.34, 0, 1),
        gap = Math.max(176, 211 * k),
        mid = clamp(center(d), 72 + gap, 648 - gap) * (1 - near) + center(d) * near,
        top = Math.max(318, Y(d) - 242 * k - 78),
        y = top * (1 - near) + (Y(d) - 135 * k) * near;
      for (let i = 0; i < 3; i++) {
        const w = call.options[i],
          x = mid + (i - 1) * gap,
          size = Math.max(w.emoji ? 118 : 72, (w.emoji ? 145 : 83) * k);
        if (near < 1) line(g, x, y + size * 0.4, center(d) + (i - 1) * 211 * k, Y(d) - 200 * k, "#ffffff88", 5);
        c.item(g, w, w.emoji ? "w2p" : "w2e", x, y, size, { hl: +(c.hintOn && w === call.target) });
      }
    }
    if (finish - z < 440 && !call) label(g, "⚑", center(finish - z), Y(finish - z) - 45, 114);
    const x = 360 + lane * 211,
      v = 807 - lift(),
      stride = 25 * Math.sin(z * 0.25);
    oval(g, x, 812, 69, 18, "#361a3477");
    g.save();
    g.translate(x, v);
    if (slide) g.scale(1, 0.43);
    for (const j of [-1, 1]) {
      line(g, 13 * j, -61, 18 * j + j * stride, 0, "#182c49", 24);
      line(g, 22 * j, -105, 42 * j, -77 + j * stride, "#ffc482", 21);
    }
    slab(g, -35, -126, 70, 83, "#23cabe", 19);
    slab(g, -29, -103, 58, 59, "#284f83", 13);
    line(g, -20, -82, 20, -82, "#fdce77", 8);
    oval(g, 0, -141, 34, 32, "#382538");
    slab(g, -39, -169, 78, 19, "#42f0cd", 10);
    if (revive) label(g, "🗿", 51, -140, 32);
    if (armor) ring(g, 0, -90, 111, "#7dffec");
    g.restore();
    if (pressure > 0)
      for (let i = 0; i < 12; i++) {
        const y = 959 - 184 * pressure + 15 * Math.sin(z * 0.09 + i);
        oval(g, i * 66, y, 78, 92, "#97f7ff99");
        oval(g, i * 66, y + 15, 79, 94, "#3285b6");
      }
    if (impact) {
      g.fillStyle = "#ef463533";
      g.fillRect(0, 0, 720, 1000);
    }
    slab(g, 12, 161, 696, 55, "#24233d", 19);
    label(g, Math.floor(z / 10) + " / " + Math.ceil(finish / 10) + " m", 149, 187, 23);
    label(g, "↱ " + turns + "/" + track.length / 5, 381, 187, 23);
    label(g, "● " + coins, 592, 187, 24, "#ffe47a");
  }
  onSurge(c, () => { pressure=0; armor=1; });
  return {
    draw,
    update,
    solve,
    dir: input,
    replay() { if (call) c.say(call.target.es); },
    down(p: Pt) {
      start = p;
    },
    up(p: Pt) {
      if (!start) return;
      const dx = p.x - start.x,
        dy = p.y - start.y;
      start = undefined;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 34)
        input(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down");
    },
    dbg: () => ({ event: track[next], fork: !!call, z, lane, aim, jump, slide, coins, turns, armor, ducks, vaults, next, pressure, impact }),
  };
}
