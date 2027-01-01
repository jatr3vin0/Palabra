import { animated, drawAction } from "./actions";
import { checkedCell, isPic } from "./pictos";

// Where the word lives. Its identity, position, motion, collisions and reward all
// belong to the existing game. Decoration must never depend on which answer wins.
export const objects = {
  carriles: "boost",
  invasores: "beacon",
  simon: "pad",
  zona: "sight",
  aventura: "loot",
  bloques: "socket",
  columnas: "socket",
  pildoras: "socket",
  gemas: "socket",
  burbujas: "bubble",
  vuelo: "gust",
  escalada: "loot",
  ahorcado: "clue",
  adivina: "clue",
  crucigrama: "clue",
  deletrea: "clue",
  parejas: "memory",
  conecta: "socket",
  bandejas: "goods",
  frases: "train",
  carrera: "boost",
  barriles: "loot",
  tuberias: "loot",
  comando: "sight",
  piramide: "loot",
  justa: "gust",
  excava: "loot",
  hamburguesa: "goods",
  arcoiris: "loot",
  pompas: "bubble",
  nieve: "loot",
  selva: "loot",
  empuja: "loot",
  piedras: "water",
  honda: "sight",
  ladrillos: "sight",
  buscaminas: "loot",
  bombas: "loot",
  flipper: "pad",
  misiles: "beacon",
  laberinto: "loot",
  calle: "water",
  serpiente: "goods",
  comecocos: "goods",
  defensor: "beacon",
  aviones: "cargo",
  capsulas: "jet",
  modulo: "jet",
  campanas: "gust",
  rayo: "jet",
  tunel: "beacon",
  ciempies: "sight",
  meteoros: "sight",
  neon: "beacon",
  escuadron: "jet",
} as const;
export type ObjectKind = (typeof objects)[keyof typeof objects];
export function objectKind(id: string): ObjectKind {
  return objects[id as keyof typeof objects] ?? "loot";
}

type G = CanvasRenderingContext2D;
// The rim follows the painting's alpha, including the gaps between parts. Bake
// both edges once per loaded tile and let them go with the original sheet.
const cutouts = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function cutout(tile: HTMLCanvasElement) {
  const old = cutouts.get(tile);
  if (old) return old;
  const out = document.createElement("canvas");
  out.width = out.height = 216;
  const g = out.getContext("2d")!;
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    g.drawImage(tile, 12 + 4 * Math.cos(a), 12 + 4 * Math.sin(a), 192, 192);
  }
  g.globalCompositeOperation = "source-in";
  g.fillStyle = "#fffbe2";
  g.fillRect(0, 0, 216, 216);
  g.globalCompositeOperation = "source-over";
  g.drawImage(tile, 12, 12, 192, 192);
  g.globalCompositeOperation = "destination-over";
  g.shadowColor = "#0a1437";
  g.shadowBlur = 5;
  g.shadowOffsetY = 4;
  g.drawImage(out, 0, 0);
  cutouts.set(tile, out);
  return out;
}

function sparkle(g: G, x: number, y: number, r: number) {
  g.beginPath();
  g.moveTo(x - r, y);
  g.lineTo(x - r * 0.22, y - r * 0.22);
  g.lineTo(x, y - r * 1.35);
  g.lineTo(x + r * 0.22, y - r * 0.22);
  g.lineTo(x + r, y);
  g.lineTo(x + r * 0.22, y + r * 0.22);
  g.lineTo(x, y + r * 1.35);
  g.lineTo(x - r * 0.22, y + r * 0.22);
  g.closePath();
  g.fillStyle = "#fffcd7";
  g.fill();
  g.strokeStyle = "#f7ad38";
  g.lineWidth = 1.2;
  g.stroke();
}

