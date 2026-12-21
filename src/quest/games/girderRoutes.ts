type RouteReward =
  | "room"
  | "brake"
  | "clear"
  | "brace"
  | "reverse"
  | "rebuild"
  | "bounty"
  | "ward"
  | "jam"
  | "rescue";

type GirderRoute = {
  title: string;
  floors: readonly [number, number, number, number, number];
  ladders: readonly [number, number, number, number];
  lifts: readonly [number, number];
  exits: readonly [number, number, number, number, number];
  rollers: readonly [number, number, number, number, number];
  coverRight: number;
  service: number;
  belt: number;
  steel: string;
  glow: string;
  frame: number;
  reward: RouteReward;
  badge: string;
};

const routes: readonly GirderRoute[] = [
  {
    title: "Andamios de la Puerta",
    floors: [946, 824, 702, 580, 458],
    ladders: [477, 296, 391, 310],
    lifts: [210, 510],
    exits: [195, 525, 195, 525, 195],
    rollers: [0, 2, 8, 1, 4],
    coverRight: 21,
    service: 0,
    belt: 32,
    steel: "#8b5d56",
    glow: "#ffd6a3",
    frame: 0,
    reward: "room",
    badge: "+3 s",
  },
  {
    title: "El Patio del Intérprete",
    floors: [946, 836, 698, 575, 446],
    ladders: [162, 310, 529, 472],
    lifts: [252, 544],
    exits: [156, 480, 557, 221, 126],
    rollers: [1, 4, 2, 8, 0],
    coverRight: 12,
    service: 1,
    belt: -25,
    steel: "#6c657f",
    glow: "#ffe4b8",
    frame: 1,
    reward: "brake",
    badge: "↔  6 s",
  },
  {
    title: "Torres del Fardo",
    floors: [946, 822, 684, 558, 449],
    ladders: [551, 490, 195, 164],
    lifts: [175, 459],
    exits: [186, 451, 160, 505, 236],
    rollers: [2, 0, 4, 1, 8],
    coverRight: 25,
    service: 2,
    belt: 28,
    steel: "#81434a",
    glow: "#ffad95",
    frame: 2,
    reward: "clear",
    badge: "✓  ¡Resbala!",
  },
  {
    title: "Taller de la Prudencia",
    floors: [946, 805, 702, 567, 442],
    ladders: [415, 239, 257, 512],
    lifts: [253, 498],
    exits: [201, 564, 388, 150, 455],
    rollers: [4, 8, 0, 2, 1],
    coverRight: 22,
    service: 3,
    belt: -35,
    steel: "#4a7475",
    glow: "#b3ffe0",
    frame: 3,
    reward: "brace",
    badge: "↓  +2 s",
  },
  {
    title: "Puentes de la Vigilancia",
    floors: [946, 824, 711, 584, 468],
    ladders: [540, 185, 482, 163],
    lifts: [163, 552],
    exits: [174, 462, 135, 390, 563],
    rollers: [0, 1, 8, 4, 2],
    coverRight: 26,
    service: 0,
    belt: 38,
    steel: "#356b89",
    glow: "#b8edff",
    frame: 4,
    reward: "reverse",
    badge: "⇠  ⇢",
  },
  {
    title: "Vigas del Alivio",
    floors: [946, 817, 689, 585, 447],
    ladders: [162, 540, 173, 494],
    lifts: [190, 497],
    exits: [141, 435, 561, 195, 522],
    rollers: [2, 8, 4, 0, 1],
    coverRight: 11,
    service: 2,
    belt: -29,
    steel: "#67774b",
    glow: "#eeffb0",
    frame: 5,
    reward: "rebuild",
    badge: "✓  ¡Pesado!",
  },
  {
    title: "Forja de la Fortaleza",
    floors: [946, 805, 694, 559, 455],
    ladders: [341, 198, 544, 302],
    lifts: [275, 557],
    exits: [210, 501, 236, 567, 301],
    rollers: [1, 0, 2, 8, 4],
    coverRight: 29,
    service: 3,
    belt: 41,
    steel: "#8b4b2c",
    glow: "#ffc17b",
    frame: 6,
    reward: "bounty",
    badge: "★  +4",
  },
  {
    title: "Galería del Aliento",
    floors: [946, 837, 715, 579, 445],
    ladders: [540, 334, 201, 329],
    lifts: [166, 476],
    exits: [152, 545, 290, 147, 554],
    rollers: [8, 2, 1, 4, 0],
    coverRight: 14,
    service: 1,
    belt: -38,
    steel: "#536491",
    glow: "#dfdeff",
    frame: 7,
    reward: "ward",
    badge: "◈  +3 s",
  },
  {
    title: "Paso del Vigía",
    floors: [946, 814, 689, 584, 449],
    ladders: [201, 477, 542, 175],
    lifts: [234, 550],
    exits: [185, 476, 144, 552, 176],
    rollers: [4, 1, 0, 2, 8],
    coverRight: 27,
    service: 2,
    belt: 43,
    steel: "#784f74",
    glow: "#facaff",
    frame: 8,
    reward: "jam",
    badge: "✋  +4 s",
  },
  {
    title: "Grúas de la Ciudad Celestial",
    floors: [946, 823, 717, 571, 453],
    ladders: [328, 478, 234, 500],
    lifts: [147, 567],
    exits: [205, 560, 184, 488, 560],
    rollers: [1, 4, 8, 2, 0],
    coverRight: 13,
    service: 3,
    belt: -42,
    steel: "#596f9f",
    glow: "#fff1ac",
    frame: 9,
    reward: "rescue",
    badge: "◈  +2 s   ·   ★ +3",
  },
];

