import type { Run, Input } from "./run";

// Cell boundaries are the only source for both visible stonework and collisions.
// A spanning tree connects the room. Punch a few loops for alternative routes.
export type Room = {
  cols: number;
  rows: number;
  links: number[][];
  way: number[];
  start: number;
  key: number;
  exit: number;
  plates?: number[];
  guideCell?: number;
  coins: { x: number; z: number }[];
  traps: { a: number; b: number; cool: number }[];
};
export function center(room: Room, i: number) {
  return {
    x: (((i % room.cols) + 0.5) / room.cols - 0.5) * 9.6,
    z: 0.55 + ((Math.floor(i / room.cols) + 0.5) * 10.9) / room.rows,
  };
}
export function cell(r: Room, x: number, z: number) {
  const snap = (f: number, n: number) => Math.max(0, Math.min(n - 1, Math.floor(f * n)));
  return snap((x + 4.8) / 9.6, r.cols) + snap((z - 0.55) / 10.9, r.rows) * r.cols;
}
export function path(room: Room, to: number) {
  const way: number[] = [];
  way[to] = to;
  const queue = [to];
  for (const i of queue)
    for (const j of room.links[i])
      if (way[j] === undefined) {
        way[j] = i;
        queue.push(j);
      }
  return way;
}
export function buildRoom(s: Run) {
  const cols = s.map.level < 4 ? 5 : s.map.level < 10 ? 6 : 7,
    rows = cols + 1,
    n = cols * rows;
  let seed = (s.map.level * 4213 + s.stage * 919 + s.floorNo * 1177 + 15) >>> 0;
  const pick = (n: number) =>
    Math.floor(((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296) * n);
  const start = n - cols + pick(cols);
  const links = Array.from({ length: n }, () => [] as number[]);
  const room: Room = { cols, rows, links, start, key: 0, exit: 0, way: [], traps: [], coins: [] };
  const join = (i: number, j: number) => {
    links[i].push(j);
    links[j].push(i);
  };
  const neighbors = (i: number) =>
    [i - cols, i + cols, i % cols ? i - 1 : -1, i % cols === cols - 1 ? -1 : i + 1].filter(
      (j) => j >= 0 && j < n,
    );
  const stack = [start];
  while (stack.length) {
    const i = stack[stack.length - 1],
      open = neighbors(i).filter((j) => !links[j].length);
    if (!open.length) {
      stack.pop();
      continue;
    }
    const j = open[pick(open.length)];
    join(i, j);
    stack.push(j);
  }
  for (let k = 0; k < cols; k++) {
    const i = pick(n),
      open = neighbors(i).filter((j) => !links[i].includes(j));
    if (open.length) join(i, open[pick(open.length)]);
  }
  // Start on the near side. Choose a distant key, then a gate across the map.
  const far = (origin: number, exclude: number) => {
    const route = path(room, origin);
    let best = 0,
      dist = -1;
    for (let i = 0; i < n; i++) {
      if (i === exclude) continue;
      let d = 0;
      for (let j = i; j !== origin; j = route[j]) d++;
      if (d > dist) {
        best = i;
        dist = d;
      }
    }
    return best;
  };
  room.key = far(start, start);
  room.exit = far(room.key, start);
  // Place switches at side branches off the key path, then open a shortcut.
  const toKey = path(room, room.key);
  const branches = links.flatMap((adj, i) =>
    adj.length === 1 && ![room.key, room.exit, start].includes(i) ? [i] : [],
  );
  room.plates = [];
  if (s.map.level >= 4 && (s.floorNo + s.stage + s.map.level) % 3 !== 1) {
    const count = s.map.level >= 11 && s.floorNo % 2 ? 2 : 1;
    for (let j = 0; j < count && branches.length; j++)
      room.plates.push(branches.splice(pick(branches.length), 1)[0]);
  }
  room.way = room.plates.length ? path(room, room.plates[0]) : toKey;
  s.walls = [];
  const w = 9.6 / cols,
    d = 10.9 / rows;
  for (let i = 0; i < n; i++) {
    const { x, z } = center(room, i);
    if (!links[i].includes(i + 1)) s.walls.push({ x: x + w / 2, z, w: 0.25, d: d + 0.21 });
    if (!links[i].includes(i + cols)) s.walls.push({ x, z: z + d / 2, w: w + 0.21, d: 0.25 });
    if (i % cols === 0) s.walls.push({ x: x - w / 2, z, w: 0.25, d: d + 0.21 });
    if (i < cols) s.walls.push({ x, z: z - d / 2, w: w + 0.21, d: 0.25 });
  }
  const candidates = links.flatMap((adj, a) =>
    adj
      .filter((b) => b > a && ![room.key, room.exit, start, ...room.plates!].some((i) => i === a || i === b))
      .map((b) => ({ a, b, cool: 0 })),
  );
  for (let j = 0; j < (s.map.level < 3 ? 1 : s.map.level < 9 ? 2 : 3); j++)
    room.traps.push(candidates.splice(pick(candidates.length), 1)[0]);
  for (let i = 0; i < n; i++) {
    if (links[i].length === 1 && i !== start && i !== room.exit && i !== room.key && !room.plates.includes(i))
      room.coins.push(center(room, i));
  }
  s.room = room;
  s.hasKey = false;
  Object.assign(s, center(room, start), { vx: 0, vz: 0 });
  Object.assign(s.target, center(room, room.plates[0] ?? room.key));
}
export function route(s: Run) {
  const room = s.room!;
  return center(room, room.guideCell ?? room.way[cell(room, s.x, s.z)]);
}
export function sentry(s: Run, p: Room["traps"][number], i: number) {
  const a = center(s.room!, p.a),
    b = center(s.room!, p.b),
    f = 0.5 + 0.5 * Math.sin(s.t * (1.63 + 0.23 * i) + i * 3);
  return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
}
export function explore(s: Run, dt: number, u: Input, tap: boolean) {
  const room = s.room!;
  const before = cell(room, s.x, s.z);
  if (tap && !s.cool) {
    s.cool = 2;
    s.active = 0.43;
    s.inv = Math.max(s.inv, 0.65);
  }
  const speed = s.active ? 6.5 : s.gentle ? 3.78 : 5.15;
  const move = (axis: "x" | "z") => {
    const cross = axis === "x" ? "z" : "x",
      prev = s[axis];
    const delta = u.aim ? (u[axis] - prev) * (s.gentle ? 3.2 : 4.1) : u[axis] * speed;
    s[axis] += Math.max(-speed, Math.min(speed, delta)) * dt;
    for (const w of s.walls) {
      const h = (axis === "x" ? w.w : w.d) / 2 + 0.28;
      if (Math.abs(s[cross] - w[cross]) >= (axis === "x" ? w.d : w.w) / 2 + 0.27999) continue;
      if (Math.abs(s[axis] - w[axis]) < h) {
        s[axis] = w[axis] + (prev > w[axis] ? h : -h);
        if (Math.abs(delta) > 1.3 && !s.cool && !s.bump) {
          s.bump = 0.43;
          s.blast(
            s.x + (axis === "x" ? 0.32 * Math.sign(delta) : 0),
            s.z + (axis === "z" ? 0.32 * Math.sign(delta) : 0),
            "chip",
          );
        }
      }
    }
    return (s[axis] - prev) / dt;
  };
  s.vx = move("x");
  s.vz = move("z");
  // A delayed player can cross the seam at a fork several times. Keep
  // pointing at one reachable waypoint until they enter its centre, or
  // choose another corridor. This only steers the guide, never the player.
  const here = cell(room, s.x, s.z);
  const goal = room.guideCell;
  const a = center(room, here);
  if (Math.hypot(s.x - a.x, s.z - a.z) < 0.3) room.guideCell = room.way[here];
  else if (goal === undefined || (here !== goal && !room.links[here].includes(goal))) {
    room.guideCell = room.links[here].includes(before) ? before : here;
  }
  for (let j = room.coins.length - 1; j >= 0; j--) {
    const c = room.coins[j];
    if (Math.hypot(s.x - c.x, s.z - c.z) < 0.51) {
      room.coins.splice(j, 1);
      s.shield = Math.min(3, s.shield + 1);
      s.event("guard");
      s.impact(c.x, c.z);
    }
  }
  room.traps.forEach((p, i) => {
    p.cool = Math.max(0, p.cool - dt);
    if (p.cool) return;
    const q = sentry(s, p, i);
    if (Math.hypot(q.x - s.x, q.z - s.z) < 0.61) {
      p.cool = 5;
      s.strike(q.x, q.z);
    }
  });
  if (Math.hypot(s.target.x - s.x, s.target.z - s.z) < 0.56 && s.score(s.target.x, s.target.z)) {
    room.guideCell = here;
    if (room.plates?.length) {
      const plate = room.plates.shift()!;
      const dest = room.plates[0] ?? room.key;
      const w = 9.6 / room.cols;
      const a = center(room, plate);
      // Open a real passage between two cells. Keep the geometry, pathfinder
      // and collision array identical after saving and reloading.
      const near = [plate + 1, plate - 1, plate + room.cols, plate - room.cols].filter(
        (i) =>
          i >= 0 &&
          i < room.links.length &&
          !room.links[plate].includes(i) &&
          Math.abs(center(room, i).x - a.x) < w + 0.01,
      );
      const goal = center(room, dest);
      const gap = (i: number) => Math.hypot(center(room, i).x - goal.x, center(room, i).z - goal.z);
      const j = near.sort((i, j) => gap(i) - gap(j))[0];
      if (j !== undefined) {
        const b = center(room, j);
        const k = s.walls.findIndex(
          (t) => Math.abs(t.x - (a.x + b.x) / 2) < 0.01 && Math.abs(t.z - (a.z + b.z) / 2) < 0.01,
        );
        if (k >= 0) {
          const [wall] = s.walls.splice(k, 1);
          room.links[plate].push(j);
          room.links[j].push(plate);
          s.blast(wall.x, wall.z, "chip");
        }
      }
      room.way = path(room, dest);
      Object.assign(s.target, goal);
      s.event("shatter");
    } else if (s.hasKey) {
      s.opened++;
      s.floorNo++;
      buildRoom(s);
      s.event("levelup");
    } else {
      s.hasKey = true;
      room.way = path(room, room.exit);
      Object.assign(s.target, center(room, room.exit));
      s.event("power");
    }
  }
}
