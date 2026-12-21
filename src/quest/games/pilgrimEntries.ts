export type EntryPiece =
  | "flat"
  | "blocks"
  | "stairs"
  | "gap"
  | "pipe"
  | "walkers"
  | "flyers"
  | "piranha"
  | "spiky"
  | "platforms";

type EntryBeat = readonly [EntryPiece, EntryPiece];
type Parapet = readonly [x: number, lift: number];
type Favor =
  | "coins"
  | "ward"
  | "current"
  | "spring"
  | "provisions"
  | "torch"
  | "grip"
  | "shelter";

type EntryWorld = {
  terrain: readonly Parapet[];
  panels: readonly EntryBeat[];
  stone: string;
  edge: string;
  favor: Favor;
};

const entries: readonly EntryWorld[] = [
  {
    terrain: [
      [256, 0],
      [384, 118],
      [768, 0],
    ],
    panels: [
      ["flat", "stairs"],
      ["blocks", "walkers"],
      ["stairs", "gap"],
      ["walkers", "blocks"],
    ],
    stone: "#77402f",
    edge: "#f3ad5a",
    favor: "coins",
  },
  {
    terrain: [
      [256, 0],
      [382, 91],
      [500, 94],
      [690, 27],
      [768, 0],
    ],
    panels: [
      ["stairs", "pipe"],
      ["pipe", "gap"],
      ["gap", "walkers"],
      ["platforms", "pipe"],
    ],
    stone: "#a65437",
    edge: "#ffcc82",
    favor: "ward",
  },
  {
    terrain: [
      [256, 0],
      [381, 59],
      [482, 36],
      [575, 73],
      [768, 0],
    ],
    panels: [
      ["platforms", "flat"],
      ["gap", "platforms"],
      ["platforms", "flyers"],
      ["pipe", "platforms"],
    ],
    stone: "#1c777b",
    edge: "#8ffff2",
    favor: "current",
  },
  {
    terrain: [
      [256, 0],
      [360, 64],
      [451, 102],
      [537, 66],
      [768, 0],
    ],
    panels: [
      ["flyers", "blocks"],
      ["blocks", "stairs"],
      ["stairs", "flyers"],
      ["flyers", "platforms"],
    ],
    stone: "#87365d",
    edge: "#ff9bd1",
    favor: "spring",
  },
  {
    terrain: [
      [256, 0],
      [365, 60],
      [415, 86],
      [524, 91],
      [704, 38],
      [768, 0],
    ],
    panels: [
      ["stairs", "piranha"],
      ["spiky", "pipe"],
      ["pipe", "stairs"],
      ["piranha", "spiky"],
    ],
    stone: "#575264",
    edge: "#ffdb97",
    favor: "provisions",
  },
  {
    terrain: [
      [256, 0],
      [365, 79],
      [426, 81],
      [510, 42],
      [623, 69],
      [768, 0],
    ],
    panels: [
      ["spiky", "blocks"],
      ["flyers", "spiky"],
      ["piranha", "stairs"],
      ["walkers", "piranha"],
    ],
    stone: "#333a6e",
    edge: "#cbbcff",
    favor: "torch",
  },
  {
    terrain: [
      [256, 0],
      [382, 101],
      [458, 109],
      [573, 46],
      [659, 34],
      [768, 0],
    ],
    panels: [
      ["gap", "stairs"],
      ["stairs", "platforms"],
      ["platforms", "gap"],
      ["gap", "flyers"],
    ],
    stone: "#466789",
    edge: "#bceeff",
    favor: "grip",
  },
  {
    terrain: [
      [256, 0],
      [348, 69],
      [445, 77],
      [558, 97],
      [656, 43],
      [768, 0],
    ],
    panels: [
      ["blocks", "platforms"],
      ["platforms", "piranha"],
      ["stairs", "spiky"],
      ["spiky", "flyers"],
    ],
    stone: "#3e4964",
    edge: "#9be7c8",
    favor: "shelter",
  },
];

export function pilgrimEntry(world: number, stage: number) {
  const entry = entries[world];
  const terrain = entry.terrain.map(([x, h]): Parapet => [
    x,
    h === 0 ? 0 : h - stage * 3,
  ]);
  return {
    terrain,
    panels: entry.panels[stage],
    stone: entry.stone,
    edge: entry.edge,
    favor: entry.favor,
  };
}

export function entryLift(terrain: readonly Parapet[], x: number) {
  if (x < terrain[0][0]) return 0;
  for (let i = 1; i < terrain.length; i++) {
    const a = terrain[i - 1],
      b = terrain[i];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return 0;
}
