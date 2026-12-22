type Span = readonly [number, number];
type PipeRoute = {
  name: string;
  mid: readonly Span[];
  high: readonly Span[];
  steel: string;
  light: string;
  frame: number;
  reward: {
    badge: string;
    coins: number;
    charge: number;
    bank: number;
    heat: number;
    ward: boolean;
    thaw: boolean;
  };
};

const routes: readonly PipeRoute[] = [
  {
    name: "Entrada del acueducto",
    mid: [[62, 658]],
    high: [[142, 578]],
    steel: "#31817d",
    light: "#b5ffdf",
    frame: 0,
    reward: {
      badge: "+1 POW",
      coins: 0,
      charge: 1,
      bank: 0,
      heat: 0,
      ward: false,
      thaw: false,
    },
  },
  {
    name: "Válvulas de cobre",
    mid: [
      [42, 319],
      [402, 678],
    ],
    high: [[115, 566]],
    steel: "#985930",
    light: "#ffd796",
    frame: 1,
    reward: {
      badge: "+6 monedas",
      coins: 6,
      charge: 0,
      bank: 0,
      heat: 0,
      ward: false,
      thaw: false,
    },
  },
  {
    name: "Cámaras escalonadas",
    mid: [
      [81, 500],
      [570, 676],
    ],
    high: [
      [52, 247],
      [311, 635],
    ],
    steel: "#4a618c",
    light: "#dbe7ff",
    frame: 2,
    reward: {
      badge: "⚡  Fuerza · 9 s",
      coins: 0,
      charge: 0,
      bank: 0,
      heat: 9,
      ward: false,
      thaw: false,
    },
  },
  {
    name: "Depósito suspendido",
    mid: [[135, 584]],
    high: [
      [130, 288],
      [423, 630],
    ],
    steel: "#546a66",
    light: "#ebf9c1",
    frame: 3,
    reward: {
      badge: "+1 reserva",
      coins: 0,
      charge: 0,
      bank: 1,
      heat: 0,
      ward: false,
      thaw: false,
    },
  },
  {
    name: "Tres compuertas",
    mid: [
      [64, 217],
      [273, 507],
      [559, 682],
    ],
    high: [[165, 584]],
    steel: "#763f71",
    light: "#ecadff",
    frame: 4,
    reward: {
      badge: "◆  Escudo",
      coins: 0,
      charge: 0,
      bank: 0,
      heat: 0,
      ward: true,
      thaw: false,
    },
  },
  {
    name: "Galería de presión",
    mid: [[101, 636]],
    high: [
      [55, 343],
      [425, 638],
    ],
    steel: "#365e8a",
    light: "#90deff",
    frame: 5,
    reward: {
      badge: "+2 POW",
      coins: 0,
      charge: 2,
      bank: 0,
      heat: 0,
      ward: false,
      thaw: false,
    },
  },
  {
    name: "Contracorriente",
    mid: [
      [45, 278],
      [349, 668],
    ],
    high: [[187, 527]],
    steel: "#356779",
    light: "#9af4ff",
    frame: 6,
    reward: {
      badge: "+4 monedas   ·   +1 POW",
      coins: 4,
      charge: 1,
      bank: 0,
      heat: 0,
      ward: false,
      thaw: false,
    },
  },
  {
    name: "Andenes de escarcha",
    mid: [
      [93, 222],
      [287, 478],
      [530, 654],
    ],
    high: [
      [75, 336],
      [397, 661],
    ],
    steel: "#4a6984",
    light: "#d9fcff",
    frame: 7,
    reward: {
      badge: "☀  Deshielo   ·   +1 reserva",
      coins: 0,
      charge: 0,
      bank: 1,
      heat: 0,
      ward: false,
      thaw: true,
    },
  },
  {
    name: "Colector de brasas",
    mid: [
      [98, 420],
      [493, 686],
    ],
    high: [
      [125, 294],
      [361, 604],
    ],
    steel: "#8b4244",
    light: "#ffb775",
    frame: 8,
    reward: {
      badge: "⚡  Fuerza · 12 s   ·   +4 monedas",
      coins: 4,
      charge: 0,
      bank: 0,
      heat: 12,
      ward: false,
      thaw: false,
    },
  },
  {
    name: "Aliviadero de la tormenta",
    mid: [
      [58, 260],
      [353, 696],
    ],
    high: [
      [137, 322],
      [406, 567],
    ],
    steel: "#374c78",
    light: "#ded0ff",
    frame: 9,
    reward: {
      badge: "◆  Escudo   ·   +2 reservas",
      coins: 0,
      charge: 0,
      bank: 2,
      heat: 0,
      ward: true,
      thaw: false,
    },
  },
];

export const pipeRoute = (course: number) => routes[course % routes.length];

export const returnValves = [
  { side: -1, prize: "+1 POW" },
  { side: 1, prize: "+5 monedas" },
  { side: 1, prize: "Paso lento · 3 s" },
  { side: -1, prize: "+1 reserva" },
  { side: 1, prize: "Escudo" },
  { side: -1, prize: "+2 POW" },
  { side: -1, prize: "Calma · 5 s" },
  { side: 1, prize: "Deshielo" },
  { side: -1, prize: "Fuerza · 12 s" },
  { side: 1, prize: "Desvía la tormenta" },
] as const;

