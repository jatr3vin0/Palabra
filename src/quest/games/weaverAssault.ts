import { T } from "../spoken";
import { line, oval, ring, slab, type G } from "./field";

const copper = "#f8c580", mint = "#95ffe3", scarlet = "#ff745e";
const brass = "#d6a671", shadow = "#231b33";
const widths = [26, 23, 20];
const streetRows = [560, 627, 695, 763, 831, 894];
const streetColumns = [87, 178, 269, 360, 451, 542, 633];
const points = [
  [[145, 834], [145, 633], [313, 633]],
  [[145, 830], [268, 830], [268, 701], [497, 701]],
  [[146, 841], [146, 584], [386, 584], [386, 771], [566, 771]],
] as const;
const words = [
  [T.gridBlue, T.gridGreen],
  [T.gridGold, T.gridBlue],
  [T.gridRed, T.gridGold],
] as const;
const prompts = words.map((row) => row.map((word) => "Conecta   ·   " + word));
const colors = [
  ["#71bfff", mint],
  ["#ffe293", "#71bfff"],
  ["#ff9c93", "#ffe293"],
] as const;
const paths = points.map((row) => [false, true].map((mirror) =>
  row.map(([x, y]) => ({ x: mirror ? 720 - x : x, y })),
));

export function webBridge(time: number) {
  return time % 2.65 < 1.47;
}

function distanceToWire(x: number, y: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

export const weaverOrders = [
  "Trace the called source around the corner",
  "Ground the wire and wait for the web bridge",
  "Carry the charge around the web and hold at the coil",
] as const;

export function weaverCircuit() {
  let phase = 0, branch = 0, node = 0, hold = 0, wrong = false;
  let call = true;
  function reset(stage: number, attempt: number) {
    phase = stage;
    branch = (attempt + stage) % 2;
    node = hold = 0;
    wrong = false;
    call = true;
  }
  const path = () => paths[phase][branch];
  const point = () => path()[node];
  const word = () => words[phase][branch];
  const prompt = () => prompts[phase][branch];
  const gated = (time: number) => phase === 1 && node === 2 && !webBridge(time);
  const called = () => {
    if (!call) return false;
    call = false;
    return true;
  };
  function step(dt: number, x: number, y: number, time: number) {
    const route = path(), next = point();
    if (!node) {
      const decoy = paths[phase][1 - branch][0];
      const nearDecoy = Math.hypot(x - decoy.x, y - decoy.y) < 34;
      const short = nearDecoy && !wrong;
      wrong = nearDecoy;
      if (short) {
        call = true;
        return "short";
      }
    } else {
      const last = route[node - 1];
      if (distanceToWire(x, y, last.x, last.y, next.x, next.y) > 71) {
        node = hold = 0;
        return "broken";
      }
    }
    if (Math.hypot(x - next.x, y - next.y) >= widths[phase] || gated(time)) {
      hold = 0;
      return "wait";
    }
    if (node === route.length - 1) {
      hold += dt;
      return hold >= (phase === 2 ? 0.38 : 0.12) ? "strike" : "wait";
    }
    node++;
    return "wired";
  }
  function paint(g: G, time: number, reduced: boolean) {
    const route = path(), next = point();
    for (const y of streetRows)
      line(g, 64, y, 656, y, "#aa82da30", 2);
    for (const x of streetColumns)
      line(g, x, 524, x, 896, "#aa82da30", 2);
    if (node) for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i], active = i < node;
      const bridge = phase === 1 && i === 2;
      const glow = bridge && !webBridge(time) && !active ? scarlet : active ? mint : copper;
      line(g, a.x, a.y + 4, b.x, b.y + 4, shadow, bridge ? 31 : 20);
      line(g, a.x, a.y, b.x, b.y, glow, bridge ? 12 : 6);
      if (bridge) for (let j = 0; j < 5; j++) {
        const v = a.y + (b.y - a.y) * (j + 1) / 6;
        line(g, a.x - 16, v, a.x + 16, v, glow, 4);
      }
      ring(g, b.x, b.y, active ? 17 : 21, glow);
    }
    for (let i = 0; i < 2; i++) {
      if (node && i !== branch) continue;
      const p = paths[phase][i][0];
      const color = colors[phase][i];
      slab(g, p.x - 64, p.y - 29, 128, 58, shadow, 12);
      ring(g, p.x, p.y, 34, color);
      g.fillStyle = color;
      g.font = "800 20px system-ui";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(words[phase][i], p.x, p.y, 106);
    }
    if (node)
      ring(g, next.x, next.y, 31 + (reduced ? 0 : Math.sin(time * 7) * 4),
        gated(time) ? scarlet : "#fff2ae", hold ? Math.min(1, hold / 0.38) : 1);
  }
  return { reset, point, word, prompt, called, step, gated, paint, node: () => node };
}

