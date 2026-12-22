export const bubbleStep = 1 / 240;

export type BubbleFlight = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  bank: number;
};

export function pointBubble(
  shot: BubbleFlight,
  x: number,
  y: number,
  toX: number,
  toY: number,
) {
  const a = Math.max(
    -3.028,
    Math.min(-0.114, Math.atan2(Math.min(-22, toY - y), toX - x)),
  );
  shot.x = x;
  shot.y = y;
  shot.vx = Math.cos(a) * 1450;
  shot.vy = Math.sin(a) * 1450;
  shot.age = shot.bank = 0;
}

// The same stepped reflection drives live fire and projected trajectories.
export function driftBubble(shot: BubbleFlight, wind = 0) {
  shot.age += bubbleStep;
  shot.vx += wind * bubbleStep;
  shot.x += shot.vx * bubbleStep;
  shot.y += shot.vy * bubbleStep;
  if (shot.x < 30 || shot.x > 690) {
    shot.x = shot.x < 30 ? 60 - shot.x : 1380 - shot.x;
    shot.vx = -shot.vx;
    shot.bank++;
    return true;
  }
  return false;
}

export type Hex = { r: number; c: number };

export function bubbleAdjacent(a: Hex, b: Hex) {
  return Math.abs(a.r - b.r) <= 1 &&
    Math.abs(2 * (a.c - b.c) + (a.r & 1) - (b.r & 1)) <= (a.r === b.r ? 2 : 1) &&
    a !== b;
}
