type Triple = readonly [number, number, number];
type Reward =
  | "tip"
  | "dry"
  | "moor"
  | "fresh"
  | "frost"
  | "patience"
  | "arm"
  | "brake"
  | "bonus"
  | "feast";

type MarketRoute = {
  label: string;
  y: Triple;
  slope: Triple;
  bow: Triple;
  speed: Triple;
  fork: Triple;
  scanners: Triple;
  collector: number;
  order: Triple;
  featured: number;
  interval: number;
  reward: Reward;
  badge: string;
};

const markets: readonly MarketRoute[] = [
  {
    label: "Plaza de Bienvenida",
    y: [612, 726, 840],
    slope: [0, 0, 0],
    bow: [0, 0, 0],
    speed: [54, -73, 92],
    fork: [1, 2, 0],
    scanners: [360, 360, 360],
    collector: 442,
    order: [1, 2, 0],
    featured: 0,
    interval: 8,
    reward: "tip",
    badge: "✦ +6",
  },
  {
    label: "Galería de la Lluvia",
    y: [610, 727, 841],
    slope: [-8, 7, -6],
    bow: [4, -3, 2],
    speed: [67, -49, -101],
    fork: [2, 0, 1],
    scanners: [282, 481, 384],
    collector: 405,
    order: [0, 2, 1],
    featured: 2,
    interval: 8.5,
    reward: "dry",
    badge: "✦ Seco",
  },
  {
    label: "Muelle del Peregrino",
    y: [609, 728, 843],
    slope: [6, -9, 6],
    bow: [-4, 5, 3],
    speed: [-71, 101, -61],
    fork: [2, 0, 1],
    scanners: [435, 325, 498],
    collector: 485,
    order: [1, 0, 2],
    featured: 1,
    interval: 7.6,
    reward: "moor",
    badge: "✦ Al muelle",
  },
  {
    label: "Terrazas de la Huerta",
    y: [613, 727, 839],
    slope: [3, 6, -9],
    bow: [4, 0, 5],
    speed: [96, 59, -77],
    fork: [1, 2, 0],
    scanners: [459, 318, 263],
    collector: 360,
    order: [2, 0, 1],
    featured: 0,
    interval: 8.2,
    reward: "fresh",
    badge: "✦ Fresco",
  },
  {
    label: "Almacén de Hielo",
    y: [611, 726, 841],
    slope: [-7, -3, 5],
    bow: [-6, 4, -2],
    speed: [-53, 79, 106],
    fork: [2, 0, 1],
    scanners: [301, 541, 400],
    collector: 505,
    order: [0, 1, 2],
    featured: 1,
    interval: 7,
    reward: "frost",
    badge: "✦ ❄ 4 s",
  },
  {
    label: "Salón de la Boda",
    y: [611, 728, 840],
    slope: [0, -7, -3],
    bow: [7, 1, -5],
    speed: [83, -61, 71],
    fork: [1, 2, 0],
    scanners: [497, 348, 412],
    collector: 390,
    order: [2, 1, 0],
    featured: 2,
    interval: 9,
    reward: "patience",
    badge: "✦ +5 s",
  },
  {
    label: "Taller del Molino",
    y: [608, 724, 841],
    slope: [7, -8, 4],
    bow: [5, -2, -5],
    speed: [110, -81, 52],
    fork: [2, 0, 1],
    scanners: [315, 459, 545],
    collector: 468,
    order: [0, 2, 1],
    featured: 0,
    interval: 7.1,
    reward: "arm",
    badge: "✦ Ayuda",
  },
  {
    label: "Pasarelas de la Marea",
    y: [612, 728, 845],
    slope: [-8, 9, -4],
    bow: [-1, -5, 4],
    speed: [-86, 108, -64],
    fork: [1, 2, 0],
    scanners: [505, 284, 347],
    collector: 423,
    order: [2, 0, 1],
    featured: 1,
    interval: 6.8,
    reward: "brake",
    badge: "✦ Freno",
  },
  {
    label: "Feria de los Viajeros",
    y: [610, 724, 840],
    slope: [6, 2, -9],
    bow: [-3, 5, 0],
    speed: [60, -104, 119],
    fork: [1, 2, 0],
    scanners: [352, 529, 271],
    collector: 487,
    order: [1, 2, 0],
    featured: 2,
    interval: 7.6,
    reward: "bonus",
    badge: "✦ +10",
  },
  {
    label: "Banquete Celestial",
    y: [612, 725, 841],
    slope: [-5, 8, -7],
    bow: [6, -3, 4],
    speed: [116, 77, -102],
    fork: [2, 0, 1],
    scanners: [485, 285, 547],
    collector: 355,
    order: [0, 1, 2],
    featured: 0,
    interval: 7.2,
    reward: "feast",
    badge: "✦ ❄ +8",
  },
];

