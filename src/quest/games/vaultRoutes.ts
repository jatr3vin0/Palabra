import { line, oval, slab, type G } from "./field";

type VaultFavor = {
  label: string;
  time?: number;
  range?: number;
  capacity?: number;
  coins?: number;
  daze?: number;
  remote?: boolean;
  glove?: boolean;
  hold?: number;
};

type VaultRoute = {
  name: string;
  stone: string;
  inset: string;
  floor: string;
  accent: string;
  exit: number;
  posts: readonly number[];
  breaches: readonly number[];
  caches: readonly (readonly number[])[];
  favor: VaultFavor;
};

const legacyPosts = [
  10, 12, 14, 16, 28, 30, 32, 34, 46, 48, 50, 52, 64, 66, 68, 70,
];
export const vaultRoutes: readonly VaultRoute[] = [
  {
    name: "Antecámara de la Vigilia",
    stone: "#616b92",
    inset: "#889bc0",
    floor: "#263957",
    accent: "#bbe3f0",
    exit: 80,
    posts: legacyPosts,
    breaches: [31, 49],
    caches: [
      [2, 18],
      [24, 56],
      [57, 22],
    ],
    favor: { label: "Tiempo de vigilia", time: 6 },
  },
  {
    name: "Cantera de los Arcos",
    stone: "#835951",
    inset: "#b17a61",
    floor: "#4c383f",
    accent: "#ffc894",
    exit: 72,
    posts: [10, 13, 16, 20, 24, 28, 31, 34, 46, 49, 52, 64, 67, 70],
    breaches: [12, 30, 48],
    caches: [
      [6, 18],
      [25, 57],
      [62, 20],
    ],
    favor: { label: "Chispa larga", range: 1 },
  },
  {
    name: "Fosos de la Paciencia",
    stone: "#3d6572",
    inset: "#64959b",
    floor: "#253e58",
    accent: "#a2e2d4",
    exit: 71,
    posts: [
      10, 11, 13, 14, 16, 29, 30, 32, 33, 47, 48, 50, 51, 64, 65, 67, 68, 70,
    ],
    breaches: [15, 31, 49],
    caches: [
      [2, 45],
      [22, 56],
      [60, 26],
    ],
    favor: { label: "Carga de reserva", capacity: 1 },
  },
  {
    name: "Salón del Intérprete",
    stone: "#796486",
    inset: "#a487ab",
    floor: "#493b60",
    accent: "#ebc8f5",
    exit: 78,
    posts: [12, 14, 20, 24, 28, 30, 32, 34, 46, 48, 50, 52, 56, 60, 66, 68],
    breaches: [10, 16, 64, 70],
    caches: [
      [5, 18],
      [21, 59],
      [62, 24],
    ],
    favor: { label: "Guardias aturdidos", daze: 5 },
  },
  {
    name: "Pasadizo de Vanidad",
    stone: "#884f75",
    inset: "#b37394",
    floor: "#51364f",
    accent: "#ffbdd0",
    exit: 73,
    posts: [10, 16, 19, 21, 23, 25, 28, 34, 46, 52, 55, 57, 59, 61, 64, 70],
    breaches: [12, 14, 30, 32, 48, 50],
    caches: [
      [6, 18],
      [20, 56],
      [60, 24],
    ],
    favor: { label: "Pago de la feria", coins: 4 },
  },
  {
    name: "Bóveda de los Leones",
    stone: "#8a6742",
    inset: "#b79b63",
    floor: "#534137",
    accent: "#ffe8a2",
    exit: 79,
    posts: [10, 12, 16, 22, 28, 30, 34, 37, 43, 46, 48, 52, 58, 64, 66, 70],
    breaches: [14, 32, 50, 68],
    caches: [
      [6, 18],
      [24, 56],
      [61, 20],
    ],
    favor: { label: "Tregua de los leones", hold: 9 },
  },
  {
    name: "Forja del Testimonio",
    stone: "#74495b",
    inset: "#a66b78",
    floor: "#4a3345",
    accent: "#ffa987",
    exit: 72,
    posts: [10, 12, 14, 16, 19, 25, 31, 37, 43, 49, 55, 61, 64, 66, 68, 70],
    breaches: [20, 28, 34, 46, 52, 60],
    caches: [
      [2, 19],
      [22, 56],
      [60, 24],
    ],
    favor: { label: "Mando de la forja", remote: true, time: 3 },
  },
  {
    name: "Minas de Demas",
    stone: "#585b76",
    inset: "#959cb7",
    floor: "#393d58",
    accent: "#e2e6ff",
    exit: 77,
    posts: [10, 15, 16, 20, 24, 30, 32, 48, 50, 56, 60, 64, 65, 69, 70],
    breaches: [12, 14, 28, 34, 46, 52, 66, 68],
    caches: [
      [5, 18],
      [23, 55],
      [62, 26],
    ],
    favor: { label: "Guante de plata", glove: true, coins: 1 },
  },
  {
    name: "Arcadas de Beula",
    stone: "#586e55",
    inset: "#849d71",
    floor: "#354942",
    accent: "#def3a2",
    exit: 75,
    posts: [10, 15, 16, 21, 25, 28, 30, 34, 46, 50, 52, 55, 59, 64, 65, 70],
    breaches: [12, 20, 32, 48, 60, 68],
    caches: [
      [6, 19],
      [22, 56],
      [60, 24],
    ],
    favor: { label: "Ventaja de Beula", daze: 3, range: 1 },
  },
  {
    name: "Galería de la Corona",
    stone: "#695a84",
    inset: "#ac83b3",
    floor: "#463251",
    accent: "#ffdb89",
    exit: 80,
    posts: [13, 15, 19, 25, 28, 30, 32, 34, 46, 48, 50, 52, 55, 61, 65, 67, 69],
    breaches: [10, 12, 14, 16, 20, 24, 56, 60, 64, 70],
    caches: [
      [5, 18],
      [22, 57],
      [62, 24],
    ],
    favor: { label: "Chispa de la Corona", range: 1, capacity: 1, daze: 3 },
  },
];

