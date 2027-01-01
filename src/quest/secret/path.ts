// Coordinates along the road are measured in metres. The arena stays on the
// original flat frame. Integrating the tangent keeps a steady walking speed.
export const camps = [173, 115, 57, -0.25];
export const startZ = camps[0] + 4.15;
export const trials = [
  { z: 146, act: "strike" },
  { z: 85, act: "jump" },
  { z: 29, act: "guard" },
] as const;
export const springs = [159, 101, 43];
const smooth = (u: number) => {
  u = Math.min(1, Math.max(0, u));
  return u * u * (3 - 2 * u);
};
const yawAt = (z: number) => {
  const keys = [
    [0, 0],
    [14, 0],
    [29, -1.02],
    [43, 0.16],
    [55, 1.04],
    [63, 1.04],
    [80, -0.92],
    [89, -0.92],
    [103, 0.28],
    [113, 0.98],
    [121, 0.98],
    [139, -1.15],
    [146, -1.15],
    [162, 0.88],
    [172, 0],
    [195, 0],
  ];
  for (let i = 1; i < keys.length; i++) {
    const [b, y] = keys[i],
      [a, x] = keys[i - 1];
    if (z <= b) return x + (y - x) * smooth((z - a) / (b - a));
  }
  return 0;
};
const heights = (z: number) =>
  4.4 * smooth((z - 13) / 24) -
  3.9 * smooth((z - 43) / 23) +
  5.9 * smooth((z - 76) / 31) -
  6 * smooth((z - 121) / 31) +
  2.8 * smooth((z - 151) / 23);
const steps = 4;
let x = 0,
  z = 0;
const road = Array.from({ length: 195 * steps + 1 }, (_, i) => {
  const s = i / steps,
    yaw = yawAt(s);
  const p = { x, z, y: heights(s), yaw };
  const a = yawAt(s + 0.5 / steps);
  x += Math.sin(a) / steps;
  z += Math.cos(a) / steps;
  return p;
});
export function at(lane: number, s: number, h = 0) {
  if (s < 0) return { x: lane, y: h, z: s, yaw: 0 };
  const i = Math.min(Math.floor(s * steps), road.length - 2);
  const a = road[i],
    b = road[i + 1],
    t = s * steps - i,
    lerp = (l: number, r: number) => l + (r - l) * t;
  const yaw = lerp(a.yaw, b.yaw);
  return {
    x: lerp(a.x, b.x) + Math.cos(yaw) * lane,
    y: lerp(a.y, b.y) + h,
    z: lerp(a.z, b.z) - Math.sin(yaw) * lane,
    yaw,
  };
}
export function bridge(s: number) {
  return (s > 66 && s < 94) || (s > 17 && s < 36);
}
export function breadth(s: number) {
  if (s < 12) return 3.16;
  const c = Math.min(...springs.map((v) => Math.abs(s - v)));
  return (
    2.52 +
    1.68 * smooth((7 - c) / 5) -
    0.86 * Math.max(smooth((s - 64) / 4) * smooth((96 - s) / 4), smooth((s - 15) / 4) * smooth((38 - s) / 4))
  );
}

// A mountain far from its own stretch can poke through the next hairpin.
// Check world coordinates across the entire road, at build time for this scene.
export function outsideRoad(lane: number, s: number, radius: number) {
  const direction = Math.sign(lane);
  for (let step = 0; step < 25; step++) {
    const p = at(lane, s);
    let clear = true;
    for (let i = 0; i < road.length; i += steps) {
      const q = road[i];
      const d2 = (p.x - q.x) ** 2 + (p.z - q.z) ** 2;
      if (d2 > (radius + 5) ** 2) continue;
      if (d2 < (breadth(i / steps) + radius + 0.55) ** 2) {
        clear = false;
        break;
      }
    }
    if (clear) return lane;
    lane += direction * 1.5;
  }
  return lane;
}
