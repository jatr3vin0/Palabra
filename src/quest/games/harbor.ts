import { clamp, person, type Look } from "../draw";
import type { Pt } from "../engine";
import { type G, line, oval, ring, slab } from "./field";
import type { Op } from "./intercepts";

export const doorColors = ["#ec4951", "#3787eb", "#ffb83b"];

// Touch a destination or drag along the quays. Patrols cover the fast lane.
// Leaving the path between the two ramps runs into a canal wall.
export function harbor(agent: Look, guard: Look) {
  const xs = [124, 354, 594],
    ys = [651, 828];
  let x = 124,
    y = 828,
    tx = x,
    ty = y,
    clock = 0,
    arrival = 0,
    protection = 0,
    loot = false;
  let op: Op = "ask",
    goal = 0,
    seed = 0,
    entered = false;
  const point = { x: 0, y: 0 };
  function start(k: Op, objective: number, level: number) {
    op = k;
    goal = objective;
    seed = level;
    x = tx = goal === 0 ? 594 : 124;
    y = ty = 828;
    clock = arrival = 0;
    loot = false;
    protection = 1.6;
    entered = false;
  }
  const crossing = (i: number) => i === 0 || i === 2 || seed % 2 === 0;
  const guardX = () =>
    360 + 268 * Math.sin(clock * (1.15 + 0.06 * seed) + seed);
  function steer(p: Pt) {
    if (arrival) return;
    tx = clamp(p.x, 72, 652);
    ty = clamp(p.y, 635, 845);
    entered = true;
  }
  function advance(dt: number, shield: boolean) {
    clock += dt;
    if (arrival > 0) {
      arrival += dt;
      if (arrival >= 0.75) return "win";
      return;
    }
    if (entered) protection -= dt;
    const speed = dt * 340;
    // Route vertical movement through the nearest open bridge to the destination.
    let dock = 0;
    for (let i = 1; i < 3; i++)
      if (crossing(i) && Math.abs(tx - xs[i]) < Math.abs(tx - xs[dock]))
        dock = i;
    const across = ty < 740 !== y < 740;
    const aim = across ? xs[dock] : tx;
    if (y > 665 && y < 813) {
      const row = ty < 740 ? ys[0] : ys[1];
      y += clamp(row - y, -speed, speed);
    } else if (Math.abs(aim - x) > speed) {
      x += Math.sign(aim - x) * speed;
    } else {
      x = aim;
      const row = ty < 740 ? ys[0] : ys[1];
      y += clamp(row - y, -speed, speed);
    }
    if (!entered) return;
    if (!loot && Math.abs(x - 360) < 33 && y > 797) {
      loot = true;
      return "coin";
    }
    if (!shield && protection <= 0 && Math.abs(x - guardX()) < 40 && y > 792) {
      protection = 3;
      return "patrol";
    }
    if (y <= 666 && Math.abs(x - tx) < 10 && ty < 740) {
      if (Math.abs(x - xs[goal]) < 55) {
        if (op !== "ferry" && op !== "redGate") return "win";
        arrival = 0.01;
        return "dock";
      }
      if (
        op === "redGate" &&
        (Math.abs(x - xs[0]) < 55 ||
          Math.abs(x - xs[1]) < 55 ||
          Math.abs(x - xs[2]) < 55)
      )
        return "trap";
      if (
        (op === "danger" && Math.abs(x - xs[0]) < 55) ||
        (op === "past" && Math.abs(x - xs[2]) < 55)
      )
        return "trap";
      if ((op === "avoid" || op === "leave") && Math.abs(x - xs[1]) < 55)
        return "trap";
      if ((op === "button" || op === "lever") && Math.abs(x - xs[2]) < 55)
        return "trap";
      entered = false;
      return "search";
    }
  }
  function solve() {
    if (entered && tx === xs[goal] && ty === ys[0]) return;
    point.x = xs[goal];
    point.y = ys[0];
    return point;
  }
  const pose = { walk: 0, face: 1 };
  const patrolPose = { walk: 1, face: 1 };

  const doorTags = ["roja", "azul", "amarilla"];
  function skiff(g: G, xx: number) {
    g.save();
    g.translate(xx, 613 + 3 * Math.sin(clock * 5));
    oval(g, 0, 15, 66, 7, "#07192c");
    for (let i = 0; i < 4; i++)
      line(
        g,
        -54 + i * 7,
        1 + i * 5,
        53 - i * 6,
        1 + i * 5,
        i === 0 ? "#fff7bb" : i === 3 ? "#952d27" : "#ed5e3c",
        6,
      );
    slab(g, -28, -19, 54, 18, "#ffdfac", 3);
    slab(g, -19, -15, 33, 11, "#1a3458", 2);
    line(g, -31, -21, 26, -21, "#c43c31", 6);
    line(g, -11, -32, -11, -23, "#ded4ce", 4);
    oval(g, -11, -33, 5, 5, "#ffdf58");
    g.restore();
  }
  function draw(g: G, hint: boolean) {
    slab(g, 18, 575, 684, 303, "#102641", 15);
    for (let j = 0; j < 15; j++) {
      const u = 35 + ((j * 91 + clock * 43) % 600);
      line(
        g,
        u,
        693 + ((j * 13) % 93),
        u + 39,
        693 + ((j * 13) % 93),
        "#2c6582",
        3,
      );
    }
    for (const yy of ys) {
      line(g, 59, yy, 661, yy, "#465b75", 59);
      line(g, 59, yy - 29, 661, yy - 29, "#70829a", 4);
    }
    for (let i = 0; i < 3; i++) {
      const xx = xs[i];
      if (crossing(i)) {
        line(g, xx, 678, xx, 801, "#654731", 51);
        for (let j = 0; j < 8; j++)
          line(g, xx - 23, 685 + j * 15, xx + 23, 685 + j * 15, "#c28d5e", 12);
      }
      const cache = op === "ask" || op === "clue" || op === "treasure";
      const target = cache && i === goal;
      if (op === "redGate") {
        const j = (i + 3 - goal) % 3;
        slab(g, xx - 44, 583, 88, 62, "#0c1d36", 6);
        const half = 36 * (i === goal ? 1 - Math.min(1, arrival * 1.7) : 1);
        for (let wing = -1; wing <= 1; wing += 2) {
          const left = wing === -1 ? xx - 37 : xx + 37 - half;
          slab(g, left, 589, half, 53, doorColors[j], 3);
          if (half > 9)
            line(g, left + 4, 592, left + half - 4, 592, "#ffffff6b", 3);
        }
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = "800 21px system-ui";
        g.fillStyle = "#fff";
        g.fillText(doorTags[j], xx, 653);
      } else if (op === "ferry") {
        line(
          g,
          xx - 41,
          634,
          xx + 41,
          634,
          i === goal ? "#ffd665" : "#61849c",
          7,
        );
        if (i === goal) skiff(g, xx + (goal === 2 ? -1 : 1) * arrival * 108);
        else {
          slab(g, xx - 30, 590, 60, 39, "#98613f", 6);
          line(g, xx - 25, 595, xx + 25, 625, "#dfa765", 5);
          line(g, xx + 25, 595, xx - 25, 625, "#dfa765", 5);
        }
      } else if (op === "past" || op === "danger") {
        if (i === 0) {
          slab(g, xx - 74, 590, 148, 44, "#394e67", 6);
          for (let j = -2; j <= 2; j++)
            line(g, xx + j * 28 - 8, 611, xx + j * 28 + 8, 611, "#fff4b4", 4);
        } else if (i === 2) {
          slab(g, xx - 45, 581, 90, 65, "#97603f", 6);
          slab(g, xx - 25, 588, 50, 58, "#151b33", 2);
          oval(g, xx + 17, 615, 4, 4, "#ffde79");
        } else {
          line(g, xx - 33, 605, xx + 33, 605, "#899ab7", 6);
          line(g, xx - 33, 626, xx + 33, 626, "#899ab7", 6);
        }
        if (i !== 1) {
          g.fillStyle = "#fff";
          g.textAlign = "center";
          g.textBaseline = "middle";
          g.font = "800 22px system-ui";
          g.fillText(i === 0 ? "camino" : "puerta", xx, 654);
        }
      } else if (target) {
        line(g, xx, 596, xx, 640, "#bb8863", 10);
        oval(g, xx, 604, 35, 23, "#44be8c");
        oval(g, xx - 12, 597, 15, 10, "#82e2ae");
      } else if (!cache && i === 1 && op !== "shelter") {
        const lever = op === "leave" || op === "lever";
        line(g, xx, 638, xx - 13, 604, "#c8dbe6", 8);
        oval(g, xx - 13, 604, 19, 19, lever ? "#ff4547" : "#2186ff");
      } else if (i === 0 && op === "shelter") {
        slab(g, xx - 59, 590, 118, 22, "#ac9b8b", 5);
        for (let j = -1; j <= 1; j += 2)
          slab(g, xx + j * 45, 610, 12, 38, "#967d63", 3);
      } else {
        slab(g, xx - 34, 586, 68, 50, "#233449", 6);
        slab(g, xx - 22, 593, 44, 43, "#080e21", 3);
        line(g, xx - 16, 595, xx + 16, 595, "#6bffda", 4);
      }
      if (hint && i === goal)
        ring(g, xx, 651, 30 + 5 * Math.sin(clock * 5), "#ffe269");
    }
    if (!loot) {
      oval(g, 360, 826, 17, 17, "#ffb737");
      oval(g, 360, 823, 10, 10, "#ffe584");
    }
    const gx = guardX();
    oval(g, gx, 828, 39, 30, "#ff564a45");
    patrolPose.face =
      Math.cos(clock * (1.15 + 0.06 * seed) + seed) > 0 ? 1 : -1;
    person(g, gx, 835, 0.45, guard, clock * 3, patrolPose);
    if (entered && !arrival) ring(g, tx, ty, 20, "#65dfdb");
    const ax = x + (op === "ferry" ? (goal === 2 ? -1 : 1) * arrival * 108 : 0);
    const ay =
      y - (op === "ferry" ? Math.min(1, arrival * 3) * 38 : arrival * 31);
    oval(g, ax, ay + 4, 23, 7, "#102d48");
    pose.walk = entered && !arrival ? 1 : 0;
    if (Math.abs(tx - x) > 1) pose.face = tx > x ? 1 : -1;
    if (protection > 0) ring(g, ax, ay - 21, 30, "#9ce7ff");
    person(g, ax, ay, 0.46, agent, clock * 3, pose);
    line(g, ax - 6, ay + 10, ax + 6, ay + 10, "#54fdda", 5);
  }
  return {
    draw,
    steer,
    advance,
    start,
    solve,
    progress: () => clamp((828 - y) / 177, 0, 1),
    arrival: () => arrival,
    agentX: () => x,
    position: () => ({ x, y, tx, ty, loot, goal, arrival }),
  };
}
