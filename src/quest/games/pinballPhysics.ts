import { clamp } from "../draw";

export const ballRadius = 17;
export type Pinball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  angle: number;
};

// Resolve relative normal speed at a moving contact, then transfer a little spin.
export function reflectBall(
  b: Pinball,
  nx: number,
  ny: number,
  ux: number,
  uy: number,
  e: number,
  boost = 0,
) {
  const vx = b.vx - ux,
    vy = b.vy - uy,
    vn = vx * nx + vy * ny;
  if (vn >= 0) return false;
  const rub = (vy * nx - vx * ny - b.spin * ballRadius) * 0.045;
  b.vx += (-(1 + e) * vn + boost) * nx + rub * ny;
  b.vy += (-(1 + e) * vn + boost) * ny - rub * nx;
  b.spin += rub / ballRadius;
  return true;
}
export function reflectRail(
  b: Pinball,
  x: number,
  y: number,
  u: number,
  v: number,
  r: number,
  omega = 0,
  elasticity = 0.81,
  boost = 0,
) {
  const dx = u - x,
    dy = v - y;
  const t = clamp(
    ((b.x - x) * dx + (b.y - y) * dy) / (dx * dx + dy * dy),
    0,
    1,
  );
  const ax = x + dx * t,
    ay = y + dy * t;
  const d = Math.hypot(b.x - ax, b.y - ay);
  if (d >= r + ballRadius || !d) return false;
  const nx = (b.x - ax) / d,
    ny = (b.y - ay) / d;
  b.x = ax + nx * (r + ballRadius + 0.02);
  b.y = ay + ny * (r + ballRadius + 0.02);
  return reflectBall(
    b,
    nx,
    ny,
    -omega * (ay - y),
    omega * (ax - x),
    elasticity,
    boost,
  );
}
