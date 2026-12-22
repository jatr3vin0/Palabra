import { line, oval, slab, type G } from "./field";

type Course = {
  readonly name: string;
  readonly silhouette: number;
  readonly sky: string;
  readonly light: string;
  readonly checkpoints: readonly number[];
  readonly fall: readonly [begin: number, span: number, width: number];
  readonly ferry: readonly [start: number, run: number, width: number, boarding: number];
  readonly tower: number;
  readonly rail: readonly [spacing: number, offset: number, pattern: string];
  readonly cache: readonly [side: -1 | 1, payload: string];
};

export const commandoRoutes: readonly Course[] = [
  {
    name: "Puestos del Peregrino",
    silhouette: 0,
    sky: "#25534e",
    light: "#7fe8bc",
    checkpoints: [0, 720, 1460, 2100, 2730, 3480],
    fall: [140, 550, 285],
    ferry: [225, 109, 128, 340],
    tower: 242,
    rail: [260, 181, "010"],
    cache: [1, "+3 granadas"],
  },
  {
    name: "Canteras de la Ley",
    silhouette: 1,
    sky: "#713747",
    light: "#f99a62",
    checkpoints: [0, 560, 1280, 2190, 2710, 3610],
    fall: [85, 455, 318],
    ferry: [263, 79, 120, 445],
    tower: 290,
    rail: [250, 181, "1001"],
    cache: [-1, "+2 blindaje"],
  },
  {
    name: "Deltas del Desánimo",
    silhouette: 2,
    sky: "#344962",
    light: "#68deef",
    checkpoints: [0, 590, 1170, 2240, 2770, 3490],
    fall: [150, 420, 258],
    ferry: [235, 136, 113, 500],
    tower: 225,
    rail: [231, 159, "110"],
    cache: [1, "Ametralladora"],
  },
  {
    name: "Viaducto de las Cargas",
    silhouette: 3,
    sky: "#41517c",
    light: "#b9bdff",
    checkpoints: [0, 770, 1620, 2160, 2690, 3590],
    fall: [210, 540, 308],
    ferry: [273, 85, 132, 250],
    tower: 321,
    rail: [218, 154, "0011"],
    cache: [-1, "Escopeta"],
  },
  {
    name: "Mercado de la Vanidad",
    silhouette: 4,
    sky: "#66334f",
    light: "#fad579",
    checkpoints: [0, 810, 1320, 1950, 2670, 3570],
    fall: [160, 350, 247],
    ferry: [217, 104, 139, 270],
    tower: 270,
    rail: [246, 175, "1011"],
    cache: [1, "+9 monedas"],
  },
  {
    name: "Almenas del Recelo",
    silhouette: 5,
    sky: "#3c405f",
    light: "#d6ebff",
    checkpoints: [0, 620, 1270, 1870, 2800, 3700],
    fall: [95, 555, 327],
    ferry: [256, 111, 119, 275],
    tower: 326,
    rail: [210, 147, "0110"],
    cache: [-1, "Lanzacohetes"],
  },
  {
    name: "Mirador de los Pastores",
    silhouette: 6,
    sky: "#3a505b",
    light: "#cce899",
    checkpoints: [0, 950, 1500, 2130, 2770, 3540],
    fall: [140, 375, 233],
    ferry: [269, 95, 124, 280],
    tower: 214,
    rail: [239, 171, "001"],
    cache: [1, "Lanzallamas"],
  },
  {
    name: "Grutas del Eco",
    silhouette: 7,
    sky: "#3c285d",
    light: "#f4a0ff",
    checkpoints: [0, 630, 1400, 2120, 2630, 3540],
    fall: [80, 625, 325],
    ferry: [232, 123, 107, 380],
    tower: 310,
    rail: [214, 147, "1110"],
    cache: [-1, "Humo y cobertura"],
  },
  {
    name: "Cenizas de la Destrucción",
    silhouette: 8,
    sky: "#662a40",
    light: "#ffab74",
    checkpoints: [0, 660, 1440, 2100, 2660, 3740],
    fall: [135, 610, 333],
    ferry: [254, 118, 103, 332],
    tower: 338,
    rail: [223, 153, "01011"],
    cache: [1, "Llave de la fortaleza"],
  },
  {
    name: "Entrada de la Opresión",
    silhouette: 9,
    sky: "#412437",
    light: "#ff6370",
    checkpoints: [0, 740, 1550, 2310, 2890, 3810],
    fall: [100, 660, 342],
    ferry: [263, 128, 100, 355],
    tower: 318,
    rail: [221, 152, "10011"],
    cache: [-1, "+1 vida o blindaje"],
  },
];

const edges = commandoRoutes.map(course => course.light + "55");
const openings = commandoRoutes.map(course => course.light + "70");
const pennants = commandoRoutes.map(course => course.light + "6a");

export function drawFront(g: G, course: Course, scroll: number) {
  const style = course.silhouette;
  for (let i = -1; i < 7; i++) {
    const x = i * 143 - scroll * .27 % 143;
    const top = 512 + 66 * Math.sin(i * 3 + style * 1.4);
    const base = 885;
    if (style === 0 || style === 2 || style === 6) {
      const spread = style === 6 ? 138 : style === 2 ? 55 : 99;
      line(g, x, base, x + 43, top, course.sky, 22);
      for (let j = 0; j < 3; j++)
        oval(g, x + 40 + (j - 1) * spread * .44, top + j * 31, spread, style === 2 ? 36 : 65, course.sky);
    } else if (style === 1 || style === 7 || style === 8) {
      const peak = top - 49 - (i % 3) * 23;
      g.fillStyle = course.sky;
      g.beginPath();
      g.moveTo(x - 40, base);
      g.lineTo(x + 19, peak + 72);
      g.lineTo(x + 52, peak);
      g.lineTo(x + 100, peak + 113);
      g.lineTo(x + 144, base);
      g.closePath();
      g.fill();
      line(g, x + 52, peak, x + 100, peak + 113, edges[style], 4);
    } else {
      const width = style === 3 ? 48 : style === 4 ? 112 : 97;
      slab(g, x, top, width, base - top, course.sky, style === 4 ? 26 : 2);
      for (let j = 0; j < 3; j++) {
        const y = top + 48 + j * 59;
        if (style === 3) line(g, x + width, y, x + 141, y + 42, edges[style], 4);
        else slab(g, x + (style === 9 ? 14 : 26), y, width - 48, style === 4 ? 22 : 9, openings[style], 3);
      }
      if (style === 9) line(g, x + width / 2, top, x + width / 2, top - 76, pennants[style], 4);
    }
  }
}