export const marketRoute = (chapter: number) => markets[chapter];

export function beltY(route: MarketRoute, lane: number, x: number) {
  const u = Math.max(-1, Math.min(1, (x - 410) / 303));
  return route.y[lane] + u * route.slope[lane] + (1 - u * u) * route.bow[lane];
}

export function beltLane(route: MarketRoute, x: number, y: number) {
  let lane = 0;
  for (let i = 1; i < 3; i++) {
    if (y >= (beltY(route, i - 1, x) + beltY(route, i, x)) / 2) lane = i;
  }
  return lane;
}

// Repaint the equipment only when a market opens. The live parcel and
// roller passes can reuse the same artwork for all three moving belts.
export function marketRelief(chapter: number, paint: string, edge: string) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 438;
  const context = canvas.getContext("2d");
  if (!context) return;
  const g: CanvasRenderingContext2D = context;
  const canopy = g.createLinearGradient(0, 0, 0, 80);
  canopy.addColorStop(0, edge);
  canopy.addColorStop(1, paint);
  g.fillStyle = canopy;
  g.fillRect(0, 0, 720, 70);
  const width = [120, 79, 179, 90, 120, 144, 103, 144, 71, 120][chapter];
  for (let x = 0; x < 720; x += width) {
    g.fillStyle = paint + "e0";
    g.strokeStyle = edge + "ee";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, 2);
    g.lineTo(x + width, 2);
    g.lineTo(x + width, 58);
    if (chapter === 1 || chapter === 5 || chapter === 8)
      g.quadraticCurveTo(x + width * 0.5, 92, x, 58);
    else if (chapter === 2 || chapter === 6) g.lineTo(x + width * 0.5, 73);
    else if (chapter === 4 || chapter === 7)
      g.quadraticCurveTo(x + width * 0.24, 66, x, 53);
    else g.quadraticCurveTo(x + width * 0.5, 43, x, 58);
    g.closePath();
    g.fill();
    g.stroke();
  }

  g.strokeStyle = edge;
  g.fillStyle = paint;
  g.lineWidth = 3;
  const track = marketRoute(chapter);
  for (let lane = 0; lane < 3; lane++)
    for (let j = 0; j < 5; j++) {
      const x = 163 + j * 117 + (lane % 2 ? 12 : 0);
      const y = beltY(track, lane, x) - 470;
      g.beginPath();
      switch (chapter) {
        case 0:
        case 3:
          g.moveTo(x - 45, y + 25);
          g.lineTo(x - 14, y - 16);
          g.lineTo(x + 20, y + 14);
          g.lineTo(x + 47, y - 20);
          break;
        case 2:
        case 7:
          for (let d = -1; d <= 1; d += 2) {
            g.moveTo(x - 44, y + 17 * d);
            g.quadraticCurveTo(x, y + 30 * d, x + 44, y + 17 * d);
          }
          break;
        case 4:
          for (let j = 0; j < 6; j++) {
            const a = (j * Math.PI) / 3;
            g.moveTo(x, y);
            g.lineTo(x + Math.cos(a) * 28, y + Math.sin(a) * 28);
          }
          break;
        case 5:
        case 9:
          g.moveTo(x - 45, y - 14);
          g.quadraticCurveTo(x, y + 39, x + 45, y - 14);
          break;
        case 6:
          g.arc(x, y, 27, 0, Math.PI * 2);
          for (let j = 0; j < 6; j++) {
            const a = (j * Math.PI) / 3;
            g.moveTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18);
            g.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
          }
          break;
        default:
          g.moveTo(x - 40, y - 20);
          g.lineTo(x - 16, y + 19);
          g.moveTo(x + 5, y - 20);
          g.lineTo(x + 29, y + 19);
          break;
      }
      g.stroke();
    }
  return canvas;
}
