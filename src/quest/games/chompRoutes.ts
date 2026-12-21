import { line, oval, slab, type G } from "./field";

export const mazeWidth = 13;
export const mazeSize = mazeWidth * mazeWidth;
export const mazeStart = 162;
export const mazeHome = 84;
const offsets = [-1, -mazeWidth, mazeWidth, 1];

type FruitFavor = {
  label: string;
  extend?: number;
  wave?: number;
  points?: number;
  ward?: boolean;
  grace?: number;
};

type ChompRoute = {
  name: string;
  stone: string;
  edge: string;
  hall: string;
  light: string;
  joins: readonly (readonly number[])[];
  breaks: readonly (readonly [row: number, col: number])[];
  tunnels: readonly [first: number, second: number];
  favor: FruitFavor;
};

export const chompRoutes: readonly ChompRoute[] = [
  {
    name: "Claustro de las Velas",
    stone: "#46669d",
    edge: "#8db0eb",
    hall: "#182743",
    light: "#ffda86",
    joins: [
      [2, 6, 10],
      [4, 8],
      [2, 6, 10],
      [4, 8],
      [2, 6, 10],
      [4, 8],
    ],
    breaks: [
      [4, 6],
      [8, 6],
    ],
    tunnels: [6, 4],
    favor: { label: "Resplandor de la vela", extend: 2 },
  },
  {
    name: "Puentes del Desánimo",
    stone: "#436f73",
    edge: "#8dc5bd",
    hall: "#203c48",
    light: "#91f0cf",
    joins: [
      [2, 8],
      [4, 6, 10],
      [2, 10],
      [4, 8],
      [2, 6, 10],
      [4, 10],
    ],
    breaks: [
      [2, 5],
      [4, 8],
      [8, 4],
      [10, 7],
    ],
    tunnels: [4, 8],
    favor: { label: "Onda del vado", wave: 1 },
  },
  {
    name: "Pabellones de la Moralidad",
    stone: "#7c5670",
    edge: "#cb92b0",
    hall: "#45283f",
    light: "#ffd8bd",
    joins: [
      [4, 6],
      [2, 10],
      [4, 8, 10],
      [2, 6],
      [4, 8],
      [2, 10],
    ],
    breaks: [
      [2, 7],
      [4, 4],
      [6, 8],
      [10, 5],
    ],
    tunnels: [8, 2],
    favor: { label: "Tesoro del pabellón", points: 250 },
  },
  {
    name: "Bóveda del Intérprete",
    stone: "#655291",
    edge: "#b99fdf",
    hall: "#2c224b",
    light: "#e7c5ff",
    joins: [
      [2, 6, 10],
      [4, 8],
      [2, 10],
      [4, 6, 8],
      [2, 10],
      [4, 6, 8],
    ],
    breaks: [
      [2, 4],
      [4, 7],
      [6, 3],
      [8, 9],
      [10, 6],
    ],
    tunnels: [2, 10],
    favor: { label: "Favor del Intérprete", ward: true },
  },
  {
    name: "Riscos de la Dificultad",
    stone: "#805b52",
    edge: "#c99a80",
    hall: "#492f39",
    light: "#ffce85",
    joins: [
      [2, 4, 10],
      [6, 8],
      [2, 6],
      [4, 8, 10],
      [2, 10],
      [4, 6, 8],
    ],
    breaks: [
      [2, 9],
      [4, 5],
      [6, 8],
      [8, 3],
      [10, 7],
    ],
    tunnels: [10, 4],
    favor: { label: "Refugio del risco", grace: 5 },
  },
  {
    name: "Puertas del León",
    stone: "#836c48",
    edge: "#d1b779",
    hall: "#48382e",
    light: "#ffe6a4",
    joins: [
      [4, 8, 10],
      [2, 6],
      [4, 8],
      [2, 6, 10],
      [4, 6],
      [2, 8, 10],
    ],
    breaks: [
      [2, 3],
      [4, 10],
      [6, 4],
      [8, 7],
      [10, 9],
    ],
    tunnels: [4, 10],
    favor: { label: "Huida del león", grace: 4, points: 110 },
  },
  {
    name: "Pasajes de las Sombras",
    stone: "#454a77",
    edge: "#8d9cc9",
    hall: "#232845",
    light: "#a9d8fa",
    joins: [
      [2, 10],
      [4, 6, 8],
      [2, 6],
      [6, 10],
      [2, 4, 8],
      [4, 10],
    ],
    breaks: [
      [2, 6],
      [4, 3],
      [6, 10],
      [8, 5],
      [10, 8],
    ],
    tunnels: [8, 4],
    favor: { label: "Luz de las sombras", extend: 3, wave: 1 },
  },
  {
    name: "Galerías de Vanidad",
    stone: "#835773",
    edge: "#ca8fad",
    hall: "#4c2946",
    light: "#ffd1df",
    joins: [
      [2, 6, 8],
      [4, 10],
      [4, 6, 10],
      [2, 8],
      [6, 10],
      [2, 4, 8],
    ],
    breaks: [
      [2, 8],
      [4, 5],
      [6, 2],
      [8, 10],
      [10, 4],
    ],
    tunnels: [2, 8],
    favor: { label: "Paga de la feria", points: 450, wave: 1 },
  },
  {
    name: "Jardines de Beula",
    stone: "#527356",
    edge: "#92bd84",
    hall: "#223e3d",
    light: "#e7f0a1",
    joins: [
      [4, 6, 10],
      [2, 8],
      [4, 10],
      [2, 6, 8],
      [4, 6, 10],
      [2, 8],
    ],
    breaks: [
      [2, 10],
      [4, 4],
      [6, 8],
      [8, 6],
      [10, 3],
    ],
    tunnels: [10, 2],
    favor: { label: "Aliento de Beula", extend: 4, grace: 2 },
  },
  {
    name: "Arcos de la Corona",
    stone: "#755e8a",
    edge: "#c095c0",
    hall: "#37274a",
    light: "#ffe195",
    joins: [
      [2, 4, 10],
      [4, 8],
      [2, 6, 10],
      [4, 8],
      [2, 6],
      [4, 8, 10],
    ],
    breaks: [
      [2, 5],
      [4, 3],
      [6, 4],
      [8, 9],
      [10, 7],
    ],
    tunnels: [6, 10],
    favor: { label: "Fruta de la Corona", extend: 3, wave: 2, ward: true },
  },
];