export function pipeFrame(route: PipeRoute) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 575;
  const context = canvas.getContext("2d");
  if (!context) return;
  const g: CanvasRenderingContext2D = context;
  const shade = g.createLinearGradient(0, 70, 0, 575);
  shade.addColorStop(0, route.steel + "13");
  shade.addColorStop(0.44, route.steel + "54");
  shade.addColorStop(1, "#061331db");
  g.fillStyle = shade;
  g.fillRect(0, 0, 720, 575);
  g.lineCap = "round";
  g.lineJoin = "round";
  const ribs = [6, 4, 5, 2, 3, 7, 6, 7, 4, 2][route.frame];
  for (let i = 0; i < ribs; i++) {
    const x = ((i + 0.5) * 720) / ribs;
    const root = 105 + ((i * 89 + route.frame * 43) % 154);
    g.beginPath();
    if (route.frame === 1 || route.frame === 5 || route.frame === 6) {
      g.moveTo(x, 560);
      g.lineTo(x, root + 83);
      g.quadraticCurveTo(x, root, x + (i % 2 ? -104 : 104), root);
    } else if (route.frame === 2 || route.frame === 7) {
      g.moveTo(x - 64, 572);
      g.lineTo(x, root);
      g.lineTo(x + 72, 569);
    } else {
      g.moveTo(x - 82, 569);
      g.lineTo(x - 82, root + 106);
      g.quadraticCurveTo(
        x,
        root - (route.frame === 9 ? 122 : 28),
        x + 82,
        root + 106,
      );
      g.lineTo(x + 82, 569);
    }
    g.strokeStyle = "#07132fe0";
    g.lineWidth = 33;
    g.stroke();
    g.strokeStyle = route.steel + "b7";
    g.lineWidth = 23;
    g.stroke();
    g.strokeStyle = route.light + "66";
    g.lineWidth = 3;
    g.stroke();
    const y = root + 123;
    g.fillStyle = route.steel;
    g.fillRect(x - 30, y, 60, 18);
    g.fillStyle = route.light;
    g.fillRect(x - 22, y + 4, 8, 5);
    g.fillRect(x + 14, y + 4, 8, 5);
  }
  // The machinery is a painted relief behind the traversable decks.
  g.save();
  g.translate(360, 128);
  g.strokeStyle = route.light + "82";
  g.fillStyle = route.steel + "ea";
  g.lineWidth = 5;
  function bowl(x: number, y: number, rx: number, ry: number) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  function rivetedBox(x: number, y: number, w: number, h: number) {
    g.beginPath();
    g.roundRect(x, y, w, h, 12);
    g.fill();
    g.stroke();
  }
  function trace(points: readonly Span[]) {
    g.beginPath();
    g.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++)
      g.lineTo(points[i][0], points[i][1]);
    g.stroke();
  }
  function wheel(x: number, y: number, r: number, spokes: number) {
    bowl(x, y, r, r);
    for (let i = 0; i < spokes; i++) {
      const a = (i * Math.PI * 2) / spokes;
      trace([
        [x, y],
        [x + Math.cos(a) * r, y + Math.sin(a) * r],
      ]);
    }
    bowl(x, y, r / 4, r / 4);
  }
  switch (route.frame) {
    case 0:
      for (const x of [-185, 0, 185]) {
        g.beginPath();
        g.moveTo(x - 75, 118);
        g.lineTo(x - 75, 16);
        g.arc(x, 16, 75, Math.PI, 0);
        g.lineTo(x + 75, 118);
        g.stroke();
      }
      break;
    case 1:
      wheel(-151, -5, 57, 4);
      wheel(159, 37, 70, 5);
      break;
    case 2:
      for (let i = 0; i < 4; i++)
        rivetedBox(-218 + 105 * i, -43 + 35 * i, 94, 104);
      break;
    case 3:
      trace([
        [-114, -117],
        [-114, -33],
        [114, -33],
        [114, -117],
      ]);
      rivetedBox(-176, -33, 352, 145);
      bowl(0, 40, 77, 47);
      break;
    case 4:
      for (const x of [-172, 0, 172]) {
        rivetedBox(x - 58, -52, 116, 154);
        trace([
          [x - 46, 80],
          [x + 46, -27],
        ]);
        trace([
          [x - 46, -27],
          [x + 46, 80],
        ]);
      }
      break;
    case 5:
      for (let i = 0; i < 3; i++) {
        const x = -173 + i * 173;
        bowl(x, 23, 65, 65);
        for (let j = 0; j < 5; j++) {
          const a = Math.PI + (j * Math.PI) / 4;
          trace([
            [x + Math.cos(a) * 43, 23 + Math.sin(a) * 43],
            [x + Math.cos(a) * 56, 23 + Math.sin(a) * 56],
          ]);
        }
        trace([
          [x, 23],
          [x + 23 * (i - 1), -14],
        ]);
      }
      break;
    case 6:
      for (const x of [-190, -63, 63, 190])
        for (let y = -24; y < 104; y += 45)
          trace([
            [x - 44, y - 10],
            [x + 1, y + 12],
            [x + 44, y - 10],
          ]);
      break;
    case 7:
      for (const x of [-150, -70, 50, 137]) {
        g.beginPath();
        g.moveTo(x - 25, -50);
        g.lineTo(x + 34, -46);
        g.lineTo(x + 12, 120 - Math.abs(x) * 0.38);
        g.closePath();
        g.fill();
        g.stroke();
      }
      break;
    case 8:
      for (const x of [-166, 0, 166]) {
        rivetedBox(x - 58, -8, 116, 112);
        for (let i = -2; i <= 2; i++)
          trace([
            [x + i * 20, 8],
            [x + i * 20, 88],
          ]);
      }
      break;
    case 9:
      wheel(0, 28, 105, 9);
      trace([
        [-248, -66],
        [-132, -35],
        [-164, 40],
        [-90, 67],
      ]);
      trace([
        [248, -66],
        [132, -35],
        [164, 40],
        [90, 67],
      ]);
      break;
  }
  g.restore();
  return canvas;
}
