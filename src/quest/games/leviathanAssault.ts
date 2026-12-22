import { line, oval, ring, slab, type G } from "./field";
import type { Pt } from "../engine";

const windups = [1.54, 1.67, 1.77];
const active = [1.45, 1.33, 1.46];
const shelterRows = [516, 635, 710, 800, 874];
const teal = "#49e6d2";
const deep = "#183e60";
const foam = "#dffff4";
const danger = "#ff777d";
const tau = 2 * Math.PI;

const reflected = (t: number) => 1 - Math.abs(t * 1.87 - 1);
const bankY = (row: number, t: number) => 585 + row * 136 + Math.sin(t * Math.PI) * 33;
const springLane = (lane: number) => 106 + lane * 102;

function bubble(g: G, x: number, y: number, r: number, bright: string) {
  oval(g, x + 1, y + 3, r * 2.14, r * 2.14, "#142b4fcd");
  oval(g, x, y, r * 2, r * 2, bright);
  oval(g, x + r * .18, y + r * .18, r * 1.35, r * 1.32, "#175078a1");
  oval(g, x - r * .32, y - r * .42, r * .7, r * .36, "#ffffffba");
  ring(g, x, y, r, foam, .64);
}

export function leviathanAssault() {
  let age = 0, turn = 0, warning = windups[0], safe = 2, part = 0;
  function reset() {
    age = turn = part = 0;
    warning = windups[0];
    safe = 2;
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    part = phase;
    warning = windups[phase];
    if (age === 0) safe = Math.max(1, Math.min(4, Math.round((x - 106) / 102)));
    age += dt;
    if (age > warning + active[phase] + .62) {
      age = 0;
      turn++;
    }
  }
  const wind = () => Math.min(1, age / warning);

  function sample(g: G | null, x: number, y: number, phase: number, time: number, margin: number) {
    if (time >= warning + active[phase]) return false;
    const fires = time >= warning;
    const t = fires ? (time - warning) / active[phase] : 0;
    const dir = turn % 2 ? -1 : 1;
    let hit = false;
    if (phase === 0) {
      // Each shot banks against its painted wall and physically returns.
      for (let row = 0; row < 3; row++) {
        const polarity = row === 1 ? -dir : dir;
        const u = 360 + polarity * 302 * reflected(t);
        const v = bankY(row, t);
        const wall = 360 + polarity * 302;
        if (fires && Math.hypot(x - u, y - v) < 38 + margin) hit = true;
        if (g) {
          line(g, 360, bankY(row, 0), wall, bankY(row, .535), "#ff989b7e", 4);
          line(g, wall, bankY(row, .535), 399, bankY(row, 1), "#ff989b60", 4);
          ring(g, wall, bankY(row, .535), 28, fires ? foam : danger, fires ? .7 : wind());
          bubble(g, u, v, 26, fires ? danger : "#b3759d");
        }
      }
    } else if (phase === 1) {
      // A pressure ring turns as a rigid group. Two opposite sectors
      // remain open, and bubbles grow during the live part of the move.
      const radius = 134 + 35 * t;
      for (let i = 0; i < 12; i++) {
        const angle = (i * tau) / 12 + turn * .51 + t * dir * 1.58;
        const u = 360 + radius * Math.cos(angle);
        const v = 696 + radius * .88 * Math.sin(angle);
        if (i === 2 || i === 3 || i === 8 || i === 9) {
          if (g) ring(g, u, v, 13, "#9dffe0", 1);
          continue;
        }
        const r = 20 + 12 * t;
        if (fires && Math.hypot(x - u, y - v) < r + 12 + margin) hit = true;
        if (g) bubble(g, u, v, r, fires ? danger : "#b384a9");
      }
    } else {
      // The undertow pushes upward from the floor in two beats. The
      // green shaft and the extra opening move when the volley resets.
      for (let lane = 0; lane < 6; lane++) {
        const u = springLane(lane);
        if (lane === safe || lane === (safe + 3) % 6) {
          if (g) {
            line(g, u, 900, u, 532, "#8dffd252", 4);
            ring(g, u, 890, 21, "#9dffe0");
          }
          continue;
        }
        if (g) {
          slab(g, u - 29, 884, 58, 19, "#b65c76", 7);
          line(g, u, 897, u, 521, "#fa82957c", 6);
        }
        for (let wave = 0; wave < 2; wave++) {
          const z = t * 1.45 - wave * .49 - (lane % 2) * .13;
          if (!fires || z < 0 || z > 1) continue;
          const b = u + 15 * Math.sin(z * tau + lane);
          const v = 894 - 396 * z;
          if (Math.hypot(x - b, y - v) < 39 + margin) hit = true;
          if (g) {
            line(g, u, Math.min(894, v + 95), b, v, "#90ffe1b2", 26);
            bubble(g, b, v, 27, danger);
          }
        }
      }
    }
    return hit;
  }
  function cast(g: G | null, x: number, y: number, phase: number) {
    return sample(g, x, y, phase, age, 0);
  }

  function dangerOnPath(fromX: number, fromY: number, toX: number, toY: number) {
    const dx = toX - fromX, dy = toY - fromY;
    const length = Math.hypot(dx, dy);
    let risk = 0;
    // Follow the same constant-speed walk used by the arena. A small margin
    // covers the next input interval as well as the player at the destination.
    for (let time = .04; time <= .72; time += .046) {
      const step = Math.min(1, time * 660 / Math.max(.01, length));
      if (sample(null, fromX + step * dx, fromY + step * dy, part, age + time, 11)) risk++;
    }
    return risk;
  }

  function shelter(x: number, y: number, target: Pt) {
    if (age + .72 < warning || age >= warning + active[part]) return;
    const goalX = target.x, goalY = target.y;
    const risk = dangerOnPath(x, y, goalX, goalY);
    if (!risk) return;
    let best = 1100 * risk + Math.hypot(goalX - x, goalY - y) * .12;
    function consider(toX: number, toY: number) {
      const danger = dangerOnPath(x, y, toX, toY);
      const cost = 1100 * danger + Math.hypot(toX - goalX, toY - goalY) +
        Math.hypot(toX - x, toY - y) * .12;
      if (cost < best) {
        best = cost;
        target.x = toX;
        target.y = toY;
      }
    }
    consider(x, y);
    for (let lane = 0; lane < 6; lane++) {
      const position = springLane(lane);
      consider(position, Math.min(895, Math.max(490, goalY)));
      for (const row of shelterRows) consider(position, row);
    }
  }

  return { update, cast, wind, reset, shelter };
}

