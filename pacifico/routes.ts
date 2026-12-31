// Each encounter is a short flying objective, never another word deal.
// These identifiers are internal. The chart uses numbers, silhouettes and color.
export type Run = "lifeline" | "mines" | "lock" | "convoy" | "current" | "buoys" | "raid" | "twin" | "flare";
export type Airframe = "swift" | "dart" | "lance" | "mantis" | "nova";
export type Attack = "fan" | "scissors" | "broadside" | "spiral" | "wall" | "comet" | "fork" | "sweep";
export type Terrain =
  | "atoll"
  | "stacks"
  | "ice"
  | "port"
  | "spire"
  | "lava"
  | "city"
  | "arch"
  | "spireIce"
  | "reef"
  | "grove"
  | "forge"
  | "mesa"
  | "citadel"
  | "eclipse";
export type Boss =
  | "leviathan"
  | "hammer"
  | "ray"
  | "ironclad"
  | "kite"
  | "scorpion"
  | "halo"
  | "twin"
  | "orca"
  | "crab"
  | "serpent"
  | "dragon"
  | "falcon"
  | "fort"
  | "eclipse";

export type Route = {
  terrain: Terrain;
  sky: number;
  sea: number;
  night: number;
  trim: number;
  boss: Boss;
  tasks: Run[];
  attacks: Attack[];
  lanes: number[];
  formation: number;
  cargo: number[];
};

function coast(
  terrain: Terrain,
  sky: number,
  sea: number,
  night: number,
  trim: number,
  boss: Boss,
  tasks: Run[],
  attacks: Attack[],
  path: string,
  formation: number,
  cargo: number[],
): Route {
  return {
    terrain,
    sky,
    sea,
    night,
    trim,
    boss,
    tasks,
    attacks,
    lanes: Array.from(path, (n) => 0.2 + Number(n) * 0.15),
    formation,
    cargo,
  };
}

// Drop, boat, cannon, mothership, kite, mine, beacon.
export const routes = [
  coast(
    "atoll",
    0x288ff5,
    0x08ccc5,
    0,
    0xffa92e,
    "leviathan",
    ["lifeline", "buoys", "raid"],
    ["fan", "broadside", "scissors"],
    "024213",
    0,
    [0, 1, 2, 3],
  ),
  coast(
    "stacks",
    0xff914b,
    0x21869f,
    0.24,
    0xf8853a,
    "hammer",
    ["current", "mines", "lifeline"],
    ["wall", "comet", "fan"],
    "142021",
    1,
    [1, 4, 0, 2],
  ),
  coast(
    "ice",
    0x94defe,
    0x65ebf7,
    0.12,
    0x22ccff,
    "ray",
    ["convoy", "lock", "current"],
    ["spiral", "sweep", "fork"],
    "413204",
    2,
    [4, 6, 1, 3],
  ),
  coast(
    "port",
    0xf6aa76,
    0x368c90,
    0.36,
    0xff595e,
    "ironclad",
    ["raid", "twin", "mines"],
    ["broadside", "fork", "wall"],
    "302134",
    3,
    [2, 1, 5, 6],
  ),
  coast(
    "spire",
    0x497de3,
    0x2385d8,
    0.72,
    0xb47cff,
    "kite",
    ["flare", "current", "lock"],
    ["sweep", "fan", "comet"],
    "104203",
    4,
    [4, 0, 6, 2],
  ),
  coast(
    "lava",
    0xff6839,
    0x4b456d,
    0.56,
    0xff582c,
    "scorpion",
    ["mines", "raid", "convoy"],
    ["scissors", "comet", "spiral"],
    "403240",
    1,
    [5, 2, 1, 3],
  ),
  coast(
    "city",
    0x9475ff,
    0x127587,
    0.9,
    0x29fbe3,
    "halo",
    ["lock", "flare", "twin"],
    ["spiral", "wall", "sweep"],
    "301424",
    2,
    [6, 2, 4, 3],
  ),
  coast(
    "arch",
    0x72bcff,
    0x24c9b6,
    0.04,
    0xffbc35,
    "twin",
    ["twin", "lifeline", "current"],
    ["fork", "scissors", "broadside"],
    "021403",
    3,
    [1, 4, 6, 5],
  ),
  coast(
    "spireIce",
    0x4eeedb,
    0x52c3e8,
    0.67,
    0x4cffee,
    "orca",
    ["convoy", "mines", "flare"],
    ["comet", "wall", "fork"],
    "142030",
    4,
    [6, 0, 1, 4],
  ),
  coast(
    "reef",
    0xff9288,
    0x35beb8,
    0.31,
    0xff406f,
    "crab",
    ["buoys", "twin", "lock"],
    ["scissors", "sweep", "wall"],
    "432012",
    0,
    [5, 6, 2, 1],
  ),
  coast(
    "grove",
    0x7bd09f,
    0x23a287,
    0.35,
    0x87ed65,
    "serpent",
    ["lifeline", "current", "convoy"],
    ["sweep", "spiral", "fan"],
    "021431",
    3,
    [1, 6, 5, 4],
  ),
  coast(
    "forge",
    0xe85140,
    0x382956,
    0.82,
    0xff7a2c,
    "dragon",
    ["flare", "raid", "mines"],
    ["comet", "fan", "sweep"],
    "032140",
    4,
    [2, 5, 4, 0],
  ),
  coast(
    "mesa",
    0xffbe57,
    0x1799d4,
    0.16,
    0xffe340,
    "falcon",
    ["current", "lock", "raid"],
    ["fan", "fork", "spiral"],
    "413024",
    2,
    [4, 6, 0, 3],
  ),
  coast(
    "citadel",
    0x6088cc,
    0x244094,
    0.64,
    0xc4baff,
    "fort",
    ["twin", "convoy", "buoys"],
    ["broadside", "wall", "scissors"],
    "041302",
    1,
    [2, 5, 6, 3],
  ),
  coast(
    "eclipse",
    0x9a43c9,
    0x18218f,
    0.94,
    0xffca51,
    "eclipse",
    ["lock", "mines", "twin", "flare"],
    ["spiral", "broadside", "comet", "wall", "fork", "sweep"],
    "04213041",
    4,
    [6, 4, 5, 3],
  ),
];
export const frames: Airframe[] = ["swift", "dart", "lance", "mantis", "nova"];
export const airColors = [0x0960c9, 0xd12b40, 0x00a08d, 0x5641c6, 0xe79112];
export const maxFrame = (level: number) => Math.min(4, Math.floor((level - 1) / 3));
export const sectorTime = 31;
