import { onBoardInterrupt } from "./interrupt";
import { horizon, tone } from "./horizons";
import { onSurge } from "./surge";
import { guided, secondsUntil } from "./coach";
import { T } from "../spoken";
import type { GameCtx, GameDef, Dir, Pt, Round } from "../engine";
import { clamp } from "../draw";
import { glass, slab, oval, line, ring, type G } from "./field";
import { timedCue } from "./radio";
export const carriles: GameDef = {
  id: "carriles",
  mechanic: "lane-runner",
  name: { es: "Corre por el Carril", en: "Lane Runner" },
  icon: "🏃",
  theme: "cave",
  goal: 3,
  howto: {
    es: "Salta, deslízate y gira hacia la señal nombrada.",
    en: "Jump, slide and turn toward the named sign.",
  },
  make: (c) => guided(c, "carriles", () => ravine(c, true)),
};
const dirs: Dir[] = ["left", "up", "down", "right"];
type Obstacle = {
  kind: "log" | "branch" | "pit" | "gap" | "turn" | "coin";
  z: number;
  lane: number;
};
function hazardWord(obstacle: Obstacle | undefined) {
  if (obstacle?.kind === "branch") return T.canopyLow;
  if (obstacle?.kind === "pit" || obstacle?.kind === "log") return T.canopyJump;
}
const hazardLead = 1.95;
const span = 125,
  finish = span * 42 + 310;
