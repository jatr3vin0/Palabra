import { clamp } from "../draw";
import { type G, slab, line, oval, ring } from "./field";
import { dispatchRoute } from "./dispatchRoutes";
import type { Op } from "./intercepts";

const teal = "#64ffdf",
  gold = "#ffdf75",
  danger = "#ff705e";
const sky = [
  "#e9a26c",
  "#cec38a",
  "#919ac9",
  "#f2a177",
  "#d5cf92",
  "#b793ce",
  "#6e8ac5",
  "#414c77",
  "#f4cc91",
  "#c29ac5",
];
const crossings = [
  [1, 0, -1],
  [-1, 1, 0],
  [0, -1, 1],
  [1, -1, 1],
  [-1, 0, 1],
  [0, 1, -1, 0],
  [1, -1, 0, 1],
  [-1, 1, -1, 0],
  [0, 1, 0, -1],
  [-1, 0, 1, -1],
];
const gateIntervals = [
  0.16, -0.06, 0.05, -0.11, 0.13, 0.04, -0.13, 0.09, 0, -0.08,
];
const bendDirection = [
  0.46, -0.53, 0.28, 0.84, -0.24, 0.7, -0.95, -0.71, 0.37, 1.08,
];
function text(
  g: G,
  s: string,
  x: number,
  y: number,
  n: number,
  color: string,
  max = 650,
) {
  g.font = "900 " + n + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(s, x, y, max);
}
function strip(
  g: G,
  ax: number,
  ay: number,
  w: number,
  bx: number,
  by: number,
  v: number,
  color: string,
) {
  g.beginPath();
  g.moveTo(ax - w, ay);
  g.lineTo(ax + w, ay);
  g.lineTo(bx + v, by);
  g.lineTo(bx - v, by);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
// Rear view. Draw the road as projected strips. The player and gate
// share the same lateral coordinate at the contact line.
export function convoy(level: number) {
  const route = dispatchRoute(level + 1);
  const chapter = level % crossings.length;
  let command: Op = "motor",
    leg = 0,
    index = 0,
    steps = 0,
    lane = 0,
    aim = 0,
    clock = 0,
    travel = 0,
    charge = 0,
    impact = 0,
    award = 0,
    misses = 0,
    lead = 1,
    spoken = "",
    over = false;
  const course = [0, 0, 0, 0];
  const action = () =>
    command === "jump" || command === "motor" || command === "turbo";
  const span = () =>
    (index === 0 ? 2.55 : 1.91) -
    level * 0.048 +
    gateIntervals[chapter] * (index % 2 ? -1 : 1);
  const left = () => span() - clock;
  const timing = () =>
    command === "jump" ? 0.93 : command === "turbo" ? 1.36 : 3;
  function begin(op: Op, phrase: string, part: number) {
    command = op;
    spoken = phrase;
    leg = part;
    index = 0;
    clock = lane = aim = impact = award = charge = 0;
    over = false;
    steps = 1;
    if (op === "bridge") {
      const pattern = crossings[chapter];
      steps = pattern.length;
      for (let i = 0; i < steps; i++) course[i] = pattern[i];
    } else if (op === "right" || op === "left") {
      course[0] = op === "right" ? 1 : -1;
      if (level >= 4) {
        steps = 2;
        course[1] = 0;
      }
    }
  }
  function press(dir: number) {
    if (impact > 0 || over) return false;
    if (!action()) {
      aim = dir;
      return true;
    }
    // Allow a second press in the safe window if the first boost expires early.
    if (
      dir ||
      charge > left() + 0.08 ||
      (charge > 0 && left() >= timing() - 0.08)
    )
      return false;
    charge = timing();
    return true;
  }
  function advance(dt: number) {
    if (over) return;
    award = Math.max(0, award - dt);
    if (impact > 0) {
      impact = Math.max(0, impact - dt);
      if (!impact) return "retry";
      return;
    }
    clock += dt;
    charge = Math.max(0, charge - dt);
    lane += clamp(aim - lane, -dt * 3.3, dt * 3.3);
    travel +=
      dt *
      (command === "turbo" && charge
        ? 2.7
        : command === "motor" && !charge
          ? 0.14
          : 1.18);
    lead = clamp(lead + dt * (charge > 0 ? 0.22 : -0.052), 0.07, 1);
    if (left() > 0) return;
    const ok = action()
      ? charge > 0.035
      : Math.abs(lane - course[index]) < 0.25;
    clock = charge = 0;
    if (!ok) {
      impact = 1.25;
      misses++;
      lead = 0.08;
      lane = aim = 0;
      return "crash";
    }
    award = 0.62;
    lead = Math.min(1, lead + 0.32);
    if (++index === steps) {
      over = true;
      return "finish";
    }
    return "gate";
  }
  function solve() {
    if (impact || over) return;
    if (action()) {
      if (charge <= 0 && left() < timing() * 0.56) return { x: 360, y: 928 };
    } else if (aim !== course[index])
      return { x: 360 + course[index] * 237, y: 928 };
  }
  const prompts = [
    "Start engine",
    "Follow the turn",
    "Jump the river",
    "Boost past patrol",
    "Stay on the bridge",
  ];
  function draw(g: G, hint: boolean) {
    const due = left(),
      ready = action() && due < timing() - 0.08;
    const p = Math.min(1, clock / span()),
      z = 0.11 + 0.89 * p * p,
      base = 360 + lane * 183;
    const jump = command === "jump" ? Math.sin((Math.PI * charge) / 0.93) : 0;
    const boost = command === "turbo" && charge > 0;
    const bend =
      (command === "left"
        ? -1
        : command === "right"
          ? 1
          : Math.cos(travel * 0.38) * bendDirection[chapter]) * 110;
    const tint = impact ? danger : award ? gold : teal;
    slab(g, 0, 185, 720, 815, "#071326", 0);
    slab(g, 0, 235, 720, 313, route.water, 0);
    slab(g, 0, 343, 720, 123, sky[chapter], 0);
    oval(
      g,
      150 + ((chapter * 137) % 440),
      385,
      42 + (chapter % 4) * 12,
      61,
      route.plank,
    );
    text(g, route.name, 360, 341, 22, gold);
    for (let i = 0; i < 26; i++) {
      const x = ((i * 49 + 1950 - ((travel * 9) % 780)) % 780) - 28,
        h = 24 + (38 + 7 * chapter) * Math.sin(i * 41 + chapter * 3) ** 2;
      if (chapter === 2 || chapter === 4 || chapter === 8) {
        oval(
          g,
          x + 21,
          442 - h * 0.31,
          48 + chapter * 2,
          h * 0.68,
          route.stone,
        );
      } else if (chapter === 3 || chapter === 7 || chapter === 9) {
        strip(g, x + 19, 440 - h, 3 + chapter, x + 19, 446, 23, route.water);
        line(g, x + 19, 433 - h, x + 19, 446 - h, route.plank, 3);
      } else {
        slab(g, x, 442 - h, 34, h + 6, route.water, 2);
        line(g, x + 6, 452 - h, x + 21, 452 - h, route.plank, 4);
      }
    }
    slab(
      g,
      0,
      438,
      720,
      434,
      leg === 2 || leg === 4 ? route.water : route.stone,
      0,
    );
    for (let i = 0; i < 33; i++) {
      const d = i / 33,
        next = (i + 1) / 33;
      const y = 438 + 434 * d,
        v = 438 + 434 * next;
      const x = 360 + bend * (1 - d) ** 2,
        b = 360 + bend * (1 - next) ** 2;
      const width = 40 + d * 364,
        w = 40 + next * 364;
      const band = Math.floor(30 / (d + 0.21) + travel * 14) % 2;
      if (command === "jump" && Math.abs(y - (438 + 255 * z)) < z * 57) {
        strip(g, x, y, width, b, v, w, band ? "#178dba" : "#28a6cb");
        continue;
      }
      strip(g, x, y, width, b, v, w, band ? "#344661" : "#31425b");
      for (let side = -1; side <= 1; side += 2) {
        strip(
          g,
          x + width * side,
          y,
          width * 0.05,
          b + w * side,
          v,
          w * 0.05,
          band ? gold : "#db5454",
        );
        if (band)
          strip(
            g,
            x + (side * width) / 3,
            y,
            width * 0.011,
            b + (side * w) / 3,
            v,
            w * 0.011,
            "#cedbf2",
          );
      }
    }
    if (!action()) {
      const y = 438 + 255 * z;
      const x = 360 + bend * (1 - z * 0.59) ** 2;
      for (let j = -1; j <= 1; j++) {
        const u = x + j * 183 * z,
          safe = j === course[index];
        if (
          index === 0 &&
          (command === "left" || command === "right") &&
          j !== 0 &&
          !hint
        ) {
          ring(g, u, y - 28 * z, 34 * z, gold);
          text(g, j === 1 ? "→" : "←", u, y - 28 * z, 33 * z, "white");
        } else if (safe) {
          ring(g, u, y - 28 * z, 34 * z, teal);
          text(g, "◆", u, y - 28 * z, 32 * z, gold);
        } else {
          slab(g, u - 68 * z, y - 45 * z, 136 * z, 47 * z, "#852e40", 4);
          for (let k = -2; k <= 2; k++)
            line(
              g,
              u + (25 * k - 9) * z,
              y - 5 * z,
              u + (25 * k + 9) * z,
              y - 40 * z,
              gold,
              8 * z,
            );
        }
      }
    }
    // Police lights close from behind after a missed checkpoint.
    const tail = 795 + lead * 55;
    for (let j = -1; j <= 1; j += 2) {
      const x = 360 + j * (132 + lead * 150);
      slab(g, x - 46, tail - 41, 92, 67, "#101c36", 10);
      slab(g, x - 36, tail - 30, 72, 20, "#45567b", 4);
      const blink = Math.sin(travel * 17) * j > 0;
      slab(g, x - 29, tail - 48, 58, 11, blink ? danger : "#488aff", 5);
      oval(g, x, tail - 42, 54, 28, blink ? "#ff474733" : "#157fff40");
    }
    oval(g, base, 706, 84 - 30 * jump, 15, "#060d1eb3");
    g.save();
    g.translate(
      base + (impact ? Math.sin(impact * 52) * 12 : 0),
      697 - 124 * jump,
    );
    g.rotate((aim - lane) * 0.06);
    for (let j = -1; j <= 1; j += 2) {
      slab(g, j * 48 - 14, -47, 28, 53, "#07172b", 7);
      if (boost)
        strip(
          g,
          j * 39,
          -10,
          14,
          j * 48,
          80 + 18 * Math.sin(travel * 29),
          2,
          gold,
        );
    }
    strip(g, 0, -134, 51, 0, -92, 71, "#d8fff7");
    slab(g, -71, -105, 142, 96, "#12657a", 14);
    slab(g, -65, -108, 130, 76, impact ? "#a0353e" : "#19bea9", 10);
    slab(g, -56, -96, 112, 46, "#153654", 7);
    line(g, -43, -89, 36, -89, "#587793", 5);
    line(g, 0, -84, 0, -60, "#fefae3", 7);
    line(g, -12, -72, 12, -72, "#fefae3", 7);
    slab(g, -73, -23, 146, 13, "#afcee1", 4);
    for (let j = -1; j <= 1; j += 2)
      slab(g, j * 52 - 8, -49, 16, 23, "#ff4b46", 5);
    g.restore();
    if (impact || award) {
      const r = impact ? 1 - impact / 1.25 : 1 - award / 0.62;
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4,
          d = (48 + 141 * r) * (i % 2 ? 0.68 : 1);
        line(
          g,
          base + Math.cos(a) * d,
          636 + Math.sin(a) * d,
          base + Math.cos(a) * (d + 20),
          636 + Math.sin(a) * (d + 20),
          i % 2 ? gold : tint,
          5,
        );
      }
    }
    slab(g, 15, 197, 690, 136, "#08162bed", 12);
    text(
      g,
      "ESCAPE  " + (leg + 1) + "/5     •     " + (index + 1) + "/" + steps,
      360,
      221,
      21,
      teal,
    );
    text(g, spoken, 360, 262, 34, "#fff");
    text(
      g,
      impact ? "Retry this checkpoint" : prompts[leg],
      360,
      305,
      25,
      impact ? danger : gold,
    );
    slab(g, 41, 746, 638, 87, "#071630f0", 14);
    const direction = course[index] === 0 ? "↑" : course[index] < 0 ? "←" : "→";
    text(
      g,
      impact
        ? "✕"
        : action()
          ? charge > due + 0.08
            ? "✓"
            : ready
              ? "NOW"
              : "Wait…"
          : index === 0 && (command === "left" || command === "right") && !hint
            ? spoken
            : direction,
      360,
      777,
      32,
      tint,
    );
    slab(g, 64, 803, 592, 12, "#485267", 5);
    if (action())
      slab(
        g,
        64 + 592 * Math.max(0, 1 - (timing() - 0.08) / span()),
        803,
        592 * Math.min(1, (timing() - 0.08) / span()),
        12,
        "#247f72",
        5,
      );
    slab(g, 64 + 577 * p, 797, 15, 25, gold, 5);
    const first = action() ? 0 : -1;
    for (let i = first; i <= -first; i++) {
      const x = 360 + i * 237,
        w = action() ? 660 : 212;
      const selected = action() ? ready : aim === i;
      slab(g, x - w / 2, 855, w, 116, selected ? "#0a786f" : "#184368", 19);
      if (hint && (action() || course[index] === i))
        line(g, x - 64, 865, x + 64, 865, gold, 6);
      text(
        g,
        action()
          ? leg === 0
            ? "START"
            : leg === 2
              ? "JUMP"
              : "BOOST"
          : i === 0
            ? "↑"
            : i < 0
              ? "←"
              : "→",
        x,
        912,
        40,
        "#ffffff",
      );
    }
  }
  return {
    begin,
    action,
    advance,
    press,
    solve,
    draw,
    debug: () => ({
      command,
      index,
      steps,
      lane,
      aim,
      remaining: left(),
      misses,
      impact,
      lead,
      charge,
      required: action() ? 0 : course[index],
      route: route.name,
    }),
  };
}
