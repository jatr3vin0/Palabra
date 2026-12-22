import { line, oval, ring, slab, type G } from "./field";

const warning = [1.52, 1.62, 1.74];
const discharge = [1, 1.12, 1.51];
const gems = ["#66e9ea", "#ffa2bf", "#ffc670", "#bd9dff", "#86ef9b", "#f38464"];
const hot = "#fb665c";
const rim = "#fff2be";
const laneX = (lane: number) => 106 + 102 * lane;

export function facet(g: G, x: number, y: number, r: number, color: string) {
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r * .82, y - r * .43);
  g.lineTo(x + r * .64, y + r * .63);
  g.lineTo(x, y + r);
  g.lineTo(x - r * .67, y + r * .59);
  g.lineTo(x - r * .82, y - r * .43);
  g.closePath();
  g.fillStyle = color;
  g.fill();
  g.strokeStyle = "#20162e";
  g.lineWidth = 3;
  g.stroke();
  g.beginPath();
  g.moveTo(x - r * .68, y - r * .4);
  g.lineTo(x, y - r * .83);
  g.lineTo(x + r * .62, y - r * .37);
  g.lineTo(x - r * .08, y - r * .13);
  g.closePath();
  g.fillStyle = "#ffffff80";
  g.fill();
  g.beginPath();
  g.moveTo(x + r * .63, y - r * .31);
  g.lineTo(x + r * .54, y + r * .53);
  g.lineTo(x, y + r * .83);
  g.lineTo(x - r * .08, y);
  g.closePath();
  g.fillStyle = "#21134274";
  g.fill();
}

export function idolAssault() {
  let age = 0, turn = 0, locked = 2, phaseTime = warning[0];
  function reset() {
    age = turn = 0;
    locked = 2;
    phaseTime = warning[0];
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    phaseTime = warning[phase];
    if (age === 0) locked = Math.max(1, Math.min(4, Math.round((x - 106) / 102)));
    age += dt;
    if (age >= phaseTime + discharge[phase] + .6) {
      age = 0;
      turn++;
    }
  }
  const wind = () => Math.min(1, age / phaseTime);

  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= phaseTime + discharge[phase]) return false;
    const firing = age >= phaseTime;
    const t = firing ? (age - phaseTime) / discharge[phase] : 0;
    let hit = false;
    if (phase === 0) {
      // Alternating wells. The floor marks all three drops during the warning.
      for (let lane = turn % 2; lane < 6; lane += 2) {
        const u = laneX(lane);
        for (let n = 0; n < 3; n++) {
          const v = 535 + t * 510 - n * 47;
          if (firing && Math.abs(x - u) < 34 && Math.abs(y - v) < 41) hit = true;
          if (g) facet(g, u, v, 24, gems[(lane + n + turn) % 6]);
        }
        if (g) {
          line(g, u, 547, u, 906, firing ? "#ffe2a268" : "#fb665c86", 5);
          ring(g, u, 905, 21, firing ? rim : hot, firing ? 1 - t : wind());
        }
      }
    } else if (phase === 1) {
      // Two press jaws meet around the marked chamber. Moving through the
      // gap remains safe throughout the closing part of the cast.
      const center = laneX(locked);
      const width = 48 + 290 * Math.sin(t * Math.PI / 2);
      const left = center - 59, right = center + 59;
      if (firing && y >= 619 && y <= 804 &&
          ((x < left && x >= left - width) || (x > right && x <= right + width))) hit = true;
      if (g) {
        slab(g, left, 599, right - left, 225, "#4ef4e02c", 12);
        for (let side = -1; side <= 1; side += 2) {
          const edge = side < 0 ? left : right;
          const x0 = side < 0 ? edge - width : edge;
          slab(g, x0, 624, width, 176, firing ? "#ad434dd9" : "#6c376cb8", 12);
          line(g, edge, 619, edge, 804, firing ? rim : hot, 8);
          for (let n = 0; n < 3; n++) facet(g, x0 + width / 2, 652 + 58 * n, 15 + wind() * 4, gems[n]);
        }
      }
    } else {
      // The idol turns the well sideways. Three cascading rows leave
      // offset passageways rather than a single standing safe lane.
      for (let row = 0; row < 3; row++) {
        const mid = 526 + 480 * t - 104 * row;
        const gap = (locked + row * 2 + turn) % 6;
        for (let lane = 0; lane < 6; lane++) {
          const u = laneX(lane);
          if (lane === gap) {
            if (g) ring(g, u, firing ? mid : 551 + row * 35, 13, "#77fcd4", 1);
            continue;
          }
          if (firing && Math.abs(x - u) <= 53 && Math.abs(y - mid) <= 25) hit = true;
          if (g) {
            if (firing) slab(g, u - 51, mid - 20, 102, 40, "#ae5c52d8", 5);
            facet(g, u, firing ? mid : 551 + row * 35, firing ? 27 : 9, gems[(lane + row + turn) % 6]);
          }
        }
      }
    }
    return hit;
  }
  return { update, cast, wind, reset };
}

export function drawIdol(g: G, t: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, 10 * Math.sin(t * 2.1) - hit * 20);
  const span = 93 + phase * 25 + wind * 16;
  for (let side = -1; side <= 1; side += 2) {
    const x = side * span;
    const tilt = side * (.17 + Math.sin(t * 1.9) * .12);
    g.save();
    g.translate(x, 7);
    g.rotate(tilt);
    slab(g, -32, -93, 64, 164, "#482c55", 12);
    slab(g, -31, -92, 11, 151, "#b57593", 5);
    for (let n = 0; n < 3; n++) {
      facet(g, 0, -72 + n * 58 + Math.sin(t * 3 + n) * (4 + wind * 6),
        31, gems[(phase + n + (side < 0 ? 0 : 3)) % 6]);
    }
    g.restore();
  }
  slab(g, -57, -114, 114, 216, "#382243", 20);
  slab(g, -64, 66, 128, 29, "#a46368", 9);
  facet(g, 0, -51, 65, hit > 0 ? "#fff9d0" : gems[2 + phase]);
  facet(g, 0, 45, 38, "#d875b0");
  oval(g, -19, -24, 11, 5, "#fffbd2");
  oval(g, 19, -24, 11, 5, "#fffbd2");
  ring(g, 0, 0, 77 + wind * 29, gems[phase], wind);
  if (phase === 2)
    for (let n = 0; n < 8; n++) {
      const angle = t * 1.95 + n * Math.PI / 4;
      facet(g, Math.cos(angle) * (107 + 34 * wind), Math.sin(angle) * 111, 13, gems[n % 6]);
    }
  g.restore();
}