export function paintWeaver(g: G, time: number, phase: number, flash: number, wind: number) {
  for (let side = -1; side <= 1; side += 2)
    for (let i = 0; i < 4; i++) {
      const stride = Math.sin(time * (4 + phase) + i * 1.2) * (10 + 8 * wind);
      const kneeX = side * (95 + 22 * i), kneeY = -65 + 40 * i + stride;
      const tipX = side * (154 + 18 * i), tipY = -112 + 65 * i - stride;
      line(g, side * 26, 0, kneeX, kneeY, shadow, 26);
      line(g, kneeX, kneeY, tipX, tipY, shadow, 20);
      line(g, side * 26, -6, kneeX, kneeY - 3, brass, 10);
      line(g, kneeX, kneeY - 3, tipX, tipY - 4, i % 2 ? copper : "#c38391", 7);
      oval(g, kneeX, kneeY, 13, 13, "#4e3957");
      ring(g, kneeX, kneeY, 9, copper);
    }
  oval(g, 0, -10, 74, 89, shadow);
  oval(g, 0, -24, 56, 70, flash ? "#fff4c9" : "#593f65");
  for (let i = 0; i < 4; i++) {
    const y = -67 + i * 27;
    line(g, -42, y, 42, y, i < phase + 1 ? copper : "#8c6681", 5);
    ring(g, 0, y, 9, i < phase + 1 ? "#ffd375" : "#a17b9e");
  }
  oval(g, 0, 52, 37, 31, "#21182f");
  for (let side = -1; side <= 1; side += 2) {
    oval(g, side * 16, 47, 9, 8, phase === 2 ? "#ff744f" : "#fff3bd");
    line(g, side * 19, 63, side * (12 + wind * 8), 86, copper, 6);
  }
}

export function weaverAssault() {
  const warning = [1.52, 1.62, 1.47], liveTime = [1.25, 1.16, 1.41];
  let age = 0, cycle = 0, column = 360, row = 708, stage = 0;
  function reset() { age = cycle = stage = 0; column = 360; row = 708; }
  function update(dt: number, x: number, y: number, phase: number) {
    stage = phase;
    if (!age) {
      column = Math.max(145, Math.min(575, x));
      row = Math.max(608, Math.min(793, y));
    }
    age += dt;
    if (age > warning[stage] + liveTime[stage] + 1.04) { age = 0; cycle++; }
  }
  const wind = () => Math.min(1, age / warning[stage]);
  function cast(g: G | null, x: number, y: number, phase: number) {
    const z = (age - warning[phase]) / liveTime[phase];
    if (z > 1) return false;
    if (phase === 0) {
      const hot = z >= 0, v = 535 + Math.max(0, z) * 353;
      if (g) {
        line(g, column, 524, column, 898, "#ffad8064", hot ? 5 : 18);
        if (hot) { line(g, column - 32, v, column + 32, v, scarlet, 12); oval(g, column, v, 14, 12, "#fff2ce"); }
      }
      return hot && Math.abs(x - column) < 36 && Math.abs(y - v) < 18;
    }
    if (phase === 1) {
      const hot = z >= 0, edge = 327 * Math.max(0, z);
      if (g) {
        line(g, 68, row, 653, row, "#ffad8064", hot ? 4 : 14);
        if (hot) for (let side = -1; side <= 1; side += 2) {
          const at = 360 + side * (310 - edge);
          line(g, at, row - 27, at, row + 27, scarlet, 12);
          ring(g, at, row, 18, cycle % 2 ? "#ffc39f" : "#fff1b2");
        }
      }
      return hot && Math.abs(y - row) < 31 && Math.abs(Math.abs(x - 360) - (310 - edge)) < 20;
    }
    const hot = z >= 0, radius = hot ? 38 + z * 196 : 38;
    const center = cycle % 2 ? 239 : 481;
    if (g) {
      line(g, center, 575, center, 848, "#ec927957", 3);
      ring(g, center, 704, radius, hot ? scarlet : "#ffd397");
      if (hot) ring(g, center, 704, radius + 9, "#ffd6a8a6");
    }
    return hot && Math.abs(Math.hypot(x - center, y - 704) - radius) < 15;
  }
  return { reset, update, wind, cast };
}
