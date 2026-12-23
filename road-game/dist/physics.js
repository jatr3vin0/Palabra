import { AIR_JUMP, GRAVITY, JUMP, RADIUS, SPEED, STEP } from './level.js';
                                           
export function makeRunner(x        , y        ) {
  return { x, y, px: x, py: y, vx: 0, vy: 0, coyote: 0.1, buffer: 0,
    floor: null                   , facing: 1, squash: 0, cut: false, airJump: true, diving: false };
}
                                                   
export function advance(p        , platforms            , left         , right         , held         , pressed         , pound = false, speedFactor = 1, gliding = false, chargeFactor=1) {
  p.px = p.x;
  p.py = p.y;
  const dir = Number(right) - Number(left);
  if (dir) p.facing = dir;
  const delta = dir * SPEED * speedFactor - p.vx;
  const traction = p.floor?.traction ?? 1;
  const change = STEP * (dir && (!p.vx || Math.sign(p.vx) === dir) ? 1780 : (dir ? 1780 : 2300) * traction);
  p.vx += Math.max(-change, Math.min(change, delta));
  p.buffer = pressed ? 0.1 : Math.max(0, p.buffer - STEP);
  p.coyote = p.floor ? 0.1 : Math.max(0, p.coyote - STEP);
  let jumped = 0;
  let landed = false;
  if (p.buffer > 0 && p.coyote > 0) {
    p.coyote = 0;
    playerLaunch(1, JUMP * chargeFactor);
  } else if (pressed && p.airJump && !p.diving) {
    p.airJump = false;
    playerLaunch(3, AIR_JUMP);
  }
  if (pound && !p.floor && !jumped) {
    p.diving = true;
    p.vy = 1180;
    p.cut = true;
    p.squash = -0.17;
  }
  function playerLaunch(action        , velocity        ) {
    p.vy = -velocity;
    p.floor = null;
    p.buffer = 0;
    p.cut = false;
    p.squash = -0.12;
    jumped = action;
  }
  if (!held && !p.cut && p.vy < -320) {
    p.vy = -320;
    p.cut = true;
  }
  p.x = Math.max(23, p.x + p.vx * STEP);
  p.vy += GRAVITY * STEP * (gliding && !p.diving && p.vy > 0 ? .62 : 1);
  p.y += p.vy * STEP;
  const prior = p.floor;
  p.floor = null;
  if (p.vy >= 0) {
    for (const platform of platforms) {
      if (platform.enabled === false || p.x + RADIUS <= platform.x || p.x - RADIUS >= platform.end) continue;
      if (p.py <= platform.y && p.y >= platform.y && (!p.floor || platform.y < p.floor.y)) p.floor = platform;
    }
    if (p.floor) {
      p.airJump = true;
      if (!prior && p.vy > 90) {
        landed = true;
        p.squash = Math.min(0.23, p.vy / 2300);
      }
      p.vy = 0;
      p.y = p.floor.y;
    }
  }
  p.squash *= 0.91;
  if (p.floor && p.diving) {
    p.diving = false;
    return 4;
  }
  return jumped || (landed ? 2 : 0);
}
