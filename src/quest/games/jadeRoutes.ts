export const jadeIndex = (r: number, k: number) => (r * (r + 1)) / 2 + k;

type Cut = readonly [row: number, column: number, turn: 0 | 1];
type Reward = {
  coins?: number;
  ice?: number;
  cover?: number;
  respite?: number;
  restoreDisc?: boolean;
  dismissBall?: boolean;
  steady?: number;
};
type Route = {
  name: string;
  centers: readonly number[];
  spreads: readonly number[];
  cuts: readonly Cut[];
  stone: string;
  rock: string;
  edge: string;
  perk: string;
  reward: Reward;
};

const routes: readonly Route[] = [
  {
    name: "Escalinata del Intérprete",
    centers: [0, 0, -30, -34, 0, 24],
    spreads: [0.76, 0.74, 0.92, 0.81, 0.92, 0.97],
    cuts: [
      [2, 1, 0],
      [4, 2, 1],
    ],
    stone: "#238f76",
    rock: "#16485c",
    edge: "#9affda",
    perk: "❄  +2 monedas",
    reward: { coins: 2 },
  },
  {
    name: "Grieta de la Carga",
    centers: [0, 38, 58, 36, -29, -48],
    spreads: [0.9, 0.82, 0.82, 0.81, 0.86, 0.78],
    cuts: [
      [2, 1, 1],
      [3, 1, 0],
      [4, 3, 1],
    ],
    stone: "#977055",
    rock: "#523943",
    edge: "#ffd7ac",
    perk: "❄  +2 s",
    reward: { ice: 2 },
  },
  {
    name: "Terrazas de la Paciencia",
    centers: [0, -40, -53, 15, 40, 18],
    spreads: [0.95, 0.8, 0.86, 0.94, 0.89, 0.93],
    cuts: [
      [3, 1, 1],
      [4, 2, 0],
    ],
    stone: "#836aa5",
    rock: "#473862",
    edge: "#f4ccff",
    perk: "◈  +1",
    reward: { cover: 1 },
  },
  {
    name: "Horno de la Prudencia",
    centers: [0, 0, 0, -46, 49, 0],
    spreads: [0.78, 0.84, 0.94, 0.81, 0.83, 0.96],
    cuts: [
      [2, 1, 0],
      [3, 2, 1],
      [4, 1, 0],
    ],
    stone: "#9c5944",
    rock: "#502e49",
    edge: "#ffad83",
    perk: "↑  +1",
    reward: { restoreDisc: true },
  },
  {
    name: "Claustro de la Vigilancia",
    centers: [0, 0, 39, 45, -36, -29],
    spreads: [0.7, 0.76, 0.85, 0.84, 0.83, 0.83],
    cuts: [
      [2, 1, 1],
      [3, 2, 0],
      [4, 2, 0],
    ],
    stone: "#437b9d",
    rock: "#274461",
    edge: "#acf2ff",
    perk: "★  +3",
    reward: { coins: 3, dismissBall: true },
  },
  {
    name: "Agujas de la Esperanza",
    centers: [0, -46, -35, -8, 26, 1],
    spreads: [0.86, 0.7, 0.78, 0.85, 0.9, 0.98],
    cuts: [
      [3, 2, 1],
      [4, 1, 0],
      [4, 3, 1],
    ],
    stone: "#587d62",
    rock: "#284c53",
    edge: "#e6ffc5",
    perk: "◈  +1   ·   ❄ +1 s",
    reward: { cover: 1, ice: 1 },
  },
  {
    name: "Pasos de la Niebla",
    centers: [0, 39, 46, 15, -34, -14],
    spreads: [0.87, 0.71, 0.82, 0.91, 0.91, 0.9],
    cuts: [
      [2, 1, 0],
      [4, 1, 1],
      [4, 3, 0],
    ],
    stone: "#688291",
    rock: "#384866",
    edge: "#e8fdff",
    perk: "◆  6 s",
    reward: { steady: 6 },
  },
  {
    name: "Puentes de la Fortaleza",
    centers: [0, -18, -48, -33, 44, 29],
    spreads: [0.84, 0.95, 0.82, 0.86, 0.81, 0.86],
    cuts: [
      [2, 1, 1],
      [3, 1, 0],
      [4, 2, 1],
      [4, 3, 1],
    ],
    stone: "#5f569d",
    rock: "#402b66",
    edge: "#e6c9ff",
    perk: "↑  +1   ·   ★ +3",
    reward: { restoreDisc: true, coins: 3 },
  },
  {
    name: "La Subida del Peregrino",
    centers: [0, 18, 50, -34, -45, 0],
    spreads: [0.8, 0.87, 0.78, 0.86, 0.82, 0.96],
    cuts: [
      [3, 1, 1],
      [3, 2, 0],
      [4, 1, 0],
      [4, 3, 1],
    ],
    stone: "#7e7668",
    rock: "#454368",
    edge: "#fdf0b7",
    perk: "❄  +3 s   ·   ◈ +1",
    reward: { ice: 3, cover: 1 },
  },
  {
    name: "Corona de la Ciudad Celestial",
    centers: [0, 0, 0, 0, 0, 0],
    spreads: [0.86, 0.81, 0.98, 0.83, 0.94, 0.99],
    cuts: [
      [2, 1, 0],
      [3, 1, 0],
      [3, 2, 1],
      [4, 2, 0],
    ],
    stone: "#907c4c",
    rock: "#493b64",
    edge: "#fff1a2",
    perk: "◈  +1   ·   ↑ +1   ·   ◆ 8 s",
    reward: { cover: 1, restoreDisc: true, steady: 8, respite: 3 },
  },
];