// Local units: one object spans 100. Scenery moves around the same contact
// point the player touches. Never translate the hit area or consume game RNG.
export function paintObject(
  g: G,
  token: string,
  kind: ObjectKind,
  x: number,
  y: number,
  size: number,
  t: number,
  hint: boolean,
) {
  if (!isPic(token)) return false;
  const [, key, index] = token.split(":");
  const tile = checkedCell(key, Number(index));
  if (!tile) return false;
  const action = animated(token);
  g.save();
  g.translate(x, y);
  // Transfer animations and wagon freight can paint outside drawItem.
  const m = g.getTransform(),
    q = Math.hypot(m.a, m.b) / Math.max(0.0001, Math.hypot(m.c, m.d));
  g.scale(size / 100 / Math.max(1, q), (size / 100) * Math.min(1, q));
  g.shadowColor = "transparent";
  g.lineCap = "round";
  const pulse = Math.sin(3 * t);
  let lift = 0;
  if (
    kind === "goods" ||
    kind === "loot" ||
    kind === "water" ||
    kind === "boost"
  ) {
    lift = kind === "goods" ? 0 : 3 * pulse - 2;
    g.fillStyle = "#071c3c75";
    g.beginPath();
    g.ellipse(0, 43, 38 + lift, 8, 0, 0, Math.PI * 2);
    g.fill();
    if (kind === "water") {
      const f = t % 1;
      g.strokeStyle = "#afffff";
      g.lineWidth = 3;
      const alpha = g.globalAlpha;
      g.globalAlpha *= 1 - f;
      g.beginPath();
      g.ellipse(0, 43, 39 + 23 * f, 8 + 9 * f, 0, 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = alpha;
    }
    if (kind === "boost") {
      for (let j = 0; j < 2; j++) {
        const v = 46 + j * 10;
        g.beginPath();
        g.moveTo(-17, v + 5);
        g.lineTo(0, v - 3);
        g.lineTo(17, v + 5);
        g.strokeStyle = "#173045";
        g.lineWidth = 8;
        g.stroke();
        g.strokeStyle = pulse > 0 === (j === 0) ? "#fff58c" : "#42ffe5";
        g.lineWidth = 5;
        g.stroke();
      }
    }
  } else if (kind === "jet" || kind === "gust") {
    // Ion tails and slipstreams point away from the direction of flight.
    g.save();
    if (kind === "gust") g.rotate(-Math.PI / 2);
    for (let i = -1; i <= 1; i++) {
      g.strokeStyle = i ? "#5dfaff" : "#fff6a4";
      g.lineWidth = i ? 3 : 6;
      g.beginPath();
      g.moveTo(i * 14, 21);
      g.lineTo(i * 14, 53 - 9 * Math.abs(i) + 6 * Math.sin(12 * t + i));
      g.stroke();
    }
    g.restore();
  } else if (kind === "sight" || kind === "beacon") {
    g.strokeStyle = kind === "sight" ? "#ffed94" : "#7affff";
    g.lineWidth = 3;
    g.save();
    g.rotate(kind === "sight" ? Math.PI * 0.25 : t * 1.25);
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      g.arc(0, 0, 52 + 2 * pulse, -0.17, 0.17);
      g.stroke();
      g.rotate(Math.PI / 2);
    }
    g.restore();
  } else if (kind === "bubble") {
    g.beginPath();
    g.arc(0, 0, 53, 0, Math.PI * 2);
    g.fillStyle = "#42eaff32";
    g.fill();
    g.strokeStyle = "#60efff";
    g.lineWidth = 3;
    g.stroke();
    g.beginPath();
    g.arc(0, 0, 48, -2.85, -2.1 + 0.13 * pulse);
    g.strokeStyle = "#fff";
    g.lineWidth = 5;
    g.stroke();
  }
  if (hint) {
    g.beginPath();
    g.arc(0, 0, 55 + 3 * pulse, 0, Math.PI * 2);
    g.fillStyle = "#ffdf5544";
    g.fill();
    g.strokeStyle = "#ffaa09";
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = "#fffbc1";
    g.lineWidth = 3;
    g.stroke();
  }
  const d =
    kind === "memory" || kind === "socket" || kind === "bubble" ? 108 : 116;
  if (!action || !drawAction(g, action, 0, lift, d * .84))
    g.drawImage(cutout(tile), -d / 2, lift - d / 2, d, d);
  if (
    kind === "loot" ||
    kind === "cargo" ||
    kind === "goods" ||
    kind === "jet" ||
    kind === "socket"
  ) {
    sparkle(g, 36, -32, 4 + 3 * pulse);
    sparkle(g, -38, 19, 4 - 3 * pulse);
  }
  g.restore();
  return true;
}
