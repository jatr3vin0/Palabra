import { line, oval, slab, type G } from "./field";

export const kitchenWidth = 13;
export const kitchenRows = 5;
export const kitchenX = (col: number) => 48 + 52 * col;
export const kitchenY = (row: number) => 298 + 120 * row;

type PantryFavor = {
  label: string;
  coins?: number;
  pepper?: number;
  shield?: number;
  rush?: number;
  stun?: number;
  cascade?: number;
};

type KitchenRoute = {
  name: string;
  wall: string;
  beam: string;
  accent: string;
  ladders: readonly (readonly number[])[];
  gaps: readonly number[];
  pantry: readonly [row: number, col: number];
  favor: PantryFavor;
};

export const kitchenRoutes: readonly KitchenRoute[] = [
  {
    name: "Posada de Gayo",
    wall: "#33253b",
    beam: "#734450",
    accent: "#ffcc89",
    ladders: [
      [0, 4, 8, 12],
      [0, 8],
      [4, 8, 12],
      [0, 4, 12],
    ],
    gaps: [-1, 7, -1, 3, -1],
    pantry: [0, 4],
    favor: { label: "Prima del mesón", coins: 3 },
  },
  {
    name: "Hornos de la Vigilia",
    wall: "#382934",
    beam: "#874c49",
    accent: "#ffc471",
    ladders: [
      [0, 6, 12],
      [2, 8, 12],
      [0, 4, 10],
      [2, 6, 12],
    ],
    gaps: [8, -1, 4, -1, 7],
    pantry: [1, 8],
    favor: { label: "Horno de carga", cascade: 1 },
  },
  {
    name: "Cava del Intérprete",
    wall: "#203241",
    beam: "#4b6576",
    accent: "#b6dddb",
    ladders: [
      [2, 8],
      [0, 4, 12],
      [3, 6, 10],
      [0, 7, 12],
    ],
    gaps: [7, 3, -1, 8, -1],
    pantry: [1, 4],
    favor: { label: "Reserva de la cava", pepper: 2 },
  },
  {
    name: "Puestos de Vanidad",
    wall: "#40243e",
    beam: "#835274",
    accent: "#fbd18a",
    ladders: [
      [1, 6, 11],
      [0, 5, 12],
      [1, 4, 9],
      [0, 8, 12],
    ],
    gaps: [8, -1, 7, -1, 3],
    pantry: [0, 8],
    favor: { label: "Cambio del mercado", coins: 2, rush: 8 },
  },
  {
    name: "Cocina del Molino",
    wall: "#30363b",
    beam: "#62634d",
    accent: "#ffdfa5",
    ladders: [
      [0, 5, 9],
      [0, 7, 12],
      [3, 8, 12],
      [0, 6, 10],
    ],
    gaps: [7, -1, 3, -1, 8],
    pantry: [1, 4],
    favor: { label: "Guardia del molino", shield: 8 },
  },
  {
    name: "Barracas del Desfiladero",
    wall: "#3f2d36",
    beam: "#855250",
    accent: "#ffb783",
    ladders: [
      [1, 4, 12],
      [1, 6, 12],
      [0, 5, 8],
      [0, 7, 12],
    ],
    gaps: [8, 7, -1, 3, -1],
    pantry: [1, 4],
    favor: { label: "Golpe de fogón", stun: 5 },
  },
  {
    name: "Refugio del Trueno",
    wall: "#222c4b",
    beam: "#525c89",
    accent: "#c7d9fb",
    ladders: [
      [2, 7, 12],
      [0, 5, 9],
      [2, 6, 11],
      [0, 7, 10],
    ],
    gaps: [7, -1, 4, -1, 8],
    pantry: [1, 8],
    favor: { label: "Campana del refugio", stun: 3, pepper: 2 },
  },
  {
    name: "Fogones de Demas",
    wall: "#282940",
    beam: "#5c607f",
    accent: "#d3dfe5",
    ladders: [
      [0, 3, 10],
      [0, 6, 12],
      [4, 7, 12],
      [0, 5, 9],
    ],
    gaps: [8, 4, -1, 7, -1],
    pantry: [1, 4],
    favor: { label: "Prima de plata", coins: 5 },
  },
  {
    name: "Jardines de Beula",
    wall: "#213f3a",
    beam: "#55715d",
    accent: "#d4df99",
    ladders: [
      [1, 7, 12],
      [0, 3, 11],
      [1, 6, 12],
      [2, 7, 12],
    ],
    gaps: [8, -1, 7, -1, 4],
    pantry: [1, 8],
    favor: { label: "Aliento de Beula", shield: 6, rush: 11 },
  },
  {
    name: "Cocina de la Corona",
    wall: "#322644",
    beam: "#715880",
    accent: "#f5ca7b",
    ladders: [
      [0, 5, 8, 12],
      [2, 7, 10],
      [0, 5, 11],
      [1, 6, 12],
    ],
    gaps: [7, -1, 8, 3, -1],
    pantry: [1, 4],
    favor: { label: "Banquete de la Corona", coins: 3, cascade: 1, stun: 4 },
  },
];

