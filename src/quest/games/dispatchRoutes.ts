type Crossing = readonly [near: number, far: number];

type DispatchRoute = {
  name: string;
  water: string;
  foam: string;
  stone: string;
  plank: string;
  bridges: readonly Crossing[];
  signal: number;
  patrol: readonly [center: number, radius: number, rate: number];
  cover: readonly [left: number, right: number];
  favor: string;
  coins: number;
  armor: number;
  cloak: number;
};

export const dispatchRoutes: readonly DispatchRoute[] = [
  {
    name: "Muelles de la Vigilia",
    water: "#163d51",
    foam: "#3f8d96",
    stone: "#527681",
    plank: "#bd9771",
    bridges: [
      [124, 124],
      [594, 594],
    ],
    signal: 0,
    patrol: [359, 268, 1.21],
    cover: [74, 121],
    favor: "Prima de vigilia",
    coins: 2,
    armor: 0,
    cloak: 0,
  },
  {
    name: "Molinos del Vado",
    water: "#214852",
    foam: "#7e9d94",
    stone: "#7a7b65",
    plank: "#cb9d62",
    bridges: [
      [85, 192],
      [344, 324],
      [608, 534],
    ],
    signal: 1,
    patrol: [470, 159, 1.33],
    cover: [210, 276],
    favor: "Sello del molinero",
    coins: 0,
    armor: 1,
    cloak: 0,
  },
  {
    name: "Cañada de la Niebla",
    water: "#282f50",
    foam: "#798fb3",
    stone: "#626c8e",
    plank: "#9ca7c4",
    bridges: [
      [138, 82],
      [487, 597],
    ],
    signal: 1,
    patrol: [247, 146, 1.44],
    cover: [477, 548],
    favor: "Manto de niebla",
    coins: 0,
    armor: 0,
    cloak: 8,
  },
  {
    name: "Forja de los Remaches",
    water: "#382a3a",
    foam: "#c36758",
    stone: "#785559",
    plank: "#d89475",
    bridges: [
      [99, 60],
      [241, 346],
      [612, 630],
    ],
    signal: 2,
    patrol: [360, 226, 1.7],
    cover: [539, 579],
    favor: "Blindaje remachado",
    coins: 1,
    armor: 1,
    cloak: 0,
  },
  {
    name: "Jardines del Peregrino",
    water: "#1e4945",
    foam: "#4f9d79",
    stone: "#4c765f",
    plank: "#b2ac64",
    bridges: [
      [233, 143],
      [630, 455],
    ],
    signal: 0,
    patrol: [533, 112, 1.32],
    cover: [130, 196],
    favor: "Provisiones del jardín",
    coins: 3,
    armor: 0,
    cloak: 0,
  },
  {
    name: "Canal de los Espejos",
    water: "#24254c",
    foam: "#8b74af",
    stone: "#5f567e",
    plank: "#b9a6e5",
    bridges: [
      [108, 276],
      [365, 489],
      [630, 568],
    ],
    signal: 1,
    patrol: [316, 207, 1.73],
    cover: [451, 505],
    favor: "Velo de cristal",
    coins: 1,
    armor: 0,
    cloak: 6,
  },
  {
    name: "Dársenas del Trueno",
    water: "#132d55",
    foam: "#508bc2",
    stone: "#465b83",
    plank: "#c1d8ef",
    bridges: [
      [195, 68],
      [531, 659],
    ],
    signal: 1,
    patrol: [454, 200, 1.95],
    cover: [218, 274],
    favor: "Escolta del trueno",
    coins: 0,
    armor: 2,
    cloak: 0,
  },
  {
    name: "Pozos de Demas",
    water: "#24374b",
    foam: "#6eacc4",
    stone: "#434c65",
    plank: "#becde0",
    bridges: [
      [78, 168],
      [305, 221],
      [535, 678],
    ],
    signal: 0,
    patrol: [290, 183, 1.84],
    cover: [555, 628],
    favor: "Carga de plata",
    coins: 4,
    armor: 0,
    cloak: 0,
  },
  {
    name: "Islas de Beula",
    water: "#254559",
    foam: "#6dadb3",
    stone: "#687475",
    plank: "#e5c38c",
    bridges: [
      [168, 125],
      [479, 348],
      [610, 694],
    ],
    signal: 2,
    patrol: [355, 266, 1.99],
    cover: [260, 318],
    favor: "Paso de Beula",
    coins: 2,
    armor: 0,
    cloak: 7,
  },
  {
    name: "Río de la Corona",
    water: "#242448",
    foam: "#9b8fbd",
    stone: "#68617c",
    plank: "#edbf75",
    bridges: [
      [73, 241],
      [389, 326],
      [582, 664],
    ],
    signal: 1,
    patrol: [363, 257, 2.18],
    cover: [481, 532],
    favor: "Salvoconducto real",
    coins: 3,
    armor: 1,
    cloak: 5,
  },
];

export const dispatchRoute = (level: number) =>
  dispatchRoutes[(Math.max(1, level) - 1) % dispatchRoutes.length];