export function drawLeviathan(g: G, age: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, -hit * 16);
  for (let n = 8; n >= 0; n--) {
    const s = Math.sin(age * 2.2 - n * .72);
    const x = (n / 8) * (136 + phase * 19) * s;
    const y = 23 + n * 13;
    const r = 35 - n * 3;
    oval(g, x + 5, y + 4, 2.3 * r, 2.13 * r, "#102341");
    oval(g, x, y, 2.24 * r, 2 * r, n % 2 ? "#297a93" : "#42b7ab");
    oval(g, x - r * .42, y - r * .35, r * .78, r * .55, "#74ffdf82");
    if (n % 2 === 0) line(g, x, y, x + (31 + wind * 14) * s, y - 31, teal, 8);
  }
  oval(g, 0, -19, 137, 118, deep);
  oval(g, 0, -27, 132, 116, "#268f9a");
  oval(g, 0, -38, 100, 74, "#6bd8bf");
  for (let side = -1; side <= 1; side += 2) {
    const spread = 68 + wind * 14 + phase * 8;
    line(g, side * 41, -30, side * spread, -69 - 8 * Math.sin(age * 3), teal, 13);
    oval(g, side * 24, -32, 22, 16, hit > 0 ? "#ffffff" : "#fbe584");
    oval(g, side * 24, -31, 7, 13, "#112a46");
    for (let i = 0; i < 3; i++) line(g, side * (47 + 5 * i), -13,
      side * (51 + 7 * i), 11 + 4 * i, "#174768", 3);
  }
  oval(g, 0, 6, 64 + 29 * wind, 25 + 19 * wind, "#0d2540");
  line(g, -24, 8, 24, 8, "#e9fff9", 4);
  for (let j = 0; j < phase + 2; j++) {
    const t = (age * .73 + j * .32) % 1;
    bubble(g, 34 + 38 * Math.sin(j * 2.3 + t * 6), -37 - t * 89, 5 + j * 2, "#76dde2");
  }
  g.restore();
}