export function kitchenRoute(level: number) {
  return kitchenRoutes[(level - 1) % kitchenRoutes.length];
}

export function kitchenShift(route: KitchenRoute, shift: number) {
  if (shift === 1) return route;
  return {
    ...route,
    ladders: route.ladders.map((_, row) =>
      route.ladders[3 - row].map((col) => kitchenWidth - 1 - col).reverse(),
    ),
    gaps: route.gaps.map((_, row) => {
      const cut = route.gaps[kitchenRows - 1 - row];
      return cut < 0 ? -1 : kitchenWidth - 2 - cut;
    }),
    pantry: [route.pantry[0] + 1, kitchenWidth - 1 - route.pantry[1]] as const,
  };
}

export function kitchenNeighbor(
  route: ReturnType<typeof kitchenShift>,
  p: number,
  direction: number,
) {
  const col = p % kitchenWidth;
  const row = Math.floor(p / kitchenWidth);
  if (direction === 0) return col && route.gaps[row] !== col - 1 ? p - 1 : -1;
  if (direction === 3)
    return col < kitchenWidth - 1 && route.gaps[row] !== col ? p + 1 : -1;
  if (direction === 1)
    return route.ladders[row - 1]?.includes(col) ? p - kitchenWidth : -1;
  if (direction === 2)
    return route.ladders[row]?.includes(col) ? p + kitchenWidth : -1;
  return -1;
}

export function drawKitchenWall(g: G, route: KitchenRoute, level: number) {
  slab(g, 0, 205, 720, 680, route.wall, 0);
  for (let row = 0; row < kitchenRows; row++) {
    const y = kitchenY(row);
    for (let bay = 0; bay < 7; bay++) {
      const x = bay * 102 + 8;
      const motif = (level + row * 2 + bay) % 5;
      slab(g, x, y - 91, 94, 85, "#10142858", 5);
      line(g, x, y - 7, x + 94, y - 7, route.beam, 4);
      if (motif === 0) {
        oval(g, x + 47, y - 59, 19, 19, route.beam);
        slab(g, x + 28, y - 59, 38, 33, route.beam, 4);
        slab(g, x + 34, y - 54, 26, 22, "#101428", 4);
      } else if (motif === 1 || motif === 3) {
        line(g, x + 18, y - 67, x + 76, y - 67, route.beam, 4);
        for (let j = 0; j < 3; j++) {
          line(
            g,
            x + 28 + 19 * j,
            y - 68,
            x + 28 + 19 * j,
            y - 46 + j * 4,
            route.beam,
            4,
          );
          oval(g, x + 28 + 19 * j, y - 42 + j * 4, 7, 8, route.beam);
        }
      } else {
        slab(g, x + 15, y - 63, 64, 14, route.beam, 4);
        slab(g, x + 24, y - 42, 46, 14, route.beam, 4);
      }
    }
  }
}