const exitOther = [72, 80, 78, 73, 79, 71, 77, 75, 80, 72];
const fixtures = [3, 27, 36, 40, 42];
// Keep the first lesson reachable on foot without opening the relic crates.
function openCacheRoute(
  wall: Uint8Array,
  goal: number,
  other: number,
  exit: number,
) {
  const distance = new Int16Array(81).fill(999);
  const previous = new Int8Array(81).fill(-1);
  const done = new Uint8Array(81);
  distance[0] = 0;
  for (let i = 0; i < 81; i++) {
    let pos = -1;
    let best = 999;
    for (let j = 0; j < 81; j++) {
      if (!done[j] && distance[j] < best) {
        pos = j;
        best = distance[j];
      }
    }
    if (pos < 0 || pos === goal) break;
    done[pos] = 1;
    const col = pos % 9;
    for (const next of [
      col ? pos - 1 : -1,
      pos - 9,
      pos + 9,
      col < 8 ? pos + 1 : -1,
    ]) {
      if (
        next < 0 ||
        next >= 81 ||
        next === other ||
        next === exit ||
        wall[next] === 1 ||
        fixtures.includes(next)
      )
        continue;
      const cost = best + (wall[next] ? 8 : 1);
      if (cost >= distance[next]) continue;
      distance[next] = cost;
      previous[next] = pos;
    }
  }
  for (let i = goal; i > 0 && previous[i] >= 0; i = previous[i]) wall[i] = 0;
}
export function vaultLayout(level: number, stage: number, wall: Uint8Array) {
  const index = Math.max(0, level - 1) % vaultRoutes.length;
  const route = vaultRoutes[index];
  const exit = stage === 1 ? route.exit : exitOther[index];
  const rotate = (cell: number) =>
    stage === 1 ? cell : (cell % 9) * 9 + Math.floor(cell / 9);
  const caches = route.caches.map((pair) => pair.map(rotate));
  wall.fill(0);
  for (const post of route.posts) wall[rotate(post)] = 1;
  for (let p = 11; p < 72; p++) {
    const col = p % 9;
    const row = Math.floor(p / 9);
    if (
      !wall[p] &&
      col > 0 &&
      col < 8 &&
      (p * 31 + stage * 13 + level * 7 + row * 5) % 11 < 3
    )
      wall[p] = 2;
  }
  for (const cell of route.breaches) {
    const p = rotate(cell);
    if (p > 2 && p !== 9 && p !== 18 && wall[p] !== 1) wall[p] = 2;
  }
  for (const pair of caches) for (const cell of pair) wall[cell] = 0;
  for (const p of [0, 1, 2, 8, 9, 18, 20, 22, 44, 56, 58, 72, 80]) wall[p] = 0;
  for (const p of fixtures) wall[p] = 2;
  wall[exit] = 2;
  openCacheRoute(wall, caches[0][0], caches[0][1], exit);
  openCacheRoute(wall, caches[0][1], caches[0][0], exit);
  return { route, exit, caches };
}

export function drawVaultPost(
  g: G,
  x: number,
  y: number,
  route: VaultRoute,
  level: number,
) {
  slab(g, x - 33, y - 34, 66, 69, route.stone, 7);
  slab(g, x - 29, y - 31, 58, 50, route.inset, 7);
  line(g, x - 23, y - 26, x + 23, y - 26, route.accent, 3);
  if (level % 3 === 0) {
    oval(g, x, y - 3, 17, 17, route.stone);
    line(g, x - 7, y, x + 7, y, route.accent, 3);
    line(g, x, y - 7, x, y + 7, route.accent, 3);
  } else if (level % 3 === 1) {
    slab(g, x - 17, y - 18, 34, 33, route.stone, 4);
    line(g, x - 10, y + 5, x, y - 8, route.accent, 3);
    line(g, x, y - 8, x + 10, y + 5, route.accent, 3);
  } else {
    slab(g, x - 20, y - 18, 40, 11, route.stone, 4);
    slab(g, x - 14, y - 3, 28, 11, route.stone, 4);
  }
}