function label(
  g: G,
  t: string,
  x: number,
  y: number,
  size = 28,
  col = "#fff4cc",
) {
  g.fillStyle = col;
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(t, x, y);
}
const roadEdges = [-1, 1] as const;
function quad(g: G, color: string, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(ax, ay);
  g.lineTo(bx, by);
  g.lineTo(cx, cy);
  g.lineTo(dx, dy);
  g.closePath();
  g.fill();
}
export function ravine(c: GameCtx, radio = false) {
  c.manualEnd = true;
  const level = (c as GameCtx & { level?: number }).level ?? 1;
  const track: Obstacle[] = [];
  for (let j = 0; j < 6; j++) {
    const side = (j + level) % 2 ? -1 : 1;
    const kinds: Obstacle["kind"][] = [
      "log",
      "branch",
      "gap",
      "coin",
      "pit",
      "gap",
      "turn",
    ];
    if (j % 2) {
      kinds[0] = "branch";
      kinds[1] = "pit";
      kinds[4] = "log";
    }
    if (j > 1 && (level + j) % 3 === 1) {
      kinds[1] = "gap";
      kinds[2] = "log";
      kinds[4] = "branch";
    }
    for (let i = 0; i < 7; i++)
      track.push({
        kind: kinds[i],
        z: 248 + (j * 7 + i) * span,
        lane: i === 6 ? side : i === 5 ? 0 : i === 3 ? -side : i < 2 ? 0 : side,
      });
  }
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
    retry = false,
    beamEntry = -1,
    falls = 0,
    closeFlash = 0,
    overEdge = false,
    clean = true,
    perfect = 0;
  const beam = () => next < track.length && next % 7 === 5 && next >= 7;
  const band = () => Math.min(2, Math.floor(turns / 2));
  function route() {
    if (
      !radio ||
      call ||
      turns >= 6 ||
      c.progress >= Math.ceil(((turns + 1) * c.goal) / 6)
    )
      return;
    const fork = track[turns * 7 + 6];
    if (fork.z - z > 488) return;
    call = c.round(2);
    fork.lane = call.options[0] === call.target ? -1 : 1;
  }
  const speed = () => 91 + z * 0.006 + level * 1.2;
  const approach = () => speed() * (turbo > 0 ? 1.14 : 1);
  const timeTo = (obstacle: Obstacle) => (obstacle.z - z) / approach();
  function input(d: Dir) {
    if (c.over || stun) return;
    if (d === "left" || d === "right") {
      const sign = d === "left" ? -1 : 1;
      if (beam()) {
        // First step onto the beam from either side, then make small corrections.
        if (Math.abs(aim) > 0.7 && sign * aim < 0) aim = 0;
        else aim = clamp(aim + sign * 0.23, -1, 1);
        if (Math.abs(aim) > 0.56 && beamEntry === next) overEdge = true;
      } else aim = clamp(Math.round(aim) + sign, -1, 1);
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
        c.answer(ok, 360 + lane * 210, 699, undefined, true);
        c.setPrompt({ say: w.es, es: w.es, en: w.en, emoji: w.emoji });
        call = undefined;
        if (!ok) {
          // The ring already took the answer debit. Reapproach the same fork.
          clean = false;
          letters = 0;
          stun = 0.85;
          impact = 0.92;
          retry = true;
          next = turns * 7 + 6;
          z = a.z - 118;
          lane = aim = jump = slide = 0;
          c.fx.burst(360, 695, "#ff8362", 35);
          return;
        }
        pressure = 0;
        armor = 1;
      }
      bend = a.lane;
      turns++;
      if (clean && ok) {
        coins += 2;
        perfect++;
      }
      clean = true;
      if (turns % 2 === 0 && turns < 6 && radio) c.say(zones[band()]);
    } else if (a.kind === "gap") {
      ok = aligned && !overEdge;
      if (next % 7 === 6 && turns > 0) {
        if (!ok) {
          falls++;
          pressure = 1;
          c.fx.burst(360 + lane * 211, 807, "#fea476", 28);
        }
        lane = aim = 0;
        overEdge = false;
      }
    } else if (a.kind === "branch") {
      ok = slide > 0.04;
      if (ok) ducks++;
    } else {
      ok = lift() > 49;
      if (ok) vaults++;
    }
    if (ok) {
      if (++letters === trail.length) {
        magnet = 7;
        c.fx.popup(360, 480, trail + " +7 s", "#ffed62");
        letters = 0;
        c.sfx("good");
      }
      if (
        (a.kind === "branch" && slide < 0.24) ||
        ((a.kind === "log" || a.kind === "pit") && lift() < 95) ||
        (a.kind === "gap" && Math.abs(a.lane - lane) > 0.12)
      ) {
        closeFlash = 0.82;
        c.fx.popup(360 + lane * 185, 628, T.almostR, "#fbe967");
        near++;
        if (radio) c.say(T.almostR);
        if (near === 3) {
          near = 0;
          turbo = 3.5;
          pressure = 0;
          c.fx.burst(360 + lane * 211, 725, "#65f8e2", 37);
          c.fx.popup(360, 460, "⚡ +14%  ◆", "#91ffee");
          c.sfx("win");
          armor = 1;
        }
      }
    }
    if (!ok) {
      clean = false;
      letters = 0;
      stun = 0.64;
      impact = 1.3;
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
          c.fx.burst(360 + lane * 211, 692, "#f2c57b", 24);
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
    closeFlash -= dt;
    turbo -= dt;
    magnet -= dt;
    impact = Math.max(0, impact - dt);
    if (stun) {
      stun = Math.max(0, stun - dt);
      if (!stun && retry) {
        retry = false;
        route();
      }
      return;
    }
    const event = track[next];
    const word = hazardWord(event);
    if (radio && word && warned !== next && timeTo(event) <= hazardLead) {
      const slot = next;
      warned = slot;
      timedCue(c, word, () =>
        !c.over && !stun && next === slot ? secondsUntil(c, timeTo(event)) : 0,
      );
    }
    pressure = Math.max(0, pressure - dt * 0.053);
    bend *= Math.exp(-dt * 1.8);
    if (beam() && beamEntry !== next) {
      beamEntry = next;
      if (radio) c.say(T.slowR);
    }
    const rate = beam() ? 2.7 : band() === 2 ? 4.4 : 5.7;
    lane += clamp(aim - lane, -dt * rate, dt * rate);
    z += dt * approach();
    route();
    jump = Math.max(0, jump - dt);
    slide = Math.max(0, slide - dt);
    const a = track[next];
    if (a && z >= a.z) {
      next++;
      check(a);
    }
    if (z >= finish && (!radio || c.progress >= c.goal)) {
      c.extraCoins += coins;
      c.finish(true);
    }
  }
  function solve() {
    if (c.over || stun) return;
    const a = track[next];
    if (!a) return;
    const sec = (a.z - z) / speed();
    if (a.kind === "coin" || a.kind === "gap" || a.kind === "turn") {
      if (aim !== a.lane) input(a.lane > aim ? "right" : "left");
    } else if (sec < 0.49 && !jump && !slide)
      input(a.kind === "branch" ? "down" : "up");
  }
  function scale(d: number) {
    return 1 / (1 + d / 121);
  }
  function center(d: number) {
    return 360 + (130 * Math.sin((z + d) / 270) + bend * 239) * (1 - scale(d));
  }
  const Y = (d: number) => 221 + 587 * scale(d);
  let sky: CanvasGradient | undefined;
  function draw(g: G) {
    if (!sky) {
      sky = g.createLinearGradient(0, 155, 0, 850);
      sky.addColorStop(0, "#674181");
      sky.addColorStop(0.43, "#ffae73");
      sky.addColorStop(1, "#532b41");
    }
    g.fillStyle = sky;
    g.fillRect(0, 0, 720, 1000);
    oval(g, 465, 288, 84, 84, "#ffe9a3");
    for (let i = -1; i < 9; i++) {
      const x = i * 120 + 64 * Math.sin(z * 0.002 + i),
        y = 261 + 71 * Math.cos(i * 2);
      quad(
        g,
        i % 2 ? "#603d57" : "#a65353",
        x - 140,
        750,
        x - 50,
        y,
        x + 46,
        y,
        x + 144,
        750,
      );
    }
    horizon(g, c, 0.82);
    for (let i = 25; i >= 0; i--) {
      const d = i * 24 - (z % 24),
        k = scale(d),
        kk = scale(d + 24),
        u = center(d),
        a = center(d + 24),
        v = Y(d),
        b = Y(d + 24);
      quad(
        g,
        (i + Math.floor(z / 24)) % 2 ? tone(c, 3) : tone(c, 4),
        a - 320 * kk,
        b,
        a + 320 * kk,
        b,
        u + 320 * k,
        v,
        u - 320 * k,
        v,
      );
      for (const j of roadEdges) {
        line(g, u + j * 318 * k, v, a + j * 318 * kk, b, tone(c, 5), 10 * k);
        if ((i + Math.floor(z / 24)) % 2)
          line(g, u + j * 106 * k, v, a + j * 106 * kk, b, "#e79563", 5 * k);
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
        for (let k = 0; k < 3; k++)
          oval(
            g,
            cx,
            -33 - k * 22 - (a.kind === "pit" ? 68 : 0),
            12,
            12,
            "#ffe475",
          );
      }
      if (i % 7 === 5 && i >= 7) {
        slab(g, -47, -165, 94, 165, "#b99665");
        label(g, T.slowR, 0, -186, 32);
      }
      if (i === 10 || i === 31) {
        const sx = a.lane * 211;
        slab(g, sx - 38, -193, 76, 142, "#ceab77");
        slab(g, sx - 48, -199, 96, 24, "#967554");
        line(g, sx - 27, -166, sx + 27, -166, "#513948", 10);
        label(g, "sigue", sx, -221, 32);
      }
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
        slab(g, -95, -217, 190, 211, "#273751", 12);
        if (turns < 2)
          label(g, a.lane < 0 ? T.escapeLeft : T.escapeRight, 0, -242, 32);
        if (call) {
          label(g, "↰ ↱", 0, -115, 78);
          for (let j = 0; j < 2; j++) {
            const w = call.options[j];
            c.item(g, w, call.mode, j ? 221 : -221, -142, 154, {
              hl: +(c.hintOn && w === call.target),
            });
          }
        } else label(g, a.lane < 0 ? "↰" : "↱", 0, -115, 141);
        for (const side of [-1, 1])
          line(g, side * 100, -4, side * 300, -120, "#ffe49a", 18);
      } else if (a.kind === "branch") {
        for (const j of [-1, 1])
          line(g, j * 304, 0, j * 304, -266, "#643534", 32);
        slab(g, -326, -252, 652, 171, "#365947", 23);
        for (const j of [-1, 0, 1]) label(g, "↓", j * 211, -158, 94);
      } else {
        if (band() === 1)
          for (let j = -1; j <= 1; j++)
            oval(g, j * 210, -52, 48, 48, "#706477");
        slab(
          g,
          -314,
          -66,
          628,
          66,
          a.kind === "pit" ? "#171229" : "#75412e",
          18,
        );
        for (const j of [-1, 0, 1]) label(g, "↑", j * 211, -42, 72);
      }
      g.restore();
    }
    if (finish - z < 440)
      label(g, "⚑", center(finish - z), Y(finish - z) - 45, 114);
    if (beam()) {
      quad(g, "#8d623c", 321, 590, 399, 590, 447, 852, 273, 852);
      for (let i = 0; i < 9; i++) {
        const v = 590 + ((z * 3 + i * 30) % 270),
          w = 36 + (v - 590) * 0.18;
        line(g, 360 - w, v, 360 + w, v, overEdge ? "#ff5d43" : "#ce9859", 6);
      }
      slab(g, 215, 302, 290, 44, "#17213ddd");
      label(g, T.slowR, 360, 277, 25);
      slab(g, 311, 317, 98, 16, "#3ccca3");
      oval(g, 360 + lane * 117, 324, 11, 12, overEdge ? "#ff5532" : "#ffdf62");
    }
    const incoming = track[next], word = hazardWord(incoming);
    if (radio && word && !stun) {
      const remaining = timeTo(incoming);
      if (remaining <= hazardLead) {
        const ready = remaining <= 0.52;
        const ink = ready ? "#7affda" : "#ffd68c";
        slab(g, 213, 308, 294, 61, "#11213bee", 17);
        label(g, (incoming.kind === "branch" ? "↓  " : "↑  ") + word, 360, 333, 34, ink);
        slab(g, 236, 353, 248, 6, "#294567", 3);
        slab(g, 236, 353, 248 * clamp(1 - remaining / hazardLead, 0, 1), 6, ink, 3);
      }
    }
    if (turbo > 0) {
      for (let i = 0; i < 14; i++) {
        const x = 27 + ((i * 73) % 666),
          y = 334 + ((z * 7 + i * 131) % 457);
        line(g, x, y, x + (x - 360) * 0.14, y + 62, "#7cfff580", 5);
      }
    }
    const x = 360 + lane * 211,
      v = 807 - lift(),
      stride = 25 * Math.sin(z * 0.25);
    oval(g, x, 812, 69, 18, "#361a3477");
    g.save();
    g.translate(x, v);
    if (beam()) g.rotate(lane * 0.31);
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
    if (revive) {
      slab(g, 44, -165, 30, 41, "#dfbd75");
      line(g, 50, -152, 69, -152, "#724936", 6);
    }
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
    label(
      g,
      Math.floor(z / 10) + " / " + Math.ceil(finish / 10) + " m",
      149,
      187,
      23,
    );
    label(
      g,
      zones[band()] +
        " · " +
        (magnet > 0
          ? trail + " " + Math.ceil(magnet)
          : trail.slice(0, letters)) +
        " · " +
        (turbo > 0 ? "⚡ " + turbo.toFixed(1) : near + "/3 ⚡") +
        " ★ " +
        perfect,
      360,
      242,
      21,
    );
    for (let i = 0; i < 3; i++)
      slab(
        g,
        510 + i * 56,
        260,
        51,
        10,
        turbo > 0 ? "#7affda" : near > i ? "#ffd956" : "#322f43",
      );
    if (closeFlash > 0)
      ring(g, 360 + lane * 211, 686, 59 + (1 - closeFlash) * 115, "#ffdb64");
    label(g, "↱ " + turns + "/6", 381, 187, 23);
    label(g, "● " + coins, 592, 187, 24, "#ffe47a");
    for (let i = 0; i < 4; i++) {
      glass(g, 6 + i * 180, 866, 168, 125, "#232840", 18);
      label(g, "←↑↓→"[i], 90 + i * 180, 925, 58);
    }
  }
  onSurge(c, () => {
    pressure = 0;
    armor = 1;
  });
  return {
    draw,
    update,
    solve,
    dir: input,
    down(p: Pt) {
      if (p.y >= 860) input(dirs[Math.floor(p.x / 180)]);
      else start = p;
    },
    destroy: onBoardInterrupt(c, () => { start = undefined; }),
    up(p: Pt) {
      if (!start) return;
      const dx = p.x - start.x,
        dy = p.y - start.y;
      start = undefined;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 34)
        input(
          Math.abs(dx) > Math.abs(dy)
            ? dx < 0
              ? "left"
              : "right"
            : dy < 0
              ? "up"
              : "down",
        );
    },
    dbg: () => ({
      call,
      stun,
      near,
      turbo,
      magnet,
      revive,
      falls,
      perfect,
      beam: beam(),
      gapText: Math.max(0, Math.ceil(finish - z)) + " m left",
      z,
      lane,
      aim,
      jump,
      slide,
      coins,
      turns,
      armor,
      ducks,
      vaults,
      next,
      pressure,
      impact,
      hazardWord: hazardWord(track[next]),
      hazardTime: track[next] ? timeTo(track[next]) : 0,
      spokenLead: track[next] ? secondsUntil(c, timeTo(track[next])) : 0,
    }),
  };
}