export function girderRoute(course: number) {
  return routes[course % routes.length];
}

export function girderRelief(route: GirderRoute) {
  if (typeof document === "undefined") return;
  const art = document.createElement("canvas");
  art.width = 720;
  art.height = 660;
  const g = art.getContext("2d");
  if (!g) return;
  const backdrop = g.createLinearGradient(0, 0, 0, 660);
  backdrop.addColorStop(0, route.steel + "0f");
  backdrop.addColorStop(0.54, route.steel + "8f");
  backdrop.addColorStop(1, "#09162a");
  g.fillStyle = backdrop;
  g.fillRect(0, 0, 720, 660);
  const towers = [4, 5, 2, 3, 4, 3, 6, 4, 5, 2][route.frame];
  g.lineJoin = "round";
  for (let i = 0; i < towers; i++) {
    const x = ((i + 0.5) * 720) / towers;
    const top = 35 + ((route.frame * 37 + i * 113) % 119);
    g.fillStyle = route.steel + "df";
    g.strokeStyle = route.glow + "ad";
    g.lineWidth = 3;
    g.beginPath();
    if (route.frame % 5 === 0) {
      g.moveTo(x - 71, 638);
      g.lineTo(x - 71, top + 110);
      g.quadraticCurveTo(x, top - 81, x + 71, top + 110);
      g.lineTo(x + 71, 638);
    } else if (route.frame % 5 === 1) {
      g.moveTo(x - 55, 642);
      g.lineTo(x - 44, top + 103);
      g.lineTo(x, top);
      g.lineTo(x + 44, top + 103);
      g.lineTo(x + 55, 642);
    } else if (route.frame % 5 === 2) {
      g.moveTo(x - 94, 642);
      g.lineTo(x - 39, top + 44);
      g.lineTo(x + 49, top - 35);
      g.lineTo(x + 94, 642);
    } else if (route.frame % 5 === 3) {
      g.moveTo(x - 74, 641);
      g.lineTo(x - 74, top + 72);
      g.lineTo(x + 83, top + 34);
      g.lineTo(x + 83, 641);
    } else {
      g.moveTo(x - 61, 641);
      g.lineTo(x - 50, top + 113);
      g.lineTo(x + 90, top + 16);
      g.lineTo(x + 25, top + 140);
      g.lineTo(x + 61, 641);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = route.glow + "4f";
    for (let j = 0; j < 7; j++) {
      g.fillRect(x - 26, top + 126 + j * 53, 52, (i + j) % 2 ? 6 : 14);
      g.fillRect(x - 2, top + 126 + j * 53, 4, 34);
    }
  }
  return art;
}