export function chompLayout(level: number, map: number) {
  const theme = chompRoutes[(level - 1) % chompRoutes.length];
  const mask = new Uint8Array(mazeSize);
  const mirror = (i: number) => (map === 1 ? i : mazeSize - 1 - i);
  for (let i = 0; i < mazeSize; i++) {
    const row = Math.floor(i / mazeWidth),
      col = i % mazeWidth;
    if (!(row % 2) || col === 0 || col === 12) mask[mirror(i)] = 1;
  }
  for (const [row, col] of theme.breaks)
    mask[mirror(row * mazeWidth + col)] = 0;
  for (let i = 0; i < theme.joins.length; i++) {
    const row = (2 * i + 1) * mazeWidth;
    for (const col of theme.joins[i]) {
      if (
        mask[mirror(row - mazeWidth + col)] &&
        mask[mirror(row + mazeWidth + col)]
      )
        mask[mirror(row + col)] = 1;
    }
  }
  // An interrupted hall always has a one-row bypass with a visible turn at
  // each end. A second board mirrors the network and moves the tunnel.
  for (const [row, col] of theme.breaks) {
    const bypass = row + ((level + row + col) % 2 ? -1 : 1);
    for (let i = col - 1; i <= col + 1; i++)
      mask[mirror(bypass * mazeWidth + i)] = 1;
  }
  const tunnel = theme.tunnels[map - 1] * mazeWidth;
  const bonus = mask[mirror(110)] ? mirror(110) : mirror(111);
  return { theme, mask, tunnel, bonus };
}

export function chompNeighbor(
  mask: Uint8Array,
  tunnel: number,
  tile: number,
  direction: number,
) {
  const col = tile % mazeWidth;
  if (direction === 0 && col === 0) return tile === tunnel ? tunnel + 12 : -1;
  if (direction === 3 && col === 12) return tile === tunnel + 12 ? tunnel : -1;
  const next = tile + offsets[direction];
  return mask[next] ? next : -1;
}

export function drawChompWall(
  g: G,
  x: number,
  y: number,
  route: ChompRoute,
  column: number,
  map: number,
) {
  slab(g, x - 24, y - 24, 48, 48, route.stone, 9);
  slab(g, x - 19, y - 17, 38, 36, route.hall, 8);
  line(g, x - 16, y - 20, x + 16, y - 20, route.edge, 3);
  if ((column + map) % 3 === 0) {
    oval(g, x, y, 10, 12, route.stone);
    line(g, x, y - 6, x, y + 6, route.edge, 2);
  } else {
    slab(g, x - 12, y - 4, 24, 8, route.stone, 4);
  }
}