export function jadeRoute(level: number) {
  return routes[(Math.max(1, level) - 1) % routes.length];
}

export function jadeSeams(route: Route, rows: number, peak: number) {
  return route.cuts.flatMap(([r, k, side], i) => {
    if (r + 1 >= rows) return [];
    const mirror = peak === 2;
    const column = mirror ? r - k : k;
    const turn = mirror ? 1 - side : side;
    return [
      {
        from: jadeIndex(r, column),
        to: jadeIndex(r + 1, column + turn),
        slot: 2 + turn,
        back: 1 - turn,
        reopens: peak === 3 ? i % 3 !== 1 : (peak + i) % 2 === 1,
      },
    ];
  });
}

export function jadeRelief(route: Route, level: number, peak: number) {
  if (typeof document === "undefined") return;
  const art = document.createElement("canvas");
  art.width = 720;
  art.height = 620;
  const g = art.getContext("2d");
  if (!g) return;
  const fog = g.createLinearGradient(0, 0, 0, 620);
  fog.addColorStop(0, route.rock + "10");
  fog.addColorStop(0.6, route.rock + "ce");
  fog.addColorStop(1, "#071425");
  g.fillStyle = fog;
  g.fillRect(0, 0, 720, 620);
  const count = [5, 4, 7, 3, 4, 7, 3, 6, 4, 5][level - 1] ?? 5;
  const height =
    [94, 150, 70, 118, 160, 155, 109, 90, 125, 185][level - 1] ?? 94;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * (720 / count);
    const y = 118 + ((i * 107 + level * 63 + peak * 37) % 151);
    g.fillStyle = route.rock;
    g.beginPath();
    g.moveTo(x - 116, 522);
    g.lineTo(x - 91, y + 129);
    if (level === 3 || level === 8) {
      g.lineTo(x - 78, y + 82);
      g.lineTo(x - 24, y + 82);
      g.lineTo(x - 24, y + 23);
      g.lineTo(x + 62, y + 23);
    } else if (level === 5 || level === 10) {
      g.quadraticCurveTo(x, y - height, x + 91, y + 129);
    } else {
      g.lineTo(x - 35, y + 55);
      g.lineTo(x + (i % 2 ? 44 : 0), y - height);
      g.lineTo(x + 56, y + 56);
    }
    g.lineTo(x + 109, 522);
    g.closePath();
    g.fill();
    g.strokeStyle = route.edge + "62";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = route.edge + "32";
    g.beginPath();
    g.moveTo(x - 30, y + 104);
    g.lineTo(x, y + 51);
    g.lineTo(x + 46, y + 147);
    g.lineTo(x + 66, 461);
    g.lineTo(x + 8, y + 199);
    g.closePath();
    g.fill();
  }
  return art;
}
